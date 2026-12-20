export class Receta {
  constructor(
    public id: number,
    public nombre: string,
    public Descripcion: string,
    public idAutor: number, //usuario que creó la receta
    public idAlimentosReceta: number[], //ids de sus registros alimentoReceta (se calcula, no es una columna)
    
  ) {}
}
