import { PoolConnection } from "mysql2/promise";
import { pool } from "../DB/conexiones-mysql.js";

//ejecuta varias consultas como una sola operación: si alguna falla se deshacen todas
export async function enTransaccion<T>(operacion: (conexion: PoolConnection) => Promise<T>): Promise<T> {
    const conexion = await pool.getConnection();
    try {
        await conexion.beginTransaction();
        const resultado = await operacion(conexion);
        await conexion.commit();
        return resultado;
    } catch (error) {
        await conexion.rollback();
        throw error;
    } finally {
        conexion.release();
    }
}
