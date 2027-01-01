"""Arma backend/src/seeders/data/argenfoods.json a partir de los PDF de grupos de ARGENFOODS.

ARGENFOODS: Tabla de Composición de Alimentos, Universidad Nacional de Luján
(https://www.argenfood.unlu.edu.ar/Tablas/Tabla.htm). Los valores se copian tal cual vienen en la tabla.

Uso (necesita Python 3.10+ y pdftotext de Poppler):
    python backend/scripts/import-food-data.py <carpeta con los PDF>

Escribe el JSON que lee el FoodDataSeeder y un informe (argenfoods-informe.md) con lo que quedó afuera y lo raro.
Solo hace falta correrlo de nuevo si cambian los PDF o las reglas de abajo. Los números que se pueden ajustar están arriba.
"""
import html
import json
import re
import subprocess
import sys
import tempfile
from collections import Counter, defaultdict
from pathlib import Path

# ---------------------------------------------------------------- Ajustes de lectura del PDF (en puntos)
LINE_TOL = 2.5          # palabras con centros a menos de esto en vertical van en la misma línea
VALUE_ZONE_RATIO = 0.6  # cuánto antes de la primera columna de valores empieza la zona de valores (fracción del espacio entre columnas)
VALUE_LEFT_MARGIN = 4   # cuánto a la izquierda del centro de su encabezado puede estar un valor
GENUS_GAP = 10          # espacio en blanco que separa el nombre del alimento de su género y especie
SUBGROUP_GAP = 12       # una línea solo de texto más lejos que esto de la fila anterior es un subgrupo

# ---------------------------------------------------------------- Controles de los datos
KJ_PER_KCAL = 4.184
KJ_KCAL_TOLERANCE = 0.15  # avisa si kJ / kcal se aleja más que esto de 4.184
SUM_TOLERANCE = 1.5       # avisa si agua + proteínas + grasas + carbohidratos totales + cenizas se aleja de 100 g más que esto

ROOT = Path(__file__).resolve().parents[1]
OUT_JSON = ROOT / 'src' / 'seeders' / 'data' / 'argenfoods.json'
OUT_REPORT = ROOT / 'src' / 'seeders' / 'data' / 'argenfoods-informe.md'
# Unidad y porción de referencia por tipo, con la fuente de cada valor (lo comparte con import-openfoodfacts.py).
PORTIONS = Path(__file__).with_name('reference-portions.json')

SOURCE = {
    'nombre': 'ARGENFOODS, Tabla de Composición de Alimentos',
    'titular': '© 2024, Universidad Nacional de Luján',
    'autores': 'Compilación: Sara J. Closa, M.C. de Landeta. Programador y diseño web: Mariano Santinelli',
    'url': 'https://www.argenfood.unlu.edu.ar/Tablas/Tabla.htm',
    'licencia': 'Uso sin fines comerciales, sin mutilaciones de la obra, citando autores, titulares y la referencia electrónica completa.',
    # Copiado de la página de fuentes de la tabla.
    'fuentes': [
        'Centro de Investigación en Tecnología Pesquera (CITEP) - Mar del Plata',
        'Industria',
        'Instituto de Investigación y Desarrollo en Tecnología Pesquera (INIDEP) - Mar del Plata',
        'Instituto de Tecnología de Carnes - INTA Castelar',
        'Instituto Nacional de tecnología industrial - Centro de investigación y tecnología de carnes - INTI Carnes',
        'Literatura científica',
        'Tabla de Composición Química de Alimentos - Instituto Nacional de Nutrición, ed. 1945',
        'Universidad de Buenos Aires - Facultad de Farmacia y Bioquímica',
        'Universidad Nacional de Jujuy - Centro de Investigación en Tecnología de Alimentos',
        'Universidad Nacional de La Plata - Facultad de Medicina (Programa PROPIA)',
        'Universidad Nacional de Luján - Programa de Composición de Alimentos y Base de Datos de Composición',
        'Universidad Nacional de Mar del Plata - Facultad de Ciencias Exactas y Naturales',
        'Universidad Nacional del Litoral - Fac. de Bioquímica y Cs. Biológicas - Cátedra de Bromatología',
    ],
    'nota': 'Todos los datos que contiene son analíticos o calculados a partir de esos valores.',
}

# Grupos que no se cargan todavía, con el motivo.
EXCLUDED_GROUPS: dict[str, str] = {}

# PDF cuyo renglón de encabezados no corresponde a sus datos: las columnas de datos, en orden, son estas.
# Frutas: los números caen bajo "Carbohidratos disponibles", "Fibra", etc., pero son cenizas, sodio, potasio...
# Se comprobó con sus propios datos: con este orden, agua + proteínas + grasas + carbohidratos + cenizas da 100 g
# en todas las frutas, y las kcal coinciden con proteínas, grasas y carbohidratos. Los valores no se tocan.
HEADER_FIXES = {
    'Frutas': ['ENERC', 'ENERC_2', 'WATER', 'PROTCNT', 'FAT', 'CHOCDF', 'ASH', 'NA', 'K', 'CA', 'P', 'FE', 'ZN',
               'THIA', 'RIBF', 'NIA', 'VITC'],
}

