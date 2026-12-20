import { repositorio } from "../../shared/repositorio";
import { Nutriente } from "./nutriente.entidad.js";
import { pool } from "../../DB/conexiones-mysql.js";
import { ResultSetHeader, RowDataPacket } from "mysql2";

export class nutrienteRepositorio implements repositorio<Nutriente> {
    public async findAll(): Promise<Nutriente[] | undefined> {
        const [nutrientes] = await pool.query('SELECT * FROM nutrientes ORDER BY nombre');
        return nutrientes as Nutriente[];
    }
    public async findOne(item: { id: string; }): Promise<Nutriente | undefined> {
        const id = Number.parseInt(item.id);
        const [nutriente] = await pool.query('SELECT * FROM nutrientes WHERE id = ?', [id]);
        const nutrientes = nutriente as Nutriente[];
        if (nutrientes.length === 0) {
            return undefined;
        }
        return nutrientes[0] as Nutriente;
    }
    public async add(nutrienteInput: Nutriente): Promise<Nutriente | undefined> {
        //el id lo genera la base de datos
        const { id, ...resto } = nutrienteInput;
        const [result] = await pool.query<ResultSetHeader>('INSERT INTO nutrientes set ?', [resto]);
        nutrienteInput.id = result.insertId;
        return nutrienteInput;
    }
    public async update(id:string,item: Nutriente): Promise<Nutriente | undefined> {
        const nutrienteID = Number.parseInt(id);
        const [result] = await pool.query<ResultSetHeader>('UPDATE nutrientes SET ? WHERE id = ?', [item, nutrienteID]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return item;
    }
    public async delete(item: { id: string; }): Promise<Nutriente | undefined> {
        //si algún alimento tiene cargado este nutriente la base de datos no deja borrarlo
        const id = Number.parseInt(item.id);
        const [result] = await pool.query<ResultSetHeader>('DELETE FROM nutrientes WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return { id } as Nutriente;
    }
}
