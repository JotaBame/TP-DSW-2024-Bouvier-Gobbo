//precio de una categoría de suscripción a partir de una fecha; el vigente es el de fechaDesde más reciente que ya empezó
export class Precio {
    constructor(
        public id: number,
        public idCategoria: number,
        public valor: number,
        public fechaDesde: string //'AAAA-MM-DD'
    ) {}
}
