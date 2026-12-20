
import { repositorio } from "../../shared/repositorio";
import { Categoria } from "./categoria.entidad.js";
import { pool } from "../../DB/conexiones-mysql.js";
import { ResultSetHeader } from "mysql2";

//precio vigente hoy: el de fechaDesde más reciente que no sea futura (null si la categoría todavía no tiene precio)
const SELECT_CON_PRECIO_VIGENTE = `
    SELECT c.*,
        (SELECT p.valor FROM precios p
         WHERE p.idCategoria = c.id AND p.fechaDesde <= CURDATE()
         ORDER BY p.fechaDesde DESC LIMIT 1) AS precioVigente
    FROM categoria c`;

export class categoriaRepositorio implements repositorio<Categoria> {
    async findAll(): Promise<Categoria[] | undefined> {
        const [categorias] = await pool.query(`${SELECT_CON_PRECIO_VIGENTE} ORDER BY c.nombre`);
        return categorias as Categoria[];
    }
    async findOne(item: { id: string; }): Promise<Categoria | undefined> {
        const id = Number.parseInt(item.id);
        const [categoria] = await pool.query(`${SELECT_CON_PRECIO_VIGENTE} WHERE c.id = ?`, [id]);
        const categorias = categoria as Categoria[];
        if (categorias.length === 0) {
            return undefined;
        }
        return categorias[0];
    }
    async add(categoria: Categoria): Promise<Categoria | undefined> {
        //el id lo genera la base de datos
        const { id, ...resto } = categoria;
        const [result] = await pool.query<ResultSetHeader>('INSERT INTO categoria set ?', [resto]);
        categoria.id = result.insertId;
        return categoria;
    }
    async update(id:string, categoria: Categoria): Promise<Categoria | undefined> {
        const categoriaID = Number.parseInt(id);
        const [result] = await pool.query<ResultSetHeader>('UPDATE categoria SET ? WHERE id = ?', [categoria, categoriaID]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return categoria;
    }
    async delete(item: { id: string; }): Promise<Categoria | undefined> {
        //sus precios se borran en cascada; si tiene suscripciones la base de datos no deja borrarla
        const id = Number.parseInt(item.id);
        const [result] = await pool.query<ResultSetHeader>('DELETE FROM categoria WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return { id } as Categoria;
    }
}
