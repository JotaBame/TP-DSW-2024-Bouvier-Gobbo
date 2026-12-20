export class Alimento {
  constructor(
    public id: number,
    public nombre: string,
    public marca: string,
    public presentacion: string | null, //URL de una imagen del producto (opcional)
    public unidadMedida: string, //'gramos' o 'mililitros'
    public calorias: number //kcal cada CANTIDAD_BASE_NUTRICIONAL (100) unidades de medida
  ) {}
}
