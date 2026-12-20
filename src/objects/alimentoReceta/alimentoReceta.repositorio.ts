import { repositorio } from "../../shared/repositorio";
import { AlimentoReceta } from "./alimentoReceta.entidad.js";
import { pool } from "../../DB/conexiones-mysql.js";
import { ResultSetHeader, RowDataPacket } from "mysql2";

export class alimentoRecetaRepositorio implements repositorio<AlimentoReceta> {
    public async findAll(filtros: { idRecetaAsociada?: number } = {}): Promise<AlimentoReceta[] | undefined> {
        const where = filtros.idRecetaAsociada !== undefined ? 'WHERE idRecetaAsociada = ?' : '';
        const [alimentoRecetas] = await pool.query(`SELECT * FROM alimentoReceta ${where} ORDER BY id`, [filtros.idRecetaAsociada]);
        return alimentoRecetas as AlimentoReceta[];
    }
    public async findOne(item: { id: string; }): Promise<AlimentoReceta | undefined> {
        const id = Number.parseInt(item.id);
        const [alimentoReceta] = await pool.query('SELECT * FROM alimentoReceta WHERE id = ?', [id]);
        const alimentoRecetas = alimentoReceta as AlimentoReceta[];
        if (alimentoRecetas.length === 0) {
            return undefined;
        }
        return alimentoRecetas[0] as AlimentoReceta;
    }
    public async add(alimentoRecetaInput: AlimentoReceta): Promise<AlimentoReceta | undefined> {
        //el id lo genera la base de datos
        const { id, ...resto } = alimentoRecetaInput;
        const [result] = await pool.query<ResultSetHeader>('INSERT INTO alimentoReceta set ?', [resto]);
        alimentoRecetaInput.id = result.insertId;
        return alimentoRecetaInput;
    }
    public async update(id:string, item: AlimentoReceta): Promise<AlimentoReceta | undefined> {
        const alimentoRecetaID = Number.parseInt(id);
        const [result] = await pool.query<ResultSetHeader>('UPDATE alimentoReceta SET ? WHERE id = ?', [item, alimentoRecetaID]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return item;
    }
    public async delete(item: { id: string; }): Promise<AlimentoReceta | undefined> {
        const id = Number.parseInt(item.id);
        const [result] = await pool.query<ResultSetHeader>('DELETE FROM alimentoReceta WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return { id } as AlimentoReceta;
    }
}
