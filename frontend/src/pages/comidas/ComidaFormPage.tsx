// Caso de uso "Usuario arma receta": crear o editar una comida con sus alimentos y cantidades.
// Los alimentos en g o ml se cargan como tamaño de porción × cantidad de porciones (el tamaño, vacío,
// es la porción de referencia del alimento, que se ve en gris); los que se
// miden por unidad, solo con la cantidad. Se guarda un solo dato, el total. Mientras se escribe se
// ve lo que aporta cada alimento y el total de calorías y nutrientes, con la misma cuenta que el backend.
import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ChevronDown, Info, Plus, RotateCcw, Save, Trash2, TriangleAlert, X } from 'lucide-react';
import { alimentosServicio, comidasServicio, nutrientesServicio } from '../../api/servicios';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useConfirmacion } from '../../hooks/useConfirmacion';
import { CodigoCompartir } from '../../components/CodigoCompartir';
import { DialogoAgregarAlimentos } from '../../components/alimentos/DialogoAgregarAlimentos';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Campo } from '../../components/ui/Campo';
import { CampoConPasos } from '../../components/ui/CampoConPasos';
import { Dialogo } from '../../components/ui/Dialogo';
import { MarcaEstimada } from '../../components/ui/MarcaEstimada';
import { EncabezadoPagina, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { gramosDe, kcalDe, UNIDADES_MAXIMAS_POR_COMIDA } from '../../lib/calorias';
import { erroresPorCampo } from '../../lib/errores';
import { abreviaturaUnidad, formatearKcal, formatearNumero, textoBase } from '../../lib/formato';
import { colorNutriente, ordenarNutrientes } from '../../lib/nutrientes';
import { nombreVariedad, separarEstimacion } from '../../lib/texto';
import type { Alimento, AlimentoDeComida, Comida, TipoNutriente } from '../../models';

/** kcalPor100g y cantidadPor100g se refieren a 100 g (o 100 ml). */
const BASE_GRAMOS = 100;
/** La cantidad se guarda con hasta 2 decimales. */
const redondear = (n: number) => Math.round(n * 100) / 100;

/** Lo que hace falta de un alimento para las cuentas. Una ficha completa (Alimento) también sirve. */
type AlimentoEnFila = Omit<Alimento, 'nutrientes'> & {
  nutrientes: { id: number; nombre: string; unidadMedida: string; cantidadPor100g: number; tipo?: TipoNutriente }[];
};

/**
 * Un alimento dentro del formulario, con su detalle (para los nutrientes). Los valores quedan como
 * texto mientras se escriben. "porcion" vacía es la porción de referencia del alimento. En los
 * alimentos por unidad "porcion" no se usa y "porciones" son las unidades.
 */
interface Fila {
  alimento: AlimentoEnFila;
  porcion: string;
  porciones: string;
  /** Dado de baja por el admin: se sugiere cambiarlo. */
  dadoDeBaja: boolean;
  /** El admin cambió su valor nutricional desde la última vez que se abrió la comida. */
  modificado: boolean;
  /** Sin la ficha del alimento (dado de baja): las cuentas salen de lo que trae la comida. */
  sinFicha: boolean;
}

const porUnidad = (a: AlimentoEnFila) => a.unidadMedida === 'unidad';
/** Lo que se guarda: unidades, o tamaño × cantidad de porciones en g o ml. */
const tamanioPorcion = (f: Fila) => Number(f.porcion) || f.alimento.porcionReferencia;
const cantidadDe = (f: Fila) => (porUnidad(f.alimento) ? Number(f.porciones) || 0 : redondear(tamanioPorcion(f) * (Number(f.porciones) || 0)));
const kcalDeFila = (f: Fila) => kcalDe(f.alimento, cantidadDe(f));

/** Una fila nueva: 1 unidad o 1 porción de referencia. */
function filaNueva(alimento: Alimento): Fila {
  return { alimento, porcion: '', porciones: '1', dadoDeBaja: false, modificado: false, sinFicha: false };
}

/**
 * La ficha de un alimento dado de baja solo la ve el admin. Para los demás se arma con lo que trae la
 * comida: las calorías y los nutrientes de la cantidad guardada, llevados a 100 g (o a 1 unidad).
 * Alcanza para que las cuentas den igual si se cambia la cantidad.
 */
function alimentoDesdeComida(a: AlimentoDeComida): AlimentoEnFila {
  const porUnidad = a.unidadMedida === 'unidad';
  // Por unidad, se toma 1 unidad = 100 "g" para que kcalDe(1 unidad) = kcalPor100g.
  const porcionReferencia = porUnidad ? BASE_GRAMOS : a.cantidadAlimento;
  const factor = porUnidad ? 1 / a.cantidadAlimento : BASE_GRAMOS / a.cantidadAlimento;
  return {
    id: a.alimentoId,
    tipoAlimentoId: a.tipoAlimentoId,
    nombre: a.nombre,
    variedad: a.variedad,
    unidadMedida: a.unidadMedida,
    porcionReferencia,
    kcalPor100g: a.calorias * factor,
    kcalPorPorcion: a.calorias,
    esVegano: a.esVegano,
    esVegetariano: a.esVegetariano,
    nutrientes: a.nutrientes.map((n) => ({ id: n.id, nombre: n.nombre, unidadMedida: n.unidadMedida, cantidadPor100g: n.cantidad * factor })),
  };
}

/**
 * Una fila a partir de lo guardado (un solo total). Se muestra con la porción del alimento; si el
 * total no da una cantidad de porciones con 2 decimales, queda como una porción de ese total.
 */
function filaGuardada(guardado: AlimentoDeComida, ficha: Alimento | null): Fila {
  const alimento = ficha ?? alimentoDesdeComida(guardado);
  const cantidad = guardado.cantidadAlimento;
  const marcas = { dadoDeBaja: !guardado.activo, modificado: guardado.alimentoModificado, sinFicha: ficha === null };
  if (porUnidad(alimento)) return { alimento, porcion: '', porciones: String(cantidad), ...marcas };
  const porciones = cantidad / alimento.porcionReferencia;
  return Math.abs(redondear(porciones) * alimento.porcionReferencia - cantidad) < 1e-6
    ? { alimento, porcion: '', porciones: String(redondear(porciones)), ...marcas }
    : { alimento, porcion: String(cantidad), porciones: '1', ...marcas };
}

/** Los nutrientes que aporta una fila: cantidadPor100g × gramos / 100. */
function nutrientesDeFila(f: Fila) {
  const gramos = gramosDe(f.alimento, cantidadDe(f));
  return f.alimento.nutrientes.map((n) => ({ ...n, cantidad: (n.cantidadPor100g * gramos) / BASE_GRAMOS }));
}

/** Cargas en curso, por id de comida. */
const enCurso = new Map<number, Promise<{ comida: Comida; detalles: (Alimento | null)[] }>>();

/**
 * Trae la comida y la ficha de cada alimento. Abrir la comida apaga en el backend el aviso de alimentos
 * modificados, así que si se pide dos veces seguidas (React lo hace en desarrollo) la segunda ya no lo
 * traería: mientras una carga está en curso, otro pedido de la misma comida usa esa misma.
 */
function cargarUnaVez(id: number) {
  const previa = enCurso.get(id);
  if (previa) return previa;
  const carga = (async () => {
    const comida = await comidasServicio.obtener(id);
    // La ficha de un alimento dado de baja solo la ve el admin: para los demás queda null.
    const detalles = await Promise.all(comida.alimentos.map((a) => (a.activo ? alimentosServicio.obtener(a.alimentoId).catch(() => null) : Promise.resolve(null))));
    return { comida, detalles };
  })().finally(() => enCurso.delete(id));
  enCurso.set(id, carga);
  return carga;
}

export function ComidaFormPage() {
  const { id } = useParams();
  const esNueva = id === undefined;
  const navegar = useNavigate();
  const avisar = useAvisos();
  const { conConfirmacion, dialogoConfirmacion } = useConfirmacion();

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [filas, setFilas] = useState<Fila[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const [agregando, setAgregando] = useState(false);

  // Al editar se trae la comida y el detalle de cada alimento (kcal, porción y nutrientes).
  const existente = useCarga(() => (esNueva ? Promise.resolve(null) : cargarUnaVez(Number(id))), [id]);

  /** Vuelve a lo que está guardado. */
  function deshacer() {
    if (!existente.datos) return;
    const { comida, detalles } = existente.datos;
    setNombre(comida.nombre);
    setDescripcion(comida.descripcion);
    setFilas(comida.alimentos.map((a, i) => filaGuardada(a, detalles[i])));
    setErrores({});
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(deshacer, [existente.datos]);

  // Hay cambios sin guardar si algo difiere de lo que está guardado.
  const hayCambios = useMemo(() => {
    const guardada = existente.datos?.comida;
    if (!guardada) return false;
    const actual = filas.map((f) => `${f.alimento.id}:${cantidadDe(f)}`).join(',');
    const antes = guardada.alimentos.map((a) => `${a.alimentoId}:${a.cantidadAlimento}`).join(',');
    return nombre !== guardada.nombre || descripcion !== guardada.descripcion || actual !== antes;
  }, [existente.datos, nombre, descripcion, filas]);

  const total = useMemo(() => filas.reduce((t, f) => t + kcalDeFila(f), 0), [filas]);
  // Si macro o micro: lo trae la ficha del alimento; para los dados de baja sale de la lista de nutrientes.
  const listaNutrientes = useCarga(() => nutrientesServicio.listar().catch(() => []), []);
  const tipoNutriente = useMemo(() => new Map((listaNutrientes.datos ?? []).map((n) => [n.id, n.tipo])), [listaNutrientes.datos]);
  const nutrientesTotales = useMemo(() => {
    const suma = new Map<number, { nombre: string; unidadMedida: string; tipo?: TipoNutriente; cantidad: number }>();
    for (const f of filas) {
      for (const n of nutrientesDeFila(f)) {
        const previo = suma.get(n.id);
        suma.set(n.id, { nombre: n.nombre, unidadMedida: n.unidadMedida, tipo: n.tipo ?? tipoNutriente.get(n.id), cantidad: (previo?.cantidad ?? 0) + n.cantidad });
      }
    }
    return ordenarNutrientes([...suma.values()]);
  }, [filas, tipoNutriente]);

  async function agregar(idVariedad: number) {
    if (filas.some((f) => f.alimento.id === idVariedad)) return;
    try {
      const alimento = await alimentosServicio.obtener(idVariedad);
      setFilas((actuales) => (actuales.some((f) => f.alimento.id === idVariedad) ? actuales : [...actuales, filaNueva(alimento)]));
      setErrores(({ alimentos: _, ...resto }) => resto);
    } catch (e) {
      avisar('error', mensajeDeError(e));
    }
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setErrores({});
    if (filas.length === 0) {
      setErrores({ alimentos: 'Agregá al menos un alimento.' });
      return;
    }
    setGuardando(true);
    const datos = { nombre, descripcion, alimentos: filas.map((f) => ({ alimentoId: f.alimento.id, cantidadAlimento: cantidadDe(f) })) };
    try {
      const resultado = await conConfirmacion((confirmar) => (esNueva ? comidasServicio.crear(datos) : comidasServicio.modificar(Number(id), datos, confirmar)));
      if (resultado.cancelado) return;
      avisar('exito', esNueva ? 'Comida creada.' : 'Comida guardada.');
      navegar('/comidas');
    } catch (err) {
      setErrores(erroresPorCampo(err));
      avisar('error', mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  }

  async function borrar() {
    setBorrando(true);
    try {
      await comidasServicio.eliminar(Number(id));
      avisar('exito', 'Comida borrada.');
      navegar('/comidas');
    } catch (err) {
      avisar('error', mensajeDeError(err));
      setBorrando(false);
      setConfirmarBorrado(false);
    }
  }

  if (existente.cargando) return <Cargando />;
  if (existente.error) return <MensajeError mensaje={existente.error} onReintentar={existente.recargar} />;
  const dadosDeBaja = filas.filter((f) => f.dadoDeBaja);
  const modificados = filas.filter((f) => f.modificado);
  const comida = existente.datos?.comida;

  return (
    <>
      <Link
        to="/comidas"
        className="mb-6 flex w-full items-center gap-2 rounded-xl bg-gris/20 px-4 py-3 text-sm font-medium text-slate-700 ring-1 ring-gris/40 transition hover:bg-gris/35 hover:text-slate-900"
      >
        <ArrowLeft className="size-4" /> Volver a Mis comidas
      </Link>
      <EncabezadoPagina
        titulo={esNueva ? 'Nueva comida' : nombre || 'Comida'}
        descripcion={comida && <CodigoCompartir codigo={comida.codigoCompartir} que="comida" />}
        acciones={
          !esNueva && (
            <>
              <Boton variante="secundario" tamanio="lg" icono={<RotateCcw className="size-4" />} disabled={!hayCambios} onClick={deshacer}>
                Deshacer cambios
              </Boton>
              <Boton variante="secundario" tamanio="lg" icono={<Trash2 className="size-5" />} onClick={() => setConfirmarBorrado(true)}>
                Borrar
              </Boton>
            </>
          )
        }
      />

      {dadosDeBaja.length > 0 && (
        <div role="alert" className="mb-6 flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">
          <TriangleAlert className="size-5 shrink-0" />
          <p>
            Ya no está {dadosDeBaja.map((f) => `${f.alimento.nombre} (${nombreVariedad(f.alimento.variedad)})`).join(', ')}. Te sugerimos cambiarlo por otro alimento: si lo
            sacás, no lo vas a poder volver a agregar.
          </p>
        </div>
      )}

      {modificados.length > 0 && (
        <div role="status" className="mb-6 flex gap-3 rounded-xl bg-sky-50 p-4 text-sm text-sky-900 ring-1 ring-sky-200">
          <Info className="size-5 shrink-0" />
          <p>
            Cambió el valor nutricional de {modificados.map((f) => `${f.alimento.nombre} (${nombreVariedad(f.alimento.variedad)})`).join(', ')}. Revisá las calorías y los nutrientes de esta
            comida.
          </p>
        </div>
      )}

      <form onSubmit={guardar} className="space-y-6">
        <Tarjeta className="grid grid-cols-1 gap-4 p-5 md:grid-cols-[1fr_2fr]">
          <Campo etiqueta="Nombre" required maxLength={100} value={nombre} onChange={(e) => setNombre(e.target.value)} error={errores.nombre} />
          <Campo
            etiqueta="Descripción"
            aclaracion="(opcional)"
            maxLength={2000}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            error={errores.descripcion}
          />
        </Tarjeta>

        <Tarjeta className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-medium text-slate-900">
              Alimentos <span className="text-sm font-normal text-slate-500">· total {formatearKcal(total)}</span>
            </h2>
            <Boton icono={<Plus className="size-4" />} onClick={() => setAgregando(true)}>
              Añadir alimento
            </Boton>
          </div>
          {errores.alimentos && <p className="mb-3 text-sm text-rose-600">{errores.alimentos}</p>}
          {filas.length === 0 ? (
            <button
              type="button"
              onClick={() => setAgregando(true)}
              className="w-full rounded-xl border-2 border-dashed border-slate-200 p-6 text-center text-sm font-medium text-marca-700 hover:border-marca-300 hover:bg-marca-50/50"
            >
              Todavía no tiene alimentos. Añadí el primero.
            </button>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filas.map((f, i) => (
                <FilaAlimento
                  key={f.alimento.id}
                  fila={f}
                  tipoNutriente={tipoNutriente}
                  onCambio={(cambios) => setFilas(filas.map((x, j) => (j === i ? { ...x, ...cambios } : x)))}
                  onSacar={() => setFilas(filas.filter((_, j) => j !== i))}
                />
              ))}
            </ul>
          )}
        </Tarjeta>

        {nutrientesTotales.length > 0 && (
          <Tarjeta className="overflow-hidden">
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between p-5 font-medium text-slate-900 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                Nutrientes de toda la comida ({nutrientesTotales.length})
                <ChevronDown className="size-4 text-slate-400 transition group-open:rotate-180" />
              </summary>
              <dl className="grid gap-x-6 gap-y-2 px-5 pb-5 text-sm sm:grid-cols-2">
                {nutrientesTotales.map((n) => (
                  <div key={n.nombre} className="flex justify-between gap-3 border-b border-slate-100 pb-1">
                    <dt className={colorNutriente(n.nombre)}>{n.nombre}</dt>
                    <dd className="font-medium tabular-nums text-slate-900">
                      {formatearNumero(n.cantidad)} {n.unidadMedida}
                    </dd>
                  </div>
                ))}
              </dl>
            </details>
          </Tarjeta>
        )}

        <div className="flex justify-end">
          <Boton type="submit" tamanio="lg" cargando={guardando} icono={<Save className="size-4" />}>
            {esNueva ? 'Crear comida' : 'Guardar cambios'}
          </Boton>
        </div>
      </form>

      <DialogoAgregarAlimentos abierto={agregando} yaAgregados={new Set(filas.map((f) => f.alimento.id))} onAgregar={agregar} onCerrar={() => setAgregando(false)} />
      <Dialogo
        abierto={confirmarBorrado}
        titulo="¿Borrar esta comida?"
        textoConfirmar="Borrar"
        peligroso
        cargando={borrando}
        onConfirmar={borrar}
        onCancelar={() => setConfirmarBorrado(false)}
      >
        Si está en alguna dieta, primero sacala de ahí.
      </Dialogo>
      {dialogoConfirmacion}
    </>
  );
}

interface PropsFila {
  fila: Fila;
  /** Si cada nutriente es macro o micro, para ordenar lo que aporta. */
  tipoNutriente: Map<number, TipoNutriente>;
  onCambio: (cambios: Partial<Fila>) => void;
  onSacar: () => void;
}

function FilaAlimento({ fila, tipoNutriente, onCambio, onSacar }: PropsFila) {
  const { alimento: a } = fila;
  const unidad = abreviaturaUnidad(a.unidadMedida);
  const aporte = ordenarNutrientes(nutrientesDeFila(fila).map((n) => ({ ...n, tipo: n.tipo ?? tipoNutriente.get(n.id) })));
  const [abierta, setAbierta] = useState(false);
  return (
    <li className="py-3">
      {/* En el celular: nombre y calorías arriba, cantidades abajo. En la compu, todo en una línea. */}
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 md:grid-cols-[1fr_auto_auto]">
        <button type="button" onClick={() => setAbierta((x) => !x)} aria-expanded={abierta} className="group flex min-w-0 items-center gap-2 text-left">
          <ChevronDown className={`size-4 shrink-0 text-slate-400 transition group-hover:text-slate-700 ${abierta ? 'rotate-180' : ''}`} />
          <span className="min-w-0">
            <span className="block truncate font-medium text-slate-900">
              {a.nombre} {fila.dadoDeBaja && <Insignia tono="ambar">Ya no está</Insignia>} {fila.modificado && <Insignia tono="azul">Cambió</Insignia>}
            </span>
            <span className="block truncate text-xs text-slate-500">
              {nombreVariedad(a.variedad)}
              {/* Sin la ficha (dado de baja) no se sabe lo que pesa una unidad ni la porción: no se muestra. */}
              {!fila.sinFicha && (
                <>
                  {' · '}
                  <MarcaEstimada estimacion={separarEstimacion(a.variedad).estimacion} />
                  {formatearNumero(a.kcalPor100g)} kcal {textoBase(a.unidadMedida)}
                </>
              )}
              {!fila.sinFicha && porUnidad(a) && ` · 1 unidad = ${formatearNumero(a.porcionReferencia)} g`}
            </span>
          </span>
        </button>
        <div className="order-last col-span-2 flex items-end gap-2 pl-6 md:order-none md:col-span-1 md:pl-0">
          {porUnidad(a) ? (
            <div className="w-36">
              <CampoConPasos etiqueta={`Unidades de ${a.nombre}`} valor={fila.porciones} onCambio={(porciones) => onCambio({ porciones })} paso={1} minimo={1} maximo={UNIDADES_MAXIMAS_POR_COMIDA} decimales={false} />
            </div>
          ) : (
            <>
              <div className="w-36">
                <CampoPorcion valor={fila.porcion} porDefecto={a.porcionReferencia} unidad={unidad} onCambio={(porcion) => onCambio({ porcion })} />
              </div>
              <span className="pb-2 text-sm text-slate-400" aria-hidden>
                ×
              </span>
              <div className="w-36">
                <CampoConPasos etiqueta="Porciones" etiquetaVisible valor={fila.porciones} onCambio={(porciones) => onCambio({ porciones })} paso={1} minimo={1} />
              </div>
            </>
          )}
        </div>
        <div className="flex items-center gap-1">
          <span className="w-24 text-right">
            <span className="block text-sm font-semibold tabular-nums text-slate-800">{formatearKcal(kcalDeFila(fila))}</span>
            {!porUnidad(a) && (
              <span className="block text-xs tabular-nums text-slate-500">
                {formatearNumero(cantidadDe(fila))} {unidad}
              </span>
            )}
          </span>
          <button type="button" onClick={onSacar} aria-label={`Sacar ${a.nombre}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600">
            <X className="size-4" />
          </button>
        </div>
      </div>
      {abierta && (
        <p className="mt-2 ml-6 text-xs text-slate-500">
          {aporte.length > 0 ? `Aporta: ${aporte.map((n) => `${formatearNumero(n.cantidad)} ${n.unidadMedida} de ${n.nombre.toLowerCase()}`).join(', ')}` : 'Sin nutrientes cargados.'}
        </p>
      )}
    </li>
  );
}

/**
 * El tamaño de la porción, escrito a mano. Vacío vale la porción de referencia del alimento, que se
 * ve en gris: si se borra el número, vuelve a esa.
 */
function CampoPorcion({ valor, porDefecto, unidad, onCambio }: { valor: string; porDefecto: number; unidad: string; onCambio: (valor: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-500">
        Porción
      </label>
      <span className="relative block">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0.01}
          step="any"
          placeholder={formatearNumero(porDefecto)}
          value={valor}
          onChange={(e) => onCambio(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          className="h-9 w-full rounded-lg border-0 bg-white pr-8 pl-3 text-sm tabular-nums ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-marca-500 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-slate-400">{unidad}</span>
      </span>
    </div>
  );
}
