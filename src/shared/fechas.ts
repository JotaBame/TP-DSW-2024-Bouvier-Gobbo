//las fechas viajan como texto 'AAAA-MM-DD' (así las devuelve la base de datos), estas funciones trabajan sobre ese formato

const MILISEGUNDOS_POR_DIA = 24 * 60 * 60 * 1000;

//fecha de hoy en formato 'AAAA-MM-DD' según la hora local del servidor
export function hoy(): string {
    const ahora = new Date();
    const mes = String(ahora.getMonth() + 1).padStart(2, "0");
    const dia = String(ahora.getDate()).padStart(2, "0");
    return `${ahora.getFullYear()}-${mes}-${dia}`;
}

//devuelve la fecha que resulta de sumarle 'dias' días a 'fecha'
export function sumarDias(fecha: string, dias: number): string {
    const base = new Date(`${fecha}T00:00:00Z`);
    return new Date(base.getTime() + dias * MILISEGUNDOS_POR_DIA).toISOString().slice(0, 10);
}

//true si el texto es una fecha válida con formato 'AAAA-MM-DD'
export function esFechaValida(fecha: unknown): fecha is string {
    if (typeof fecha !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
    return new Date(`${fecha}T00:00:00Z`).toISOString().slice(0, 10) === fecha;
}
