import express, { Express, NextFunction, Request, Response } from "express";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CARPETA_FRONTEND } from "./constantes.js";

//dist/shared/sitio.js => dos carpetas arriba está la raíz del proyecto
const RAIZ_PROYECTO = fileURLToPath(new URL("../../", import.meta.url));

//sirve el frontend compilado desde la misma API, así en producción hay un solo proceso y no hace falta CORS
//en desarrollo la carpeta no existe (el sitio lo sirve Vite con 'pnpm dev') y esto no hace nada
export function servirFrontend(app: Express): boolean {
    const carpeta = RAIZ_PROYECTO + CARPETA_FRONTEND;
    const indice = `${carpeta}/index.html`;
    if (!existsSync(indice)) {
        return false;
    }

    app.use(express.static(carpeta));
    //cualquier otra ruta que no sea de la API devuelve la página principal (la app usa rutas con #)
    app.get("/{*ruta}", (req: Request, res: Response, next: NextFunction) => {
        if (req.path.startsWith("/api")) {
            next();
            return;
        }
        res.sendFile(indice);
    });
    return true;
}
