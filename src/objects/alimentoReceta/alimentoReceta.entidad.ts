//alimento que forma parte de una receta, con la cantidad que lleva (en la unidad de medida del alimento)
export class AlimentoReceta {
  constructor(
    public id: number,
    public idAlimento: number,
    public idRecetaAsociada: number,
    public cantidadPorUnidad: number,
  ) {}
}
