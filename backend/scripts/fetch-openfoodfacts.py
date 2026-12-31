"""Consulta la API de Open Food Facts por los productos de los CSV que no traen kcal y guarda las respuestas.

Pide los productos de a tandas (BATCH_SIZE códigos por consulta, con /api/v2/search?code=...), porque Open Food Facts
permite solo 10 búsquedas por minuto desde una misma IP y pasarse puede hacer que bloqueen la IP. El script espera
SECONDS_BETWEEN_REQUESTS entre una consulta y otra y se frena si la API contesta que se pasó del límite.

Open Food Facts pide no usar la API para más de unos cientos de productos, así que por defecto hace una prueba con
200 productos que tienen nombre (menos de un minuto) y dice cuántos traen kcal. Solo con --todos sigue con el resto
(unos 9.000 productos, alrededor de 20 minutos).
Se puede cortar con Ctrl+C y volver a correr: los productos que ya están en el archivo de salida no se vuelven a pedir
(salvo los que dieron error o no vinieron en la respuesta).

Uso (Python 3.10 o más nuevo, sin paquetes extra; funciona igual en PowerShell, cmd o Linux):
    python backend/scripts/fetch-openfoodfacts.py "carpeta/*.csv"            (prueba con 200)
    python backend/scripts/fetch-openfoodfacts.py "carpeta/*.csv" --todos    (todos)
    Opcional: --salida openfoodfacts-api.jsonl (dónde guardar las respuestas)

Después se cargan con:
    python backend/scripts/import-openfoodfacts.py "carpeta/*.csv" --api openfoodfacts-api.jsonl
"""
import argparse
import glob
import importlib.util
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

SEARCH_URL = 'https://world.openfoodfacts.org/api/v2/search'
FIELDS = ['code', 'product_name', 'product_name_es', 'generic_name_es', 'brands', 'quantity', 'serving_size',
          'categories_tags', 'labels_tags', 'allergens_tags', 'ingredients_text_es', 'nutrition_data_per', 'nutriments']
# Open Food Facts pide que cada programa se identifique con un User-Agent propio.
USER_AGENT = 'BizzFitness - TP DSW UTN - script de carga de alimentos - 1.0'
BATCH_SIZE = 50                  # códigos por consulta; la documentación no da un máximo
RETRY_BATCH_SIZE = 10            # los que no vinieron se vuelven a pedir de a menos
SECONDS_BETWEEN_REQUESTS = 6.5   # Open Food Facts permite 10 búsquedas por minuto
TRIAL_SIZE = 200
MAX_RETRIES = 3


class RateLimited(Exception):
    """La API dijo que nos pasamos del límite: hay que frenar, no reintentar."""


def load_importer():
    """El script de importación tiene guiones en el nombre, así que se carga por ruta."""
    path = Path(__file__).with_name('import-openfoodfacts.py')
    spec = importlib.util.spec_from_file_location('import_openfoodfacts', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def codes_without_kcal(importer, csv_paths):
    """Códigos de los productos que el CSV no trae con kcal del envase: (con nombre, sin nombre)."""
    rows, _, _ = importer.read_rows(csv_paths)
    named, unnamed = [], []
    for code, row in rows.items():
        parsed, reason = importer.label_values(row)
        if parsed or not reason.startswith('El envase no trae'):
            continue
        (named if importer.product_name(row) else unnamed).append(code)
    return named, unnamed


def already_fetched(output):
    if not output.exists():
        return set()
    with open(output, encoding='utf-8') as f:
        # Las consultas que dieron error se vuelven a pedir en la próxima corrida.
        return {e['code'] for e in map(json.loads, filter(str.strip, f)) if not e['estado'].startswith('error')}


def fetch_batch(codes):
    """{código: producto} de los que vinieron en la respuesta. Levanta RateLimited si la API pide frenar."""
    query = urllib.parse.urlencode({'code': ','.join(codes), 'fields': ','.join(FIELDS), 'page_size': len(codes)})
    request = urllib.request.Request(f'{SEARCH_URL}?{query}', headers={'User-Agent': USER_AGENT})
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                data = json.load(response)
            break
        except urllib.error.HTTPError as error:
            if error.code in (403, 429, 503):
                raise RateLimited(f'La API contestó HTTP {error.code} (límite de consultas o acceso bloqueado).') from error
            if attempt == MAX_RETRIES:
                raise
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
            if attempt == MAX_RETRIES:
                raise
        time.sleep(SECONDS_BETWEEN_REQUESTS * 2)
    found = {}
    for product in data.get('products') or []:
        code = str(product.get('code') or '')
        for asked in codes:
            # La API puede devolver el código sin los ceros de adelante.
            if code == asked or code.lstrip('0') == asked.lstrip('0'):
                found[asked] = product
    return found


def has_kcal(product):
    nutriments = (product or {}).get('nutriments') or {}
    return 'energy-kcal_100g' in nutriments or 'energy-kj_100g' in nutriments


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
    parser.add_argument('--todos', action='store_true', help=f'pedir todos los productos, no solo la prueba de {TRIAL_SIZE}')
    args = parser.parse_args()

    importer = load_importer()
    done = already_fetched(args.salida)
    named, unnamed = codes_without_kcal(importer, expand_paths(args.csv))
    pending = [code for code in named + unnamed if code not in done]
    if not args.todos:
        pending = [code for code in named if code not in done][:TRIAL_SIZE]
    batches = [pending[i:i + BATCH_SIZE] for i in range(0, len(pending), BATCH_SIZE)]
    minutes = len(batches) * SECONDS_BETWEEN_REQUESTS / 60
    print(f'{len(done)} productos ya consultados; ahora se piden {len(pending)} en {len(batches)} consultas (unos {minutes:.0f} minutos).')

    asked = with_kcal = 0
    with open(args.salida, 'a', encoding='utf-8') as out:
        def save(code, status, product):
            out.write(json.dumps({'code': code, 'estado': status, 'consultado': datetime.now(timezone.utc).isoformat(timespec='seconds'),
                                  'producto': product}, ensure_ascii=False) + '\n')
            out.flush()

        try:
            for index, batch in enumerate(batches, 1):
                found = fetch_batch(batch)
                time.sleep(SECONDS_BETWEEN_REQUESTS)
                missing = [code for code in batch if code not in found]
                for retry in [missing[i:i + RETRY_BATCH_SIZE] for i in range(0, len(missing), RETRY_BATCH_SIZE)]:
                    found.update(fetch_batch(retry))
                    time.sleep(SECONDS_BETWEEN_REQUESTS)
                for code in batch:
                    product = found.get(code)
                    save(code, 'encontrado' if product else 'error: no vino en la respuesta', product)
                    asked += 1
                    with_kcal += has_kcal(product)
                print(f'{index}/{len(batches)} consultas: {asked} productos, {with_kcal} traen kcal.')
        except RateLimited as error:
            sys.exit(f'{error}\nMe freno para no hacer que bloqueen tu IP. Lo pedido quedó guardado; probá de nuevo en un rato.')
    print(f'Listo: {with_kcal} de {asked} productos traen kcal que el CSV no tenía. Respuestas en {args.salida}.')
    if not args.todos:
        print('Era la prueba. Para pedir el resto, agregá --todos.')


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print('\nCortado. Lo que se consultó quedó guardado; al volver a correrlo sigue desde ahí.')
