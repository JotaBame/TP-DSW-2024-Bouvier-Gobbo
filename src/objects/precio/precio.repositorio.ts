import { repositorio } from "../../shared/repositorio";
import { Precio } from "./precio.entidad.js";
import { pool } from "../../DB/conexiones-mysql.js";
import { ResultSetHeader } from "mysql2";

export class precioRepositorio implements repositorio<Precio> {
    public async findAll(filtros: { idCategoria?: number } = {}): Promise<Precio[] | undefined> {
        const where = filtros.idCategoria !== undefined ? 'WHERE idCategoria = ?' : '';
        const [precios] = await pool.query(`SELECT * FROM precios ${where} ORDER BY idCategoria, fechaDesde DESC`, [filtros.idCategoria]);
        return precios as Precio[];
    }
    public async findOne(item: { id: string; }): Promise<Precio | undefined> {
        const id = Number.parseInt(item.id);
        const [precio] = await pool.query('SELECT * FROM precios WHERE id = ?', [id]);
        const precios = precio as Precio[];
        if (precios.length === 0) {
            return undefined;
        }
        return precios[0];
    }

    //precio de la categoría que rige en una fecha: el de fechaDesde más reciente que no sea posterior a esa fecha
    public async findVigente(idCategoria: number, fecha: string): Promise<Precio | undefined> {
        const [precio] = await pool.query(
            'SELECT * FROM precios WHERE idCategoria = ? AND fechaDesde <= ? ORDER BY fechaDesde DESC LIMIT 1',
            [idCategoria, fecha]
        );
        const precios = precio as Precio[];
        return precios[0];
    }

    public async add(precioInput: Precio): Promise<Precio | undefined> {
        //el id lo genera la base de datos
        const { id, ...resto } = precioInput;
        const [result] = await pool.query<ResultSetHeader>('INSERT INTO precios set ?', [resto]);
        precioInput.id = result.insertId;
        return precioInput;
    }
    public async update(id: string, item: Precio): Promise<Precio | undefined> {
        const precioID = Number.parseInt(id);
        const [result] = await pool.query<ResultSetHeader>('UPDATE precios SET ? WHERE id = ?', [item, precioID]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return item;
    }
    public async delete(item: { id: string; }): Promise<Precio | undefined> {
        const id = Number.parseInt(item.id);
        const [result] = await pool.query<ResultSetHeader>('DELETE FROM precios WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return { id } as Precio;
    }
}
