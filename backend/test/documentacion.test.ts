// Revisa que la documentación de la API esté completa y al día. No usa la base.
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { crearApp, MODULOS } from '../src/app.js';
import { aMarkdown } from '../src/docs/a-markdown.js';
import { DESCRIPCIONES } from '../src/docs/descripciones.js';
import { crearDocumento } from '../src/docs/documento.js';
import { leerRutas, type Acceso } from '../src/docs/leer-rutas.js';

const rutas = leerRutas(MODULOS);
const accesoDe = (metodo: string, camino: string): Acceso | undefined => rutas.find((r) => r.metodo === metodo && r.camino === camino)?.acceso;

describe('documentación de la API', () => {
  it('describe todas las rutas, y ninguna que no exista', () => {
    const escritas = Object.entries(DESCRIPCIONES).flatMap(([prefijo, modulo]) => Object.keys(modulo.rutas).map((clave) => `${prefijo} ${clave}`));
    expect(escritas.sort()).toEqual(rutas.map((r) => `${r.prefijo} ${r.clave}`).sort());
  });

  it('lee bien quién puede usar cada ruta', () => {
    expect(accesoDe('post', '/api/auth/login')).toBe('publica');
    expect(accesoDe('get', '/api/alimentos/{id}')).toBe('opcional');
    expect(accesoDe('get', '/api/usuarios/perfil')).toBe('cuenta');
    expect(accesoDe('get', '/api/usuarios/{id}')).toBe('admin');
    expect(accesoDe('post', '/api/alimentos')).toBe('admin');
  });

  it.each(rutas.filter((r) => r.schemas.body).map((r) => [`${r.metodo.toUpperCase()} ${r.camino}`, r] as const))('el ejemplo de %s es válido', (_nombre, ruta) => {
    const { ejemplo } = DESCRIPCIONES[ruta.prefijo]!.rutas[ruta.clave]!;
    expect(ruta.schemas.body!.safeParse(ejemplo).error?.issues ?? []).toEqual([]);
  });

  it('docs/api.md está al día (si no, corré: pnpm --filter backend docs:generate)', async () => {
    const archivo = await readFile(new URL('../../docs/api.md', import.meta.url), 'utf8');
    // En Windows, git puede bajar el archivo con otros fines de línea.
    expect(archivo.replaceAll('\r\n', '\n')).toBe(aMarkdown(crearDocumento(MODULOS)));
  });

  it('sirve la página y el documento OpenAPI', async () => {
    const app = crearApp();
    const pagina = await request(app).get('/api/docs/').expect(200);
    expect(pagina.text).toContain('API de Bizz Fitness');
    await request(app).get('/api/docs/swagger-ui-bundle.js').expect(200);
    const documento = await request(app).get('/api/openapi.json').expect(200);
    expect(Object.keys(documento.body.paths)).toContain('/api/dietas/{id}/seguir');
  });
});