# Tablas de ácidos grasos: completan las filas del mismo número en la tabla principal.
FATTY_ACID_TABLES = {'CarnesAG': 'Carnes', 'PescadosAG': 'Pescados'}

# Columna de la tabla (etiqueta INFOODS) -> nutriente de Bizz Fitness: (nombre, unidad, tipo).
# ENERC (kJ) no se guarda: las calorías van en kcalPor100g, y según la propuesta no son un nutriente.
NUTRIENTS = {
    'WATER': ('Agua', 'g', 'macro'),
    'PROTCNT': ('Proteínas', 'g', 'macro'),
    'FAT': ('Grasas', 'g', 'macro'),
    'CHOCDF': ('Carbohidratos totales', 'g', 'macro'),
    'CHOAVLDF': ('Carbohidratos', 'g', 'macro'),  # los "disponibles" de la tabla
    'FIBTG': ('Fibra', 'g', 'macro'),
    'ASH': ('Cenizas', 'g', 'macro'),
    'FASAT': ('Grasas saturadas', 'g', 'macro'),
    'FAMS': ('Grasas monoinsaturadas', 'g', 'macro'),
    'FAPU': ('Grasas poliinsaturadas', 'g', 'macro'),
    'FAPUN6': ('Grasas poliinsaturadas omega 6', 'g', 'macro'),
    'FAPUN3': ('Grasas poliinsaturadas omega 3', 'g', 'macro'),
    'CHOLE': ('Colesterol', 'mg', 'micro'),
    'NA': ('Sodio', 'mg', 'micro'),
    'K': ('Potasio', 'mg', 'micro'),
    'CA': ('Calcio', 'mg', 'micro'),
    'P': ('Fósforo', 'mg', 'micro'),
    'FE': ('Hierro', 'mg', 'micro'),
    'ZN': ('Zinc', 'mg', 'micro'),
    'THIA': ('Tiamina', 'mg', 'micro'),
    'RIBF': ('Riboflavina', 'mg', 'micro'),
    'NIA': ('Niacina', 'mg', 'micro'),
    'VITC': ('Vitamina C', 'mg', 'micro'),
    # Ácidos grasos de pescados, con el nombre que trae la tabla debajo de cada columna.
    'F14D0': ('AG C14:0 mirístico', 'g', 'macro'),
    'F16D0': ('AG C16:0 palmítico', 'g', 'macro'),
    'F18D0': ('AG C18:0 esteárico', 'g', 'macro'),
    'F20D0': ('AG C20:0 araquídico', 'g', 'macro'),
    'F16D1': ('AG C16:1w7 palmitoleico', 'g', 'macro'),
    'F18D1': ('AG C18:1w9 oleico', 'g', 'macro'),
    'F20D1': ('AG C20:1w9 eicosanoico', 'g', 'macro'),
    'F18D2': ('AG C18:2w6 linoleico', 'g', 'macro'),
    'F18D3': ('AG C18:3w6 homoylinoleico', 'g', 'macro'),
    'F20D4': ('AG C20:4w6 araquidónico', 'g', 'macro'),
    'F20D4N6': ('AG C20:4w3 eicosatetraenoico', 'g', 'macro'),
    'F20D5': ('AG C20:5w3 EPA', 'g', 'macro'),
    'F22D6': ('AG C22:6w3 DHA', 'g', 'macro'),
}
NOT_A_VALUE = {'...', '…'}  # "..." en la tabla: no determinado, no se guarda

