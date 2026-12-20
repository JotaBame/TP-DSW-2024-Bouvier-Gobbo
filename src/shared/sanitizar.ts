import { Request, Response, NextFunction } from "express";

//borra los atributos que no vinieron en el body; así un PATCH no pisa con NULL los campos que no se mandaron
export function quitarIndefinidos(input: Record<string, unknown>) {
    Object.keys(input).forEach((clave) => {
        if (input[clave] === undefined) {
            delete input[clave];
        }
    });
}

//valida que el parámetro ':id' de la ruta sea un número entero positivo antes de llegar al controlador
export function validarId(req: Request, res: Response, next: NextFunction, id: string) {
    if (!/^\d+$/.test(id) || Number.parseInt(id) <= 0) {
        res.status(400).send({ message: "El id debe ser un número entero positivo" });
        return;
    }
    next();
}

//lee un filtro de texto de la query string (?nombre=...), devuelve undefined si no vino o está vacío
export function leerTexto(valor: unknown): string | undefined {
    if (typeof valor !== "string") return undefined;
    const texto = valor.trim();
    return texto === "" ? undefined : texto;
}

//lee un filtro numérico de la query string, devuelve undefined si no vino o no es un número
export function leerNumero(valor: unknown): number | undefined {
    const texto = leerTexto(valor);
    if (texto === undefined) return undefined;
    const numero = Number(texto);
    return Number.isFinite(numero) ? numero : undefined;
}
