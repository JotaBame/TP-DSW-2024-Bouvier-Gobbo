//lee las variables de entorno del archivo .env de la raíz del proyecto, si existe (ver .env.example)
//en un hosting (ej: Railway) no hace falta el archivo: las variables se cargan en su panel
//este archivo se importa primero en app.ts, para que las variables estén listas antes de crear la conexión
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

//dist/shared/entorno.js => dos carpetas arriba está la raíz del proyecto
const ARCHIVO_ENTORNO = fileURLToPath(new URL("../../.env", import.meta.url));

if (existsSync(ARCHIVO_ENTORNO)) {
    process.loadEnvFile(ARCHIVO_ENTORNO);
}
