// Vuelve a escribir docs/api.md a partir del código. No usa la base.
//   pnpm docs:generate
import { writeFile } from 'node:fs/promises';
import { MODULOS } from '../app.js';
import { aMarkdown } from '../docs/a-markdown.js';
import { crearDocumento } from '../docs/documento.js';

const ARCHIVO = new URL('../../../docs/api.md', import.meta.url);

await writeFile(ARCHIVO, aMarkdown(crearDocumento(MODULOS)));
console.log('docs/api.md quedó al día.');