# ---------------------------------------------------------------- Tipo y variedad
# Regla general: el tipo es lo que está antes de la primera coma y la variedad es el resto ("Papa, hervida" -> Papa / hervida).
# Si el nombre no tiene coma, o el tipo así queda raro, el tipo se elige a mano con estas reglas (la primera que coincide)
# y la variedad es el nombre completo de la tabla, sin tocar.
TYPE_BY_PREFIX = [
    # (grupo o None para cualquiera, el nombre empieza con, tipo)
    # Las frutas frescas van por unidad: las secas y las envasadas van aparte, porque una unidad no pesa lo mismo.
    (None, 'Ciruela, pasa', 'Ciruela pasa'), (None, 'Durazno orejón', 'Orejones de durazno'),
    (None, 'Pera, orejón', 'Orejones de pera'), (None, 'Durazno, pulpa, envasado', 'Durazno envasado'),
    ('Cereales', 'Trigo, pan', 'Pan'), ('Cereales', 'Centeno, pan', 'Pan'), ('Cereales', 'Maiz, pan', 'Pan'),
    ('Cereales', 'Trigo, galleta', 'Galletitas'), ('Cereales', 'Trigo, grisines', 'Galletitas'),
    ('Cereales', 'Trigo, galletitas', 'Galletitas'),
    ('Huevo', 'Huevo de gallina, clara', 'Clara de huevo'), ('Huevo', 'Huevo de gallina, yema', 'Yema de huevo'),
    ('Leche', 'Leche, condensada', 'Leche condensada'),
    ('Cereales', 'Trigo, bizcochos', 'Bizcochos'), ('Cereales', 'Trigo, tallarines', 'Fideos'),
    ('Carnes', 'Hamburguesas', 'Vacuno'), ('Carnes', 'Salchichas', 'Salchicha tipo Viena'),
    ('Carnes', 'Jamon cocido', 'Jamón cocido'), ('Carnes', 'Lomo ahumado', 'Lomo ahumado de cerdo'),
    ('Carnes', 'Mortadela', 'Mortadela'), ('Carnes', 'Pastron', 'Pastrón'), ('Carnes', 'Salame', 'Salame'),
    ('Carnes', 'Carne de vizcacha', 'Vizcacha'),
    ('Grasas', 'Aceite comestible mezcla', 'Aceite mezcla'), ('Grasas', 'Aceite de canola', 'Aceite de canola'),
    ('Grasas', 'Aceite de girasol', 'Aceite de girasol'), ('Grasas', 'Aceite de maiz', 'Aceite de maíz'),
    ('Grasas', 'Aceite de oliva', 'Aceite de oliva'), ('Grasas', 'Aceite de uva', 'Aceite de uva'),
    ('Grasas', 'Grasa de cerdo', 'Grasa de cerdo'), ('Grasas', 'Grasa Vacuna', 'Grasa vacuna'),
    ('Grasas', 'Margarina', 'Margarina'),
    ('Leche', 'Leche en polvo', 'Leche en polvo'), ('Leche', 'Queso crema', 'Queso crema'), ('Leche', 'Queso', 'Queso'),
    ('Leche', 'Ricot', 'Ricota'), ('Leche', 'Yogur', 'Yogur'),
    ('Misc', 'Mayonesa', 'Mayonesa'), ('Misc', 'Mortadela', 'Mortadela'), ('Misc', 'Polen', 'Polen'),
    ('ProdAz', 'Chocolatín', 'Chocolatín'), ('ProdAz', 'Dulce de', 'Dulce de leche'),
    ('ProdAz', 'Leche, dulce de leche', 'Dulce de leche'), ('ProdAz', 'Batata, dulce', 'Dulce de batata'),
    ('ProdAz', 'Ciruela, mermelada', 'Mermelada'), ('ProdAz', 'Durazno, mermelada', 'Mermelada'),
    ('ProdAz', 'Frutilla, mermelada', 'Mermelada'),
    ('Vegetales', 'Achicoria de Monte', 'Achicoria'), ('Vegetales', 'Achira', 'Achira'),
    ('Frutas', 'Frutilla pulpa', 'Frutilla'), ('Frutas', 'Durazno orejón', 'Durazno'), ('Frutas', 'Pera, orejón', 'Pera'),
    ('Frutas', 'Aceituna de monte', 'Aceituna de monte'), ('Frutas', 'Doca', 'Doca'), ('Frutas', 'Mburucuyá', 'Mburucuyá'),
    ('Frutas', 'Ñandapirí', 'Ñandapirí'), ('Frutas', 'Ubajay', 'Ubajay'),
]
# Subgrupos de la tabla cuyas filas son cortes sin el nombre del animal ("Bife, cocido" bajo "Vacuno, raza criolla"):
# subgrupo -> (tipo, lo que se agrega entre paréntesis a la variedad, tomado del subgrupo o de su nota al pie).
TYPE_BY_SUBGROUP = {
    'Vacuno, raza caribú': ('Vacuno', 'raza caribú'),
    'Vacuno, raza criolla': ('Vacuno', 'raza criolla'),
    'Cerdo (1)': ('Cerdo', 'carne libre de grasa externa'),
    'Cordero Patagónico (2)': ('Cordero', 'patagónico, libre de grasa externa'),
    'Pollos (3)': ('Pollo', 'carne libre de grasa externa'),
    'Vacuno - cortes de animales con nivel de gordura 1 (4)': ('Vacuno', 'novillo de pastoreo, nivel de gordura 1'),
    'Vacuno - cortes de animales con nivel de gordura 2 (5)': ('Vacuno', 'novillo de pastoreo, nivel de gordura 2'),
}

