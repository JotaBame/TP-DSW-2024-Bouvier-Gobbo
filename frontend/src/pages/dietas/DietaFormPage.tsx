// Casos de uso "Usuario arma dieta" y "Usuario consulta dieta semanal".
// La semana se edita en pantalla y se guarda entera al final. Cada día se compara con las
// calorías diarias que necesita el usuario: si se aleja más de un 5% se avisa, sin impedir guardarla.
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Plus, Save, TriangleAlert, X } from 'lucide-react';
import { useSesion } from '../../auth/SesionContext';
import { useConfirmacion } from '../../hooks/useConfirmacion';
import { CodigoCompartir } from '../../components/CodigoCompartir';
import { Insignia } from '../../components/ui/Tarjeta';
import { fueraDeMargen, kcalDiarias } from '../../lib/calorias';
import { comidasServicio, dietasServicio } from '../../api/servicios';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Campo, Selector } from '../../components/ui/Campo';
import { EncabezadoPagina, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { erroresPorCampo } from '../../lib/errores';
import { DIAS, formatearKcal, hoyLocal, NOMBRE_DIA } from '../../lib/formato';
import type { DiaOTodos, DiaSemana } from '../../models';

/** Una ComidaDieta en el formulario. "clave" identifica la fila en pantalla aunque todavía no tenga id. */
interface FilaComidaDieta {
  clave: string;
  id?: number;
  comidaId: number;
  diaSemana: DiaSemana;
  horario: string;
}

/** Horario que se propone al agregar una comida. */
const HORARIO_INICIAL = '08:00';

let siguienteClave = 0;
const nuevaClave = () => `nuevo-${++siguienteClave}`;

export function DietaFormPage() {
  const { id } = useParams();
  const esNueva = id === undefined;
  const navegar = useNavigate();
  const avisar = useAvisos();
  const { usuario } = useSesion();
  const { conConfirmacion, dialogoConfirmacion } = useConfirmacion();

  const comidas = useCarga(() => comidasServicio.listar(), []);
  const dieta = useCarga(() => (esNueva ? Promise.resolve(null) : dietasServicio.obtener(Number(id))), [id]);

  const [pesoObjetivo, setPesoObjetivo] = useState('');
  const [objetivoDieta, setObjetivoDieta] = useState('');
  const [duracion, setDuracion] = useState('');
  const [filas, setFilas] = useState<FilaComidaDieta[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  // Formulario para agregar una comida a un día o a todos.
  const [nuevaComida, setNuevaComida] = useState('');
  const [nuevoDia, setNuevoDia] = useState<DiaOTodos>('todos');
  const [nuevoHorario, setNuevoHorario] = useState(HORARIO_INICIAL);

  useEffect(() => {
    if (!dieta.datos) return;
    setPesoObjetivo(String(dieta.datos.pesoObjetivo));
    setObjetivoDieta(dieta.datos.objetivoDieta);
    setDuracion(dieta.datos.duracionEnDias === null ? '' : String(dieta.datos.duracionEnDias));
    setFilas(dieta.datos.semana.flatMap((d) => d.comidas.map((c) => ({ clave: `id-${c.id}`, id: c.id, comidaId: c.comidaId, diaSemana: d.diaSemana, horario: c.horario }))));
  }, [dieta.datos]);

  const comidaPorId = useMemo(() => new Map((comidas.datos ?? []).map((c) => [c.id, c])), [comidas.datos]);
  // Las calorías diarias con el peso objetivo que se está escribiendo (sin peso cargado, el backend usa el objetivo).
  const objetivo = Number(pesoObjetivo);
  const kcalObjetivo = usuario && objetivo > 0 ? kcalDiarias(usuario, usuario.peso ?? objetivo, objetivo, hoyLocal()) : null;

  function agregar() {
    if (!nuevaComida) return;
    // "Todos los días" crea una fila por día; después cada día se puede cambiar por separado.
    const dias = nuevoDia === 'todos' ? DIAS : [nuevoDia];
    setFilas([...filas, ...dias.map((diaSemana) => ({ clave: nuevaClave(), comidaId: Number(nuevaComida), diaSemana, horario: nuevoHorario }))]);
  }

  const cambiarHorario = (clave: string, horario: string) => setFilas(filas.map((l) => (l.clave === clave ? { ...l, horario } : l)));
  const sacar = (clave: string) => setFilas(filas.filter((l) => l.clave !== clave));

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setErrores({});
    if (filas.length === 0) {
      setErrores({ comidas: 'Agregá al menos una comida a la semana.' });
      return;
    }
    setGuardando(true);
    const datos = {
      pesoObjetivo: Number(pesoObjetivo),
      objetivoDieta,
      duracionEnDias: duracion === '' ? null : Number(duracion),
      comidas: filas.map(({ id: idComidaDieta, comidaId, diaSemana, horario }) => ({ id: idComidaDieta, comidaId, diaSemana, horario })),
    };
    try {
      const resultado = await conConfirmacion((confirmar) => (esNueva ? dietasServicio.crear(datos) : dietasServicio.modificar(Number(id), datos, confirmar)));
      if (resultado.cancelado) return;
      avisar('exito', esNueva ? 'Dieta creada.' : 'Dieta guardada.');
      // El aviso del 5% no impide guardar: se muestra después, para que lo tenga en cuenta.
      if (resultado.valor.avisos.length > 0) avisar('advertencia', resultado.valor.avisos.join(' '));
      navegar(`/dietas/${resultado.valor.id}`);
    } catch (err) {
      setErrores(erroresPorCampo(err));
      avisar('error', mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  }

  if (comidas.cargando || dieta.cargando) return <Cargando />;
  const error = comidas.error ?? dieta.error;
  if (error) return <MensajeError mensaje={error} onReintentar={() => (comidas.error ? comidas.recargar() : dieta.recargar())} />;

  return (
    <>
      <Link to="/dietas" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Mis dietas
      </Link>
      <EncabezadoPagina
        titulo={esNueva ? 'Nueva dieta' : dieta.datos?.objetivoDieta || 'Dieta'}
        descripcion={
          dieta.datos && (
            <span className="flex flex-wrap items-center gap-3">
              {dieta.datos.seguida && <Insignia tono="verde">La que seguís</Insignia>}
              <CodigoCompartir codigo={dieta.datos.codigoCompartir} que="dieta" />
            </span>
          )
        }
      />

      <form onSubmit={guardar} className="space-y-6">
        <Tarjeta className="grid gap-4 p-5 sm:grid-cols-[1fr_11rem_11rem]">
          <Campo etiqueta="Objetivo de la dieta" required maxLength={200} value={objetivoDieta} onChange={(e) => setObjetivoDieta(e.target.value)} error={errores.objetivoDieta} placeholder="Volumen" />
          <Campo etiqueta="Peso objetivo (kg)" type="number" required min="1" max="500" step="0.1" value={pesoObjetivo} onChange={(e) => setPesoObjetivo(e.target.value)} error={errores.pesoObjetivo} />
          <Campo
            etiqueta="Duración (días)"
            type="number"
            inputMode="numeric"
            min="1"
            max="3650"
            step="1"
            value={duracion}
            onChange={(e) => setDuracion(e.target.value)}
            error={errores.duracionEnDias}
            ayuda="Opcional. Vacío: sin fin."
          />
          {kcalObjetivo !== null && (
            <p className="text-sm text-slate-600 sm:col-span-3">
              Con ese peso objetivo necesitás <span className="font-semibold text-marca-700">{formatearKcal(kcalObjetivo)}</span> por día. Cada día de la semana se compara con eso.
            </p>
          )}
        </Tarjeta>

        <Tarjeta className="grid gap-3 p-5 sm:grid-cols-[1fr_12rem_8rem_auto] sm:items-end">
          <Selector etiqueta="Comida" value={nuevaComida} onChange={(e) => setNuevaComida(e.target.value)}>
            <option value="">Elegí una comida</option>
            {comidas.datos?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre} ({formatearKcal(c.calorias)})
              </option>
            ))}
          </Selector>
          <Selector etiqueta="Día" value={nuevoDia} onChange={(e) => setNuevoDia(e.target.value as DiaOTodos)}>
            <option value="todos">Todos los días</option>
            {DIAS.map((d) => (
              <option key={d} value={d}>
                {NOMBRE_DIA[d]}
              </option>
            ))}
          </Selector>
          <Campo etiqueta="Horario" type="time" value={nuevoHorario} onChange={(e) => setNuevoHorario(e.target.value)} />
          <Boton type="button" variante="secundario" icono={<Plus className="size-4" />} onClick={agregar} disabled={!nuevaComida}>
            Agregar
          </Boton>
          {comidas.datos?.length === 0 && (
            <p className="text-sm text-slate-500 sm:col-span-4">
              No tenés comidas todavía. <Link to="/comidas/nueva" className="font-medium text-marca-600">Armá una</Link>.
            </p>
          )}
        </Tarjeta>

        {errores.comidas && <p className="text-sm text-rose-600">{errores.comidas}</p>}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
          {DIAS.map((dia) => {
            const delDia = filas.filter((l) => l.diaSemana === dia).sort((a, b) => a.horario.localeCompare(b.horario));
            const calorias = delDia.reduce((t, l) => t + (comidaPorId.get(l.comidaId)?.calorias ?? 0), 0);
            const fuera = kcalObjetivo !== null && delDia.length > 0 && fueraDeMargen(calorias, kcalObjetivo);
            return (
              <Tarjeta key={dia} className={`flex flex-col p-3 ${fuera ? 'ring-amber-300' : ''}`}>
                <div className="mb-2 flex items-baseline justify-between gap-1">
                  <h3 className="font-medium text-slate-900">{NOMBRE_DIA[dia]}</h3>
                  <span className={`text-xs tabular-nums ${fuera ? 'font-medium text-amber-700' : 'text-slate-500'}`}>{formatearKcal(calorias)}</span>
                </div>
                {fuera && (
                  <p className="mb-2 flex items-start gap-1 text-xs text-amber-700">
                    <TriangleAlert className="mt-0.5 size-3 shrink-0" />
                    {calorias < kcalObjetivo! ? 'Le faltan' : 'Se pasa por'} {formatearKcal(Math.abs(calorias - kcalObjetivo!))}
                  </p>
                )}
                <ul className="space-y-2">
                  {delDia.map((l) => {
                    const comida = comidaPorId.get(l.comidaId);
                    return (
                      <li key={l.clave} className="rounded-lg bg-slate-50 p-2">
                        <div className="flex items-start gap-1">
                          <p className="min-w-0 flex-1 text-sm font-medium leading-tight text-slate-800">
                            {comida?.nombre ?? 'Comida'}
                            {comida?.tieneAlimentosDadosDeBaja && <TriangleAlert className="ml-1 inline size-3.5 text-amber-600" aria-label="Tiene un alimento que ya no está" />}
                          </p>
                          <button type="button" onClick={() => sacar(l.clave)} aria-label={`Sacar ${comida?.nombre ?? 'comida'} del ${NOMBRE_DIA[dia]}`} className="rounded p-0.5 text-slate-400 hover:text-rose-600">
                            <X className="size-3.5" />
                          </button>
                        </div>
                        <input
                          type="time"
                          required
                          value={l.horario}
                          onChange={(e) => cambiarHorario(l.clave, e.target.value)}
                          aria-label="Horario"
                          className="mt-1 h-7 w-full rounded border border-slate-200 bg-white px-1.5 text-xs tabular-nums"
                        />
                      </li>
                    );
                  })}
                  {delDia.length === 0 && <li className="py-3 text-center text-xs text-slate-400">Sin comidas</li>}
                </ul>
              </Tarjeta>
            );
          })}
        </div>

        <div className="flex justify-end">
          <Boton type="submit" cargando={guardando} icono={<Save className="size-4" />}>
            {esNueva ? 'Crear dieta' : 'Guardar cambios'}
          </Boton>
        </div>
      </form>
      {dialogoConfirmacion}
    </>
  );
}
