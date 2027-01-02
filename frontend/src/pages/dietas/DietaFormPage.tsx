// Casos de uso "Usuario arma dieta" y "Usuario consulta dieta semanal".
// Día por día se eligen las comidas, de las que armó el usuario, y el horario de cada una. Una comida se
// puede copiar a todos los días a la misma hora.
// La semana se edita en pantalla y se guarda entera al final. Cada día se compara con las
// calorías diarias que necesita el usuario: si se aleja más del margen (2,5 %) se avisa, sin impedir guardarla.
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ChevronDown, Copy, Plus, Save, TriangleAlert, UtensilsCrossed, X } from 'lucide-react';
import { useSesion } from '../../auth/SesionContext';
import { useConfirmacion } from '../../hooks/useConfirmacion';
import { CodigoCompartir } from '../../components/CodigoCompartir';
import { fueraDeMargen, kcalDiarias } from '../../lib/calorias';
import { comidasServicio, dietasServicio } from '../../api/servicios';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Campo, Selector } from '../../components/ui/Campo';
import { Dialogo } from '../../components/ui/Dialogo';
import { SelectorHorario } from '../../components/ui/SelectorHorario';
import { EncabezadoPagina, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { erroresPorCampo } from '../../lib/errores';
import { DIAS, formatearKcal, formatearNumero, hoyLocal, NOMBRE_DIA, porHorarioYCalorias } from '../../lib/formato';
import { macrosDe, macrosDiarios, type ClaveMacro } from '../../lib/macros';
import { colorNutriente, ordenarNutrientes } from '../../lib/nutrientes';
import { MacrosDelDia } from '../../components/MacrosDelDia';
import { enLista } from '../../lib/texto';
import type { Comida, ComidaResumen, DiaSemana, TipoNutriente } from '../../models';

/** Una ComidaDieta en el formulario. "clave" identifica la fila en pantalla aunque todavía no tenga id. */
interface FilaComidaDieta {
  clave: string;
  id?: number;
  comidaId: number;
  diaSemana: DiaSemana;
  horario: string;
}

/** Desde qué hora se propone un horario al agregar una comida a un día. */
const HORA_INICIAL = 8;

/** El primer horario en punto, desde las 8, que el día todavía no usa. */
function horarioLibre(filas: FilaComidaDieta[]): string {
  const usados = new Set(filas.map((f) => f.horario));
  for (let i = 0; i < 24; i++) {
    const horario = `${String((HORA_INICIAL + i) % 24).padStart(2, '0')}:00`;
    if (!usados.has(horario)) return horario;
  }
  return `${String(HORA_INICIAL).padStart(2, '0')}:00`;
}

let siguienteClave = 0;
const nuevaClave = () => `nuevo-${++siguienteClave}`;

export function DietaFormPage() {
  const { id } = useParams();
  const esNueva = id === undefined;
  const navegar = useNavigate();
  const avisar = useAvisos();
  const { usuario } = useSesion();
  const { conConfirmacion, dialogoConfirmacion } = useConfirmacion();

  const misComidas = useCarga(() => comidasServicio.listar(), []);
  const dieta = useCarga(() => (esNueva ? Promise.resolve(null) : dietasServicio.obtener(Number(id))), [id]);

  const [pesoObjetivo, setPesoObjetivo] = useState('');
  const [objetivoDieta, setObjetivoDieta] = useState('');
  const [duracion, setDuracion] = useState('');
  const [filas, setFilas] = useState<FilaComidaDieta[]>([]);
  const [abiertos, setAbiertos] = useState<Set<DiaSemana>>(new Set(['lunes']));
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  /**
   * Una comida que se va a copiar a todos los días pisando otras del mismo horario: se pregunta por cada una,
   * de a una ("indice"). "reemplazar" junta las que ya se aceptó reemplazar.
   */
  const [aCopiar, setACopiar] = useState<{ clave: string; pisa: FilaComidaDieta[]; indice: number; reemplazar: string[] } | null>(null);

  useEffect(() => {
    if (!dieta.datos) return;
    setPesoObjetivo(String(dieta.datos.pesoObjetivo));
    setObjetivoDieta(dieta.datos.objetivoDieta);
    setDuracion(dieta.datos.duracionEnDias === null ? '' : String(dieta.datos.duracionEnDias));
    const guardadas = dieta.datos.semana.flatMap((d) => d.comidas.map((c) => ({ clave: `id-${c.id}`, id: c.id, comidaId: c.comidaId, diaSemana: d.diaSemana, horario: c.horario })));
    setFilas(guardadas);
    setAbiertos(new Set());
  }, [dieta.datos]);

  const comidaPorId = useMemo(() => new Map((misComidas.datos ?? []).map((c) => [c.id, c])), [misComidas.datos]);
  const detalles = useDetallesDeComidas([...new Set(filas.map((f) => f.comidaId))]);

  // Las calorías diarias con el peso objetivo que se está escribiendo (sin peso cargado, el backend usa el objetivo).
  const objetivo = Number(pesoObjetivo);
  const kcalObjetivo = usuario && objetivo > 0 ? kcalDiarias(usuario, usuario.peso ?? objetivo, objetivo, hoyLocal()) : null;
  const macrosObjetivo = kcalObjetivo !== null ? macrosDiarios(kcalObjetivo, usuario?.peso ?? objetivo) : null;

  const agregarADia = (diaSemana: DiaSemana, comidaId: number, horario: string) => setFilas([...filas, { clave: nuevaClave(), comidaId, diaSemana, horario }]);
  const cambiarHorario = (clave: string, horario: string) => setFilas(filas.map((f) => (f.clave === clave ? { ...f, horario } : f)));
  const sacarDeDia = (clave: string) => setFilas(filas.filter((f) => f.clave !== clave));
  const cambiarComida = (clave: string, comidaId: number) => setFilas(filas.map((f) => (f.clave === clave ? { ...f, comidaId } : f)));

  /**
   * Copia una comida a los otros seis días, a la misma hora. Donde ya está a esa hora no cambia nada.
   * Si otro día tiene otra comida a esa hora, pregunta por cada una si se reemplaza. La que no se reemplaza queda,
   * y ese día no recibe la copia.
   */
  function pedirCopia(clave: string) {
    const f = filas.find((x) => x.clave === clave);
    if (!f) return;
    const pisa = filas
      .filter((x) => x.diaSemana !== f.diaSemana && x.horario === f.horario && x.comidaId !== f.comidaId)
      .sort((x, y) => DIAS.indexOf(x.diaSemana) - DIAS.indexOf(y.diaSemana));
    if (pisa.length > 0) setACopiar({ clave, pisa, indice: 0, reemplazar: [] });
    else copiarATodos(clave, []);
  }

  /** La respuesta a la ventana de una comida que se pisaría: pasa a la siguiente o, con la última, copia. */
  function responderCopia(reemplazarEsta: boolean) {
    if (!aCopiar) return;
    const { clave, pisa, indice } = aCopiar;
    const reemplazar = reemplazarEsta ? [...aCopiar.reemplazar, pisa[indice].clave] : aCopiar.reemplazar;
    if (indice + 1 < pisa.length) setACopiar({ ...aCopiar, indice: indice + 1, reemplazar });
    else copiarATodos(clave, reemplazar);
  }

  function copiarATodos(clave: string, reemplazar: string[]) {
    setACopiar(null);
    const f = filas.find((x) => x.clave === clave);
    if (!f) return;
    // Salen las comidas que se aceptó reemplazar, y entra la copia en cada día que no tiene otra a esa hora.
    const quedan = filas.filter((x) => !reemplazar.includes(x.clave));
    const sinCopia = DIAS.filter((d) => d !== f.diaSemana && quedan.some((x) => x.diaSemana === d && x.horario === f.horario && x.comidaId !== f.comidaId));
    const nuevas = DIAS.filter((d) => d !== f.diaSemana && !quedan.some((x) => x.diaSemana === d && x.horario === f.horario)).map((diaSemana) => ({
      clave: nuevaClave(),
      comidaId: f.comidaId,
      diaSemana,
      horario: f.horario,
    }));
    setFilas([...quedan, ...nuevas]);
    const nombre = comidaPorId.get(f.comidaId)?.nombre ?? 'La comida';
    const excepto = sinCopia.length === 0 ? '' : ` menos el ${enLista(sinCopia.map((d) => NOMBRE_DIA[d].toLowerCase()))}`;
    avisar('exito', `${nombre} quedó a las ${f.horario} todos los días${excepto}.`);
  }

  const alternar = (dia: DiaSemana) =>
    setAbiertos((actuales) => {
      const siguientes = new Set(actuales);
      if (siguientes.has(dia)) siguientes.delete(dia);
      else siguientes.add(dia);
      return siguientes;
    });

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setErrores({});
    if (filas.length === 0) {
      setErrores({ comidas: 'Poné al menos una comida en algún día de la semana.' });
      return;
    }
    setGuardando(true);
    const datos = {
      pesoObjetivo: Number(pesoObjetivo),
      // Vacío: el backend le pone "Dieta 1", "Dieta 2"...
      objetivoDieta: objetivoDieta.trim(),
      duracionEnDias: duracion === '' ? null : Number(duracion),
      comidas: filas.map(({ id: idComidaDieta, comidaId, diaSemana, horario }) => ({ id: idComidaDieta, comidaId, diaSemana, horario })),
    };
    try {
      const resultado = await conConfirmacion((confirmar) => (esNueva ? dietasServicio.crear(datos) : dietasServicio.modificar(Number(id), datos, confirmar)));
      if (resultado.cancelado) return;
      // Los días que se alejan del margen ya se ven marcados en cada día, con cuánto falta o sobra.
      avisar('exito', esNueva ? 'Dieta creada.' : 'Dieta guardada.');
      navegar(`/dietas/${resultado.valor.id}`);
    } catch (err) {
      setErrores(erroresPorCampo(err));
      avisar('error', mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  }

  if (misComidas.cargando || dieta.cargando) return <Cargando />;
  const error = misComidas.error ?? dieta.error;
  if (error) return <MensajeError mensaje={error} onReintentar={() => (misComidas.error ? misComidas.recargar() : dieta.recargar())} />;
  const copiada = aCopiar && filas.find((x) => x.clave === aCopiar.clave);
  const pisada = aCopiar?.pisa[aCopiar.indice];

  return (
    <>
      <Link
        to="/dietas"
        className="mb-6 flex w-full items-center gap-2 rounded-xl bg-gris/20 px-4 py-3 text-sm font-medium text-slate-700 ring-1 ring-gris/40 transition hover:bg-gris/35 hover:text-slate-900"
      >
        <ArrowLeft className="size-4" /> Volver a Mis dietas
      </Link>
      <EncabezadoPagina
        titulo={esNueva ? 'Nueva dieta' : dieta.datos?.objetivoDieta || 'Dieta'}
        alLado={dieta.datos?.seguida && <Insignia tono="verde">La que seguís</Insignia>}
        descripcion={dieta.datos && <CodigoCompartir codigo={dieta.datos.codigoCompartir} que="dieta" />}
      />

      <form onSubmit={guardar} className="space-y-6">
        <Tarjeta className="p-5">
          <div className="flex flex-wrap items-start gap-4">
            <Campo
              className="min-w-56 flex-1"
              etiqueta="Objetivo de la dieta"
              aclaracion="(opcional)"
              maxLength={200}
              value={objetivoDieta}
              onChange={(e) => setObjetivoDieta(e.target.value)}
              error={errores.objetivoDieta}
            />
            <Campo className="w-36" etiqueta="Peso objetivo" sufijo="kg" type="number" required min="1" max="500" step="0.1" value={pesoObjetivo} onChange={(e) => setPesoObjetivo(e.target.value)} error={errores.pesoObjetivo} />
            <Campo
              className="w-36"
              etiqueta="Duración"
              aclaracion="(opcional)"
              sufijo="días"
              type="number"
              inputMode="numeric"
              min="1"
              max="3650"
              step="1"
              value={duracion}
              onChange={(e) => setDuracion(e.target.value)}
              error={errores.duracionEnDias}
            />
          </div>
          {kcalObjetivo !== null && (
            <div className="mt-4 space-y-2">
              <p className="inline-flex rounded-lg bg-marca-50 px-3 py-1.5 text-sm font-semibold text-marca-800 ring-1 ring-marca-200">Objetivo: {formatearKcal(kcalObjetivo)} diarias</p>
              {macrosObjetivo && <MacrosDelDia objetivo={macrosObjetivo} className="px-1" />}
            </div>
          )}
        </Tarjeta>

        <section>
          <h2 className="mb-1 font-medium text-slate-900">Los días de la semana</h2>
          <p className="mb-3 text-sm text-slate-500">Abrí cada día y poné tus comidas en el horario que quieras.</p>
          {misComidas.datos?.length === 0 && (
            <p className="mb-3 text-sm text-slate-600">
              No tenés comidas todavía.{' '}
              <Link to="/comidas/nueva" className="font-medium text-marca-700 hover:underline">
                Armá tu primera comida
              </Link>
              .
            </p>
          )}
          {errores.comidas && <p className="mb-3 text-sm text-rose-600">{errores.comidas}</p>}
          <div className="space-y-3">
            {DIAS.map((dia) => (
              <DiaDeLaDieta
                key={dia}
                dia={dia}
                filas={porHorarioYCalorias(
                  filas.filter((f) => f.diaSemana === dia),
                  (f) => comidaPorId.get(f.comidaId)?.calorias ?? 0,
                )}
                abierto={abiertos.has(dia)}
                onAlternar={() => alternar(dia)}
                misComidas={misComidas.datos ?? []}
                comidaPorId={comidaPorId}
                detalles={detalles}
                kcalObjetivo={kcalObjetivo}
                macrosObjetivo={macrosObjetivo}
                onAgregar={(comidaId, horario) => agregarADia(dia, comidaId, horario)}
                onHorario={cambiarHorario}
                onSacar={sacarDeDia}
                onCambiarComida={cambiarComida}
                onCopiar={pedirCopia}
              />
            ))}
          </div>
        </section>

        <div className="flex justify-end">
          <Boton type="submit" tamanio="lg" cargando={guardando} icono={<Save className="size-4" />}>
            {esNueva ? 'Crear dieta' : 'Guardar cambios'}
          </Boton>
        </div>
      </form>

      <Dialogo
        abierto={aCopiar !== null}
        titulo={`¿Reemplazar ${(pisada && comidaPorId.get(pisada.comidaId)?.nombre) ?? 'la comida'} del ${pisada ? NOMBRE_DIA[pisada.diaSemana].toLowerCase() : ''}?`}
        textoConfirmar="Reemplazar"
        onConfirmar={() => responderCopia(true)}
        onCancelar={() => responderCopia(false)}
      >
        A las {pisada?.horario} va a quedar {(copiada && comidaPorId.get(copiada.comidaId)?.nombre) ?? 'la comida copiada'}.
        {aCopiar && aCopiar.pisa.length > 1 && ` (${aCopiar.indice + 1} de ${aCopiar.pisa.length})`}
      </Dialogo>
      {dialogoConfirmacion}
    </>
  );
}

/** Trae el detalle (con nutrientes) de las comidas de la dieta, y solo las que faltan. */
function useDetallesDeComidas(ids: number[]): Map<number, Comida> {
  const [detalles, setDetalles] = useState<Map<number, Comida>>(new Map());
  const faltan = ids.filter((c) => !detalles.has(c)).join(',');
  useEffect(() => {
    if (!faltan) return;
    let vigente = true;
    void Promise.all(faltan.split(',').map((c) => comidasServicio.obtener(Number(c))))
      .then((nuevas) => {
        if (!vigente) return;
        setDetalles((actuales) => new Map([...actuales, ...nuevas.map((c) => [c.id, c] as const)]));
      })
      // Sin el detalle solo se pierde el aporte de nutrientes del día; las calorías salen del listado.
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [faltan]);
  return detalles;
}

interface PropsDia {
  dia: DiaSemana;
  filas: FilaComidaDieta[];
  abierto: boolean;
  onAlternar: () => void;
  /** Todas las comidas del usuario, para elegir. */
  misComidas: ComidaResumen[];
  comidaPorId: Map<number, ComidaResumen>;
  detalles: Map<number, Comida>;
  kcalObjetivo: number | null;
  macrosObjetivo: Record<ClaveMacro, number> | null;
  onAgregar: (comidaId: number, horario: string) => void;
  onHorario: (clave: string, horario: string) => void;
  onSacar: (clave: string) => void;
  onCambiarComida: (clave: string, comidaId: number) => void;
  /** Copia una comida de este día a todos los demás, a la misma hora. */
  onCopiar: (clave: string) => void;
}

function DiaDeLaDieta({ dia, filas, abierto, onAlternar, misComidas, comidaPorId, detalles, kcalObjetivo, macrosObjetivo, onAgregar, onHorario, onSacar, onCambiarComida, onCopiar }: PropsDia) {
  const [comidaId, setComidaId] = useState('');
  // Vacío mientras la persona no elige una hora: se propone la primera libre con las comidas que el día tiene ahora
  // (cambian al cargar la dieta o al copiar una comida a todos los días). Después de agregar queda la hora usada.
  const [horarioElegido, setHorarioElegido] = useState('');
  const horario = horarioElegido || horarioLibre(filas);
  const calorias = filas.reduce((t, f) => t + (comidaPorId.get(f.comidaId)?.calorias ?? 0), 0);
  const fuera = kcalObjetivo !== null && filas.length > 0 && fueraDeMargen(calorias, kcalObjetivo);
  // Cuánto le falta o le sobra al día para el objetivo, para decirlo en el aviso.
  const diferencia = kcalObjetivo === null ? 0 : calorias - kcalObjetivo;
  const textoDiferencia = `${diferencia < 0 ? 'Faltan' : 'Sobran'} ${formatearKcal(Math.abs(diferencia))}`;
  const nutrientes = useMemo(() => {
    const suma = new Map<number, { nombre: string; unidadMedida: string; tipo: TipoNutriente; cantidad: number }>();
    for (const f of filas) {
      for (const n of detalles.get(f.comidaId)?.nutrientes ?? []) {
        const previo = suma.get(n.id);
        suma.set(n.id, { nombre: n.nombre, unidadMedida: n.unidadMedida, tipo: n.tipo, cantidad: (previo?.cantidad ?? 0) + n.cantidad });
      }
    }
    return ordenarNutrientes([...suma.values()]);
  }, [filas, detalles]);
  const idPanel = `dia-${dia}`;

  return (
    <Tarjeta className={`overflow-hidden ${fuera ? 'ring-amber-300' : ''}`}>
      <div className="flex items-center gap-2 pr-3">
        <button type="button" onClick={onAlternar} aria-expanded={abierto} aria-controls={idPanel} className="group flex min-w-0 flex-1 items-center gap-3 py-4 pr-2 pl-4 text-left hover:bg-slate-50 sm:pl-5">
          <ChevronDown className={`size-5 shrink-0 text-slate-400 transition group-hover:text-slate-700 ${abierto ? 'rotate-180' : ''}`} />
          <span className="font-semibold text-slate-900 sm:w-24">{NOMBRE_DIA[dia]}</span>
          <span className="hidden text-base text-slate-700 sm:inline">
            {filas.length === 0 ? 'Sin comidas' : `${filas.length} ${filas.length === 1 ? 'comida' : 'comidas'}`}
          </span>
          <span className="ml-auto flex flex-col items-end text-right">
            <span className={`text-sm whitespace-nowrap tabular-nums ${fuera ? 'font-medium text-amber-700' : 'text-slate-600'}`}>
              {fuera && <TriangleAlert className="mr-1 inline size-4 align-[-3px]" />}
              {formatearKcal(calorias)}
            </span>
            {fuera && <span className="text-xs whitespace-nowrap text-amber-700">{textoDiferencia}</span>}
          </span>
        </button>
      </div>

      {abierto && (
        <div id={idPanel} className="space-y-2 border-t border-slate-100 px-5 pt-2 pb-3">
          {fuera && (
            <p className="flex items-start gap-1.5 text-sm text-amber-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              {diferencia < 0 ? 'Faltan' : 'Sobran'} {formatearKcal(Math.abs(diferencia))}.
            </p>
          )}

          {macrosObjetivo && filas.length > 0 && <MacrosDelDia objetivo={macrosObjetivo} actual={macrosDe(nutrientes)} enFila className="py-1" />}

          {filas.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {filas.map((f) => {
                const comida = comidaPorId.get(f.comidaId);
                return (
                  // En el celular el horario va abajo del nombre; en la compu, a la izquierda.
                  <li key={f.clave} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-2 gap-y-1.5 py-2 sm:grid-cols-[auto_1fr_auto_auto_auto] sm:gap-x-3">
                    <div className="order-last col-span-4 sm:order-none sm:col-span-1">
                      <SelectorHorario etiqueta={`Horario de ${comida?.nombre ?? 'la comida'}`} valor={f.horario} onCambio={(h) => onHorario(f.clave, h)} />
                    </div>
                    <span className="flex min-w-0 items-center gap-1">
                      <CambiarComida
                        etiqueta={`Comida del ${NOMBRE_DIA[dia].toLowerCase()} a las ${f.horario}`}
                        valor={f.comidaId}
                        misComidas={misComidas}
                        onCambio={(id) => onCambiarComida(f.clave, id)}
                      />
                      {comida?.tieneAlimentosDadosDeBaja && <TriangleAlert className="inline size-4 shrink-0 text-amber-600" aria-label="Tiene un alimento que ya no está" />}
                    </span>
                    <span className="text-sm tabular-nums text-slate-500">{comida && formatearKcal(comida.calorias)}</span>
                    <button
                      type="button"
                      onClick={() => onCopiar(f.clave)}
                      title="Poner esta comida todos los días a esta hora"
                      aria-label={`Poner ${comida?.nombre ?? 'la comida'} todos los días a las ${f.horario}`}
                      className="inline-flex items-center gap-1 rounded-lg p-1.5 text-xs font-medium text-slate-500 hover:bg-marca-50 hover:text-marca-700"
                    >
                      <Copy className="size-4" />
                      <span className="hidden md:inline">Copiar a todos</span>
                    </button>
                    <button type="button" onClick={() => onSacar(f.clave)} aria-label={`Sacar ${comida?.nombre ?? 'la comida'} del ${NOMBRE_DIA[dia].toLowerCase()}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600">
                      <X className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {misComidas.length === 0 ? (
            <p className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-500">
              <UtensilsCrossed className="size-4" /> Primero armá una comida en Mis comidas.
            </p>
          ) : (
            <div className="flex flex-wrap items-end gap-3 rounded-xl bg-slate-50 p-3">
              <Selector className="min-w-48 flex-1" etiqueta="Comida" value={comidaId} onChange={(e) => setComidaId(e.target.value)}>
                <option value="">Elegí una comida</option>
                {misComidas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({formatearKcal(c.calorias)})
                  </option>
                ))}
              </Selector>
              <SelectorHorario etiqueta="Horario" etiquetaVisible valor={horario} onCambio={setHorarioElegido} />
              <Boton
                variante="secundario"
                icono={<Plus className="size-4" />}
                disabled={!comidaId}
                onClick={() => {
                  onAgregar(Number(comidaId), horario);
                  setComidaId('');
                  setHorarioElegido(horario);
                }}
              >
                Agregar al {NOMBRE_DIA[dia].toLowerCase()}
              </Boton>
            </div>
          )}

          {nutrientes.length > 0 && (
            <details className="group rounded-xl ring-1 ring-slate-100">
              <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                Aporte nutricional del día
                <ChevronDown className="size-4 text-slate-400 transition group-open:rotate-180" />
              </summary>
              <dl className="grid gap-x-6 gap-y-1.5 px-3 pb-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {nutrientes.map((n) => (
                  <div key={n.nombre} className="flex justify-between gap-3 border-b border-slate-100 pb-1">
                    <dt className={colorNutriente(n.nombre)}>{n.nombre}</dt>
                    <dd className="font-medium tabular-nums text-slate-900">
                      {formatearNumero(n.cantidad)} {n.unidadMedida}
                    </dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
        </div>
      )}
    </Tarjeta>
  );
}

/** El nombre de la comida como una lista desplegable (con su flecha), para cambiarla sin sacarla. */
function CambiarComida({ etiqueta, valor, misComidas, onCambio }: { etiqueta: string; valor: number; misComidas: ComidaResumen[]; onCambio: (comidaId: number) => void }) {
  return (
    <span className="relative inline-flex min-w-0 items-center">
      <select
        aria-label={etiqueta}
        value={valor}
        onChange={(e) => onCambio(Number(e.target.value))}
        className="min-w-0 cursor-pointer appearance-none truncate rounded-lg border-0 bg-transparent py-1 pr-7 pl-1.5 font-medium text-slate-800 hover:bg-slate-100 focus:ring-2 focus:ring-marca-500 focus:outline-none"
      >
        {/* Si la comida ya no está en la lista (por ejemplo, se borró), igual se muestra. */}
        {!misComidas.some((c) => c.id === valor) && <option value={valor}>Comida</option>}
        {misComidas.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 size-4 text-slate-900" />
    </span>
  );
}