# ---------------------------------------------------------------- Kcal estimadas
# Filas sin kcal en la tabla: se estiman con los factores de Atwater (4 kcal por g de proteínas y de carbohidratos,
# 9 por g de grasas), los mismos que ARGENFOODS dice usar para calcular la energía de su tabla. Se usan los valores de la propia fila; los que faltan se toman del alimento de referencia de la tabla.
# Solo se estiman las kcal: los nutrientes que se cargan son los de la tabla. La variedad lleva KCAL_ESTIMATED_LABEL.
ATWATER = {'PROTCNT': 4, 'FAT': 9, 'CHOCDF': 4}
KCAL_ESTIMATED_LABEL = ' (kcal estimadas)'
# (grupo, subgrupo o nombre de la fila) -> (grupo, nombre del alimento de referencia), o None si alcanza con la fila.
KCAL_REFERENCES = {
    ('Carnes', 'Cerdo (1)'): ('Carnes', 'Cerdo, costilla flaca, cruda'),
    ('Carnes', 'Cordero Patagónico (2)'): ('Carnes', 'Cordero, carne de la paleta, crudo'),
    ('Carnes', 'Pollos (3)'): ('Carnes', 'Pollo, carne-pellejo-menudos, fresco, crudo'),
    ('Carnes', 'Vacuno - cortes de animales con nivel de gordura 1 (4)'): ('Carnes', 'Vacuno, lomo, fresco, crudo'),
    ('Carnes', 'Vacuno - cortes de animales con nivel de gordura 2 (5)'): ('Carnes', 'Vacuno, lomo, fresco, crudo'),
    ('Pescados', 'Boga, fresca, cruda (carne entre aleta dorsal y ventral)'): ('Pescados', 'Boga, fresca, cruda, músculo ventral'),
    ('Pescados', 'Dorado, fresco, crudo (carne entre aleta ventral y dorsal)Salminus'): ('Pescados', 'Dorado, fresco, crudo, carne'),
    ('Pescados', 'Patí, fresco, crudo (carne entre dorsal y ventral)'): ('Pescados', 'Patí, fresco, crudo, carne'),
    ('Pescados', 'Surubí, fresco, crudo, carne zona dorsal'): ('Pescados', 'Surubí, fresco, crudo, carne'),
    ('Pescados', 'Surubí, fresco, crudo, carne zona ventral'): ('Pescados', 'Surubí, fresco, crudo, carne'),
    ('Vegetales', 'Radicheta, hoja, fresco, cruda'): ('Vegetales', 'Achicoria, hoja, fresca, cruda'),
    ('Vegetales', 'Zanahoria, raiz, pelada, fresca'): None,
    ('Vegetales', 'Zanahoria, raiz, pelada, hervida'): ('Vegetales', 'Zanahoria, raiz, pelada, fresca'),
}

# ---------------------------------------------------------------- Nutrientes corregidos
# Valores de la tabla que no son posibles para ese alimento (cientos de veces más que en las filas parecidas de la
# misma tabla y que en otra tabla de composición). Se reemplazan por el valor de otra fuente, que se cita;
# no pasan por datos de ARGENFOODS: la variedad lleva la etiqueta de la fuente y el informe dice qué decía la tabla.
# (grupo, número de fila) -> {etiqueta INFOODS del nutriente: (valor cada 100 g, fuente)}
USDA_RICOTTA = 'USDA FoodData Central, SR Legacy, "Cheese, ricotta, whole milk" (FDC 170851, NDB 01036)'
USDA_YOGURT = 'USDA FoodData Central, SR Legacy, "Yogurt, plain, skim milk" (FDC 170887)'
USDA_DULCE = 'USDA FoodData Central, SR Legacy, "Dulce de Leche"'
NUTRIENT_CORRECTIONS = {
    ('Leche', 338): {'FE': (0.13, USDA_RICOTTA)},                            # Ricota de leche entera: 258 mg en la tabla
    ('Leche', 341): {'FE': (0.09, USDA_YOGURT), 'ZN': (0.97, USDA_YOGURT)},  # Yogur descremado: 93 mg y 372 mg en la tabla
    ('ProdAz', 548): {'ZN': (0.79, USDA_DULCE)},                             # Dulce de leche para repostería: 87 mg en la tabla
}
CORRECTION_SOURCE_LABEL = 'USDA'


def correction_label(tags):
    names = [NUTRIENTS[t][0].lower() for t in tags]
    joined = names[0] if len(names) == 1 else ', '.join(names[:-1]) + ' y ' + names[-1]
    return f' ({joined} de {CORRECTION_SOURCE_LABEL})'


# ---------------------------------------------------------------- Vegano y vegetariano, por tipo
# Solo se marca vegano o vegetariano cuando lo es seguro para todas las variedades del tipo. Ante la duda, no.
VEGAN_GROUPS = {'Vegetales', 'Frutas'}
VEGAN_TYPES = {'Amaranto', 'Arroz', 'Avena', 'Cebada', 'Centeno', 'Maiz', 'Maiz amarillo', 'Trigo',
               'Aceite mezcla', 'Aceite de canola', 'Aceite de girasol', 'Aceite de maíz', 'Aceite de oliva', 'Aceite de uva',
               'Mermelada', 'Dulce de batata'}
