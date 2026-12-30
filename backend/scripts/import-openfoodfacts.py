"""Arma backend/src/seeders/data/openfoodfacts.json a partir de exportaciones de Open Food Facts.

Open Food Facts (https://world.openfoodfacts.org) es una base colaborativa: los datos los cargan voluntarios desde los
envases, así que a un producto le puede faltar información o tenerla incompleta o desactualizada.
Licencias: la base está bajo la Open Database License (ODbL 1.0) y cada dato bajo la Database Contents License (DbCL 1.0).

Uso (necesita Python 3.10+):
    python backend/scripts/import-openfoodfacts.py <archivo.csv> [<archivo.csv> ...] [--api openfoodfacts-api.jsonl]

Los CSV son las exportaciones de la búsqueda de productos de Argentina en el sitio (separadas por tabulaciones).
Pueden repetir productos entre sí: cada código de barras se carga una vez.

Solo se cargan los valores que figuran en el envase (los de 100 g, 100 ml o por porción pasados a 100).
A los productos cuyo envase no trae las kcal se les estiman (ver estimate_missing) y se cargan sin nutrientes, con
"(kcal estimadas)" en el nombre; los que no se pueden estimar con algún fundamento quedan afuera.
Los grupos de alimentos específicos (alfajor, fideos secos, agua, vino...) están en kcal-groups.json, con la fuente de cada valor.
Escribe el JSON que lee el FoodDataSeeder y un informe (openfoodfacts-informe.md) con lo que quedó afuera y por qué.
Los tipos de alimento salen de las reglas de abajo (TYPE_RULES); para mover productos de tipo se cambian ahí.

Con --api se suman las respuestas de la API que guardó fetch-openfoodfacts.py: si el CSV no trae las kcal de un
producto y la API sí, se usa lo de la API (sus valores "nutriments" son los del envase cada 100 g o 100 ml).
"""
import argparse
import csv
import glob
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_JSON = ROOT / 'src' / 'seeders' / 'data' / 'openfoodfacts.json'
OUT_REPORT = ROOT / 'src' / 'seeders' / 'data' / 'openfoodfacts-informe.md'
ARGENFOODS_JSON = ROOT / 'src' / 'seeders' / 'data' / 'argenfoods.json'
DEMO_DATA = ROOT / 'src' / 'seeders' / 'datos-demo.ts'
PORTIONS = Path(__file__).with_name('reference-portions.json')
KCAL_GROUPS = Path(__file__).with_name('kcal-groups.json')

SOURCE = {
    'nombre': 'Open Food Facts',
    'titular': 'Colaboradores de Open Food Facts',
    'url': 'https://world.openfoodfacts.org',
    'licencia': 'Base de datos bajo Open Database License (ODbL 1.0); cada dato bajo Database Contents License (DbCL 1.0). '
                'Este archivo es una base derivada y se comparte bajo la misma licencia (ODbL 1.0).',
    'licenciaUrl': 'https://opendatacommons.org/licenses/odbl/1-0/',
    'nota': 'Datos cargados por voluntarios desde los envases: pueden faltar, estar incompletos o desactualizados.',
}

# ---------------------------------------------------------------- Controles de los datos
KJ_PER_KCAL = 4.184
MAX_KCAL = 900              # ni la grasa pura pasa de 900 kcal cada 100 g
MIN_SERVING = 5             # porciones de menos de 5 g o ml: pasarlas a 100 multiplica cualquier error de redondeo
MAX_MACROS_SUM = 105        # proteínas + grasas + carbohidratos cada 100 g (con margen por redondeo del envase)
ATWATER_TOLERANCE = 0.3     # las kcal del envase y las de 4/4/9 no pueden diferir más que esto (proporción) ...
ATWATER_MIN_GAP = 40        # ... ni más que estas kcal
SERVING_SIZE_TOLERANCE = 0.05  # la porción de la tabla y la que dice el envase no pueden diferir más que esto
SUBPART_TOLERANCE = 0.5     # azúcares, almidón, etc. no pueden pasar a los carbohidratos (ni las grasas saturadas a las grasas) por más que esto
ALCOHOL_G_PER_ML = 0.789    # el alcohol viene en % vol: g cada 100 ml = % vol × densidad del alcohol
MAX_VARIETY_LENGTH = 100
ESTIMATED_SUFFIX = ' (kcal estimadas)'
LOOSE_SUFFIX = ' (kcal estimadas, posiblemente imprecisas)'
# Estimación floja, para los tipos cuyos productos tienen kcal muy distintas (yogures, quesos, fiambres, café...): Juan
# pidió cargarlos igual, marcados como posiblemente imprecisos. Se agrupan por tipo y subtipo, que sale de la primera de
# estas palabras que aparece en el nombre, y se usa la mediana del grupo más parecido con al menos LOOSE_MIN_PRODUCTS
# productos con kcal del envase, sin mirar cuánto se parecen sus kcal entre sí.
LOOSE_MIN_PRODUCTS = 3
# Suplementos que casi no aportan energía: la mediana de los suplementos de proteína les daría unas 400 kcal.
NO_LOOSE_ESTIMATE = r'\b(creatin\w*|bcaa|glutamina|cafeina|pre ?workout|multi ?vitamin\w*|vitamina\w*|magnesio|zinc|omega|resveratrol|l-?carnitin\w*|melatonina)\b'
LOOSE_METHOD = 'Estimación floja: mediana del subtipo o del tipo, posiblemente imprecisa'
LOOSE_SUBTYPES = [
    ('bebible', r'\bbebible\b'), ('griego', r'\bgriego\b'), ('con cereales', r'con (cereal\w*|granola|copos|zucaritas)|\bcolchon\b|\byogs\b'),
    ('frutado', r'\bfrutad\w*|con (frutas|trozos)'), ('firme', r'\bfirme\b'),
    ('en grano o molido', r'\b(grano|molido|torrado|tostado)\b'), ('instantáneo', r'\b(instantaneo|soluble|dolca|nescafe)\b'),
    ('cappuccino o latte', r'\b(cap+u?c+ino|latte|mokac+ino|moka|con leche|cortado)\b'), ('en cápsulas', r'\bcapsulas?\b'),
    ('jamón cocido', r'\bjamon cocido\b'), ('jamón crudo', r'\bjamon crudo\b'), ('salame', r'\b(salame|salamin|chorizo seco)\b'),
    ('mortadela', r'\bmortadela\b'), ('bondiola', r'\bbondiola\b'), ('lomito o pastrón', r'\b(lomito|lomo|pastron|pastrami)\b'),
    ('matambre', r'\bmatambre\b'), ('salchichón', r'\bsalchichon\b'), ('queso de cerdo', r'queso de cerdo'),
    ('rallado', r'\bra(ll|y)ado\b'), ('untable', r'\b(untable|para untar|crema|crem)\b'), ('cremoso', r'\b(cremoso|por salut|port salut)\b'),
    ('de máquina', r'\b(danbo|pategras|gouda|tybo|holanda|fontina|emmental|gruyere|maquina)\b'), ('azul', r'\b(azul|roquefort)\b'),
    ('en fetas', r'\b(fetas|feteado|cheddar|fundido|procesado)\b'), ('ricota', r'\bricot+a\b'), ('duro', r'\b(sardo|reggianito|parmesano|provolone)\b'),
    ('flan', r'\bflan\b'), ('mousse', r'\bmousse\b'), ('arroz con leche', r'arroz con leche'), ('gelatina', r'\bgelatina\b'),
    ('palito o bombón helado', r'\b(palito|bombon)\b'), ('cucurucho', r'\b(cucurucho|cono|cornetto)\b'),
    ('mostaza', r'\bmostaza\b'), ('ketchup', r'\bketchup\b'), ('golf', r'\bgolf\b'), ('barbacoa', r'\b(barbacoa|bbq)\b'),
    ('soja', r'\bsoja\b'), ('picante', r'\b(picante|hot|habanero|tabasco)\b'), ('pesto', r'\bpesto\b'), ('alioli', r'\bali ?oli\b'),
    ('chimichurri', r'\bchimichurri\b'), ('caldo', r'\b(caldo|cubo\w*|cubito\w*)\b'), ('crema (sopa)', r'\bcrema de\b'),
    ('saquitos', r'\b(saquito\w*|en hebras)\b'), ('compuesta', r'\b(compuesta|con hierbas|hierbas)\b'), ('sin palo', r'\bsin palo\b'),
    ('cerveza', r'\b(cerveza|ipa|lager|stout|ale)\b'), ('vino', r'\b(vino|malbec|cabernet|merlot)\b'), ('fernet', r'\bfernet\b'),
    ('vermouth', r'\bvermou?th\b'), ('sidra', r'\bsidra\b'), ('destilado', r'\b(vodka|gin|whisky|ron|tequila|licor)\b'),
    ('chocolatada', r'\bchocolatad\w*'), ('condensada', r'\bcondensad\w*'), ('dulce de leche', r'dulce de leche|\bddl\b'),
    ('chocolate', r'\bchocolate\w*|\bcacao\b'), ('vainilla', r'\bvainilla\b'), ('frutilla', r'\bfrutilla\b'),
]
NO_KCAL_REASON = 'El envase no trae las kcal (o nadie las cargó)'
# Estimación de kcal (estimate_missing): un grupo de productos con kcal del envase sirve de base si tiene al menos
# min_products y sus kcal son parecidas: la distancia entre el cuartil 1 y el 3 no pasa de spread × mediana
# (o de SPREAD_MIN_KCAL, para los de pocas kcal). Del más parecido al más general:
ESTIMATE_LEVELS = [
    # (método, clave del grupo, min_products, spread)
    ('Mismo producto (misma marca y nombre) con kcal en otro código de barras', 'product', 1, 0.10),
    ('Misma marca, mismo tipo y nombre que empieza igual', 'brand', 2, 0.10),
    ('Mediana de los productos del mismo tipo cuyo nombre empieza con las mismas dos palabras', 'words2', 5, 0.20),
    ('Mediana de los productos del mismo tipo cuyo nombre empieza con la misma palabra', 'words1', 5, 0.20),
]
SPREAD_MIN_KCAL = 10
# Tipos que juntan formas de venta con kcal muy distintas (café molido o instantáneo, aceto común o reducción,
# edulcorante puro o con maltodextrina): solo se estiman con el mismo producto o con los macros del envase.
NO_GROUP_ESTIMATE_TYPES = {'Café', 'Vinagre', 'Edulcorante', 'Edulcorante líquido'}
# Variantes que cambian las kcal: un producto solo se compara con otros de la misma variante.
VARIANTS = [('semidescremado', r'semi ?descremad\w*'), ('descremado', r'(?<!semi)(?<!semi )descremad\w*|0 ?% grasa|sin grasa'),
            ('light', r'\b(light|lite|liviano|diet|zero|cero|sin azucar(es)?|0 ?% azucar|bajo en \w+|reducid\w* en \w+|sin calorias|stevia|edulcorad\w*)\b'),
            ('integral', r'\bintegral\w*'), ('entero', r'\bentera?\b'), ('en polvo', r'\bpolvo\b|deshidratad\w*|\ben sobres?\b'), ('sin TACC', r'sin tacc|sin gluten')]
