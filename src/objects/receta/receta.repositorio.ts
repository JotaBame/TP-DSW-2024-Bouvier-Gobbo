
import { repositorio } from "../../shared/repositorio";
import { Receta } from "./receta.entidad.js";
import { pool } from "../../DB/conexiones-mysql.js";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { calcularCalorias, redondearCalorias } from "../../shared/calorias.js";

//filtros del listado de recetas (todos opcionales)
export interface FiltrosReceta {
    nombre?: string
    idAutor?: number
}

//alimento de una receta tal como se devuelve en el detalle
export interface AlimentoDeReceta {
    id: number //id del registro alimentoReceta
    idAlimento: number
    nombre: string
    marca: string
    unidadMedida: string
    cantidadPorUnidad: number
    calorias: number //calorías de esa cantidad del alimento
}

//receta con los datos completos que se muestran en el listado y en el detalle
export type RecetaCompleta = Receta & {
    nombreAutor: string
    alimentos: AlimentoDeReceta[]
    caloriasTotales: number
}

export class recetaRepositorio implements repositorio<Receta> {
    public async findAll(filtros: FiltrosReceta = {}): Promise<RecetaCompleta[] | undefined> {
        const condiciones: string[] = [];
        const parametros: unknown[] = [];
        if (filtros.nombre !== undefined) {
            condiciones.push('r.nombre LIKE ?');
            parametros.push(`%${filtros.nombre}%`);
        }
        if (filtros.idAutor !== undefined) {
            condiciones.push('r.idAutor = ?');
            parametros.push(filtros.idAutor);
        }
        const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

        const [recetas] = await pool.query<RowDataPacket[]>(
            `SELECT r.*, u.nombre AS nombreAutor FROM receta r JOIN usuarios u ON u.id = r.idAutor ${where} ORDER BY r.id DESC`,
            parametros
        );
        return this.agregarAlimentos(recetas as Receta[]);
    }
    public async findOne(item: { id: string; }): Promise<RecetaCompleta | undefined> {
        const id = Number.parseInt(item.id);
        const [receta] = await pool.query<RowDataPacket[]>(
            'SELECT r.*, u.nombre AS nombreAutor FROM receta r JOIN usuarios u ON u.id = r.idAutor WHERE r.id = ?',
            [id]
        );
        const recetas = receta as Receta[];
        if (recetas.length === 0) {
            return undefined;
        }
        const [completa] = await this.agregarAlimentos(recetas);
        return completa;
    }
    public async add(recetaInput: Receta): Promise<Receta | undefined> {
        //el id lo genera la base de datos y los alimentos se cargan aparte con el CRUD de alimentoReceta
        const { id, idAlimentosReceta, ...resto } = recetaInput;
        const [result] = await pool.query<ResultSetHeader>('INSERT INTO receta set ?', [resto]);
        recetaInput.id = result.insertId;
        recetaInput.idAlimentosReceta = [];
        return recetaInput;
    }
    public async update(id:string, item: Receta): Promise<Receta | undefined> {
        //idAlimentosReceta no es una columna: los alimentos se modifican con el CRUD de alimentoReceta
        const { idAlimentosReceta, ...resto } = item;
        const recetaID = Number.parseInt(id);
        const [result] = await pool.query<ResultSetHeader>('UPDATE receta SET ? WHERE id = ?', [resto, recetaID]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return item;
    }
    public async delete(item: { id: string; }): Promise<Receta | undefined> {
        //sus alimentoReceta se borran en cascada
        const id = Number.parseInt(item.id);
        const [result] = await pool.query<ResultSetHeader>('DELETE FROM receta WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return { id } as Receta;
    }

    //agrega a cada receta sus alimentos (con las calorías de cada uno) y el total, con una sola consulta
    private async agregarAlimentos(recetas: Receta[]): Promise<RecetaCompleta[]> {
        if (recetas.length === 0) return [];
        const [filas] = await pool.query<RowDataPacket[]>(
            `SELECT ar.id, ar.idRecetaAsociada, ar.idAlimento, a.nombre, a.marca, a.unidadMedida, a.calorias AS caloriasPorBase, ar.cantidadPorUnidad
             FROM alimentoReceta ar JOIN alimentos a ON a.id = ar.idAlimento
             WHERE ar.idRecetaAsociada IN (?) ORDER BY ar.id`,
            [recetas.map((r) => r.id)]
        );
        return recetas.map((receta) => {
            const alimentos: AlimentoDeReceta[] = filas
                .filter((fila) => fila.idRecetaAsociada === receta.id)
                .map((fila) => ({
                    id: fila.id,
                    idAlimento: fila.idAlimento,
                    nombre: fila.nombre,
                    marca: fila.marca,
                    unidadMedida: fila.unidadMedida,
                    cantidadPorUnidad: fila.cantidadPorUnidad,
                    calorias: calcularCalorias(fila.caloriasPorBase, fila.cantidadPorUnidad)
                }));
            return {
                ...(receta as RecetaCompleta),
                idAlimentosReceta: alimentos.map((alimento) => alimento.id),
                alimentos,
                caloriasTotales: redondearCalorias(alimentos.reduce((suma, alimento) => suma + alimento.calorias, 0))
            };
        });
    }
}