VEGETARIAN_TYPES = {'Fideos', 'Margarina', 'Dulce de leche', 'Chocolatín', 'Mayonesa', 'Polen'}
VEGETARIAN_GROUPS = {'Leche', 'Huevo'}  # lácteos y huevos: vegetarianos, no veganos


def run_pdftotext(pdf: Path, out_dir: Path) -> Path:
    out = out_dir / f'{pdf.stem}.html'
    subprocess.run(['pdftotext', '-bbox', str(pdf), str(out)], check=True)
    return out


# ---------------------------------------------------------------- Lectura del PDF
WORD_RE = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>')
NUM_RE = re.compile(r'^-?\d+(?:\.\d+)?$')


def read_pages(path: Path):
    text = path.read_text(encoding='utf-8')
    for chunk in text.split('<page')[1:]:
        words = []
        for m in WORD_RE.finditer(chunk):
            x0, y0, x1, y1 = map(float, m.groups()[:4])
            words.append({'x0': x0, 'x1': x1, 'xc': (x0 + x1) / 2, 'yc': (y0 + y1) / 2, 't': html.unescape(m.group(5))})
        yield words


def group_lines(words):
    lines = []
    for w in sorted(words, key=lambda w: (w['yc'], w['x0'])):
        if lines and abs(lines[-1]['yc'] - w['yc']) < LINE_TOL:
            lines[-1]['words'].append(w)
        else:
            lines.append({'yc': w['yc'], 'words': [w]})
    for line in lines:
        line['words'].sort(key=lambda w: w['x0'])
    return lines


def tag_columns(lines):
    """La línea de etiquetas <ENERC> <WATER> ...: devuelve su altura y [(etiqueta, x del centro)]."""
    for line in lines:
        if sum(w['t'].startswith('<') for w in line['words']) >= 3:
            cols, pending = [], None
            for w in line['words']:
                if pending is not None:
                    pending = {'t': pending['t'] + w['t'], 'x0': pending['x0'], 'x1': w['x1']}
                elif w['t'].startswith('<'):
                    pending = dict(w)
                else:
                    continue
                if pending['t'].endswith('>'):
                    cols.append([pending['t'].strip('<> ').replace(' ', ''), (pending['x0'] + pending['x1']) / 2])
                    pending = None
            seen = Counter()
            for c in cols:  # ENERC aparece dos veces: kJ y después kcal
                seen[c[0]] += 1
                if seen[c[0]] > 1:
                    c[0] = f'{c[0]}_{seen[c[0]]}'
            return line['yc'], cols
    raise ValueError('No encontré la línea de etiquetas de columnas')


def header_x(lines, label):
    for line in lines:
        for w in line['words']:
            if w['t'].startswith(label):
                return w['x0']
    return None


def genus_column_x(lines, tag_y, name_x, values_start):
    """El género empieza donde el texto sigue después de un espacio grande; se toma la x más repetida de la página."""
    starts = []
    for line in lines:
        if line['yc'] <= tag_y + 4:
            continue
        ws = [w for w in line['words'] if (name_x or 0) <= w['x0'] < values_start]
        for prev, w in zip(ws, ws[1:]):
            if w['x0'] - prev['x1'] > GENUS_GAP:
                starts.append(round(w['x0']))
                break
    return max(set(starts), key=starts.count) - 2 if starts else None


