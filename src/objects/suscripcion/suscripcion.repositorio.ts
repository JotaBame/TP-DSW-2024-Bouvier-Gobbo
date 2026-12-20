import { repositorio } from "../../shared/repositorio";
import { Suscripcion } from "./suscripcion.entidad.js";
import { pool } from "../../DB/conexiones-mysql.js";
import { ResultSetHeader } from "mysql2";

//trae además el nombre del usuario y de la categoría, y si la suscripción está activa hoy
const SELECT_COMPLETO = `
    SELECT s.*, u.nombre AS nombreUsuario, c.nombre AS nombreCategoria,
        (CURDATE() BETWEEN s.fechaInicio AND s.fechaFin) AS activa
    FROM suscripciones s
    JOIN usuarios u ON u.id = s.idUsuario
    JOIN categoria c ON c.id = s.idCategoria`;

export class suscripcionRepositorio implements repositorio<Suscripcion> {
    public async findAll(filtros: { idUsuario?: number } = {}): Promise<Suscripcion[] | undefined> {
        const where = filtros.idUsuario !== undefined ? 'WHERE s.idUsuario = ?' : '';
        const [suscripciones] = await pool.query(`${SELECT_COMPLETO} ${where} ORDER BY s.fechaInicio DESC`, [filtros.idUsuario]);
        return (suscripciones as any[]).map(convertirActiva);
    }
    public async findOne(item: { id: string; }): Promise<Suscripcion | undefined> {
        const id = Number.parseInt(item.id);
        const [suscripcion] = await pool.query(`${SELECT_COMPLETO} WHERE s.id = ?`, [id]);
        const suscripciones = suscripcion as any[];
        if (suscripciones.length === 0) {
            return undefined;
        }
        return convertirActiva(suscripciones[0]);
    }

    //busca otra suscripción del usuario cuyas fechas se pisen con las indicadas (un usuario no puede pagar dos veces el mismo período)
    public async findSuperpuesta(idUsuario: number, fechaInicio: string, fechaFin: string, idExcluido = 0): Promise<Suscripcion | undefined> {
        const [suscripcion] = await pool.query(
            'SELECT * FROM suscripciones WHERE idUsuario = ? AND fechaInicio <= ? AND fechaFin >= ? AND id <> ? LIMIT 1',
            [idUsuario, fechaFin, fechaInicio, idExcluido]
        );
        return (suscripcion as Suscripcion[])[0];
    }

    public async add(suscripcionInput: Suscripcion): Promise<Suscripcion | undefined> {
        //el id lo genera la base de datos
        const { id, ...resto } = suscripcionInput;
        const [result] = await pool.query<ResultSetHeader>('INSERT INTO suscripciones set ?', [resto]);
        suscripcionInput.id = result.insertId;
        return suscripcionInput;
    }
    public async update(id: string, item: Suscripcion): Promise<Suscripcion | undefined> {
        const suscripcionID = Number.parseInt(id);
        const [result] = await pool.query<ResultSetHeader>('UPDATE suscripciones SET ? WHERE id = ?', [item, suscripcionID]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return item;
    }
    public async delete(item: { id: string; }): Promise<Suscripcion | undefined> {
        const id = Number.parseInt(item.id);
        const [result] = await pool.query<ResultSetHeader>('DELETE FROM suscripciones WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return { id } as Suscripcion;
    }
}

//MySQL devuelve el resultado de la comparación como 0 / 1, se pasa a true / false
function convertirActiva(fila: any) {
    return { ...fila, activa: Boolean(fila.activa) };
}
