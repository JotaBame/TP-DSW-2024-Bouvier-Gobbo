import { repositorio } from "../../shared/repositorio";
import { Objetivo } from "./objetivo.entidad.js";
import { pool } from "../../DB/conexiones-mysql.js";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { PoolConnection } from "mysql2/promise";
import { enTransaccion } from "../../shared/transaccion.js";

export class objetivoRepositorio implements repositorio <Objetivo>{
    public async findAll(filtros: { idUsuario?: number } = {}): Promise<Objetivo[] | undefined> {
        const where = filtros.idUsuario !== undefined ? 'WHERE idUsuario = ?' : '';
        const [objetivos] = await pool.query(`SELECT * FROM objetivos ${where} ORDER BY fechaInicio DESC`, [filtros.idUsuario]);
        return this.agregarRecetas(objetivos as Objetivo[]);
    }
    public async findOne(item: { id: string; }): Promise<Objetivo | undefined> {
        const id = Number.parseInt(item.id);
        const [objetivo] = await pool.query('SELECT * FROM objetivos WHERE idObjetivo = ?', [id]);
        const objetivos = objetivo as Objetivo[];
        if (objetivos.length === 0) {
            return undefined;
        }
        const [conRecetas] = await this.agregarRecetas(objetivos);
        return conRecetas;
    }
    public async add(objetivoInput: Objetivo): Promise<Objetivo | undefined> {
        //el objetivo y sus recetas se guardan juntos: si falla una receta no queda el objetivo a medias
        const { idObjetivo, recetasObjetivo = [], ...resto } = objetivoInput;
        return enTransaccion(async (conexion) => {
            const [result] = await conexion.query<ResultSetHeader>('INSERT INTO objetivos set ?', [resto]);
            objetivoInput.idObjetivo = result.insertId;
            objetivoInput.recetasObjetivo = recetasObjetivo;
            await this.guardarRecetas(conexion, result.insertId, recetasObjetivo);
            return objetivoInput;
        });
    }
    public async update(id:string, item: Objetivo): Promise<Objetivo | undefined> {
        const { recetasObjetivo, ...resto } = item;
        const objetivoID = Number.parseInt(id);
        return enTransaccion(async (conexion) => {
            const [result] = await conexion.query<ResultSetHeader>('UPDATE objetivos SET ? WHERE idObjetivo = ?', [resto, objetivoID]);
            if (result.affectedRows === 0) {
                return undefined;
            }
            //las recetas solo se reemplazan si vinieron en el body
            if (recetasObjetivo !== undefined) {
                await conexion.query('DELETE FROM objetivoReceta WHERE idObjetivo = ?', [objetivoID]);
                await this.guardarRecetas(conexion, objetivoID, recetasObjetivo);
            }
            return item;
        });
    }
    public async delete(item: { id: string; }): Promise<Objetivo | undefined> {
        //sus recetas elegidas (objetivoReceta) se borran en cascada
        const id = Number.parseInt(item.id);
        const [result] = await pool.query<ResultSetHeader>('DELETE FROM objetivos WHERE idObjetivo = ?', [id]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return { idObjetivo: id } as Objetivo;
    }

    private async guardarRecetas(conexion: PoolConnection, idObjetivo: number, idsRecetas: number[]) {
        //se quitan los repetidos para no chocar con la clave única (idObjetivo, idReceta)
        const sinRepetir = [...new Set(idsRecetas.map(Number))];
        if (sinRepetir.length === 0) return;
        const filas = sinRepetir.map((idReceta) => [idObjetivo, idReceta]);
        await conexion.query('INSERT INTO objetivoReceta (idObjetivo, idReceta) VALUES ?', [filas]);
    }

    //agrega a cada objetivo los ids de sus recetas con una sola consulta
    private async agregarRecetas(objetivos: Objetivo[]): Promise<Objetivo[]> {
        if (objetivos.length === 0) return [];
        const [filas] = await pool.query<RowDataPacket[]>(
            'SELECT idObjetivo, idReceta FROM objetivoReceta WHERE idObjetivo IN (?) ORDER BY id',
            [objetivos.map((o) => o.idObjetivo)]
        );
        return objetivos.map((objetivo) => ({
            ...objetivo,
            recetasObjetivo: filas.filter((fila) => fila.idObjetivo === objetivo.idObjetivo).map((fila) => fila.idReceta)
        }));
    }
}