def parse_pdf_text(path: Path, group: str):
    rows, subgroup = [], None
    for words in read_pages(path):
        lines = group_lines(words)
        tag_y, cols = tag_columns(lines)
        if group in HEADER_FIXES:
            fixed = HEADER_FIXES[group]
            if len(fixed) != len(cols):
                raise ValueError(f'{group}: HEADER_FIXES tiene {len(fixed)} columnas y el PDF {len(cols)}')
            cols = [[tag, x] for tag, (_, x) in zip(fixed, cols)]
        name_x = header_x(lines, 'Alimento')
        first_col = min(x for _, x in cols)
        min_gap = min(b[1] - a[1] for a, b in zip(cols, cols[1:]))
        values_start = first_col - min_gap * VALUE_ZONE_RATIO
        genus_x = genus_column_x(lines, tag_y, name_x, values_start)
        last = None
        for line in lines:
            if line['yc'] <= tag_y + 4:
                continue
            ws = line['words']
            text = ' '.join(w['t'] for w in ws)
            if all('*' in w['t'] for w in ws) or re.match(r'^\d:\s', text) or text.startswith(('Universidad', 'http')):
                continue
            number = None
            if NUM_RE.match(ws[0]['t']) and ws[0]['x1'] < (name_x or 40):
                number, ws = ws[0]['t'], ws[1:]
            name, genus, values, notes = [], [], {}, []
            for w in ws:
                is_value = NUM_RE.match(w['t']) or w['t'] in NOT_A_VALUE
                if w['x0'] >= values_start and is_value:
                    left = [c for c in cols if c[1] <= w['xc'] + VALUE_LEFT_MARGIN]
                    tag = (left[-1] if left else cols[0])[0]
                    if tag in values:
                        notes.append(f'dos valores en la columna {tag}')
                    else:
                        values[tag] = w['t']
                elif w['x0'] >= values_start:
                    name.append(w['t'])  # nombre largo que se mete en la zona de valores
                elif genus_x and w['x0'] >= genus_x:
                    genus.append(w['t'])
                else:
                    name.append(w['t'])
            if number:
                last = {'grupo': group, 'subgrupo': subgroup, 'n': number, 'alimento': ' '.join(name),
                        'genero': ' '.join(genus), 'valores': values, 'avisos': notes, 'y': line['yc']}
                rows.append(last)
            elif name and not values and not genus and (last is None or line['yc'] - last['y'] > SUBGROUP_GAP):
                subgroup, last = ' '.join(name), None
            elif last is not None:  # continuación de la fila anterior
                last['alimento'] = ' '.join([last['alimento'], *name]).strip()
                last['genero'] = ' '.join([last['genero'], *genus]).strip()
                for k, v in values.items():
                    if k in last['valores']:
                        last['avisos'].append(f'dos valores en la columna {k}')
                    else:
                        last['valores'][k] = v
                last['avisos'].extend(notes)
                last['y'] = line['yc']
            # Lo demás (notas al pie sueltas) no es un alimento.
    for r in rows:
        r.pop('y')
    return rows


# ---------------------------------------------------------------- Armado de tipos y variedades
def split_outside_parens(name: str):
    depth = 0
    for i, ch in enumerate(name):
        depth += ch == '('
        depth -= ch == ')'
        if ch == ',' and depth == 0:
            return name[:i].strip(), name[i + 1:].strip()
    return name.strip(), ''


def type_and_variety(row):
    name = re.sub(r'\s+', ' ', row['alimento']).strip()
    for group, prefix, tipo in TYPE_BY_PREFIX:
        if (group is None or group == row['grupo']) and name.startswith(prefix):
            return tipo, name
    if row['subgrupo'] in TYPE_BY_SUBGROUP:
        tipo, detail = TYPE_BY_SUBGROUP[row['subgrupo']]
        return tipo, f'{name} ({detail})'
    tipo, variedad = split_outside_parens(name)
    tipo = re.sub(r'\s+,', ',', tipo).strip()
    if not variedad:
        return None, name  # sin regla: lo informa el resumen
    return tipo, variedad


def to_number(text: str) -> float:
    return float(text)


def known(values, tag):
    value = values.get(tag)
    return None if value is None or value in NOT_A_VALUE else to_number(value)


def estimate_kcal(row, by_name):
    """Kcal con Atwater, con los gramos de la fila y, donde faltan, los del alimento de referencia."""
    name = re.sub(r'\s+', ' ', row['alimento']).strip()
    key = next((k for k in ((row['grupo'], row['subgrupo']), (row['grupo'], name)) if k in KCAL_REFERENCES), None)
    if key is None:
        return None
    ref_key = KCAL_REFERENCES[key]
    ref = by_name[ref_key]['valores'] if ref_key else {}
    total, parts = 0.0, []
    for tag, factor in ATWATER.items():
        grams, origin = known(row['valores'], tag), 'de la tabla'
        if grams is None and known(ref, tag) is not None:
            grams, origin = known(ref, tag), 'de la referencia'
        if grams is None:
            grams, origin = 0.0, 'sin dato, 0'
        total += grams * factor
        parts.append(f'{NUTRIENTS[tag][0].lower()} {grams:g} g ({origin})')
    detail = ', '.join(parts) + (f'; referencia: {ref_key[1]}' if ref_key else '')
    return {'kcal': round(total), 'detalle': detail}