# Grupos de kcal-groups.json con fuente "envases": se usan si tienen al menos GROUP_MIN_PRODUCTS productos con kcal
# del envase, la mitad erra GROUP_MAX_MEDIAN_ERROR o menos y al menos GROUP_MIN_WITHIN de ellos erra 20 % o menos.
GROUP_MIN_PRODUCTS = 4
GROUP_MAX_MEDIAN_ERROR = 0.15
GROUP_MIN_WITHIN = 0.6
NAME_STOPWORDS = set('de del la las el los con y en al a sin sabor x para por tipo pack un una'.split())

NAME_COLUMNS = ['product_name_es', 'generic_name_es', 'product_name_en', 'product_name_pt', 'product_name_it',
                'product_name_gl', 'product_name_fr', 'product_name_ca', 'product_name_de']
INPUT_SET = 'nutrition.input_sets.'
# Orden de preferencia: lo que dice el envase cada 100 g o 100 ml y, si no, por porción.
# Los conjuntos "estimate" (calculados por Open Food Facts a partir de los ingredientes) y "prepared" no se usan.
LABEL_SETS = ['packaging.as_sold.100g', 'packaging.as_sold.100ml', 'packaging.as_sold.serving']
UNIT_FACTORS = {'g': 1, 'mg': 1e-3, 'µg': 1e-6, 'mcg': 1e-6}

# ---------------------------------------------------------------- Nutrientes
# nombre en Open Food Facts: (nombre en la base, unidad, macro o micro, máximo creíble cada 100 g en esa unidad).
# Los nombres y unidades que ya usa ARGENFOODS se repiten igual para que sean el mismo nutriente.
# Un valor por encima del máximo es casi siempre una unidad mal cargada (mg o µg anotados como g) y no se carga.
NUTRIENTS = {
    'proteins': ('Proteínas', 'g', 'macro', 100),
    'carbohydrates': ('Carbohidratos', 'g', 'macro', 100),  # los "hidratos de carbono" del rótulo: disponibles, sin fibra
    'carbohydrates-total': ('Carbohidratos totales', 'g', 'macro', 100),
    'fat': ('Grasas', 'g', 'macro', 100),
    'saturated-fat': ('Grasas saturadas', 'g', 'macro', 100),
    'monounsaturated-fat': ('Grasas monoinsaturadas', 'g', 'macro', 100),
    'polyunsaturated-fat': ('Grasas poliinsaturadas', 'g', 'macro', 100),
    'omega-3-fat': ('Grasas poliinsaturadas omega 3', 'g', 'macro', 100),
    'omega-6-fat': ('Grasas poliinsaturadas omega 6', 'g', 'macro', 100),
    'omega-9-fat': ('Grasas omega 9', 'g', 'macro', 100),
    'trans-fat': ('Grasas trans', 'g', 'macro', 100),
    'oleic-acid': ('AG C18:1w9 oleico', 'g', 'macro', 100),
    'linoleic-acid': ('AG C18:2w6 linoleico', 'g', 'macro', 100),
    'alpha-linolenic-acid': ('AG C18:3w3 alfa-linolénico', 'g', 'macro', 100),
    'stearic-acid': ('AG C18:0 esteárico', 'g', 'macro', 100),
    'gondoic-acid': ('AG C20:1w9 eicosanoico', 'g', 'macro', 100),
    'eicosapentaenoic-acid': ('AG C20:5w3 EPA', 'g', 'macro', 100),
    'docosahexaenoic-acid': ('AG C22:6w3 DHA', 'g', 'macro', 100),
    'melissic-acid': ('AG C30:0 melísico', 'g', 'macro', 100),
    'fiber': ('Fibra', 'g', 'macro', 100),
    'soluble-fiber': ('Fibra soluble', 'g', 'macro', 100),
    'insoluble-fiber': ('Fibra insoluble', 'g', 'macro', 100),
    'sugars': ('Azúcares', 'g', 'macro', 100),
    'added-sugars': ('Azúcares añadidos', 'g', 'macro', 100),
    'sucrose': ('Sacarosa', 'g', 'macro', 100),
    'glucose': ('Glucosa', 'g', 'macro', 100),
    'fructose': ('Fructosa', 'g', 'macro', 100),
    'lactose': ('Lactosa', 'g', 'macro', 100),
    'maltose': ('Maltosa', 'g', 'macro', 100),
    'galactose': ('Galactosa', 'g', 'macro', 100),
    'starch': ('Almidón', 'g', 'macro', 100),
    'polyols': ('Polioles', 'g', 'macro', 100),
    'alcohol': ('Alcohol', 'g', 'macro', 100),
    'salt': ('Sal', 'g', 'micro', 100),
    'sodium': ('Sodio', 'mg', 'micro', 40000),
    'cholesterol': ('Colesterol', 'mg', 'micro', 3000),
    'potassium': ('Potasio', 'mg', 'micro', 10000),
    'calcium': ('Calcio', 'mg', 'micro', 3000),
    'phosphorus': ('Fósforo', 'mg', 'micro', 3000),
    'iron': ('Hierro', 'mg', 'micro', 100),
    'zinc': ('Zinc', 'mg', 'micro', 100),
    'magnesium': ('Magnesio', 'mg', 'micro', 1500),
    'manganese': ('Manganeso', 'mg', 'micro', 100),
    'copper': ('Cobre', 'mg', 'micro', 50),
    'chloride': ('Cloruro', 'mg', 'micro', 60000),
    'bicarbonate': ('Bicarbonato', 'mg', 'micro', 50000),
    'selenium': ('Selenio', 'µg', 'micro', 2000),
    'iodine': ('Yodo', 'µg', 'micro', 2000),
    'chromium': ('Cromo', 'µg', 'micro', 1000),
    'molybdenum': ('Molibdeno', 'µg', 'micro', 1000),
    'vitamin-a': ('Vitamina A', 'µg', 'micro', 10000),
    'vitamin-d': ('Vitamina D', 'µg', 'micro', 250),
    'vitamin-e': ('Vitamina E', 'mg', 'micro', 500),
    'vitamin-k': ('Vitamina K', 'µg', 'micro', 2000),
    'vitamin-c': ('Vitamina C', 'mg', 'micro', 2000),
    'vitamin-b1': ('Tiamina', 'mg', 'micro', 50),
    'vitamin-b2': ('Riboflavina', 'mg', 'micro', 50),
    'vitamin-pp': ('Niacina', 'mg', 'micro', 200),
    'vitamin-b6': ('Vitamina B6', 'mg', 'micro', 50),
    'vitamin-b9': ('Ácido fólico', 'µg', 'micro', 5000),
    'vitamin-b12': ('Vitamina B12', 'µg', 'micro', 100),
    'pantothenic-acid': ('Ácido pantoténico', 'mg', 'micro', 100),
    'biotin': ('Biotina', 'µg', 'micro', 1000),
    'choline': ('Colina', 'mg', 'micro', 1000),
    'caffeine': ('Cafeína', 'mg', 'micro', 5000),
    'taurine': ('Taurina', 'mg', 'micro', 5000),
}
# Lo que no es un nutriente: la energía va en kcalPor100g y el resto no se guarda.
NOT_NUTRIENTS = {'energy', 'energy-kcal', 'energy-kj', 'energy-from-fat', 'cocoa', 'acidity', 'fruits-vegetables-nuts',
                 'fruits-vegetables-legumes', 'nutrition-score-fr', 'carbon-footprint'}
CARB_PARTS = ['sugars', 'added-sugars', 'sucrose', 'glucose', 'fructose', 'lactose', 'maltose', 'galactose', 'starch', 'polyols']
FAT_PARTS = ['saturated-fat', 'monounsaturated-fat', 'polyunsaturated-fat', 'omega-3-fat', 'omega-6-fat', 'omega-9-fat',
             'trans-fat', 'oleic-acid', 'linoleic-acid', 'alpha-linolenic-acid', 'stearic-acid', 'gondoic-acid',
             'eicosapentaenoic-acid', 'docosahexaenoic-acid', 'melissic-acid']

# ---------------------------------------------------------------- Tipos de alimento
# Cada regla: (tipo si el producto se mide en g, tipo si se mide en ml, vegano/vegetariano, categorías, palabras del nombre).
# Se prueban en orden: primero todas las reglas contra las categorías de Open Food Facts; si ninguna coincide,
# todas contra el nombre (sin tildes ni mayúsculas). Lo que no entra en ninguna va a "Otros" u "Otros líquidos".
# vegano/vegetariano es lo que es el tipo: "vegano", "vegetariano" o "" (ninguno). Si los ingredientes o alérgenos de un
# producto dicen que tiene algo que el tipo no permite (gelatina en un yogur, leche en una galleta de arroz), ese producto
# va a un tipo aparte con el mismo nombre y "(no apto vegetarianos)" o "(no apto veganos)".
# Los nombres de tipo que ya existen (ARGENFOODS o el catálogo demo) se usan tal cual para que los productos queden juntos.
FALLBACK_TYPES = {'g': 'Otros', 'ml': 'Otros líquidos'}
# Categorías muy generales de Open Food Facts: solo se usan si ni una categoría más específica ni el nombre deciden el tipo.
GENERIC_TAGS = {'beverages', 'sweetened-beverages', 'unsweetened-beverages', 'snacks', 'salty-snacks', 'appetizers', 'seeds',
                'bars', 'desserts', 'sauces', 'condiments', 'oils', 'vegetable-oils', 'legumes', 'biscuits-and-crackers',
                'confectioneries', 'canned-plant-based-foods', 'meals', 'fishes', 'seafood', 'milks', 'breads', 'cheeses',
                'yogurts', 'chocolates', 'cereal-bars', 'breakfast-cereals', 'pastas', 'jams', 'dairy-desserts'}
