//lo que comió un usuario en un momento del día (diario de consumo): un alimento o una receta, nunca los dos
export class Consumo {
    constructor(
        public id: number,
        public idUsuario: number,
        public fecha: string, //'AAAA-MM-DD'
        public momento: string, //uno de MOMENTOS_DEL_DIA: 'Desayuno', 'Almuerzo', 'Merienda', 'Cena' o 'Colación'
        public idAlimento: number | null,
        public idReceta: number | null,
        public cantidad: number //g o ml del alimento, o cuántas veces la receta (1 = la receta entera, 0.5 = la mitad)
    ) {}
}
