// Caso de uso "Usuario arma receta": crear o editar una comida con sus alimentos y cantidades
// (en g, ml o unidades, según el alimento). Mientras se escribe se ve lo que aporta cada alimento
// y el total de calorías y nutrientes, con la misma cuenta que el backend.
import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Plus, Save, Search, Trash2, TriangleAlert, X } from 'lucide-react';
import { alimentosServicio, comidasServicio } from '../../api/servicios';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useConfirmacion } from '../../hooks/useConfirmacion';
import { useDemorado } from '../../hooks/useDemorado';
import { CodigoCompartir } from '../../components/CodigoCompartir';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { AreaTexto, Campo } from '../../components/ui/Campo';
import { Dialogo } from '../../components/ui/Dialogo';
import { EncabezadoPagina, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { cantidadInicial, gramosDe, kcalDe, UNIDADES_MAXIMAS_POR_COMIDA } from '../../lib/calorias';
import { erroresPorCampo } from '../../lib/errores';
import { abreviaturaUnidad, formatearKcal, formatearNumero, textoBase } from '../../lib/formato';
import type { Alimento, AlimentoResumen } from '../../models';

/** kcalPor100g y cantidadPor100g se refieren a 100 g (o 100 ml). */
const BASE_GRAMOS = 100;

/** Un alimento dentro del formulario, con su detalle (para los nutrientes). La cantidad queda como texto mientras se escribe. */
interface Fila {
  alimento: Alimento;
  cantidad: string;
}

const cantidadDe = (f: Fila) => Number(f.cantidad) || 0;
const kcalDeFila = (f: Fila) => kcalDe(f.alimento, cantidadDe(f));

/** Los nutrientes que aporta una fila: cantidadPor100g × gramos / 100. */
function nutrientesDeFila(f: Fila) {
  const gramos = gramosDe(f.alimento, cantidadDe(f));
  return f.alimento.nutrientes.map((n) => ({ ...n, cantidad: (n.cantidadPor100g * gramos) / BASE_GRAMOS }));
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

  // Al editar se trae la comida y el detalle de cada alimento (kcal, porción y nutrientes).
  const existente = useCarga(async () => {
    if (esNueva) return null;
    const comida = await comidasServicio.obtener(Number(id));
    const detalles = await Promise.all(comida.alimentos.map((a) => alimentosServicio.obtener(a.alimentoId)));
    return { comida, detalles };
  }, [id]);

  useEffect(() => {
    if (!existente.datos) return;
    const { comida, detalles } = existente.datos;
    setNombre(comida.nombre);
    setDescripcion(comida.descripcion);
    setFilas(comida.alimentos.map((a, i) => ({ alimento: detalles[i], cantidad: String(a.cantidadAlimento) })));
  }, [existente.datos]);

  const total = useMemo(() => filas.reduce((t, f) => t + kcalDeFila(f), 0), [filas]);
  const nutrientesTotales = useMemo(() => {
    const suma = new Map<number, { nombre: string; unidadMedida: string; cantidad: number }>();
    for (const f of filas) {
      for (const n of nutrientesDeFila(f)) {
        const previo = suma.get(n.id);
        suma.set(n.id, { nombre: n.nombre, unidadMedida: n.unidadMedida, cantidad: (previo?.cantidad ?? 0) + n.cantidad });
      }
    }
    return [...suma.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [filas]);

  async function agregar(a: AlimentoResumen) {
    if (filas.some((f) => f.alimento.id === a.id)) return;
    try {
      const alimento = await alimentosServicio.obtener(a.id);
      setFilas((actuales) => [...actuales, { alimento, cantidad: String(cantidadInicial(alimento)) }]);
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
      navegar(esNueva ? `/comidas/${resultado.valor.id}` : '/comidas');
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
  const dadosDeBaja = filas.filter((f) => !f.alimento.activo);
  const comida = existente.datos?.comida;

  return (
    <>
      <Link to="/comidas" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Mis comidas
      </Link>
      <EncabezadoPagina
        titulo={esNueva ? 'Nueva comida' : nombre || 'Comida'}
        descripcion={comida && <CodigoCompartir codigo={comida.codigoCompartir} que="comida" />}
        acciones={
          !esNueva && (
            <Boton variante="secundario" icono={<Trash2 className="size-4" />} onClick={() => setConfirmarBorrado(true)}>
              Borrar
            </Boton>
          )
        }
      />

      {dadosDeBaja.length > 0 && (
        <div role="alert" className="mb-6 flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">
          <TriangleAlert className="size-5 shrink-0" />
          <p>
            Ya no está {dadosDeBaja.map((f) => `${f.alimento.nombre} (${f.alimento.variedad})`).join(', ')}. Te sugerimos cambiarlo por otro alimento: si lo
            sacás, no lo vas a poder volver a agregar.
          </p>
        </div>
      )}

      <form onSubmit={guardar} className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <Tarjeta className="space-y-4 p-5">
            <Campo etiqueta="Nombre" required maxLength={100} value={nombre} onChange={(e) => setNombre(e.target.value)} error={errores.nombre} />
            <AreaTexto etiqueta="Descripción" rows={3} maxLength={2000} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} error={errores.descripcion} />
          </Tarjeta>

          <Tarjeta className="p-5">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-medium text-slate-900">Alimentos</h2>
              <p className="text-sm text-slate-500">
                Total: <span className="text-base font-semibold text-marca-700">{formatearKcal(total)}</span>
              </p>
            </div>
            {errores.alimentos && <p className="mb-3 text-sm text-rose-600">{errores.alimentos}</p>}
            {filas.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">Buscá alimentos en el panel y agregalos.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filas.map((f, i) => (
                  <FilaAlimento
                    key={f.alimento.id}
                    fila={f}
                    onCantidad={(cantidad) => setFilas(filas.map((x, j) => (j === i ? { ...x, cantidad } : x)))}
                    onSacar={() => setFilas(filas.filter((_, j) => j !== i))}
                  />
                ))}
              </ul>
            )}
          </Tarjeta>

          {nutrientesTotales.length > 0 && (
            <Tarjeta className="p-5">
              <h2 className="mb-3 font-medium text-slate-900">Nutrientes de toda la comida</h2>
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {nutrientesTotales.map((n) => (
                  <div key={n.nombre} className="flex justify-between gap-3 border-b border-slate-100 pb-1">
                    <dt className="text-slate-600">{n.nombre}</dt>
                    <dd className="font-medium tabular-nums text-slate-900">
                      {formatearNumero(n.cantidad)} {n.unidadMedida}
                    </dd>
                  </div>
                ))}
              </dl>
            </Tarjeta>
          )}

          <div className="flex justify-end">
            <Boton type="submit" cargando={guardando} icono={<Save className="size-4" />}>
              {esNueva ? 'Crear comida' : 'Guardar cambios'}
            </Boton>
          </div>
        </div>

        <BuscadorAlimentos yaAgregados={new Set(filas.map((f) => f.alimento.id))} onAgregar={agregar} />
      </form>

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

function FilaAlimento({ fila, onCantidad, onSacar }: { fila: Fila; onCantidad: (cantidad: string) => void; onSacar: () => void }) {
  const { alimento: a } = fila;
  const porUnidad = a.unidadMedida === 'unidad';
  const aporte = nutrientesDeFila(fila);
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-slate-900">
            {a.nombre} {!a.activo && <Insignia tono="ambar">Ya no está</Insignia>}
          </p>
          <p className="truncate text-xs text-slate-500">
            {a.variedad} · {formatearNumero(a.kcalPor100g)} kcal {textoBase(a.unidadMedida)}
            {porUnidad && ` · 1 unidad = ${formatearNumero(a.porcionReferencia)} g`}
          </p>
        </div>
        <label className="flex items-center gap-1.5">
          <span className="sr-only">Cantidad de {a.nombre}</span>
          <input
            type="number"
            min={porUnidad ? 1 : 0.1}
            max={porUnidad ? UNIDADES_MAXIMAS_POR_COMIDA : undefined}
            step={porUnidad ? 1 : 'any'}
            required
            value={fila.cantidad}
            onChange={(e) => onCantidad(e.target.value)}
            className="h-9 w-20 rounded-lg border border-slate-200 px-2 text-right text-sm tabular-nums focus:border-marca-500 focus:ring-2 focus:ring-marca-500/20 focus:outline-none"
          />
          <span className="w-6 text-sm text-slate-500">{abreviaturaUnidad(a.unidadMedida)}</span>
        </label>
        <span className="w-20 text-right text-sm font-medium tabular-nums text-slate-700">{formatearKcal(kcalDeFila(fila))}</span>
        <button type="button" onClick={onSacar} aria-label={`Sacar ${a.nombre}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600">
          <X className="size-4" />
        </button>
      </div>
      {aporte.length > 0 && (
        <p className="mt-1 text-xs text-slate-500">
          Aporta: {aporte.map((n) => `${formatearNumero(n.cantidad)} ${n.unidadMedida} de ${n.nombre.toLowerCase()}`).join(', ')}
        </p>
      )}
    </li>
  );
}

function BuscadorAlimentos({ yaAgregados, onAgregar }: { yaAgregados: Set<number>; onAgregar: (a: AlimentoResumen) => void }) {
  const [texto, setTexto] = useState('');
  const buscado = useDemorado(texto);
  const { datos, cargando } = useCarga(() => alimentosServicio.listar({ nombre: buscado || undefined }), [buscado]);

  // Enter en la búsqueda no tiene que mandar el formulario de la comida.
  const noEnviar = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.preventDefault();
  };

  return (
    <aside className="lg:sticky lg:top-6 lg:self-start">
      <Tarjeta className="p-4">
        <h2 className="mb-3 font-medium text-slate-900">Agregar alimentos</h2>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Banana, avena, Quaker..."
            aria-label="Buscar alimento"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={noEnviar}
            className="h-10 w-full rounded-lg border border-slate-200 pr-3 pl-9 text-sm focus:border-marca-500 focus:ring-2 focus:ring-marca-500/20 focus:outline-none"
          />
        </div>
        <ul className={`mt-3 max-h-96 space-y-1 overflow-y-auto ${cargando ? 'opacity-60' : ''}`}>
          {datos?.map((a) => {
            const agregado = yaAgregados.has(a.id);
            return (
              <li key={a.id}>
                <button
                  type="button"
                  disabled={agregado}
                  onClick={() => onAgregar(a)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50 disabled:opacity-50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{a.nombre}</p>
                    <p className="truncate text-xs text-slate-500">
                      {a.variedad} · {formatearNumero(a.kcalPor100g)} kcal {textoBase(a.unidadMedida)}
                    </p>
                  </div>
                  {agregado ? <span className="text-xs text-slate-400">Agregado</span> : <Plus className="size-4 text-marca-600" />}
                </button>
              </li>
            );
          })}
          {datos?.length === 0 && <li className="p-3 text-center text-sm text-slate-500">No hay alimentos con ese nombre.</li>}
        </ul>
      </Tarjeta>
    </aside>
  );
}