NON_FOOD = r'detergente|jabon|shampoo|lavandina|desodorante|limpiador|suavizante|panal|test barcode'
NON_FOOD_TAGS = {'non-food-products', 'open-beauty-facts', 'pet-food', 'cat-food', 'dog-food'}
TYPE_RULES = [
    # Lácteos y huevos
    ('Dulce de leche', None, 'vegetariano', 'milk-jams dulce-de-leche', r'dulce de leche'),
    ('Queso crema', None, 'vegetariano', 'cream-cheeses cheese-spreads cheese-spreads-substitutes', r'queso crema|queso untable|casancrem|queso blanco'),
    ('Ricota', None, 'vegetariano', 'ricotta ricottas', r'ricota'),
    ('Queso', None, 'vegetariano', 'cheeses grated-cheese', r'\bqueso|cheddar|mozzarella|muzzarella|reggianito|parmesano|cremoso|provolone|tybo|gouda|pategras|\bsardo\b|port salut|danbo|camembert|provola|burrat|bocconcin|fontina|cremon'),
    ('Yogur', 'Yogur bebible', 'vegetariano', 'yogurts drinkable-yogurts', r'yogur|yoghurt|yogurt|\byog\b|danonino|actimel'),
    ('Leche chocolatada', 'Leche chocolatada fluida', 'vegetariano', 'chocolate-milks flavoured-milks', r'chocolatada|leche (sabor|con) chocolate|cindor'),
    ('Leche en polvo', None, 'vegetariano', 'milk-powders skimmed-milk-powder', r'leche en polvo|leite em po|\bnido\b'),
    ('Leche', 'Leche fluida', 'vegetariano', 'milks', r'^leche\b'),
    ('Crema de leche', 'Crema de leche fluida', 'vegetariano', 'creams', r'crema de leche'),
    ('Manteca', None, 'vegetariano', 'butters', r'^manteca\b(?! de (cacao|mani))'),
    ('Margarina', None, 'vegetariano', 'margarines', r'margarina'),
    ('Helado', None, '', 'ice-creams ice-cream-tubs ice-cream-bars-coated-with-chocolate frozen-desserts', r'helado'),
    ('Gelatina', None, '', 'mixes-for-jelly-desserts jellies', r'gelatina'),
    ('Postre', None, '', 'dairy-desserts flans puddings desserts', r'postre|flan\b'),
    ('Huevo de gallina', None, 'vegetariano', 'eggs chicken-eggs', r'^huevos?\b'),
    ('Mayonesa', None, 'vegetariano', 'mayonnaises sunflower-oil-mayonnaises', r'mayonesa|veganesa'),
    # Bebidas
    ('Bebida vegetal', 'Bebida vegetal', 'vegano', 'plant-based-milk-alternatives almond-based-drinks milk-substitutes soy-based-drinks oat-based-drinks unsweetened-plain-almond-based-drinks',
     r'bebida (vegetal|de almendras?|de soja|de avena|de arroz|de coco)|leche de (almendras?|coco|soja|avena|mani)|^ades\b'),
    ('Bebida alcohólica', 'Bebida alcohólica', '', 'alcoholic-beverages beers wines spirits', r'cerveza|\bvino\b|fernet|vodka|whisky|\bgin\b|aperitivo|sidra'),
    ('Bebida energizante', 'Bebida energizante', 'vegano', 'energy-drinks', r'energizante|speed|monster|red bull'),
    ('Bebida isotónica', 'Bebida isotónica', 'vegano', 'sports-drinks isotonic-drinks', r'powerade|gatorade|isotonica'),
    ('Jugo en polvo', None, 'vegano', 'jugos-en-polvo powdered-drink-mixes dehydrated-beverages', r'jugo en polvo|\btang\b|clight|arcor jugo'),
    ('Jugo', 'Jugo', 'vegano', 'fruit-juices juices nectars fruit-nectars orange-juices multifruit-juices lemon-juice-concentrates',
     r'^jugo|cepita|baggio|nectar'),
    ('Agua saborizada', 'Agua saborizada', 'vegano', 'flavoured-waters', r'agua saborizada|levite|aquarius|h2oh'),
    ('Agua', 'Agua', 'vegano', 'waters mineral-waters natural-mineral-waters spring-waters', r'^agua\b'),
    ('Gaseosa', 'Gaseosa', 'vegano', 'sodas colas diet-cola-soft-drink carbonated-drinks soft-drinks tonic-water',
     r'gaseosa|coca.?cola|pepsi|sprite|fanta|mirinda|seven up|7 ?up|schweppes|tonica|paso de los toros'),
    ('Capuchino', None, 'vegetariano', 'powdered-cappucino cappuccino', r'cap+uc+ino|capuchino'),
    ('Café', 'Café', 'vegano', 'coffees instant-coffees ground-coffees coffee-beans', r'^cafe\b|nescafe|dolca'),
    ('Yerba mate', None, 'vegano', 'yerba-mate yerba', r'yerba|tarangui|rosamonte|playadito|amanda|taragui'),
    ('Té e infusiones', 'Té e infusiones', 'vegano', 'teas herbal-teas herbal-tea-blends infusions', r'^te\b|infusion|manzanilla|tisana|mate cocido'),
    ('Cacao en polvo', None, 'vegetariano', 'instant-chocolate-powders cocoa-powders', r'nesquik|cacao en polvo|toddy|chocolatada en polvo'),
    ('Bebida', 'Bebida', '', 'beverages sweetened-beverages unsweetened-beverages', r'^bebida\b|^batido'),
    # Cereales, harinas y panificados
    ('Galletas de arroz', None, 'vegano', 'rice-cakes puffed-rice-cakes puffed-wholegrain-rice-cakes puffed-cereal-cakes galletas-de-arroz',
     r'galle(tas?|titas?) de arroz|tostaditas de arroz|rice cakes?'),
    ('Arroz', None, 'vegano', 'rices white-rices brown-rices long-grain-rices rices-for-risotto', r'^arroz\b'),
    ('Avena', None, 'vegano', 'oat rolled-oats oat-flakes', r'^avena|copos de avena'),
    ('Barra proteica', None, 'vegetariano', 'protein-bars', r'(barra|barrita|bar)\b.*prote|prote.*\b(barra|barrita|bar)\b'),
    ('Suplemento proteico', None, 'vegetariano', 'protein-powders dietary-supplements', r'whey|proteina en polvo|protein powder|suplemento|^proteina|^protein'),
    ('Barra de cereal', None, 'vegetariano', 'cereal-bars chocolate-cereal-bars fruits-cereal-bars nut-bars bars chocolate-biscuity-bars',
     r'barra|barrita|cereal bar'),
    ('Cereales de desayuno', None, 'vegetariano', 'breakfast-cereals corn-flakes mueslis granolas filled-cereals extruded-cereals cereal-flakes',
     r'granola|muesli|copos|cereal|corn flakes|zucaritas|krispis|fitness'),
    ('Polenta', None, 'vegano', 'corn-semolinas-for-polenta cornmeal polenta', r'polenta'),
    ('Premezcla', None, '', 'cake-mixes baking-mixes', r'premezcla|para preparar'),
    ('Harina', None, 'vegano', 'flours wheat-flours semolinas', r'^harina|semola'),
    ('Pastas frescas y rellenas', None, '', 'stuffed-pastas ravioli fresh-pastas gnocchi', r'ravioles|sorrentinos|cap+el+et+|agnolottis|canelones|lasa(gn|ñ)a|noquis|pastas? frescas?'),
    ('Fideos instantáneos', None, '', 'instant-noodles instant-noodle-soups', r'instantane|maruchan|noodles|ramen'),
    ('Fideos', None, 'vegetariano', 'pastas egg-noodles spaghetti italian-pasta durum-wheat-pasta rice-pasta fettuccine penne-rigate fideos fideos-de-trigo-duro fusilli-de-trigo-duro dry-pastas',
     r'fideos|spaghetti|tallarin|mostachol|tirabuzon|coditos|cintitas|monitos|penne|fusil+i|letritas|dedalitos|municiones|^pastas?\b(?! de )'),
    ('Pan rallado', None, '', 'bread-crumbs', r'pan rallado|rebozador'),
    ('Tortillas y wraps', None, '', 'wheat-flatbreads flatbreads tortillas', r'rapiditas|tortillas? de (trigo|maiz)|\bwraps?\b|fajitas'),
    ('Pizza y prepizza', None, '', 'pizzas pizza-bases', r'pizza'),
    ('Tapas para empanadas y tartas', None, '', 'pastry-dough pie-dough', r'^tapas?\b|masa para'),
    ('Tostadas', None, '', 'toasts rusks crispbreads extruded-crispbreads', r'tostadas|tostaditas'),
    ('Alfajor', None, '', 'alfajores', r'alfajor'),
    ('Budín y magdalenas', None, '', 'pound-cake madeleines cakes panettone muffins', r'budin|magdalenas|bizcochuelo|pan dulce|panettone|muffin'),
    ('Bizcochos', None, '', 'bizcochos', r'bizcoch|9 de oro|don satur'),
    ('Galletitas', None, '', 'biscuits crackers cookies wafers biscuits-and-crackers appetizers crackers-appetizers galletitas galletas-maria pepas',
     r'galle(tas?|titas?)|cookies|crackers|obleas|pepas|vainillas|criollitas|merengadas|surtido|toque'),
    ('Pan', None, '', 'breads sliced-breads wholemeal-breads wheat-breads multigrain-sliced-breads wholemeal-sliced-breads',
     r'^pan\b|pan de molde|pan lactal|grisines|chipa'),
    # Dulces y golosinas
    ('Alfajor', None, '', '', r'alfajor'),
    ('Chocolate', None, 'vegetariano', 'chocolates candy-chocolate-bars bonbons milk-chocolates dark-chocolates white-chocolates milk-chocolate-bars milk-chocolate-bar flavoured-milk-chocolates flavoured-white-chocolates flavoured-dark-chocolates chocolate-covered-peanuts',
     r'chocolate|bombon|cofler|milka|cadbury|tableta|blancrem|aguila|cubanito|kit ?kat|nutella|bon o bon|tivis|chocolat\b'),
    ('Caramelos y golosinas', None, '', 'confectioneries candies gummi-candies caramels hard-candies soft-caramel-candy chewing-gum lollipops creamy-peanut-turron halva turron',
     r'caramelo|gomitas|chicle|mogul|pastillas|chupetin|turron|mentitas|\bmints?\b|confites|ositos'),
    ('Mermelada', None, 'vegano', 'jams marmalades fruit-jams', r'mermelada|jalea'),
    ('Dulce de batata', None, 'vegano', 'sweet-potato-pastes', r'dulce de batata'),
    ('Dulce de membrillo', None, 'vegano', 'quince-pastes', r'dulce de membrillo|membrillo'),
    ('Miel', None, 'vegetariano', 'honeys', r'^miel\b'),
    ('Edulcorante', 'Edulcorante líquido', 'vegano', 'tabletop-sweeteners artificial-sugar-substitutes sweeteners', r'edulcorante|stevia|sucralosa|hileret|chuker|equalsweet'),
    ('Azúcar', None, 'vegano', 'sugars', r'^azucar'),
    # Snacks, frutos secos y semillas
    ('Mantequilla de maní', None, 'vegano', 'peanut-butters pure-peanut-butters', r'(mantequilla|pasta|manteca|crema) de mani'),
    ('Maní', None, 'vegano', 'peanuts unshelled-peanuts roasted-peanuts', r'^mani\b'),
    ('Snacks', None, 'vegetariano', 'salty-snacks potato-crisps crisps puffed-salty-snacks corn-chips stacked-extruded-potato-crisps popcorn snacks',
     r'^papas\b|papitas|papas fritas|chips|nachos|palitos|chizitos|conitos|takis|pringles|lay\'?s|doritos|tostitos|pochoclo|saladix|twistos|rueditas|snack|bocadito'),
    ('Frutos secos', None, 'vegano', 'nuts almonds walnuts cashew-nuts mixed-nuts', r'almendras?\b|nueces|castanas|frutos secos|^mix\b|trail mix|\bnuts\b'),
    ('Frutas desecadas', None, 'vegano', 'dried-fruits raisins', r'pasas de uva|frutas desecadas|deshidratad'),
    ('Frutos rojos', None, 'vegano', 'frozen-fruits berries frozen-berries', r'^(arandanos?|frutillas?|frambuesas?|frutos (rojos|del bosque)|mix (de )?frutos rojos|mix \d+ berries|blueberries|cerezas|moras)\b'),
    ('Puré de frutas', None, 'vegano', 'fruit-purees compotes applesauces', r'pure de (manzanas?|frutas|durazno)|pulpa de'),
    ('Salvado', None, 'vegano', 'brans wheat-brans oat-brans', r'salvado'),
    ('Hongos', None, 'vegano', 'mushrooms canned-mushrooms', r'champi|hongos?\b|boletus'),
    ('Quinua', None, 'vegano', 'quinoa quinoas', r'quinoa|quinua'),
    ('Semillas', None, 'vegano', 'seeds chia flax-seeds sunflower-seeds roasted-shelled-sunflower-seeds', r'semillas|\bchia\b|\blino\b'),
    # Legumbres, verduras y frutas envasadas
    ('Lenteja', None, 'vegano', 'lentils canned-lentils', r'lentejas?'),
    ('Garbanzo', None, 'vegano', 'chickpeas canned-chickpeas', r'garbanzos?'),
    ('Arveja', None, 'vegano', 'peas canned-peas', r'arvejas?'),
    ('Poroto', None, 'vegano', 'common-beans red-beans white-beans black-beans canned-common-beans', r'porotos?'),
    ('Soja', None, 'vegano', 'soy-beans soybeans', r'^soja\b|porotos de soja'),
    ('Hummus', None, 'vegano', 'hummus', r'hummus'),
    ('Choclo', None, 'vegano', 'canned-sweet-corn sweet-corn', r'choclo'),
    ('Tomate envasado', None, 'vegano', 'tomato-purees canned-tomatoes tomato-pastes peeled-tomatoes', r'pure de tomate|tomates? (perita|triturad|pelad|en lata)'),
    ('Salsa de tomate', None, 'vegano', 'tomato-sauces pasta-sauces', r'salsa (de tomate|pomarola|filetto|napolitana|lista)|pomarola|filetto'),
    ('Legumbres en conserva', None, 'vegano', 'canned-legumes legumes', r'legumbres'),
    ('Verduras en conserva', None, 'vegano', 'canned-vegetables canned-plant-based-foods', r'en conserva'),
    ('Verduras congeladas', None, 'vegano', 'frozen-vegetables', r'espinaca|brocoli|vegetales congelados|verduras congeladas'),
    ('Papas congeladas', None, 'vegano', 'frozen-fried-potatoes french-fries', r'papas.*(congelad|baston|noisette|carita)'),
    ('Puré de papas', None, 'vegetariano', 'instant-mashed-potatoes', r'pure de papas?|pure instantaneo'),
    ('Frutas en almíbar', None, 'vegano', 'peaches-in-syrup fruits-in-syrup canned-fruits', r'almibar|duraznos'),
    ('Aceituna verde', None, 'vegano', 'whole-green-olives green-olives', r'aceitunas? verdes?'),
    ('Aceituna negra', None, 'vegano', 'whole-black-olives black-olives', r'aceitunas? negras?'),
    ('Aceitunas', None, 'vegano', 'olives table-olives', r'aceitunas?'),
    # Aceites, salsas y condimentos
    ('Aceite de oliva en g', 'Aceite de oliva', 'vegano', 'olive-oils olive-oils-from-argentina extra-virgin-olive-oils virgin-olive-oils', r'aceite de oliva'),
    ('Aceite de girasol', 'Aceite de girasol en ml', 'vegano', 'sunflower-oils', r'aceite de girasol'),
    ('Aceite de coco', None, 'vegano', 'coconut-oils', r'aceite de coco'),
    ('Aceite mezcla', 'Aceite mezcla en ml', 'vegano', 'vegetable-oils oils', r'^aceite'),
    ('Vinagre', 'Vinagre', 'vegano', 'vinegars', r'vinagre|aceto'),
    ('Salsas y aderezos', 'Salsas y aderezos líquidos', '', 'sauces condiments mustards ketchup dressings salad-dressings',
     r'salsa|aderezo|mostaza|ketchup|chimi?churri|barbacoa'),
    ('Sopa', None, '', 'dehydrated-soups soups', r'sopa|caldo'),
    ('Levadura', None, 'vegano', 'yeast yeasts', r'levadura'),
    ('Sal', None, 'vegano', 'salts table-salts', r'^sal\b'),
    ('Especias', None, 'vegano', 'spices herbs', r'pimienta|oregano|especias|condimento para'),
    # Carnes, pescados y sus reemplazos
    ('Tofu', None, 'vegano', 'tofu', r'\btofu\b'),
    ('Seitán', None, 'vegano', 'seitan', r'seitan'),
    ('Medallones vegetales', None, 'vegetariano', 'meat-analogues vegan-patties vegetarian-patties veggie-burgers',
     r'medallon|veggie|not burger|vegetal|de soja|de lentejas|de garbanzos|de espinaca|de calabaza'),
    ('Atún', None, '', 'tunas tunas-in-brine tunas-in-oil tuna-chunks canned-tunas', r'atun'),
    ('Caballa', None, '', 'mackerels canned-mackerels', r'caballa'),
    ('Sardinas', None, '', 'sardines canned-sardines', r'sardinas?'),
    ('Merluza', None, '', 'hakes', r'merluza'),
    ('Salmón', None, '', 'salmons', r'salmon'),
    ('Pescado', None, '', 'fishes frozen-fishes seafood fish-products surimi', r'pescado|kani|surimi|mariscos|calamar|mejillon|langostino|shrimp|squid|jurel'),
    ('Jamón cocido', None, '', 'white-hams cooked-hams', r'jamon cocido'),
    ('Jamón crudo', None, '', 'raw-hams cured-hams', r'jamon crudo'),
    ('Jamón cocido', None, '', 'hams', r'jamon'),
    ('Salchicha tipo Viena', None, '', 'sausages frankfurters', r'salchicha|vienisima|paty viena'),
    ('Mortadela', None, '', 'mortadella', r'mortadela'),
    ('Salame', None, '', 'salami', r'salame|salamin'),
    ('Paté', None, '', 'liver-pates pates', r'pate\b|picadillo'),
    ('Fiambres', None, '', 'cold-cuts deli-meats meat-preparations', r'bondiola|lomito|lomo (ahumado|horneado|cocido|feteado|de cerdo)|fiambre|leberwurst|bacon|panceta|paleta cocida|pechuga de pavo'),
    ('Milanesas', None, '', 'breaded-meats milanesas', r'milanesa|^mila\b'),
    ('Rebozados de pollo', None, '', 'breaded-chicken chicken-nuggets', r'nuggets|supremas? (de pollo )?(tipo )?rebozad|patitas|bocaditos de pollo|medallones? de pollo|formitas de pollo|chicken fingers'),
    ('Hamburguesas', None, '', 'hamburgers burgers beef-patties', r'hamburguesa|paty\b'),
    ('Chorizo y morcilla', None, '', 'chorizos blood-sausages fresh-sausages', r'chorizo|morcilla'),
    ('Pollo', None, '', 'chickens chicken-breasts chicken-meat poultry', r'pechuga|pollo|chicken'),
    ('Comidas preparadas', None, '', 'meals prepared-meals frozen-ready-made-meals', r'empanada|tarta\b|guiso|tortilla de papa|sandwich|mac (and|&) cheese'),
]

