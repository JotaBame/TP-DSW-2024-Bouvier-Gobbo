// Casos de uso "Usuario arma dieta" y "Usuario consulta dieta semanal".
// Primero se eligen las comidas de la dieta; después, día por día, en qué horario va cada una.
// La semana se edita en pantalla y se guarda entera al final. Cada día se compara con las
// calorías diarias que necesita el usuario: si se aleja más del margen (2%) se avisa, sin impedir guardarla.
// Las comidas que no quedan en ningún día se sacan de la dieta al guardar (siguen en Mis comidas).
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
import { DIAS, formatearKcal, formatearNumero, hoyLocal, NOMBRE_DIA } from '../../lib/formato';
import type { Comida, ComidaResumen, DiaSemana } from '../../models';

/** Una ComidaDieta en el formulario. "clave" identifica la fila en pantalla aunque todavía no tenga id. */
interface FilaComidaDieta {
  clave: string;
  id?: number;
  comidaId: number;
  diaSemana: DiaSemana;
  horario: string;
}

/** Horario que se propone al agregar una comida a un día. */
const HORARIO_INICIAL = '08:00';

let siguienteClave = 0;
const nuevaClave = () => `nuevo-${++siguienteClave}`;

/** Lo que tiene un día, para compararlo con otro: qué comida a qué hora. */
const firmaDelDia = (filas: FilaComidaDieta[], dia: DiaSemana) =>
  filas
    .filter((f) => f.diaSemana === dia)
    .map((f) => `${f.comidaId}@${f.horario}`)
    .sort()
    .join(',');

/** Los nombres que pone el backend a una dieta sin objetivo. */
const NOMBRE_GENERICO = /^Dieta \d+$/;

/**
 * El nombre que le va a poner el backend si no se escribe uno (misma regla que dieta.controller.ts):
 * "Dieta N" con el primer N que no use otra dieta. Al editar, si ya tenía un nombre así, lo conserva.
 */
function nombreGenerico(usados: string[], actual?: string): string {
  if (actual && NOMBRE_GENERICO.test(actual)) return actual;
  const nombres = new Set(usados);
  let n = 1;
  while (nombres.has(`Dieta ${n}`)) n++;
  return `Dieta ${n}`;
}

