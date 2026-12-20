//valor nutricional de un alimento: cuánto de un nutriente tiene cada CANTIDAD_BASE_NUTRICIONAL (100) unidades del alimento
export class AlimentoNutriente {
  constructor(
    public id: number,
    public idAlimento: number,
    public idNutriente: number,
    public cantidad: number
  ) {}
}
