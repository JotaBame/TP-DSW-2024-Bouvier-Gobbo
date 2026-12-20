import { Request, Response, NextFunction } from "express";

//traduce los errores de MySQL / MariaDB más comunes a respuestas HTTP entendibles para el frontend
//se usa el 'errno' porque es el mismo en MySQL y en MariaDB
const ERRORES_MYSQL: Record<number, { status: number; message: string }> = {
    1062: { status: 409, message: "Ya existe un registro con esos datos" }, //ER_DUP_ENTRY
    1452: { status: 400, message: "Uno de los registros relacionados no existe" }, //ER_NO_REFERENCED_ROW_2
    1451: { status: 409, message: "No se puede borrar porque otros registros dependen de este" }, //ER_ROW_IS_REFERENCED_2
    1048: { status: 400, message: "Faltan datos obligatorios" }, //ER_BAD_NULL_ERROR
    1364: { status: 400, message: "Faltan datos obligatorios" }, //ER_NO_DEFAULT_FOR_FIELD
    1366: { status: 400, message: "Algún dato tiene un formato inválido" }, //ER_TRUNCATED_WRONG_VALUE_FOR_FIELD
    1292: { status: 400, message: "Algún dato tiene un formato inválido" }, //ER_TRUNCATED_WRONG_VALUE (fechas)
    1264: { status: 400, message: "Algún dato está fuera del rango permitido" }, //ER_WARN_DATA_OUT_OF_RANGE
    1406: { status: 400, message: "Algún texto supera el largo permitido" }, //ER_DATA_TOO_LONG
    1054: { status: 400, message: "Se enviaron campos desconocidos" }, //ER_BAD_FIELD_ERROR
    3819: { status: 400, message: "Algún dato está fuera del rango permitido" }, //ER_CHECK_CONSTRAINT_VIOLATED (MySQL)
    4025: { status: 400, message: "Algún dato está fuera del rango permitido" }, //ER_CONSTRAINT_FAILED (MariaDB)
};

export function rutaNoEncontrada(req: Request, res: Response) {
    res.status(404).send({ message: `No existe la ruta ${req.method} ${req.originalUrl}` });
}

//express 5 manda acá automáticamente los errores de las funciones async de los controladores
export function manejarErrores(err: any, req: Request, res: Response, next: NextFunction) {
    if (err?.type === "entity.parse.failed") {
        res.status(400).send({ message: "El body no es un JSON válido" });
        return;
    }

    const errorConocido = ERRORES_MYSQL[err?.errno];
    if (errorConocido) {
        res.status(errorConocido.status).send({ message: errorConocido.message, detalle: err.sqlMessage });
        return;
    }

    console.error(err);
    res.status(500).send({ message: "Error interno del servidor" });
}
