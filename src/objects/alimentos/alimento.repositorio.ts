import { repositorio } from "../../shared/repositorio";
import { Alimento } from "./alimento.entidad.js";
import { pool } from "../../DB/conexiones-mysql.js";
import { ResultSetHeader, RowDataPacket } from "mysql2";

//filtros del listado de alimentos (todos opcionales)
export interface FiltrosAlimento {
    nombre?: string
    marca?: string
    caloriasMin?: number
    caloriasMax?: number
    idNutriente?: number //solo alimentos que tengan este nutriente...
    nutrienteMin?: number //...con al menos esta cantidad cada 100 g / ml
}

//valor nutricional de un alimento, tal como se devuelve en el listado y en el detalle
export interface NutrienteDeAlimento {
    id: number //id del registro alimentoNutriente
    idNutriente: number
    nombre: string
    unidadMedida: string
    cantidad: number
}

export class alimentoRepositorio implements repositorio<Alimento> {
    public async findAll(filtros: FiltrosAlimento = {}): Promise<Alimento[] | undefined> {
        const condiciones: string[] = [];
        const parametros: unknown[] = [];

        if (filtros.nombre !== undefined) {
            condiciones.push('a.nombre LIKE ?');
            parametros.push(`%${filtros.nombre}%`);
        }
        if (filtros.marca !== undefined) {
            condiciones.push('a.marca LIKE ?');
            parametros.push(`%${filtros.marca}%`);
        }
        if (filtros.caloriasMin !== undefined) {
            condiciones.push('a.calorias >= ?');
            parametros.push(filtros.caloriasMin);
        }
        if (filtros.caloriasMax !== undefined) {
            condiciones.push('a.calorias <= ?');
            parametros.push(filtros.caloriasMax);
        }
        if (filtros.idNutriente !== undefined) {
            condiciones.push('EXISTS (SELECT 1 FROM alimentoNutriente an WHERE an.idAlimento = a.id AND an.idNutriente = ? AND an.cantidad >= ?)');
            parametros.push(filtros.idNutriente, filtros.nutrienteMin ?? 0);
        }

        const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
        const [filas] = await pool.query<RowDataPacket[]>(`SELECT a.* FROM alimentos a ${where} ORDER BY a.nombre, a.marca`, parametros);
        const alimentos = filas as Alimento[];
        return this.agregarNutrientes(alimentos);
    }

    public async findOne(item: { id: string; }): Promise<Alimento | undefined> {
        const id = Number.parseInt(item.id);
        const [alimento] = await pool.query('SELECT * FROM alimentos WHERE id = ?', [id]);
        const alimentos = alimento as Alimento[];
        if (alimentos.length === 0) {
            return undefined;
        }
        const [conNutrientes] = await this.agregarNutrientes(alimentos);
        return conNutrientes;
    }

    //busca varios alimentos a la vez (lo usa el cálculo de calorías)
    public async findByIds(ids: number[]): Promise<Alimento[]> {
        if (ids.length === 0) return [];
        const [alimentos] = await pool.query('SELECT * FROM alimentos WHERE id IN (?)', [ids]);
        return alimentos as Alimento[];
    }

    public async add(alimentoInput: Alimento): Promise<Alimento | undefined> {
        //el id lo genera la base de datos
        const { id, ...resto } = alimentoInput;
        const [result] = await pool.query<ResultSetHeader>('INSERT INTO alimentos set ?', [resto]);
        alimentoInput.id = result.insertId;
        return alimentoInput;
    }

    public async update(id: string, alimentoInput: Alimento): Promise<Alimento | undefined> {
        const alimentoID = Number.parseInt(id);
        const [result] = await pool.query<ResultSetHeader>('UPDATE alimentos SET ? WHERE id = ?', [alimentoInput, alimentoID]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return alimentoInput;
    }

    public async delete(item: { id: string; }): Promise<Alimento | undefined> {
        //sus valores nutricionales se borran en cascada; si está usado en una receta la base de datos no deja borrarlo
        const id = Number.parseInt(item.id);
        const [result] = await pool.query<ResultSetHeader>('DELETE FROM alimentos WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return { id } as Alimento;
    }

    //agrega a cada alimento la lista de sus nutrientes (valor nutricional cada 100 g / ml) con una sola consulta
    private async agregarNutrientes(alimentos: Alimento[]): Promise<(Alimento & { nutrientes: NutrienteDeAlimento[] })[]> {
        if (alimentos.length === 0) return [];
        const [filas] = await pool.query<RowDataPacket[]>(
            `SELECT an.id, an.idAlimento, an.idNutriente, n.nombre, n.unidadMedida, an.cantidad
             FROM alimentoNutriente an JOIN nutrientes n ON n.id = an.idNutriente
             WHERE an.idAlimento IN (?) ORDER BY n.nombre`,
            [alimentos.map((a) => a.id)]
        );
        return alimentos.map((alimento) => ({
            ...alimento,
            nutrientes: filas
                .filter((fila) => fila.idAlimento === alimento.id)
                .map(({ idAlimento, ...nutriente }) => nutriente as NutrienteDeAlimento)
        }));
    }
}
