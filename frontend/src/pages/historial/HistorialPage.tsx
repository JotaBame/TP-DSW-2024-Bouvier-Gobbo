// Historial: los días anteriores (hasta 3 meses, lo que guarda el sistema), con lo que se
// marcó en cada comida, las calorías y los nutrientes de ese día.
import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, ChevronRight, CircleCheck, CircleDashed, CircleX, History } from 'lucide-react';
import { seguimientoServicio } from '../../api/servicios';
import { useSesion } from '../../auth/SesionContext';
import { useCarga } from '../../hooks/useCarga';
import { AnilloProgreso } from '../../components/ui/AnilloProgreso';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Campo } from '../../components/ui/Campo';
import { EncabezadoPagina, EstadoVacio, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { formatearFecha, formatearKcal, formatearNumero, hoyLocal, NOMBRE_DIA, restarMeses, sumarDias, porHorarioYCalorias } from '../../lib/formato';
import { macrosDe, macrosDiarios } from '../../lib/macros';
import { colorNutriente, ordenarNutrientes } from '../../lib/nutrientes';
import { MacrosDelDia } from '../../components/MacrosDelDia';
import type { EstadoSeguimiento } from '../../models';

/** Cuántos meses se guardan los seguimientos (igual que en el backend). */
const MESES_GUARDADOS = 3;

const ESTADO: Record<EstadoSeguimiento, { texto: string; icono: typeof CircleCheck; clase: string }> = {
  cumplido: { texto: 'La comiste', icono: CircleCheck, clase: 'text-marca-700' },
  omitido: { texto: 'No la marcaste', icono: CircleX, clase: 'text-slate-400' },
  pendiente: { texto: 'Pendiente', icono: CircleDashed, clase: 'text-amber-600' },
};

export function HistorialPage() {
  const hoy = hoyLocal();
  const primerDia = restarMeses(hoy, MESES_GUARDADOS);
  const [fecha, setFecha] = useState(sumarDias(hoy, -1));
  const { datos, error, cargando, recargar } = useCarga(() => seguimientoServicio.delDia(fecha), [fecha]);
  const { usuario } = useSesion();
  // Lo que hacía falta ese día de proteínas, carbohidratos y grasas (lo calcula el backend con el último peso).
  const macrosObjetivo = datos?.macrosDiarios ?? (datos?.kcalDiarias && usuario?.peso ? macrosDiarios(datos.kcalDiarias, usuario.peso) : null);

  const irA = (nueva: string) => {
    if (nueva >= primerDia && nueva <= hoy) setFecha(nueva);
  };

  return (
    <>
      <EncabezadoPagina titulo="Historial" descripcion={`De los últimos ${MESES_GUARDADOS} meses.`} />

      <Tarjeta className="mb-6 flex flex-wrap items-end gap-3 p-4">
        <Boton variante="secundario" aria-label="Día anterior" onClick={() => irA(sumarDias(fecha, -1))} disabled={fecha <= primerDia}>
          <ChevronLeft className="size-4" />
        </Boton>
        <Campo etiqueta="Día" type="date" min={primerDia} max={hoy} value={fecha} onChange={(e) => e.target.value && irA(e.target.value)} className="w-44" />
        <Boton variante="secundario" aria-label="Día siguiente" onClick={() => irA(sumarDias(fecha, 1))} disabled={fecha >= hoy}>
          <ChevronRight className="size-4" />
        </Boton>
        <p className="pb-2.5 text-sm text-slate-500">
          {datos ? `${NOMBRE_DIA[datos.diaSemana]}, ${formatearFecha(datos.fecha)}` : formatearFecha(fecha)}
        </p>
      </Tarjeta>

      {error ? (
        <MensajeError mensaje={error} onReintentar={recargar} />
      ) : cargando && !datos ? (
        <Cargando />
      ) : !datos || datos.comidas.length === 0 ? (
        <EstadoVacio icono={<History className="size-6" />} titulo="No hay comidas registradas" />
      ) : (
        <div className={`grid grid-cols-1 items-start gap-6 lg:grid-cols-[18rem_1fr] ${cargando ? 'opacity-60' : ''}`}>
          {/* CAJA 1: anillo y calorías (columna izquierda) */}
          <Tarjeta className="flex flex-col items-center gap-4 p-6">
            <AnilloProgreso porcentaje={datos.porcentajeDeComidas} titulo={`${datos.comidasConsumidas} de ${datos.comidasDelDia}`} subtitulo="comidas" tamanio={150} />
            <dl className="w-full space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Comiste</dt>
                <dd className="font-semibold text-slate-900">{formatearKcal(datos.caloriasConsumidas)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">De la dieta</dt>
                <dd className="font-medium text-slate-700">{formatearKcal(datos.caloriasDelDia)}</dd>
              </div>
            </dl>
            {macrosObjetivo && <MacrosDelDia objetivo={macrosObjetivo} actual={macrosDe(datos.nutrientesConsumidos)} className="w-full" />}
          </Tarjeta>

          {/* CAJA 2: lista de comidas (columna derecha) */}
          <Tarjeta className="divide-y divide-slate-100">
            {porHorarioYCalorias(datos.comidas, (c) => c.calorias).map((c) => {
              const estado = ESTADO[c.estado];
              const Icono = estado.icono;
              return (
                <div key={c.seguimientoId} className="flex items-center gap-4 px-5 py-3">
                  <p className="w-12 shrink-0 font-medium tabular-nums text-slate-900">{c.horario}</p>
                  <div className="min-w-0 flex-1">
                    <Link to={`/comidas/${c.comidaId}`} className="block truncate text-slate-900 hover:text-marca-700 hover:underline">
                      {c.nombre}
                    </Link>
                    <p className="text-xs text-slate-500">{formatearKcal(c.calorias)}</p>
                  </div>
                  <span className={`flex items-center gap-1.5 text-sm ${estado.clase}`}>
                    <Icono className="size-4" /> {estado.texto}
                  </span>
                </div>
              );
            })}
          </Tarjeta>

          {/* CAJA 3: nutrientes (abajo, a todo lo ancho) */}
          {datos.nutrientesConsumidos.length > 0 && (
            <Tarjeta className="p-5 lg:col-span-2">
              <h2 className="mb-3 font-medium text-slate-900">Nutrientes de lo que comiste</h2>
              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
                {ordenarNutrientes(datos.nutrientesConsumidos).map((n) => (
                  <div key={n.id} className="flex justify-between gap-3 border-b border-slate-100 pb-1">
                    <dt className={colorNutriente(n.nombre)}>{n.nombre}</dt>
                    <dd className="font-medium tabular-nums text-slate-900">
                      {formatearNumero(n.cantidad)} {n.unidadMedida}
                    </dd>
                  </div>
                ))}
              </dl>
            </Tarjeta>
          )}
        </div>
 
      )}
    </>
  );
}
