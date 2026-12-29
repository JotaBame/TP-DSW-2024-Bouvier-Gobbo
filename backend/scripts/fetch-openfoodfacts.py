"""Consulta la API de Open Food Facts por los productos de los CSV que no traen kcal y guarda las respuestas.

Open Food Facts permite 15 consultas de productos por minuto desde una misma IP (más rápido puede bloquear la IP),
así que el script espera 4,1 segundos entre una y otra: unos 9.000 productos llevan alrededor de 10 horas.
Se puede cortar con Ctrl+C y volver a correr: los productos que ya están en el archivo de salida no se vuelven a pedir
(salvo los que dieron error).
Primero pide los que tienen nombre, que son los que más probablemente sean alimentos.

Uso (necesita Python 3.10+, sin paquetes extra):
    python backend/scripts/fetch-openfoodfacts.py <archivo.csv> [<archivo.csv> ...] [--salida openfoodfacts-api.jsonl] [--limite 100]

Después se cargan con:
    python backend/scripts/import-openfoodfacts.py <archivos.csv> --api openfoodfacts-api.jsonl
"""
import argparse
import glob
import importlib.util
import json
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

API_URL = 'https://world.openfoodfacts.org/api/v2/product/{code}.json?fields={fields}'
FIELDS = ['code', 'product_name', 'product_name_es', 'generic_name_es', 'brands', 'quantity', 'serving_size',
          'categories_tags', 'labels_tags', 'allergens_tags', 'ingredients_text_es', 'nutrition_data_per', 'nutriments']
# Open Food Facts pide que cada programa se identifique con un User-Agent propio.
USER_AGENT = 'BizzFitness - TP DSW UTN - script de carga de alimentos - 1.0'
SECONDS_BETWEEN_REQUESTS = 4.1   # 15 por minuto, con margen
WAIT_WHEN_LIMITED = 120          # si la API contesta 429 o 503, espera esto y reintenta
MAX_RETRIES = 3


def load_importer():
    """El script de importación tiene guiones en el nombre, así que se carga por ruta."""
    path = Path(__file__).with_name('import-openfoodfacts.py')
    spec = importlib.util.spec_from_file_location('import_openfoodfacts', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def codes_without_kcal(importer, csv_paths):
    """Códigos de los productos que el CSV no trae con kcal del envase: primero los que tienen nombre."""
    rows, _, _ = importer.read_rows(csv_paths)
    named, unnamed = [], []
    for code, row in rows.items():
        parsed, reason = importer.label_values(row)
        if parsed or not reason.startswith('El envase no trae'):
            continue
        (named if importer.product_name(row) else unnamed).append(code)
    return named + unnamed


def already_fetched(output):
    if not output.exists():
        return set()
    with open(output, encoding='utf-8') as f:
        # Las consultas que dieron error se vuelven a pedir en la próxima corrida.
        return {e['code'] for e in map(json.loads, filter(str.strip, f)) if not e['estado'].startswith('error')}


def fetch(code):
    """(estado, producto o None). Estado: 'encontrado', 'no existe' o 'error: ...'."""
    url = API_URL.format(code=code, fields=','.join(FIELDS))
    request = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                data = json.load(response)
            if data.get('status') == 1 and data.get('product'):
                return 'encontrado', data['product']
            return 'no existe', None
        except urllib.error.HTTPError as error:
            if error.code == 404:
                return 'no existe', None
            if error.code in (429, 503) and attempt < MAX_RETRIES:
                print(f'  La API pidió esperar (HTTP {error.code}); sigo en {WAIT_WHEN_LIMITED} s.')
                time.sleep(WAIT_WHEN_LIMITED)
                continue
            return f'error: HTTP {error.code}', None
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
            if attempt < MAX_RETRIES:
                time.sleep(SECONDS_BETWEEN_REQUESTS * 2)
                continue
            return f'error: {error}', None
    return 'error: sin respuesta', None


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
    parser.add_argument('--salida', type=Path, default=Path('openfoodfacts-api.jsonl'), help='archivo donde se guardan las respuestas')
    parser.add_argument('--limite', type=int, default=None, help='cuántos productos pedir en esta corrida (para probar)')
    args = parser.parse_args()
    args.csv = expand_paths(args.csv)

    importer = load_importer()
    done = already_fetched(args.salida)
    pending = [code for code in codes_without_kcal(importer, args.csv) if code not in done]
    if args.limite is not None:
        pending = pending[:args.limite]
    hours = len(pending) * SECONDS_BETWEEN_REQUESTS / 3600
    print(f'{len(done)} productos ya consultados; faltan {len(pending)} (unas {hours:.1f} horas). Ctrl+C para cortar y seguir otro día.')

    found = 0
    with open(args.salida, 'a', encoding='utf-8') as out:
        for index, code in enumerate(pending, 1):
            status, product = fetch(code)
            nutriments = (product or {}).get('nutriments') or {}
            has_kcal = any(k in nutriments for k in ('energy-kcal_100g', 'energy_100g', 'energy-kj_100g'))
            found += has_kcal
            out.write(json.dumps({'code': code, 'estado': status, 'consultado': datetime.now(timezone.utc).isoformat(timespec='seconds'),
                                  'producto': product}, ensure_ascii=False) + '\n')
            out.flush()
            if index % 50 == 0 or index == len(pending):
                print(f'{index}/{len(pending)} consultados; {found} traen kcal.')
            time.sleep(SECONDS_BETWEEN_REQUESTS)
    print(f'Listo: {found} de {len(pending)} traen kcal. Respuestas en {args.salida}.')


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print('\nCortado. Lo que se consultó quedó guardado; al volver a correrlo sigue desde ahí.')
