
//categoría de suscripción (ej: Premium); su precio se guarda aparte en 'precios' para poder llevar un historial
export class Categoria {
    constructor(
        public id: number,
        public nombre: string,
        public descripcion: string
    ) {}
}