# Ingredientes y alérgenos que bajan el tipo: si un producto los tiene, el tipo deja de ser vegano (o vegetariano).
# Antes de buscarlos se sacan las frases que no son de origen animal y las advertencias de trazas.
NOT_ANIMAL = r'(manteca|mantequilla) de (cacao|mani|karite|almendras?)|leche de (coco|almendras?|soja|avena|arroz)|crema de (mani|cacao|arroz)|sin (leche|lactosa|huevo|tacc)|libre de \w+'
TRACES = r'(puede contener|contiene trazas|elaborado en|trazas de)[^.;]*'
NOT_VEGETARIAN = r'\b(carnes?|pollo|cerdo|vacuno|grasa (vacuna|bovina)|porcin\w*|pescado|atun|anchoa|sardina|merluza|salmon|camaron|langostino|calamar|marisco\w*|jamon|panceta|tocino|bondiola|grasa animal|sebo|gelatina|colageno|collagen|grenetina|carmin|cochinilla|e ?120|extracto de carne|caldo de (carne|gallina|pollo))\b'
NOT_VEGAN = r'\b(leche|lacte\w*|suero|lactosa|caseina|caseinato\w*|manteca|crema de leche|queso|huevo|huevos|yema|clara de huevo|ovoalbumina|albumina|miel|mantequilla|ghee|dulce de leche|lactosuero|whey)\b'
ALLERGENS_NOT_VEGETARIAN = {'en:fish', 'en:crustaceans', 'en:molluscs'}
ALLERGENS_NOT_VEGAN = {'en:milk', 'en:eggs'}
INGREDIENT_COLUMNS = ['ingredients_text_es', 'ingredients_text_en', 'ingredients_text_pt']


def norm(text):
    """Minúsculas sin tildes, para comparar nombres y categorías."""
    text = unicodedata.normalize('NFD', text.lower())
    return ''.join(c for c in text if unicodedata.category(c) != 'Mn').replace('ñ', 'n')


def cell(row, key):
    return (row.get(key) or '').strip()


def number(text):
    try:
        return float(text.replace(',', '.'))
    except (ValueError, AttributeError):
        return None


def read_rows(paths):
    """Una fila por código de barras. Si un producto aparece en varios archivos, se queda la fila más completa.
    Las filas cuyo código no es un código de barras (algunas exportaciones traen pegado el texto de la página web) se cuentan aparte."""
    csv.field_size_limit(sys.maxsize)
    rows, total, not_products = {}, 0, 0
    for path in paths:
        with open(path, encoding='utf-8', newline='') as f:
            first = f.readline()
            f.seek(0)
            reader = csv.DictReader(f, delimiter='\t' if '\t' in first else ',')
            for row in reader:
                total += 1
                code = cell(row, 'code')
                if not re.fullmatch(r'\d{4,14}', code):
                    not_products += 1
                    continue
                filled = sum(1 for v in row.values() if v and str(v).strip())
                if code not in rows or filled > rows[code][0]:
                    rows[code] = (filled, row)
    return {code: row for code, (_, row) in rows.items()}, total, not_products


