//membresía paga de un usuario: dura DURACION_SUSCRIPCION_DIAS desde fechaInicio y guarda el monto que se cobró
export class Suscripcion {
    constructor(
        public id: number,
        public idUsuario: number,
        public idCategoria: number,
        public fechaInicio: string, //'AAAA-MM-DD'
        public fechaFin: string, //'AAAA-MM-DD', último día incluido
        public monto: number //precio vigente de la categoría al momento de suscribirse
    ) {}
}