def build(rows_by_group):
    report = defaultdict(list)
    # Juntar las tablas de ácidos grasos con su tabla principal.
    by_number = {(g, r['n']): r for g, rows in rows_by_group.items() if g not in FATTY_ACID_TABLES for r in rows}
    for ag, base in FATTY_ACID_TABLES.items():
        for r in rows_by_group.get(ag, []):
            target = by_number.get((base, r['n']))
            if target is None:
                report['Filas de ácidos grasos sin fila en la tabla principal'].append(f'{ag} Nº {r["n"]} {r["alimento"]}')
                continue
            for k, v in r['valores'].items():
                if k in target['valores'] and target['valores'][k] != v:
                    report['Valores distintos entre la tabla principal y la de ácidos grasos (queda el de la principal)'].append(
                        f'{base} Nº {r["n"]} {target["alimento"]}: {k} {target["valores"][k]} y {v}')
                target['valores'].setdefault(k, v)

    by_name = {(g, re.sub(r'\s+', ' ', r['alimento']).strip()): r for g, rows in rows_by_group.items() for r in rows}
    tipos = {}
    used_nutrients = set()
    for group, rows in rows_by_group.items():
        if group in FATTY_ACID_TABLES:
            continue
        if group in EXCLUDED_GROUPS:
            report['Grupos que no se cargan'].append(f'{group} ({len(rows)} filas): {EXCLUDED_GROUPS[group]}')
            continue
        for r in rows:
            label = f'{group} Nº {r["n"]} {r["alimento"]}'
            for note in r['avisos']:
                report['Filas que no se leyeron limpias'].append(f'{label}: {note}')
            v = r['valores']
            kcal = v.get('ENERC_2')
            estimate = None
            if kcal is None or kcal in NOT_A_VALUE:
                estimate = estimate_kcal(r, by_name)
                if estimate is None:
                    report['Sin kcal en la tabla y sin regla para estimarlas (no se cargan)'].append(label)
                    continue
                report['Kcal estimadas (Atwater 4/9/4; los nutrientes son los de la tabla)'].append(
                    f'{label}: {estimate["kcal"]} kcal, {estimate["detalle"]}')
                kcal = str(estimate['kcal'])
            kcal_num = to_number(kcal)
            if kcal_num != int(kcal_num):
                report['Kcal con decimales (no entran en kcalPor100g, no se cargan)'].append(f'{label}: {kcal}')
                continue
            kj = v.get('ENERC')
            if kj and kj not in NOT_A_VALUE and abs(to_number(kj) / kcal_num - KJ_PER_KCAL) > KJ_KCAL_TOLERANCE:
                report['kJ y kcal no coinciden en la tabla (se cargan tal cual)'].append(f'{label}: {kj} kJ, {kcal} kcal')
            parts = [v.get(k) for k in ('WATER', 'PROTCNT', 'FAT', 'CHOCDF', 'ASH')]
            if all(p and p not in NOT_A_VALUE for p in parts):
                total = sum(map(to_number, parts))
                if abs(total - 100) > SUM_TOLERANCE:
                    report['Agua + proteínas + grasas + carbohidratos + cenizas no suman 100 g (se cargan tal cual)'].append(
                        f'{label}: suman {total:.1f} g')
            tipo, variedad = type_and_variety(r)
            if tipo is None:
                report['Sin regla de tipo (no se cargan)'].append(label)
                continue
            nutrientes = {}
            for tag, value in v.items():
                if tag.startswith('ENERC') or value in NOT_A_VALUE:
                    continue
                if tag not in NUTRIENTS:
                    report['Columnas sin nutriente asignado'].append(f'{label}: {tag}')
                    continue
                nutrientes[NUTRIENTS[tag][0]] = to_number(value)
                used_nutrients.add(tag)
            corrections = NUTRIENT_CORRECTIONS.get((group, int(r['n'])), {})
            corrected = {}
            for tag, (value, source) in corrections.items():
                name = NUTRIENTS[tag][0]
                table_value = v.get(tag)
                if table_value is None or table_value in NOT_A_VALUE:
                    raise ValueError(f'{label}: NUTRIENT_CORRECTIONS corrige {tag}, pero la fila no lo trae')
                corrected[name] = {'tabla': to_number(table_value), 'valor': value, 'fuente': source}
                nutrientes[name] = value
                report['Nutrientes corregidos (el valor de la tabla no es posible; se usa el de otra fuente)'].append(
                    f'{label}: {name} {table_value} {NUTRIENTS[tag][1]} en la tabla, se carga {value} {NUTRIENTS[tag][1]} de {source}')
            entry = tipos.setdefault(tipo, {'nombre': tipo, 'grupos': set(), 'variedades': []})
            entry['grupos'].add(group)
            suffix = (KCAL_ESTIMATED_LABEL if estimate else '') + (correction_label(corrections) if corrections else '')
            item = {'variedad': variedad + suffix, 'kcalPor100g': int(kcal_num),
                    'nutrientes': nutrientes, 'argenfoods': {'grupo': group, 'numero': int(r['n'])}}
            if corrected:
                item['nutrientesCorregidos'] = corrected
            if estimate:
                item['kcalEstimadas'] = {'metodo': 'Atwater: 4 kcal/g de proteínas y carbohidratos, 9 kcal/g de grasas',
                                         'detalle': estimate['detalle']}
            entry['variedades'].append(item)

    # Variedades repetidas dentro de un tipo: se numeran como muestras.
    for t in tipos.values():
        counts = Counter(x['variedad'] for x in t['variedades'])
        seen = Counter()
        for x in t['variedades']:
            if counts[x['variedad']] > 1:
                seen[x['variedad']] += 1
                if seen[x['variedad']] > 1:
                    report['Variedades repetidas en la tabla (se cargan como "muestra 2")'].append(f'{t["nombre"]}: {x["variedad"]}')
                    x['variedad'] = f'{x["variedad"]} (muestra {seen[x["variedad"]]})'
        too_long = [x['variedad'] for x in t['variedades'] if len(x['variedad']) > 100] + ([t['nombre']] if len(t['nombre']) > 100 else [])
        if too_long:
            raise ValueError(f'Nombres de más de 100 caracteres: {too_long}')

    portions = json.loads(PORTIONS.read_text(encoding='utf-8'))['tipos']
    out_types = []
    for t in sorted(tipos.values(), key=lambda t: t['nombre']):
        groups = t.pop('grupos')
        vegan = t['nombre'] in VEGAN_TYPES or groups <= VEGAN_GROUPS
        vegetarian = vegan or t['nombre'] in VEGETARIAN_TYPES or groups <= VEGETARIAN_GROUPS
        # Los tipos que no están en reference-portions.json quedan en g con 100 g (el informe los marca "sin fuente").
        # Los valores de la tabla siguen siendo cada 100 g también en los tipos por unidad.
        portion = portions.get(t['nombre'], {'unidadMedida': 'g', 'porcionReferencia': 100})
        unit = 'g' if portion['unidadMedida'] == 'ml' else portion['unidadMedida']  # la tabla trae todo cada 100 g
        out_types.append({'nombre': t['nombre'], 'unidadMedida': unit, 'porcionReferencia': portion['porcionReferencia'],
                          'esVegetariano': vegetarian, 'esVegano': vegan,
                          'variedades': sorted(t['variedades'], key=lambda x: x['variedad'])})
    nutrients = [{'nombre': n, 'unidadMedida': u, 'tipo': k} for tag, (n, u, k) in NUTRIENTS.items() if tag in used_nutrients]
    return {'fuente': SOURCE, 'nutrientes': nutrients, 'tiposAlimento': out_types}, report