# En la API, los valores "<nutriente>_100g" van en gramos (las vitaminas también), salvo estos.
API_UNITS = {'energy-kcal': 'kcal', 'energy-kj': 'kJ', 'alcohol': '% vol'}
API_TEXT_FIELDS = ['product_name', 'product_name_es', 'generic_name_es', 'brands', 'quantity', 'serving_size', 'ingredients_text_es']
API_TAG_FIELDS = ['categories_tags', 'labels_tags', 'allergens_tags']


def api_rows(path):
    """Respuestas de la API pasadas a la forma de una fila del CSV, solo para los productos que traen kcal."""
    rows = {}
    with open(path, encoding='utf-8') as f:
        for line in f:
            if not line.strip():
                continue
            entry = json.loads(line)
            product = entry.get('producto') or {}
            nutriments = product.get('nutriments') or {}
            if 'energy-kcal_100g' not in nutriments and 'energy-kj_100g' not in nutriments:
                continue
            quantity = str(product.get('quantity') or '').lower()
            label_set = 'packaging.as_sold.100ml' if re.search(r'\d\s*(ml|cc|cl|l|lt|litros?)\b', quantity) else 'packaging.as_sold.100g'
            row = {k: str(product.get(k) or '') for k in API_TEXT_FIELDS}
            row.update({k: ','.join(product.get(k) or []) for k in API_TAG_FIELDS})
            for key, value in nutriments.items():
                if not key.endswith('_100g') or key.endswith('_prepared_100g') or key == 'energy_100g':
                    continue
                nutrient = key[:-len('_100g')]
                prefix = f'{INPUT_SET}{label_set}.nutrients.{nutrient}'
                row[f'{prefix}.value'] = str(value)
                row[f'{prefix}.unit'] = API_UNITS.get(nutrient, 'g')
            row['_api'] = '1'
            rows[entry['code']] = row
    return rows


def load_portions():
    """Unidad y porción por tipo (reference-portions.json), con la fuente de cada valor."""
    return json.loads(PORTIONS.read_text(encoding='utf-8'))


def base_type(type_name):
    """El tipo sin "(no apto vegetarianos)" ni "(no apto veganos)": comparte unidad y porción con el original."""
    return re.sub(r' \(no apto (vegetarianos|veganos)\)$', '', type_name)


def existing_types():
    """Tipos que ya cargan el catálogo demo y ARGENFOODS: nombre -> (unidad, vegetariano, vegano, variedades, porción).
    El catálogo demo se carga primero, así que si los dos tienen un tipo con el mismo nombre queda el del demo."""
    types = {}
    units = {'GRAMO': 'g', 'MILILITRO': 'ml', 'UNIDAD': 'unidad'}
    demo = re.findall(r"nombre: '([^']+)',\s*unidadMedida: (\w+),([^{]*?)esVegetariano: (true|false),\s*esVegano: (true|false),\s*variedades: \[(.*?)\]",
                      DEMO_DATA.read_text(encoding='utf-8'), re.S)
    if len(demo) < 20:
        raise SystemExit(f'Solo se leyeron {len(demo)} tipos de {DEMO_DATA.name}: revisá la expresión de existing_types().')
    for name, unit, between, vegetarian, vegan, varieties in demo:
        portion = re.search(r'porcionReferencia: ([\d.]+)', between)
        types[name] = (units[unit], vegetarian == 'true', vegan == 'true', set(re.findall(r"variedad: '([^']+)'", varieties)),
                       float(portion.group(1)) if portion else 100)
    for t in json.loads(ARGENFOODS_JSON.read_text(encoding='utf-8'))['tiposAlimento']:
        if t['nombre'] in types and types[t['nombre']][0] != t['unidadMedida']:
            continue  # el seeder no carga este tipo de ARGENFOODS: queda el del demo
        known = types.get(t['nombre'], (None, None, None, set(), None))
        portion = known[4] if known[4] is not None else t['porcionReferencia']  # si el demo ya lo tenía, queda el del demo
        types[t['nombre']] = (t['unidadMedida'], t['esVegetariano'], t['esVegano'], known[3] | {v['variedad'] for v in t['variedades']}, portion)
    return types


def product_name(row):
    name = next((cell(row, k) for k in NAME_COLUMNS if cell(row, k) and not re.fullmatch(r'[\d\s]+', cell(row, k))), '')
    return re.sub(r'\s+', ' ', name)


def variety_name(row, name):
    brand = cell(row, 'brands').split(',')[0].strip()
    text = name if not brand or norm(brand) in norm(name) else f'{name} ({brand})'
    if len(text) > MAX_VARIETY_LENGTH:
        text = text[:MAX_VARIETY_LENGTH - 1].rsplit(' ', 1)[0] + '…'
    return text


def label_values(row):
    """Valores del envase pasados a 100 g o 100 ml. Devuelve (unidad, kcal, {nutriente OFF: (valor, unidad, modificador)}, de dónde salen)
    o (None, motivo) si no se pueden usar."""
    for label_set in LABEL_SETS:
        prefix = f'{INPUT_SET}{label_set}.nutrients.'
        if any(cell(row, f'{prefix}{e}.value') for e in ('energy-kcal', 'energy-kj')):
            break
    else:
        return None, 'El envase no trae las kcal (o nadie las cargó)'
    if label_set.endswith('serving'):
        quantity = number(cell(row, f'{INPUT_SET}{label_set}.per_quantity'))
        unit = cell(row, f'{INPUT_SET}{label_set}.per_unit')
        if not quantity or unit not in ('g', 'ml'):
            return None, 'Valores por porción sin el tamaño de la porción'
        if quantity < MIN_SERVING:
            return None, f'Porción de menos de {MIN_SERVING} g o ml (pasarla a 100 agranda el redondeo del envase)'
        stated = re.search(r'(\d+(?:[.,]\d+)?)\s*(g|gr|grs|gramos|ml|cc)\b', cell(row, 'serving_size').lower())
        if stated and abs(number(stated.group(1)) - quantity) > quantity * SERVING_SIZE_TOLERANCE:
            return None, 'La porción de la tabla no coincide con la que dice el envase'
        factor, origin = 100 / quantity, f'porción de {quantity:g} {unit}'
    else:
        unit = 'g' if label_set.endswith('100g') else 'ml'
        factor, origin = 1, f'cada 100 {unit}'
    kcal = number(cell(row, f'{prefix}energy-kcal.value'))
    if kcal is None:
        kcal = number(cell(row, f'{prefix}energy-kj.value')) / KJ_PER_KCAL
    values = {}
    for key in row:
        if key and key.startswith(prefix) and key.endswith('.value') and cell(row, key):
            nutrient = key[len(prefix):-len('.value')]
            value = number(cell(row, key))
            if nutrient not in ('energy-kcal', 'energy-kj') and value is not None:
                values[nutrient] = (value * factor, cell(row, f'{prefix}{nutrient}.unit'), cell(row, f'{prefix}{nutrient}.modifier'))
    return (unit, kcal * factor, values, origin), None


def check_product(kcal, values):
    """Motivo para dejar el producto afuera, o None si sus números son creíbles."""
    if kcal > MAX_KCAL:
        return f'Más de {MAX_KCAL} kcal cada 100 g'
    macros = {n: values[n][0] for n in ('proteins', 'fat', 'carbohydrates') if n in values and values[n][1] == 'g'}
    if any(v > 100 for v in macros.values()):
        return 'Proteínas, grasas o carbohidratos por encima de 100 g cada 100 g'
    if len(macros) == 3:
        if sum(macros.values()) > MAX_MACROS_SUM:
            return f'Proteínas + grasas + carbohidratos suman más de {MAX_MACROS_SUM} g cada 100 g'
        atwater = 4 * macros['proteins'] + 4 * macros['carbohydrates'] + 9 * macros['fat']
        if 'alcohol' not in values and abs(atwater - kcal) > max(ATWATER_MIN_GAP, ATWATER_TOLERANCE * max(atwater, kcal)):
            return 'Las kcal no coinciden con proteínas, grasas y carbohidratos (casi siempre, porción o unidad mal cargada)'
    return None


def label_macros(row):
    """(unidad, kcal de proteínas, carbohidratos y grasas del envase con los factores 4/4/9, de dónde salen) para un
    producto cuyo envase trae los tres pero no las kcal; None si no los trae o no son creíbles."""
    for label_set in LABEL_SETS:
        prefix = f'{INPUT_SET}{label_set}.nutrients.'
        macros = {n: number(cell(row, f'{prefix}{n}.value')) for n in ('proteins', 'carbohydrates', 'fat')}
        if all(v is not None for v in macros.values()) and all(cell(row, f'{prefix}{n}.unit') in ('g', '') for n in macros):
            break
    else:
        return None
    if label_set.endswith('serving'):
        quantity = number(cell(row, f'{INPUT_SET}{label_set}.per_quantity'))
        unit = cell(row, f'{INPUT_SET}{label_set}.per_unit')
        if not quantity or unit not in ('g', 'ml') or quantity < MIN_SERVING:
            return None
        factor = 100 / quantity
    else:
        unit, factor = ('g' if label_set.endswith('100g') else 'ml'), 1
    macros = {n: v * factor for n, v in macros.items()}
    if any(v > 100 for v in macros.values()) or sum(macros.values()) > MAX_MACROS_SUM:
        return None
    kcal = 4 * macros['proteins'] + 4 * macros['carbohydrates'] + 9 * macros['fat']
    return unit, kcal, (f'proteínas {macros["proteins"]:.1f} g, carbohidratos {macros["carbohydrates"]:.1f} g y grasas '
                        f'{macros["fat"]:.1f} g cada 100 {unit} del envase, con los factores 4/4/9')


def quantity_unit(row):
    """'g' o 'ml' según el contenido del envase ("500 ml", "1 kg"), o None si no lo dice."""
    text = cell(row, 'quantity').lower()
    if re.search(r'\d\s*(ml|cc|cm3|cl|l|lt|lts|litros?)\b', text):
        return 'ml'
    if re.search(r'\d\s*(g|gr|grs|kg|gramos)\b', text):
        return 'g'
    return None


def name_words(name, brand=''):
    """Palabras del nombre sin cantidades, sin la marca y sin palabras de relleno, en orden."""
    text = re.sub(r'\d+([.,]\d+)?\s*(g|gr|grs|kg|ml|cc|cm3|l|lt|lts|un|u|unid\w*|%)?\b', ' ', norm(name))
    brand_words = set(norm(brand).split())
    return [w for w in re.findall(r'[a-z]+', text) if w not in NAME_STOPWORDS and w not in brand_words and len(w) > 1]


