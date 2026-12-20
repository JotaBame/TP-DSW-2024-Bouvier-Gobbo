import { repositorio } from "../../shared/repositorio";
import { Consumo } from "./consumo.entidad.js";
import { pool } from "../../DB/conexiones-mysql.js";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { calcularCalorias } from "../../shared/calorias.js";

//registro del diario con los datos que necesita la pantalla: nombre de lo que se comió y sus calorías
export interface ConsumoCompleto extends Consumo {
    nombre: string
    marca: string | null //solo para alimentos
    unidadMedida: string | null //solo para alimentos; en las recetas la cantidad es la cantidad de recetas
    calorias: number
}

//las calorías de una receta entera se calculan sumando las de sus ingredientes (tabla alimentoReceta)
const SELECT_COMPLETO = `
    SELECT c.*, a.nombre AS nombreAlimento, a.marca, a.unidadMedida, a.calorias AS caloriasPorBase, r.nombre AS nombreReceta,
        (SELECT SUM(ai.calorias * ar.cantidadPorUnidad)
           FROM alimentoReceta ar JOIN alimentos ai ON ai.id = ar.idAlimento
          WHERE ar.idRecetaAsociada = c.idReceta) AS caloriasRecetaPorBase
    FROM consumos c
    LEFT JOIN alimentos a ON a.id = c.idAlimento
    LEFT JOIN receta r ON r.id = c.idReceta`;

export class consumoRepositorio implements repositorio<Consumo> {
    //filtros opcionales: un usuario y un rango de fechas (desde y hasta incluidos)
    public async findAll(filtros: { idUsuario?: number, desde?: string, hasta?: string } = {}): Promise<ConsumoCompleto[]> {
        const condiciones: string[] = [];
        const valores: (number | string)[] = [];
        if (filtros.idUsuario !== undefined) { condiciones.push('c.idUsuario = ?'); valores.push(filtros.idUsuario); }
        if (filtros.desde !== undefined) { condiciones.push('c.fecha >= ?'); valores.push(filtros.desde); }
        if (filtros.hasta !== undefined) { condiciones.push('c.fecha <= ?'); valores.push(filtros.hasta); }
        const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
        const [filas] = await pool.query<RowDataPacket[]>(`${SELECT_COMPLETO} ${where} ORDER BY c.fecha, c.id`, valores);
        return filas.map((fila) => this.completar(fila));
    }
    public async findOne(item: { id: string; }): Promise<ConsumoCompleto | undefined> {
        const id = Number.parseInt(item.id);
        const [filas] = await pool.query<RowDataPacket[]>(`${SELECT_COMPLETO} WHERE c.id = ?`, [id]);
        if (filas.length === 0) {
            return undefined;
        }
        return this.completar(filas[0]);
    }
    public async add(consumoInput: Consumo): Promise<ConsumoCompleto | undefined> {
        //el id lo genera la base de datos
        const { id, ...resto } = consumoInput;
        const [result] = await pool.query<ResultSetHeader>('INSERT INTO consumos SET ?', [resto]);
        return this.findOne({ id: String(result.insertId) });
    }
    public async update(id: string, item: Consumo): Promise<ConsumoCompleto | undefined> {
        const consumoID = Number.parseInt(id);
        const { id: _id, ...resto } = item;
        const [result] = await pool.query<ResultSetHeader>('UPDATE consumos SET ? WHERE id = ?', [resto, consumoID]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return this.findOne({ id });
    }
    public async delete(item: { id: string; }): Promise<Consumo | undefined> {
        const id = Number.parseInt(item.id);
        const [result] = await pool.query<ResultSetHeader>('DELETE FROM consumos WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return undefined;
        }
        return { id } as Consumo;
    }

    //arma el registro con el nombre y las calorías de lo que se comió
    private completar(fila: RowDataPacket): ConsumoCompleto {
        const esReceta = fila.idReceta !== null;
        return {
            id: fila.id,
            idUsuario: fila.idUsuario,
            fecha: fila.fecha,
            momento: fila.momento,
            idAlimento: fila.idAlimento,
            idReceta: fila.idReceta,
            cantidad: fila.cantidad,
            nombre: esReceta ? fila.nombreReceta : fila.nombreAlimento,
            marca: esReceta ? null : fila.marca,
            unidadMedida: esReceta ? null : fila.unidadMedida,
            //caloriasRecetaPorBase ya viene multiplicada por cada cantidad de ingrediente: por eso calcularCalorias la divide por 100
            calorias: esReceta
                ? calcularCalorias(fila.caloriasRecetaPorBase ?? 0, fila.cantidad)
                : calcularCalorias(fila.caloriasPorBase, fila.cantidad),
        };
    }
}
