import { repositorio } from "../../shared/repositorio";
import { AlimentoNutriente } from "./alimentoNutriente.entidad.js";
import { pool } from "../../DB/conexiones-mysql.js";

import { ResultSetHeader, RowDataPacket } from "mysql2";

export class alimentoNutrienteRepositorio implements repositorio<AlimentoNutriente> {
    public async findAll(filtros: { idAlimento?: number } = {}): Promise<AlimentoNutriente[] | undefined> {
        const where = filtros.idAlimento !== undefined ? 'WHERE idAlimento = ?' : '';
        const [alimentoNutrientes] = await pool.query(`SELECT * FROM alimentoNutriente ${where} ORDER BY id`, [filtros.idAlimento]);
        return alimentoNutrientes as AlimentoNutriente[];
    }
    public async findOne(item: { id: string; }): Promise<AlimentoNutriente | undefined> {
        const id = Number.parseInt(item.id);
        const [alimentoNutriente] = await pool.query('SELECT * FROM alimentoNutriente WHERE id = ?', [id]);
        const alimentoNutrientes = alimentoNutriente as AlimentoNutriente[];
        if (alimentoNutrientes.length === 0) {
            return undefined;
        }
        return alimentoNutrientes[0] as AlimentoNutriente;
    }
    public async add(alimentoNutrienteInput: AlimentoNutriente): Promise<AlimentoNutriente | undefined> {
        //el id lo genera la base de datos
        const { id, ...resto } = alimentoNutrienteInput;
        const [result] = await pool.query<ResultSetHeader>('INSERT INTO alimentoNutriente set ?', [resto]);
        alimentoNutrienteInput.id = result.insertId;
        return alimentoNutrienteInput;
    }
    public async update(id:string, item: AlimentoNutriente): Promise<AlimentoNutriente | undefined> {
        const alimentoNutrienteID = Number.parseInt(id);
        const [result] = await pool.query<ResultSetHeader>('UPDATE alimentoNutriente SET ? WHERE id = ?', [item, alimentoNutrienteID]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return item;
    }
    public async delete(item: { id: string; }): Promise<AlimentoNutriente | undefined> {
        const id = Number.parseInt(item.id);
        const [result] = await pool.query<ResultSetHeader>('DELETE FROM alimentoNutriente WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return { id } as AlimentoNutriente;
    }
}