def estimate_keys(p):
    """Clave de cada nivel de ESTIMATE_LEVELS para el producto p (None si el nivel no le corresponde)."""
    base = (p['type'], p['unit'], p['variants'])
    words = tuple(p['words'])
    generic = p['type'] in FALLBACK_TYPES.values()
    if base_type(p['type']) in NO_GROUP_ESTIMATE_TYPES:
        return {'product': base + (p['brand'], frozenset(words)) if p['brand'] else None,
                'brand': None, 'words2': None, 'words1': None, 'type': None}
    return {
        'product': base + (p['brand'], frozenset(words)) if p['brand'] else None,
        'brand': base + (p['brand'], words[:2]) if p['brand'] else None,
        'words2': base + (words[:2],) if len(words) >= 2 else None,
        'words1': base + (words[:1],) if words and not generic else None,
        # Solo si el nombre empieza con el tipo ("Alfajor ...", "Arroz ..."): un producto que cayó en el tipo por su
        # categoría o por una palabra del medio puede ser otra cosa (una creatina entre los suplementos de proteína,
        # unas milanesas de arroz entre el arroz).
        'type': base if not generic and words and words[0][:5] == norm(base_type(p['type'])).split()[0][:5] else None,
    }


def group_median(values):
    """Mediana de un grupo si sus kcal son parecidas (ver ESTIMATE_LEVELS); si no, None."""
    values = sorted(values)
    n = len(values)
    median = values[n // 2] if n % 2 else (values[n // 2 - 1] + values[n // 2]) / 2
    return median, values[(3 * n) // 4] - values[n // 4]


def estimate_kcal(p, index, leave_out=None):
    """(kcal, método, cuántos productos) con el primer nivel que sirve, o None. leave_out: kcal de p, que se saca de
    su grupo para medir el error de la estimación con los productos que sí tienen kcal."""
    keys = estimate_keys(p)
    for method, level, min_products, spread in ESTIMATE_LEVELS:
        if keys[level] is None:
            continue
        values = list(index[level].get(keys[level], ()))
        if leave_out is not None:
            values.remove(leave_out)
        if len(values) < min_products:
            continue
        median, iqr = group_median(values)
        limit = spread * median if level not in ('product', 'brand') else spread * median + 5
        if iqr <= max(limit, SPREAD_MIN_KCAL if level not in ('product', 'brand') else 0) and (
                level not in ('product', 'brand') or max(values) - min(values) <= limit):
            return median, method, len(values)
    return None


def median(values):
    values = sorted(values)
    n = len(values)
    return values[n // 2] if n % 2 else (values[n // 2 - 1] + values[n // 2]) / 2


def load_kcal_groups(products):
    """Grupos de kcal-groups.json listos para usar: [(grupo, regex, kcal, de dónde sale)], y el resumen de cada grupo
    para el informe. Los de fuente "envases" toman la mediana de los productos con kcal del envase que coinciden; cada
    uno se mide estimándolo con los demás del grupo (sin contarse) y comparándolo con su envase."""
    groups, summary, group_errors = [], [], []
    for g in json.loads(KCAL_GROUPS.read_text(encoding='utf-8'))['grupos']:
        pattern = re.compile(g['patron'])
        if 'kcal' in g:
            source = g['cita'] + (f' ({g["url"]})' if g.get('url') else '')
            groups.append((g, pattern, g['kcal'], source))
            summary.append({'grupo': g['grupo'], 'kcal': g['kcal'], 'fuente': g['cita'], 'usado': True})
            continue
        values = [p['kcal'] for p in products if p['unit'] == g['unidad'] and pattern.search(norm(f'{p["name"]} {p["brand_text"]}'))]
        errors = []
        for i, kcal in enumerate(values):
            rest = values[:i] + values[i + 1:]
            if rest:
                errors.append(abs(median(rest) - kcal) / max(kcal, 20))
        errors.sort()
        error = errors[len(errors) // 2] if errors else None
        within = sum(e <= 0.2 for e in errors) / len(errors) if errors else 0
        used = len(values) >= GROUP_MIN_PRODUCTS and error <= GROUP_MAX_MEDIAN_ERROR and within >= GROUP_MIN_WITHIN
        if used:
            group_errors.extend(e for e, kcal in zip(errors, values) if kcal >= 20)
        kcal = median(values) if values else None
        summary.append({'grupo': g['grupo'], 'kcal': kcal, 'envases': len(values), 'error': error, 'dentro20': within, 'usado': used,
                        'fuente': f'mediana de {len(values)} productos del grupo con kcal del envase'})
        if used:
            groups.append((g, pattern, kcal, f'grupo "{g["grupo"]}": mediana de {len(values)} productos con kcal del envase'))
    return groups, summary, group_errors


def match_group(groups, name, brand, unit):
    """Primer grupo cuyo patrón coincide con el nombre y la marca, en la unidad del producto (o en la del grupo si el
    envase no la dice)."""
    text = norm(f'{name} {brand}')
    for g, pattern, kcal, source in groups:
        if (unit is None or unit == g['unidad']) and pattern.search(text):
            return g, kcal, source
    return None


def loose_keys(p):
    """Claves de la estimación floja, de la más parecida a la más general."""
    text = norm(p['name'])
    subtype = next((name for name, pattern in LOOSE_SUBTYPES if re.search(pattern, text)), None)
    base = (p['type'], p['unit'])
    keys = []
    if subtype:
        keys += [('subtipo y variante', base + (subtype, p['variants'])), ('subtipo', base + (subtype,))]
    keys += [('variante', base + (p['variants'],)), ('tipo', base)]
    return keys


def loose_index(products):
    index = defaultdict(list)
    for p in products:
        for _, key in loose_keys(p):
            index[key].append(p['kcal'])
    return index


def loose_estimate(p, index, leave_out=None):
    """(kcal, cómo, cuántos) con la mediana del grupo floja más parecido, o None."""
    if p['type'] in FALLBACK_TYPES.values() or re.search(NO_LOOSE_ESTIMATE, norm(p['name'])):
        return None
    for how, key in loose_keys(p):
        values = list(index.get(key, ()))
        if leave_out is not None and leave_out in values:
            values.remove(leave_out)
        if len(values) >= LOOSE_MIN_PRODUCTS:
            return median(values), how, len(values)
    return None


def estimate_missing(products, missing, report):
    """Les pone kcal estimadas a los productos sin kcal (missing) a partir de los que sí las traen (products).
    Primero, con proteínas, carbohidratos y grasas del propio envase; si no, con un grupo de productos parecidos con
    kcal del envase (ESTIMATE_LEVELS). Mide el error comparando, en los productos con kcal, la estimación (sin
    contarse a sí mismos) con lo que dice su envase. Devuelve los productos estimados."""
    for p in products:
        p['brand'] = norm(p['brand_text'])
        p['words'] = name_words(p['name'], p['brand_text'])
        p['variants'] = frozenset(k for k, pattern in VARIANTS if re.search(pattern, norm(p['name'])))
    index = {level: defaultdict(list) for _, level, _, _ in ESTIMATE_LEVELS}
    for p in products:
        for level, key in estimate_keys(p).items():
            if key is not None and level in index:
                index[level][key].append(p['kcal'])

    errors = defaultdict(list)
    for p in products:
        result = estimate_kcal(p, index, leave_out=p['kcal'])
        if result and p['kcal'] >= 20:
            errors[result[1]].append(abs(result[0] - p['kcal']) / p['kcal'])
    report['estimate_errors'] = errors

    units = defaultdict(Counter)
    for p in products:
        units[p['type']][p['unit']] += 1
    groups, report['kcal_groups'], group_errors = load_kcal_groups(products)
    errors['Grupo de alimento específico (kcal-groups.json)'] = group_errors
    # El error de la estimación floja se mide aparte, con los productos con kcal que las otras no pueden estimar.
    loose_idx = loose_index(products)
    loose_errors = []
    for p in products:
        if p['kcal'] >= 20 and not estimate_kcal(p, index, leave_out=p['kcal']):
            result = loose_estimate(p, loose_idx, leave_out=p['kcal'])
            if result:
                loose_errors.append(abs(result[0] - p['kcal']) / p['kcal'])
    report['loose_errors'] = sorted(loose_errors)
    report['by_group'] = Counter()
    estimated = []
    for m in missing:
        row, name = m['row'], m['name']
        macros = label_macros(row)
        unit = macros[0] if macros else quantity_unit(row)
        type_name = None
        if unit:
            type_name = assign_type(row, name, unit)[1]
        else:
            # Sin unidad en el envase: la del tipo que le toca, según cómo se miden los productos de ese tipo.
            options = [(units[t][u], t, u) for t, u in ((assign_type(row, name, 'g')[1], 'g'), (assign_type(row, name, 'ml')[1], 'ml')) if t]
            if options and max(options)[0] > 0:
                _, type_name, unit = max(options)
        group = None
        if not macros:
            p_try = {'type': type_name, 'unit': unit, 'how': assign_type(row, name, unit)[2] if unit else None,
                     'words': name_words(name, m['brand_text']), 'brand': norm(m['brand_text']),
                     'variants': frozenset(k for k, pattern in VARIANTS if re.search(pattern, norm(name)))}
            if not type_name or not estimate_kcal(p_try, index):
                group = match_group(groups, name, m['brand_text'], quantity_unit(row))
        if group:
            g, group_kcal, group_source = group
            type_name, unit = g['tipo'], g['unidad']
        if not type_name:
            report['skipped']['Sin kcal: no se sabe si se mide en g o en ml'] += 1
            continue
        p = {'code': m['code'], 'name': name, 'brand_text': m['brand_text'], 'unit': unit, 'type': type_name,
             'how': assign_type(row, name, unit)[2],
             'words': name_words(name, m['brand_text']), 'brand': norm(m['brand_text']),
             'variants': frozenset(k for k, pattern in VARIANTS if re.search(pattern, norm(name)))}
        if macros:
            kcal, method, origin = macros[1], 'Proteínas, carbohidratos y grasas del envase (4/4/9)', macros[2]
        elif group:
            kcal, origin = group_kcal, group_source
            method = 'Grupo de alimento específico (kcal-groups.json)'
            report['by_group'][g['grupo']] += 1
        else:
            result = estimate_kcal(p, index)
            loose = None if result else loose_estimate(p, loose_idx)
            if not result and not loose:
                report['skipped']['Sin kcal: no tiene un tipo claro (quedaría en Otros)' if type_name in FALLBACK_TYPES.values()
                                  else 'Sin kcal: no hay al menos 3 productos del mismo tipo con kcal, o es un suplemento que casi no aporta energía'] += 1
                continue
            if result:
                kcal, method, count = result
                origin = f'{method.lower()}: {count} producto{"s" if count > 1 else ""} con kcal del envase'
            else:
                kcal, how, count = loose
                method = LOOSE_METHOD
                origin = (f'posiblemente imprecisa: mediana de {count} productos del mismo {how} con kcal del envase, '
                          'que tienen kcal muy distintas entre sí')
        if kcal > MAX_KCAL:
            report['skipped'][f'Sin kcal: la estimación pasa de {MAX_KCAL} kcal'] += 1
            continue
        report['estimated'][method] += 1
        rule, _, how = assign_type(row, name, unit)
        estimated.append({**p, 'kcal': round(kcal), 'nutrients': {}, 'estimate': origin, 'origin': 'el envase no trae las kcal',
                          'rule': rule, 'how': how, 'animal': animal_origin(row, name), 'quantity': cell(row, 'quantity'),
                          'variety': estimated_variety(variety_name(row, name), LOOSE_SUFFIX if method == LOOSE_METHOD else ESTIMATED_SUFFIX)})
    return estimated


def estimated_variety(variety, suffix=ESTIMATED_SUFFIX):
    if len(variety) + len(suffix) > MAX_VARIETY_LENGTH:
        variety = variety[:MAX_VARIETY_LENGTH - len(suffix) - 1].rsplit(' ', 1)[0] + '…'
    return variety + suffix


def convert_nutrients(values, unit, report, label):
    """Nutrientes en la unidad de la base. Los valores que no se pueden pasar con seguridad quedan afuera y se cuentan."""
    out = {}
    for key, (value, value_unit, modifier) in values.items():
        if key in NOT_NUTRIENTS:
            continue
        if key not in NUTRIENTS:
            report['skipped_nutrient'][f'{key} (no es uno de los nutrientes que se cargan)'] += 1
            continue
        name, target_unit, _, maximum = NUTRIENTS[key]
        if modifier == '<':
            report['skipped_nutrient'][f'{name}: el envase dice "menos de" un valor'] += 1
            continue
        if key == 'alcohol':
            if value_unit != '% vol' or unit != 'ml':
                report['skipped_nutrient']['Alcohol: no viene en % vol de un producto medido en ml'] += 1
                continue
            amount = value * ALCOHOL_G_PER_ML
        elif value_unit in UNIT_FACTORS:
            amount = value * UNIT_FACTORS[value_unit] / UNIT_FACTORS[target_unit]
        else:
            report['skipped_nutrient'][f'{name}: unidad "{value_unit or "sin unidad"}" que no se puede pasar a {target_unit}'] += 1
            continue
        if amount < 0 or amount > maximum:
            report['skipped_nutrient'][f'{name}: más de {maximum:g} {target_unit} cada 100 g (unidad mal cargada)'] += 1
            report['skipped_nutrient_examples'].append(f'{label}: {name} {value:g} {value_unit}')
            continue
        out[key] = amount
    for parent, parts in (('carbohydrates', CARB_PARTS), ('fat', FAT_PARTS)):
        if parent in out:
            for part in parts:
                if part in out and out[part] > out[parent] + SUBPART_TOLERANCE:
                    report['skipped_nutrient'][f'{NUTRIENTS[part][0]}: más que {NUTRIENTS[parent][0].lower()}'] += 1
                    del out[part]
    return {NUTRIENTS[k][0]: round(v, 3) for k, v in out.items()}


def categories(row):
    """Categorías de la más específica a la más general (Open Food Facts las lista al revés)."""
    tags = []
    for tag in cell(row, 'categories_tags').split(','):
        tag = re.sub(r'^[a-z]{2}:', '', norm(tag.strip())).replace(' ', '-')
        if tag:
            tags.append(tag)
    return tags[::-1]


def name_match(pattern, text):
    """Primera coincidencia de la regla en el nombre que no sea un sabor o un ingrediente ("sabor queso", "con chocolate")."""
    for m in re.finditer(pattern, text):
        if m.start() == 0 or not re.search(r'\b(sabor|con|de|y|rellen\w*|banad\w*|extra|gusto|al|a la)\s+$', text[:m.start()]):
            return m
    return None


def assign_type(row, name, unit):
    """(índice de la regla o None, nombre del tipo o None, cómo se eligió).
    Orden: el nombre, si empieza con la palabra de una regla ("Yerba mate ...", "Pan ..."); si no, una categoría
    específica (de la más específica a la más general); si no, la palabra del nombre que aparece primero (la más larga
    si empiezan igual); si no, una categoría general; si no, "Otros".
    El nombre del tipo es None cuando la regla no tiene tipo para esa unidad (por ejemplo, arroz medido en ml)."""
    tags, text = categories(row), norm(name)
    rule_tags = [set(rule[3].split()) for rule in TYPE_RULES]

    def by_tag(tag_filter):
        for tag in tags:
            if tag_filter(tag):
                for index, found in enumerate(rule_tags):
                    if tag in found:
                        return index
        return None

    matches = sorted((m.start(), -len(m.group()), i) for i, rule in enumerate(TYPE_RULES) if (m := name_match(rule[4], text)))
    if matches and matches[0][0] == 0:
        index, how = matches[0][2], 'nombre'
    else:
        index, how = by_tag(lambda t: t not in GENERIC_TAGS), 'categoría'
    if index is None:
        index, how = (matches[0][2], 'nombre') if matches else (by_tag(lambda t: t in GENERIC_TAGS), 'categoría')
    if index is None:
        return None, FALLBACK_TYPES[unit], 'sin regla'
    type_g, type_ml = TYPE_RULES[index][:2]
    return index, type_g if unit == 'g' else type_ml, how


def animal_origin(row, name):
    """'carne' si tiene algo no vegetariano, 'animal' si tiene algo no vegano, None si no se ve nada.
    Se mira el nombre ("sabor jamón", "con leche"), los ingredientes y los alérgenos declarados."""
    allergens = set(cell(row, 'allergens_tags').split(','))
    text = norm(' '.join([name] + [cell(row, k) for k in INGREDIENT_COLUMNS]))
    text = re.sub(TRACES, ' ', re.sub(NOT_ANIMAL, ' ', text))
    if allergens & ALLERGENS_NOT_VEGETARIAN or re.search(NOT_VEGETARIAN, text):
        return 'carne'
    if allergens & ALLERGENS_NOT_VEGAN or re.search(NOT_VEGAN, text):
        return 'animal'
    return None


def type_portion(portions, type_name, product_unit):
    """(unidad, porción) del tipo según reference-portions.json; si no está, la unidad de sus productos y 100."""
    entry = portions.get(base_type(type_name))
    if not entry:
        return product_unit, 100
    unit = entry['unidadMedida']
    if unit != product_unit and not (unit == 'unidad' and product_unit == 'g'):
        raise SystemExit(f'reference-portions.json mide "{type_name}" en {unit}, pero sus productos vienen en {product_unit}.')
    return unit, entry['porcionReferencia']


def build(rows):
    report = {'skipped': Counter(), 'skipped_nutrient': Counter(), 'skipped_nutrient_examples': [], 'duplicates': [],
              'moved': Counter(), 'kept': Counter(), 'used_nutrients': set(), 'from_api': 0, 'estimated': Counter()}
    existing = existing_types()
    products, missing = [], []
    for code, row in rows.items():
        name = product_name(row)
        parsed, reason = label_values(row)
        if not parsed and reason != NO_KCAL_REASON:
            report['skipped'][reason] += 1
            continue
        if not name:
            report['skipped']['Sin nombre en español ni en otro idioma con letras latinas'] += 1
            continue
        if re.search(NON_FOOD, norm(name)) or set(categories(row)) & NON_FOOD_TAGS:
            report['skipped']['No es un alimento'] += 1
            continue
        if not parsed:
            missing.append({'code': code, 'row': row, 'name': name,
                            'brand_text': cell(row, 'brands').split(',')[0].strip()})
            continue
        unit, kcal, values, origin = parsed
        reason = check_product(kcal, values)
        if reason:
            report['skipped'][reason] += 1
            continue
        if row.get('_api'):
            origin += ', de la API'
            report['from_api'] += 1
        nutrients = convert_nutrients(values, unit, report, f'{name} ({code})')
        rule, type_name, how = assign_type(row, name, unit)
        if type_name is None:
            report['skipped']['Alimento sólido medido en ml (dato mal cargado)'] += 1
            continue
        products.append({'code': code, 'name': name, 'variety': variety_name(row, name), 'unit': unit, 'kcal': round(kcal),
                         'brand_text': cell(row, 'brands').split(',')[0].strip(),
                         'nutrients': nutrients, 'origin': origin, 'rule': rule, 'type': type_name, 'how': how,
                         'animal': animal_origin(row, name), 'quantity': cell(row, 'quantity')})

    # Algunas reglas usan el mismo nombre de tipo para g y ml (Gaseosa, Jugo...). Un tipo tiene una sola unidad: la de la
    # mayoría de sus productos. Los otros (casi siempre bebidas cargadas cada 100 g) no se cargan, porque contar 100 g
    # como 100 ml cambiaría sus números.
    units = defaultdict(Counter)
    for p in products:
        units[p['type']][p['unit']] += 1
    kept = []
    for p in products:
        if units[p['type']].most_common(1)[0][0] != p['unit']:
            report['skipped'][f'Medido en {p["unit"]} en un tipo que se mide en {units[p["type"]].most_common(1)[0][0]}'] += 1
        else:
            kept.append(p)
    products = kept
    for p in estimate_missing(products, missing, report):
        if units[p['type']] and units[p['type']].most_common(1)[0][0] != p['unit']:
            report['skipped'][f'Sin kcal: medido en {p["unit"]} en un tipo que se mide en {units[p["type"]].most_common(1)[0][0]}'] += 1
        else:
            products.append(p)

    # Vegano y vegetariano: cada tipo tiene las marcas de su regla (o las que ya tenía, si existía). Un producto cuyos
    # ingredientes no encajan con esas marcas va a un tipo aparte que dice para quién no es apto.
    flags = {}
    for p in products:
        if p['type'] in existing:
            unit, vegetarian, vegan, _, _ = existing[p['type']]
            if unit != p['unit'] and not (unit == 'unidad' and p['unit'] == 'g'):
                raise SystemExit(f'El tipo "{p["type"]}" ya existe medido en {unit}; ponele otro nombre en TYPE_RULES para {p["unit"]}.')
        else:
            rule = TYPE_RULES[p['rule']][2] if p['rule'] is not None else ''
            vegan, vegetarian = rule == 'vegano', rule in ('vegano', 'vegetariano')
        if vegetarian and p['animal'] == 'carne':
            p['type'], vegetarian, vegan = f'{p["type"]} (no apto vegetarianos)', False, False
        elif vegan and p['animal']:
            p['type'], vegan = f'{p["type"]} (no apto veganos)', False
        flags[p['type']] = (vegetarian, vegan)
        report['moved' if '(no apto' in p['type'] else 'kept'][p['type']] += 1
    by_type = defaultdict(list)
    for p in products:
        by_type[p['type']].append(p)

    portions = load_portions()['tipos']
    out_types = []
    for type_name, items in sorted(by_type.items()):
        known = existing.get(type_name, (None, None, None, set(), None))[3]
        seen = {}
        varieties = []
        # Primero los que traen más nutrientes: si hay dos iguales, queda el más completo.
        for p in sorted(items, key=lambda p: (-len(p['nutrients']), p['code'])):
            variety = p['variety']
            values = (p['kcal'], p['nutrients'])
            if variety in seen or variety in known:
                if seen.get(variety) == values:
                    report['duplicates'].append(f'{type_name}: {variety} (mismos valores, se carga una vez)')
                    continue
                with_size = f'{variety}, {p["quantity"]}' if p['quantity'] else variety
                if not p['quantity'] or with_size in seen or len(with_size) > MAX_VARIETY_LENGTH:
                    report['duplicates'].append(f'{type_name}: {variety} (mismo nombre y marca con otros valores; queda el más completo)')
                    continue
                variety = with_size
            seen[variety] = values
            report['used_nutrients'].update(p['nutrients'])
            entry = {'variedad': variety, 'kcalPor100g': p['kcal'], 'nutrientes': p['nutrients'],
                     'openfoodfacts': {'codigo': p['code'], 'valores': p['origin'], 'tipoPor': p['how']}}
            if 'estimate' in p:
                entry['kcalEstimadas'] = p['estimate']
            varieties.append(entry)
        if not varieties:
            continue
        vegetarian, vegan = flags[type_name]
        unit, portion = type_portion(portions, type_name, items[0]['unit'])
        if type_name in existing:
            unit, portion = existing[type_name][0], existing[type_name][4]  # el seeder deja el tipo como ya estaba
        out_types.append({'nombre': type_name, 'unidadMedida': unit, 'porcionReferencia': portion,
                          'esVegetariano': vegetarian, 'esVegano': vegan,
                          'variedades': sorted(varieties, key=lambda v: norm(v['variedad']))})
    nutrients = [{'nombre': n, 'unidadMedida': u, 'tipo': k} for n, u, k, _ in NUTRIENTS.values() if n in report['used_nutrients']]
    return {'fuente': SOURCE, 'nutrientes': nutrients, 'tiposAlimento': out_types}, report, existing


def write_report(data, report, total_rows, not_products, distinct, existing, api_used):
    n_var = sum(len(t['variedades']) for t in data['tiposAlimento'])
    skipped = sum(report['skipped'].values())
    lines = ['# Open Food Facts: informe de la carga', '',
             f'Se leyeron {total_rows} filas: {distinct} productos distintos y {not_products} filas que no son productos '
             '(texto de la página web que vino pegado en algunos archivos). '
             f'Se cargan {n_var} productos en '
             f'{len(data["tiposAlimento"])} tipos de alimento, con {len(data["nutrientes"])} nutrientes.',
             'Este archivo lo arma `backend/scripts/import-openfoodfacts.py`; no se edita a mano.', '']
    if api_used:
        lines += [f'{api_used} productos que el CSV traía sin kcal se completaron con la API de Open Food Facts; '
                  f'{report["from_api"]} pasaron los controles y se cargan.', '']
    estimated = sum(report['estimated'].values())
    if estimated:
        errors = sorted(e for values in report['estimate_errors'].values() for e in values)
        n = len(errors)
        loaded = sum('kcalEstimadas' in v for t in data['tiposAlimento'] for v in t['variedades'])
        lines += [f'## Productos con kcal estimadas ({loaded})', '',
                  f'Se estimaron {estimated} y se cargan {loaded}; los otros {estimated - loaded} son repetidos (ver la tabla de abajo).', '',
                  'El envase no trae las kcal. Se cargan con "(kcal estimadas)" en el nombre, sin nutrientes, y en el JSON '
                  'cada uno dice de dónde sale su estimación (`kcalEstimadas`). Cuando la estimación es la mediana de un '
                  'grupo, es de productos con kcal del envase y de la misma variante (light, descremado, integral, etc.).', '',
                  '| Método | Productos |', '|---|---|']
        lines += [f'| {method} | {count} |' for method, count in report['estimated'].most_common()]
        lines += ['', f'Cuánto erra: a cada uno de los {n} productos con kcal del envase (de 20 kcal o más) que entran en algún '
                  'grupo se le estimaron las kcal como si no las tuviera, sin contarlo en su grupo, y se comparó con su envase. '
                  f'La mitad erra menos de {100 * errors[n // 2]:.0f} %; {100 * sum(e <= 0.1 for e in errors) / n:.0f} % erra 10 % o menos '
                  f'y {100 * sum(e <= 0.2 for e in errors) / n:.0f} % erra 20 % o menos. Varios de los errores grandes son envases mal '
                  'cargados en Open Food Facts (por ejemplo, un dulce de leche con 64 kcal cada 100 g, que es el valor de una porción).', '',
                  '| Método | Productos medidos | Error mediano | Erran 20 % o menos |', '|---|---|---|---|']
        loose = report.get('loose_errors', [])
        if loose:
            m = len(loose)
            lines[-3:-3] = [f'Las de la estimación floja ("{LOOSE_SUFFIX.strip(" ()")}" en el nombre) se miden aparte, con los {m} productos con '
                            f'kcal del envase que los otros métodos no pueden estimar: la mitad erra menos de {100 * loose[m // 2]:.0f} %, '
                            f'{100 * sum(e <= 0.2 for e in loose) / m:.0f} % erra 20 % o menos y uno de cada cuatro erra más de '
                            f'{100 * loose[(3 * m) // 4]:.0f} %.', '']
        for method, values in sorted(report['estimate_errors'].items(), key=lambda item: -len(item[1])):
            values = sorted(values)
            lines.append(f'| {method} | {len(values)} | {100 * values[len(values) // 2]:.0f} % | '
                         f'{100 * sum(e <= 0.2 for e in values) / len(values):.0f} % |')
        lines.append('')
        if report.get('kcal_groups'):
            lines += ['### Grupos de alimentos específicos', '',
                      'Para los que no se pudieron estimar con productos parecidos de su tipo, se lee el nombre y la marca y se '
                      'busca el alimento específico en `backend/scripts/kcal-groups.json` (alfajor, fideos secos, agua, vino...). '
                      'Un grupo con kcal de envases se usa solo si la mitad de sus productos erra '
                      f'{100 * GROUP_MAX_MEDIAN_ERROR:.0f} % o menos y al menos {100 * GROUP_MIN_WITHIN:.0f} % erra 20 % o menos, '
                      'estimando cada uno con los demás del grupo.', '',
                      '| Grupo | kcal cada 100 | De dónde sale | Error mediano | Erran 20 % o menos | Productos estimados |',
                      '|---|---|---|---|---|---|']
            for g in report['kcal_groups']:
                kcal = f'{g["kcal"]:g}' if g['kcal'] is not None else '-'
                error = f'{100 * g["error"]:.0f} %' if g.get('error') is not None else '-'
                within = f'{100 * g["dentro20"]:.0f} %' if 'dentro20' in g and g.get('envases') else '-'
                used = report['by_group'][g['grupo']] if g['usado'] else 'no se usa: erra mucho o tiene pocos envases'
                lines.append(f'| {g["grupo"]} | {kcal} | {g["fuente"]} | {error} | {within} | {used} |')
            lines.append('')
    lines += [f'## Productos que no se cargan ({skipped + len(report["duplicates"])})', '',
             '| Motivo | Productos |', '|---|---|']
    lines += [f'| {reason} | {count} |' for reason, count in report['skipped'].most_common()]
    lines += [f'| Repetidos dentro de un tipo | {len(report["duplicates"])} |']
    lines += ['', '## Tipos de alimento', '',
              '"Ya existía" quiere decir que el tipo viene de ARGENFOODS o del catálogo demo y los productos se suman ahí.',
              'Los tipos "(no apto vegetarianos)" o "(no apto veganos)" juntan los productos cuyos ingredientes no encajan '
              'con las marcas del tipo del mismo nombre (por ejemplo, yogures con gelatina o carmín).', '',
              'Unidad y porción salen de `backend/scripts/reference-portions.json`, que dice la fuente de cada una; '
              '"sin fuente" quiere decir que el tipo quedó en 100 g. En un tipo por unidad, la porción es lo que pesa una unidad.', '',
              '| Tipo | Unidad | Porción | Fuente | Productos | Vegetariano | Vegano | Ya existía |', '|---|---|---|---|---|---|---|---|']
    portions = load_portions()['tipos']
    for t in data['tiposAlimento']:
        entry = portions.get(base_type(t['nombre']))
        source = f'{entry["fuente"]}: {entry["detalle"]}' if entry else 'sin fuente'
        if t['nombre'] in existing:
            source = 'la del tipo que ya existía'
        lines.append(f'| {t["nombre"]} | {t["unidadMedida"]} | {t["porcionReferencia"]:g} | {source} | {len(t["variedades"])} | '
                     f'{"sí" if t["esVegetariano"] else "no"} | {"sí" if t["esVegano"] else "no"} | {"sí" if t["nombre"] in existing else ""} |')
    lines += ['', f'## Valores de nutrientes que no se cargan ({sum(report["skipped_nutrient"].values())})', '',
              'El producto se carga igual, sin ese nutriente.', '', '| Motivo | Valores |', '|---|---|']
    lines += [f'| {reason} | {count} |' for reason, count in report['skipped_nutrient'].most_common()]
    for title, items in (('Ejemplos de unidades mal cargadas', report['skipped_nutrient_examples'][:40]),
                         ('Repetidos dentro de un tipo', report['duplicates'])):
        if items:
            lines += ['', f'## {title} ({len(items)})', ''] + [f'- {i}' for i in items]
    OUT_REPORT.write_text('\n'.join(lines) + '\n', encoding='utf-8')


def expand_paths(patterns):
    """En Windows la consola no expande *.csv, así que se expande acá."""
    paths = []
    for pattern in patterns:
        matches = sorted(glob.glob(pattern))
        if not matches:
            sys.exit(f'No hay archivos que coincidan con {pattern}')
        paths += [Path(m) for m in matches]
    return paths


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('csv', nargs='+', help='exportaciones de Open Food Facts (CSV); acepta comodines como *.csv')
    parser.add_argument('--api', type=Path, help='respuestas de la API que guardó fetch-openfoodfacts.py')
    args = parser.parse_args()
    args.csv = expand_paths(args.csv)
    rows, total, not_products = read_rows(args.csv)
    api_used = 0
    if args.api:
        for code, api_row in api_rows(args.api).items():
            if code in rows and label_values(rows[code])[0] is None:
                rows[code] = {**rows[code], **api_row}
                api_used += 1
    data, report, existing = build(rows)
    OUT_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    write_report(data, report, total, not_products, len(rows), existing, api_used)
    not_loaded = sum(report['skipped'].values()) + len(report['duplicates'])
    n_loaded = sum(len(t['variedades']) for t in data['tiposAlimento'])
    if n_loaded + not_loaded != len(rows):
        raise SystemExit(f'Las cuentas no cierran: {n_loaded} cargados + {not_loaded} afuera != {len(rows)} productos.')
    print(f'{len(rows)} productos distintos; se cargan {n_loaded} en {len(data["tiposAlimento"])} tipos, '
          f'con {len(data["nutrientes"])} nutrientes -> {OUT_JSON}')


if __name__ == '__main__':
    main()