def write_report(data, report):
    n_var = sum(len(t['variedades']) for t in data['tiposAlimento'])
    lines = ['# ARGENFOODS: informe de la carga', '',
             f'Se cargan {len(data["tiposAlimento"])} tipos de alimento con {n_var} variedades y {len(data["nutrientes"])} nutrientes.',
             'Este archivo lo arma `backend/scripts/import-food-data.py`; no se edita a mano.', '']
    portions = json.loads(PORTIONS.read_text(encoding='utf-8'))['tipos']
    lines += ['## Unidad, porción y vegano o vegetariano por tipo', '',
              'Unidad y porción salen de `backend/scripts/reference-portions.json`, que dice la fuente de cada una; '
              '"sin fuente" quiere decir que el tipo quedó en 100 g. En un tipo por unidad, la porción es lo que pesa una unidad.', '',
              '| Tipo | Unidad | Porción | Fuente | Vegetariano | Vegano |', '|---|---|---|---|---|---|']
    for t in data['tiposAlimento']:
        entry = portions.get(t['nombre'])
        source = f'{entry["fuente"]}: {entry["detalle"]}' if entry else 'sin fuente'
        lines.append(f'| {t["nombre"]} | {t["unidadMedida"]} | {t["porcionReferencia"]:g} | {source} | '
                     f'{"sí" if t["esVegetariano"] else "no"} | {"sí" if t["esVegano"] else "no"} |')
    for title, items in report.items():
        lines += ['', f'## {title} ({len(items)})', ''] + [f'- {i}' for i in items]
    OUT_REPORT.write_text('\n'.join(lines) + '\n', encoding='utf-8')


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    pdf_dir = Path(sys.argv[1])
    pdfs = sorted(pdf_dir.glob('*.pdf'))
    if not pdfs:
        sys.exit(f'No hay PDF en {pdf_dir}')
    rows_by_group = {}
    with tempfile.TemporaryDirectory() as tmp:
        for pdf in pdfs:
            group = re.sub(r'^[0-9a-f]+-', '', pdf.stem)  # los PDF subidos pueden traer un prefijo
            rows_by_group[group] = parse_pdf_text(run_pdftotext(pdf, Path(tmp)), group)
    data, report = build(rows_by_group)
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    write_report(data, report)
    n_var = sum(len(t['variedades']) for t in data['tiposAlimento'])
    print(f'{len(data["tiposAlimento"])} tipos, {n_var} variedades, {len(data["nutrientes"])} nutrientes -> {OUT_JSON}')
    print(f'Informe: {OUT_REPORT}')


if __name__ == '__main__':
    main()