export function DietaFormPage() {
  const { id } = useParams();
  const esNueva = id === undefined;
  const navegar = useNavigate();
  const avisar = useAvisos();
  const { usuario } = useSesion();
  const { conConfirmacion, dialogoConfirmacion } = useConfirmacion();

  const misComidas = useCarga(() => comidasServicio.listar(), []);
  const misDietas = useCarga(() => dietasServicio.listar(), []);
  const dieta = useCarga(() => (esNueva ? Promise.resolve(null) : dietasServicio.obtener(Number(id))), [id]);

  const [pesoObjetivo, setPesoObjetivo] = useState('');
  const [objetivoDieta, setObjetivoDieta] = useState('');
  const [duracion, setDuracion] = useState('');
  /** Las comidas de la dieta, en el orden en que se agregaron. */
  const [comidasDieta, setComidasDieta] = useState<number[]>([]);
  const [filas, setFilas] = useState<FilaComidaDieta[]>([]);
  const [abiertos, setAbiertos] = useState<Set<DiaSemana>>(new Set(['lunes']));
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [comidaAAgregar, setComidaAAgregar] = useState('');
  const [aCopiar, setACopiar] = useState<DiaSemana | null>(null);
  const [aSacar, setASacar] = useState<number | null>(null);

  useEffect(() => {
    if (!dieta.datos) return;
    setPesoObjetivo(String(dieta.datos.pesoObjetivo));
    setObjetivoDieta(dieta.datos.objetivoDieta);
    setDuracion(dieta.datos.duracionEnDias === null ? '' : String(dieta.datos.duracionEnDias));
    const guardadas = dieta.datos.semana.flatMap((d) => d.comidas.map((c) => ({ clave: `id-${c.id}`, id: c.id, comidaId: c.comidaId, diaSemana: d.diaSemana, horario: c.horario })));
    setFilas(guardadas);
    setComidasDieta([...new Set(guardadas.map((f) => f.comidaId))]);
    setAbiertos(new Set());
  }, [dieta.datos]);

  const comidaPorId = useMemo(() => new Map((misComidas.datos ?? []).map((c) => [c.id, c])), [misComidas.datos]);
  const detalles = useDetallesDeComidas(comidasDieta);

  // Las calorías diarias con el peso objetivo que se está escribiendo (sin peso cargado, el backend usa el objetivo).
  const objetivo = Number(pesoObjetivo);
  const kcalObjetivo = usuario && objetivo > 0 ? kcalDiarias(usuario, usuario.peso ?? objetivo, objetivo, hoyLocal()) : null;
  const nombreSiVacio = nombreGenerico(
    (misDietas.datos ?? []).map((d) => d.objetivoDieta),
    dieta.datos?.objetivoDieta,
  );
  const sinUsar = comidasDieta.filter((c) => !filas.some((f) => f.comidaId === c));

  function agregarComida() {
    const comidaId = Number(comidaAAgregar);
    if (!comidaId || comidasDieta.includes(comidaId)) return;
    setComidasDieta([...comidasDieta, comidaId]);
    setComidaAAgregar('');
    setErrores(({ comidas: _, ...resto }) => resto);
  }

  function sacarComida(comidaId: number) {
    setComidasDieta(comidasDieta.filter((c) => c !== comidaId));
    setFilas(filas.filter((f) => f.comidaId !== comidaId));
    setASacar(null);
  }

  const agregarADia = (diaSemana: DiaSemana, comidaId: number, horario: string) => setFilas([...filas, { clave: nuevaClave(), comidaId, diaSemana, horario }]);
  const cambiarHorario = (clave: string, horario: string) => setFilas(filas.map((f) => (f.clave === clave ? { ...f, horario } : f)));
  const sacarDeDia = (clave: string) => setFilas(filas.filter((f) => f.clave !== clave));

  /** Pide confirmación solo si algún otro día tiene comidas distintas: si no, no se pierde nada. */
  function pedirCopia(dia: DiaSemana) {
    const firma = firmaDelDia(filas, dia);
    const hayDistintos = DIAS.some((d) => d !== dia && firmaDelDia(filas, d) !== '' && firmaDelDia(filas, d) !== firma);
    if (hayDistintos) setACopiar(dia);
    else copiarATodos(dia);
  }

  /** Copia un día a los otros seis. Lo que ya estaba igual (misma comida, mismo horario) se conserva. */
  function copiarATodos(origen: DiaSemana) {
    const modelo = filas.filter((f) => f.diaSemana === origen);
    const nuevas = filas.filter((f) => f.diaSemana === origen);
    for (const dia of DIAS) {
      if (dia === origen) continue;
      const previas = filas.filter((f) => f.diaSemana === dia);
      for (const m of modelo) {
        const igual = previas.find((p) => p.comidaId === m.comidaId && p.horario === m.horario && !nuevas.includes(p));
        nuevas.push(igual ?? { clave: nuevaClave(), comidaId: m.comidaId, diaSemana: dia, horario: m.horario });
      }
    }
    setFilas(nuevas);
    setACopiar(null);
    avisar('exito', `${NOMBRE_DIA[origen]} copiado a toda la semana.`);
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
      // Las comidas sin día no se mandan: así salen de la dieta.
      comidas: filas.map(({ id: idComidaDieta, comidaId, diaSemana, horario }) => ({ id: idComidaDieta, comidaId, diaSemana, horario })),
    };
    try {
      const resultado = await conConfirmacion((confirmar) => (esNueva ? dietasServicio.crear(datos) : dietasServicio.modificar(Number(id), datos, confirmar)));
      if (resultado.cancelado) return;
      avisar('exito', esNueva ? 'Dieta creada.' : 'Dieta guardada.');
      // El aviso del margen no impide guardar: se muestra después, para que lo tenga en cuenta.
      if (resultado.valor.avisos.length > 0) avisar('advertencia', resultado.valor.avisos.join(' '));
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
  const paraAgregar = (misComidas.datos ?? []).filter((c) => !comidasDieta.includes(c.id));
  const comidaASacar = aSacar === null ? undefined : comidaPorId.get(aSacar);
  const diasDeLaQueSale = aSacar === null ? 0 : new Set(filas.filter((f) => f.comidaId === aSacar).map((f) => f.diaSemana)).size;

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
              ayuda={`Si lo dejás vacío se llama "${nombreSiVacio}".`}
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
              ayuda="Vacío: sin fin."
            />
          </div>
          {kcalObjetivo !== null && (
            <p className="mt-4 inline-flex rounded-lg bg-marca-50 px-3 py-1.5 text-sm font-semibold text-marca-800 ring-1 ring-marca-200">Objetivo: {formatearKcal(kcalObjetivo)} diarias</p>
          )}
        </Tarjeta>

        <Tarjeta className="p-5">
          <h2 className="font-medium text-slate-900">1. Comidas de la dieta</h2>
          <p className="mb-4 text-sm text-slate-500">Elegí de tus comidas las que vas a usar. Después las ponés en cada día.</p>
          {comidasDieta.length > 0 && (
            <ul className="mb-4 flex flex-wrap gap-2">
              {comidasDieta.map((c) => {
                const comida = comidaPorId.get(c);
                const usada = filas.some((f) => f.comidaId === c);
                return (
                  <li key={c} className={`inline-flex items-center gap-2 rounded-xl py-1.5 pr-1.5 pl-3 text-sm ring-1 ${usada ? 'bg-white ring-slate-200' : 'bg-amber-50 ring-amber-300'}`}>
                    {!usada && <TriangleAlert className="size-4 text-amber-600" aria-label="No está en ningún día" />}
                    <span className="font-medium text-slate-800">{comida?.nombre ?? 'Comida'}</span>
                    <span className="text-xs tabular-nums text-slate-500">{comida && formatearKcal(comida.calorias)}</span>
                    <button type="button" onClick={() => (usada ? setASacar(c) : sacarComida(c))} aria-label={`Sacar ${comida?.nombre ?? 'la comida'} de la dieta`} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600">
                      <X className="size-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {misComidas.datos?.length === 0 ? (
            <p className="text-sm text-slate-500">
              No tenés comidas todavía.{' '}
              <Link to="/comidas/nueva" className="font-medium text-marca-700 hover:underline">
                Armá tu primera comida
              </Link>
              .
            </p>
          ) : (
            <div className="flex flex-wrap items-end gap-3">
              <Selector className="min-w-56 flex-1 sm:max-w-md" etiqueta="Agregar una comida" value={comidaAAgregar} onChange={(e) => setComidaAAgregar(e.target.value)}>
                <option value="">{paraAgregar.length === 0 ? 'Ya agregaste todas tus comidas' : 'Elegí una de tus comidas'}</option>
                {paraAgregar.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({formatearKcal(c.calorias)})
                  </option>
                ))}
              </Selector>
              <Boton variante="secundario" icono={<Plus className="size-4" />} onClick={agregarComida} disabled={!comidaAAgregar}>
                Agregar
              </Boton>
            </div>
          )}
          {sinUsar.length > 0 && (
            <p role="alert" className="mt-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200">
              <TriangleAlert className="size-5 shrink-0" />
              <span>
                {sinUsar.map((c) => comidaPorId.get(c)?.nombre ?? 'Una comida').join(', ')} {sinUsar.length === 1 ? 'no está' : 'no están'} en ningún día. Al guardar se{' '}
                {sinUsar.length === 1 ? 'saca' : 'sacan'} de esta dieta, pero {sinUsar.length === 1 ? 'sigue' : 'siguen'} en Mis comidas.
              </span>
            </p>
          )}
        </Tarjeta>

        <section>
          <h2 className="mb-1 font-medium text-slate-900">2. Los días de la semana</h2>
          <p className="mb-3 text-sm text-slate-500">Abrí cada día y poné tus comidas en el horario que quieras.</p>
          {errores.comidas && <p className="mb-3 text-sm text-rose-600">{errores.comidas}</p>}
          <div className="space-y-3">
            {DIAS.map((dia) => (
              <DiaDeLaDieta
                key={dia}
                dia={dia}
                filas={filas.filter((f) => f.diaSemana === dia).sort((a, b) => a.horario.localeCompare(b.horario))}
                abierto={abiertos.has(dia)}
                onAlternar={() => alternar(dia)}
                comidasDieta={comidasDieta}
                comidaPorId={comidaPorId}
                detalles={detalles}
                kcalObjetivo={kcalObjetivo}
                onAgregar={(comidaId, horario) => agregarADia(dia, comidaId, horario)}
                onHorario={cambiarHorario}
                onSacar={sacarDeDia}
                onCopiar={() => pedirCopia(dia)}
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
        titulo={aCopiar ? `¿Copiar el ${NOMBRE_DIA[aCopiar].toLowerCase()} a toda la semana?` : ''}
        textoConfirmar="Copiar"
        onConfirmar={() => aCopiar && copiarATodos(aCopiar)}
        onCancelar={() => setACopiar(null)}
      >
        Hay días con otras comidas. Van a quedar todos iguales al {aCopiar && NOMBRE_DIA[aCopiar].toLowerCase()}.
      </Dialogo>
      <Dialogo
        abierto={aSacar !== null}
        titulo={`¿Sacar ${comidaASacar?.nombre ?? 'esta comida'} de la dieta?`}
        textoConfirmar="Sacar"
        peligroso
        onConfirmar={() => aSacar !== null && sacarComida(aSacar)}
        onCancelar={() => setASacar(null)}
      >
        También sale de {diasDeLaQueSale === 1 ? 'el día' : `los ${diasDeLaQueSale} días`} en que está. Sigue en Mis comidas.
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
  comidasDieta: number[];
  comidaPorId: Map<number, ComidaResumen>;
  detalles: Map<number, Comida>;
  kcalObjetivo: number | null;
  onAgregar: (comidaId: number, horario: string) => void;
  onHorario: (clave: string, horario: string) => void;
  onSacar: (clave: string) => void;
  onCopiar: () => void;
}

function DiaDeLaDieta({ dia, filas, abierto, onAlternar, comidasDieta, comidaPorId, detalles, kcalObjetivo, onAgregar, onHorario, onSacar, onCopiar }: PropsDia) {
  const [comidaId, setComidaId] = useState('');
  const [horario, setHorario] = useState(HORARIO_INICIAL);
  // No puede haber dos comidas el mismo día a la misma hora.
  const horarioOcupado = filas.some((f) => f.horario === horario);
  const calorias = filas.reduce((t, f) => t + (comidaPorId.get(f.comidaId)?.calorias ?? 0), 0);
  const fuera = kcalObjetivo !== null && filas.length > 0 && fueraDeMargen(calorias, kcalObjetivo);
  const nutrientes = useMemo(() => {
    const suma = new Map<number, { nombre: string; unidadMedida: string; cantidad: number }>();
    for (const f of filas) {
      for (const n of detalles.get(f.comidaId)?.nutrientes ?? []) {
        const previo = suma.get(n.id);
        suma.set(n.id, { nombre: n.nombre, unidadMedida: n.unidadMedida, cantidad: (previo?.cantidad ?? 0) + n.cantidad });
      }
    }
    return [...suma.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [filas, detalles]);
  const idPanel = `dia-${dia}`;

  return (
    <Tarjeta className={`overflow-hidden ${fuera ? 'ring-amber-300' : ''}`}>
      <div className="flex items-center gap-2 pr-3">
        <button type="button" onClick={onAlternar} aria-expanded={abierto} aria-controls={idPanel} className="group flex min-w-0 flex-1 items-center gap-3 py-4 pr-2 pl-4 text-left hover:bg-slate-50 sm:pl-5">
          <ChevronDown className={`size-5 shrink-0 text-slate-400 transition group-hover:text-slate-700 ${abierto ? 'rotate-180' : ''}`} />
          <span className="font-semibold text-slate-900 sm:w-24">{NOMBRE_DIA[dia]}</span>
          <span className="hidden text-sm text-slate-500 sm:inline">
            {filas.length === 0 ? 'Sin comidas' : `${filas.length} ${filas.length === 1 ? 'comida' : 'comidas'}`}
          </span>
          <span className={`ml-auto text-sm whitespace-nowrap tabular-nums ${fuera ? 'font-medium text-amber-700' : 'text-slate-600'}`}>
            {fuera && <TriangleAlert className="mr-1 inline size-4 align-[-3px]" />}
            {formatearKcal(calorias)}
          </span>
        </button>
        {filas.length > 0 && (
          <Boton variante="fantasma" tamanio="sm" icono={<Copy className="size-4" />} onClick={onCopiar} aria-label={`Copiar el ${NOMBRE_DIA[dia].toLowerCase()} a todos los días`}>
            <span className="hidden sm:inline">Copiar a todos</span>
          </Boton>
        )}
      </div>

      {abierto && (
        <div id={idPanel} className="space-y-4 border-t border-slate-100 px-5 py-4">
          {fuera && (
            <p className="flex items-start gap-1.5 text-sm text-amber-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              {calorias < kcalObjetivo! ? 'Le faltan' : 'Se pasa por'} {formatearKcal(Math.abs(calorias - kcalObjetivo!))} para tu objetivo.
            </p>
          )}

          {filas.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {filas.map((f) => {
                const comida = comidaPorId.get(f.comidaId);
                return (
                  // En el celular el horario va abajo del nombre; en la compu, a la izquierda.
                  <li key={f.clave} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-1.5 py-2 sm:grid-cols-[auto_1fr_auto_auto]">
                    <div className="order-last col-span-3 sm:order-none sm:col-span-1">
                      <SelectorHorario etiqueta={`Horario de ${comida?.nombre ?? 'la comida'}`} valor={f.horario} onCambio={(h) => onHorario(f.clave, h)} />
                    </div>
                    <span className="min-w-0 font-medium text-slate-800">
                      {comida?.nombre ?? 'Comida'}
                      {comida?.tieneAlimentosDadosDeBaja && <TriangleAlert className="ml-1 inline size-4 text-amber-600" aria-label="Tiene un alimento que ya no está" />}
                    </span>
                    <span className="text-sm tabular-nums text-slate-500">{comida && formatearKcal(comida.calorias)}</span>
                    <button type="button" onClick={() => onSacar(f.clave)} aria-label={`Sacar ${comida?.nombre ?? 'la comida'} del ${NOMBRE_DIA[dia].toLowerCase()}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600">
                      <X className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {comidasDieta.length === 0 ? (
            <p className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-500">
              <UtensilsCrossed className="size-4" /> Primero agregá comidas a la dieta, arriba.
            </p>
          ) : (
            <div className="flex flex-wrap items-end gap-3 rounded-xl bg-slate-50 p-3">
              <Selector className="min-w-48 flex-1" etiqueta="Comida" value={comidaId} onChange={(e) => setComidaId(e.target.value)}>
                <option value="">Elegí una comida</option>
                {comidasDieta.map((c) => (
                  <option key={c} value={c}>
                    {comidaPorId.get(c)?.nombre ?? 'Comida'}
                  </option>
                ))}
              </Selector>
              <SelectorHorario etiqueta="Horario" etiquetaVisible valor={horario} onCambio={setHorario} />
              <Boton
                variante="secundario"
                icono={<Plus className="size-4" />}
                disabled={!comidaId || horarioOcupado}
                onClick={() => {
                  onAgregar(Number(comidaId), horario);
                  setComidaId('');
                }}
              >
                Agregar al {NOMBRE_DIA[dia].toLowerCase()}
              </Boton>
              {horarioOcupado && <p className="w-full text-xs text-amber-700">A las {horario} ya hay una comida este día. Elegí otro horario.</p>}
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
                    <dt className="text-slate-600">{n.nombre}</dt>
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
