// Caso de uso "Usuario arma receta": crear o editar una comida con sus alimentos y cantidades.
// Las calorías se calculan mientras se escribe, con la misma cuenta que el backend.
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Plus, Save, Search, Trash2, TriangleAlert, X } from 'lucide-react';
import { alimentosServicio, comidasServicio } from '../../api/servicios';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useDemorado } from '../../hooks/useDemorado';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { AreaTexto, Campo } from '../../components/ui/Campo';
import { Dialogo } from '../../components/ui/Dialogo';
import { EncabezadoPagina, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { erroresPorCampo } from '../../lib/errores';
import { abreviaturaUnidad, formatearKcal, formatearNumero, NOMBRE_TIPO, textoBase } from '../../lib/formato';
import type { AlimentoResumen, UnidadAlimento } from '../../models';

/** Un alimento dentro del formulario. La cantidad queda como texto mientras se escribe. */
interface Fila {
  alimentoId: number;
  nombre: string;
  marca: string;
  unidadMedida: UnidadAlimento;
  cantidadBase: number;
  kcalCada100g: number;
  activo: boolean;
  cantidadUnidad: string;
}

/** Cantidad que se propone al agregar un alimento: 100 g / 100 ml o 1 unidad. */
/** Cuántas unidades de un alimento "por unidad" puede llevar una comida (igual que en el backend). */
const UNIDADES_MAXIMAS_POR_COMIDA = 100;

const cantidadInicial = (unidad: UnidadAlimento) => (unidad === 'unidad' ? '1' : '100');

const caloriasDeFila = (f: Fila) => ((Number(f.cantidadUnidad) || 0) / f.cantidadBase) * f.kcalCada100g;

export function ComidaFormPage() {
  const { id } = useParams();
  const esNueva = id === undefined;
  const navegar = useNavigate();
  const avisar = useAvisos();

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [filas, setFilas] = useState<Fila[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);

  // Al editar se trae la comida, y del catálogo cada alimento para saber su base y kcal.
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
    setFilas(
      comida.alimentos.map((a, i) => ({
        alimentoId: a.alimentoId,
        nombre: a.nombre,
        marca: a.marca,
        unidadMedida: a.unidadMedida,
        cantidadBase: detalles[i].cantidadBase,
        kcalCada100g: detalles[i].kcalCada100g,
        activo: a.activo,
        cantidadUnidad: String(a.cantidadUnidad),
      })),
    );
  }, [existente.datos]);

  const total = useMemo(() => filas.reduce((t, f) => t + caloriasDeFila(f), 0), [filas]);

  function agregar(a: AlimentoResumen) {
    if (filas.some((f) => f.alimentoId === a.id)) return;
    setFilas([...filas, { alimentoId: a.id, nombre: a.nombre, marca: a.marca, unidadMedida: a.unidadMedida, cantidadBase: a.cantidadBase, kcalCada100g: a.kcalCada100g, activo: a.activo, cantidadUnidad: cantidadInicial(a.unidadMedida) }]);
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setErrores({});
    if (filas.length === 0) {
      setErrores({ alimentos: 'Agregá al menos un alimento.' });
      return;
    }
    setGuardando(true);
    const datos = { nombre, descripcion, alimentos: filas.map((f) => ({ alimentoId: f.alimentoId, cantidadUnidad: Number(f.cantidadUnidad) })) };
    try {
      if (esNueva) await comidasServicio.crear(datos);
      else await comidasServicio.modificar(Number(id), datos);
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
  const dadosDeBaja = filas.filter((f) => !f.activo);

  return (
    <>
      <Link to="/comidas" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Mis comidas
      </Link>
      <EncabezadoPagina
        titulo={esNueva ? 'Nueva comida' : nombre || 'Comida'}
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
            El administrador dio de baja {dadosDeBaja.map((f) => f.nombre).join(', ')}. Reemplazalo por otro alimento: si lo sacás, ya no lo vas a poder volver a agregar.
          </p>
        </div>
      )}

      <form onSubmit={guardar} className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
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
                  <li key={f.alimentoId} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-900">
                        {f.nombre} {!f.activo && <Insignia tono="ambar">Dado de baja</Insignia>}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {f.marca} · {formatearNumero(f.kcalCada100g)} kcal {textoBase(f.unidadMedida)}
                      </p>
                    </div>
                    <label className="flex items-center gap-1.5">
                      <span className="sr-only">Cantidad de {f.nombre}</span>
                      <input
                        type="number"
                        min="0.1"
                        max={f.unidadMedida === 'unidad' ? UNIDADES_MAXIMAS_POR_COMIDA : undefined}
                        step="any"
                        required
                        value={f.cantidadUnidad}
                        onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, cantidadUnidad: e.target.value } : x)))}
                        className="h-9 w-20 rounded-lg border border-slate-200 px-2 text-right text-sm tabular-nums focus:border-marca-500 focus:ring-2 focus:ring-marca-500/20 focus:outline-none"
                      />
                      <span className="w-6 text-sm text-slate-500">{abreviaturaUnidad(f.unidadMedida)}</span>
                    </label>
                    <span className="w-20 text-right text-sm font-medium tabular-nums text-slate-700">{formatearKcal(caloriasDeFila(f))}</span>
                    <button type="button" onClick={() => setFilas(filas.filter((_, j) => j !== i))} aria-label={`Sacar ${f.nombre}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600">
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          {existente.datos && existente.datos.comida.nutrientes.length > 0 && (
            <Tarjeta className="p-5">
              <h2 className="mb-3 font-medium text-slate-900">Nutrientes (según lo guardado)</h2>
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {existente.datos.comida.nutrientes.map((n) => (
                  <div key={n.id} className="flex justify-between gap-3 border-b border-slate-100 pb-1">
                    <dt className="text-slate-600">
                      {n.nombre} <span className="text-xs text-slate-400">{NOMBRE_TIPO[n.tipo]}</span>
                    </dt>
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

        <BuscadorAlimentos yaAgregados={new Set(filas.map((f) => f.alimentoId))} onAgregar={agregar} />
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
    </>
  );
}

function BuscadorAlimentos({ yaAgregados, onAgregar }: { yaAgregados: Set<number>; onAgregar: (a: AlimentoResumen) => void }) {
  const [texto, setTexto] = useState('');
  const buscado = useDemorado(texto);
  const { datos, cargando } = useCarga(() => alimentosServicio.listar({ nombre: buscado || undefined }), [buscado]);

  return (
    <aside className="lg:sticky lg:top-6 lg:self-start">
      <Tarjeta className="p-4">
        <h2 className="mb-3 font-medium text-slate-900">Agregar alimentos</h2>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Buscar alimento"
            aria-label="Buscar alimento"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            // El buscador está dentro del formulario de la comida: Enter acá no tiene que enviarlo.
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.preventDefault();
            }}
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
                      {a.marca} · {formatearNumero(a.kcalCada100g)} kcal {textoBase(a.unidadMedida)}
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
