export class Objetivo {
    constructor(
        public idObjetivo: number,
        public idUsuario: number,
        public tipo: string, //uno de TIPOS_OBJETIVO: 'Bajar de peso', 'Mantener peso' o 'Aumentar masa muscular'
        public pesoDeseado: number,
        public fechaInicio: Date,
        public fechaFin: Date,
        public recetasObjetivo: number[], //ids de las recetas elegidas para el objetivo (tabla objetivoReceta)
        public caloriasDiarias: number | null //meta de calorías por día para el diario; si es null se estima con el peso
    ) {}
}
