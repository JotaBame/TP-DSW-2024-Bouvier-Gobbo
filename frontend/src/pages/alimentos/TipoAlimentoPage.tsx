// Un tipo de alimento con sus variedades: calorías y nutrientes cada 100 g (o ml) y por porción.
// Se ve sin cuenta. Los admins editan acá el tipo y cada variedad, las dan de baja o las borran.
// Hay alimentos con cientos de variedades: se muestran de a tandas, y los nutrientes de cada una se
// piden recién cuando se abren.
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpDown, ChevronDown, Leaf, Pencil, Plus, RotateCcw, Search, Sprout, Trash2 } from 'lucide-react';
import { alimentosServicio, tiposAlimentoServicio } from '../../api/servicios';
import { useSesion } from '../../auth/SesionContext';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { FormTipoAlimento } from '../../components/alimentos/FormTipoAlimento';
import { FormVariedad, type ValoresVariedad } from '../../components/alimentos/FormVariedad';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Dialogo } from '../../components/ui/Dialogo';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { erroresPorCampo } from '../../lib/errores';
import { formatearNumero, NOMBRE_UNIDAD, textoBase, textoPorcion } from '../../lib/formato';
import { nombreVariedad, normalizar, separarEstimacion } from '../../lib/texto';
import { colorNutriente, ordenarNutrientes } from '../../lib/nutrientes';
import { MarcaEstimada } from '../../components/ui/MarcaEstimada';
import type { EstadoVolver } from './TiposAlimentoPage';
import type { Alimento, DatosTipoAlimento, TipoAlimento, VariedadDeTipo } from '../../models';

/** Qué se está editando: una variedad existente (con su detalle, para el formulario), una nueva o el alimento. */
type Edicion = { tipo: 'variedad'; variedad: Alimento } | { tipo: 'nueva' } | { tipo: 'alimento' } | null;
/** Lo que se va a borrar o dar de baja, para el diálogo. */
type ABorrar = { tipo: 'alimento' } | { tipo: 'variedad'; variedad: VariedadDeTipo } | null;

/** De a cuántas variedades se muestran. */
const VARIEDADES_POR_TANDA = 20;

/** Con más variedades que estas, se puede buscar entre ellas. */
const VARIEDADES_PARA_BUSCAR = 6;

export function TipoAlimentoPage() {
  const id = Number(useParams().id);
  const navegar = useNavigate();
  const { usuario } = useSesion();
  const esAdmin = usuario?.esAdmin ?? false;
  const avisar = useAvisos();
  // El tipo trae el resumen de cada variedad (nombre y kcal); los nutrientes se piden al abrirla.
  const { datos: tipoCargado, error, cargando, recargar } = useCarga(() => tiposAlimentoServicio.obtener(id), [id]);
  const [mostrar, setMostrar] = useState(VARIEDADES_POR_TANDA);
  const [edicion, setEdicion] = useState<Edicion>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [aBorrar, setABorrar] = useState<ABorrar>(null);
  const [buscarVariedad, setBuscarVariedad] = useState('');
  // Volver a Alimentos con la misma búsqueda; y si se llegó por una variedad, mostrarla.
  const { state, hash } = useLocation();
  const volverA = `/alimentos${(state as EstadoVolver | null)?.volverA ?? ''}`;
  const idDestacada = /^#variedad-(\d+)$/.exec(hash)?.[1];
  useEffect(() => {
    if (!tipoCargado || !idDestacada) return;
    // Que la tanda a la vista llegue hasta la variedad buscada.
    const posicion = tipoCargado.alimentos.findIndex((v) => String(v.id) === idDestacada);
    if (posicion >= 0) setMostrar((m) => Math.max(m, posicion + 1));
    window.setTimeout(() => document.getElementById(`variedad-${idDestacada}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
  }, [tipoCargado, idDestacada]);

  if (cargando && !tipoCargado) return <Cargando />;
  if (error || !tipoCargado) return <MensajeError mensaje={error ?? 'No se encontró el alimento.'} onReintentar={recargar} />;
  const tipo = tipoCargado;
  // A quien no es admin el backend ya le manda solo las variedades activas.
  const visibles = [...tipo.alimentos].sort((a, b) => nombreVariedad(a.variedad).localeCompare(nombreVariedad(b.variedad), 'es'));
  const coinciden = visibles.filter((v) => normalizar(nombreVariedad(v.variedad)).includes(normalizar(buscarVariedad)));
  const variedades = coinciden.slice(0, mostrar);

  async function editarVariedad(idVariedad: number) {
    setErrores({});
    try {
      setEdicion({ tipo: 'variedad', variedad: await alimentosServicio.obtener(idVariedad) });
    } catch (e) {
      avisar('error', mensajeDeError(e));
    }
  }

  // Solo el admin guarda. No se le pide confirmación: a quienes tienen el alimento en una comida les llega un aviso.
  async function guardar(accion: () => Promise<unknown>, exito: string) {
    setGuardando(true);
    setErrores({});
    try {
      await accion();
      avisar('exito', exito);
      setEdicion(null);
      await recargar();
    } catch (e) {
      setErrores(erroresPorCampo(e));
      avisar('error', mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  }

  const guardarTipo = (d: DatosTipoAlimento) => guardar(() => tiposAlimentoServicio.modificar(tipo.id, d), 'Alimento guardado.');
  const guardarVariedad = (v: ValoresVariedad, idVariedad?: number) =>
    guardar(
      () =>
        idVariedad
          ? alimentosServicio.modificar(idVariedad, { tipoAlimentoId: tipo.id, ...v })
          : alimentosServicio.crear({ tipoAlimentoId: tipo.id, ...v }),
      'Variedad guardada.',
    );

  async function reactivar(accion: () => Promise<unknown>, texto: string) {
    try {
      await accion();
      avisar('exito', texto);
      await recargar();
    } catch (e) {
      avisar('error', mensajeDeError(e));
    }
  }

  async function borrar() {
    if (!aBorrar) return;
    setGuardando(true);
    try {
      if (aBorrar.tipo === 'alimento') {
        const quedo = await tiposAlimentoServicio.eliminar(tipo.id);
        if (quedo) {
          avisar('exito', 'Lo usan algunas comidas: se dio de baja con todas sus variedades.');
          await recargar();
        } else {
          avisar('exito', 'Alimento borrado.');
          navegar('/alimentos');
        }
      } else {
        const quedo = await alimentosServicio.eliminar(aBorrar.variedad.id);
        avisar('exito', quedo ? 'La usan algunas comidas: se dio de baja.' : 'Variedad borrada.');
        await recargar();
      }
    } catch (e) {
      avisar('error', mensajeDeError(e));
    } finally {
      setGuardando(false);
      setABorrar(null);
    }
  }

  return (
    <>
      <Link
        to={volverA}
        className="mb-6 flex w-full items-center gap-2 rounded-xl bg-gris/20 px-4 py-3 text-sm font-medium text-slate-700 ring-1 ring-gris/40 transition hover:bg-gris/35 hover:text-slate-900"
      >
        <ArrowLeft className="size-4" /> Volver a Alimentos
      </Link>

      {edicion?.tipo === 'alimento' ? (
        <Tarjeta className="mb-6 p-5">
          <h1 className="mb-4 text-lg font-semibold text-slate-900">Editar {tipo.nombre}</h1>
          <FormTipoAlimento inicial={tipo} guardando={guardando} errores={errores} textoGuardar="Guardar" onGuardar={guardarTipo} onCancelar={() => setEdicion(null)} />
        </Tarjeta>
      ) : (
        <EncabezadoPagina
          titulo={tipo.nombre}
          alLado={
            <>
              {tipo.esVegano ? (
                <Insignia tono="verde">
                  <Sprout className="mr-1 size-3" /> Vegano
                </Insignia>
              ) : tipo.esVegetariano ? (
                <Insignia tono="verde">
                  <Leaf className="mr-1 size-3" /> Vegetariano
                </Insignia>
              ) : null}
              {tipo.activo === false && <Insignia tono="rojo">Dado de baja</Insignia>}
            </>
          }
          descripcion={`Medido en ${NOMBRE_UNIDAD[tipo.unidadMedida]} · porción de referencia: ${textoPorcion(tipo.unidadMedida, tipo.porcionReferencia)}`}
          acciones={
            esAdmin && (
              <>
                {tipo.activo !== false ? (
                  <>
                    <Boton variante="secundario" icono={<Pencil className="size-4" />} onClick={() => setEdicion({ tipo: 'alimento' })}>
                      Editar
                    </Boton>
                    <Boton variante="secundario" icono={<Trash2 className="size-4" />} onClick={() => setABorrar({ tipo: 'alimento' })}>
                      Borrar
                    </Boton>
                  </>
                ) : (
                  <Boton variante="secundario" icono={<RotateCcw className="size-4" />} onClick={() => reactivar(() => tiposAlimentoServicio.reactivar(tipo.id), 'Alimento reactivado con sus variedades.')}>
                    Reactivar
                  </Boton>
                )}
              </>
            )
          }
        />
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-medium text-slate-900">Variedades {visibles.length > 1 && <span className="font-normal text-slate-500">({visibles.length})</span>}</h2>
        {visibles.length > VARIEDADES_PARA_BUSCAR && (
          <div className="relative min-w-56 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Buscar variedad"
              placeholder="Buscar variedad..."
              value={buscarVariedad}
              onChange={(e) => {
                setBuscarVariedad(e.target.value);
                setMostrar(VARIEDADES_POR_TANDA);
              }}
              className="block w-full rounded-xl border-0 bg-white py-2 pr-3 pl-9 text-sm shadow-sm ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-marca-500 focus:outline-none"
            />
          </div>
        )}
        {esAdmin && tipo.activo !== false && edicion?.tipo !== 'nueva' && (
          <Boton tamanio="sm" icono={<Plus className="size-4" />} onClick={() => { setErrores({}); setEdicion({ tipo: 'nueva' }); }}>
            Agregar variedad
          </Boton>
        )}
      </div>

      {edicion?.tipo === 'nueva' && (
        <div className="mb-4">
          <FormVariedad unidadMedida={tipo.unidadMedida} guardando={guardando} errores={errores} onGuardar={(v) => guardarVariedad(v)} onCancelar={() => setEdicion(null)} />
        </div>
      )}

      {visibles.length === 0 && edicion?.tipo !== 'nueva' ? (
        <EstadoVacio icono={<Leaf className="size-6" />} titulo="Todavía no tiene variedades" texto={esAdmin ? 'Agregale la primera.' : undefined} />
      ) : coinciden.length === 0 && edicion?.tipo !== 'nueva' ? (
        <EstadoVacio icono={<Search className="size-6" />} titulo="Ninguna variedad coincide" texto="Probá con otra búsqueda." />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {variedades.map((v) =>
            edicion?.tipo === 'variedad' && edicion.variedad.id === v.id ? (
              <FormVariedad
                key={v.id}
                unidadMedida={tipo.unidadMedida}
                inicial={{
                  variedad: edicion.variedad.variedad,
                  kcalPor100g: edicion.variedad.kcalPor100g,
                  nutrientes: edicion.variedad.nutrientes.map((n) => ({ nutrienteId: n.id, cantidadPor100g: n.cantidadPor100g })),
                }}
                guardando={guardando}
                errores={errores}
                onGuardar={(valores) => guardarVariedad(valores, v.id)}
                onCancelar={() => setEdicion(null)}
              />
            ) : (
              <TarjetaVariedad
                key={v.id}
                tipo={tipo}
                variedad={v}
                destacada={String(v.id) === idDestacada}
                esAdmin={esAdmin}
                onEditar={() => void editarVariedad(v.id)}
                onBorrar={() => setABorrar({ tipo: 'variedad', variedad: v })}
                onReactivar={() => reactivar(() => alimentosServicio.reactivar(v.id), 'Variedad reactivada.')}
              />
            ),
          )}
        </div>
      )}
      {coinciden.length > mostrar && (
        <div className="mt-4 flex justify-center">
          <Boton variante="secundario" onClick={() => setMostrar((m) => m + VARIEDADES_POR_TANDA)}>
            Ver más variedades ({coinciden.length - mostrar})
          </Boton>
        </div>
      )}

      <Dialogo
        abierto={aBorrar !== null}
        titulo={aBorrar?.tipo === 'variedad' ? `¿Borrar ${aBorrar.variedad.variedad}?` : `¿Borrar ${tipo.nombre}?`}
        textoConfirmar="Borrar"
        peligroso
        cargando={guardando}
        onConfirmar={borrar}
        onCancelar={() => setABorrar(null)}
      >
        {aBorrar?.tipo === 'variedad'
          ? 'Si alguna comida la usa, se da de baja en vez de borrarse, y esas comidas avisan que conviene cambiarla.'
          : 'Se borra con todas sus variedades. Si alguna comida usa una de ellas, se da de baja en vez de borrarse.'}
      </Dialogo>
    </>
  );
}

type Columna = 'nombre' | 'cantidad';

/** kcalPor100g se refiere a 100 g (o 100 ml). */
const BASE_GRAMOS = 100;

function TarjetaVariedad({
  tipo,
  variedad: v,
  destacada,
  esAdmin,
  onEditar,
  onBorrar,
  onReactivar,
}: {
  tipo: TipoAlimento;
  variedad: VariedadDeTipo;
  /** Se llegó buscando esta variedad: se resalta. */
  destacada: boolean;
  esAdmin: boolean;
  onEditar: () => void;
  onBorrar: () => void;
  onReactivar: () => void;
}) {
  const base = textoBase(tipo.unidadMedida);
  const porcion = textoPorcion(tipo.unidadMedida, tipo.porcionReferencia);
  // La porción de referencia está en g o ml (en los que van por unidad, lo que pesa una unidad).
  const kcalPorPorcion = (v.kcalPor100g * tipo.porcionReferencia) / BASE_GRAMOS;
  // Los nutrientes se piden la primera vez que se abre la lista.
  const [abierta, setAbierta] = useState(false);
  const detalle = useCarga(() => (abierta ? alimentosServicio.obtener(v.id) : Promise.resolve(null)), [abierta, v.id]);
  // Orden de la tabla: click en una columna ordena por ella; otro click invierte el sentido.
  const [orden, setOrden] = useState<{ columna: Columna; ascendente: boolean }>({ columna: 'nombre', ascendente: true });
  const nutrientes = useMemo(() => {
    const sentido = orden.ascendente ? 1 : -1;
    // Siempre primero los macro y después los micro; dentro de cada grupo, por la columna elegida.
    return ordenarNutrientes(detalle.datos?.nutrientes ?? [], (a, b) =>
      orden.columna === 'nombre' ? a.nombre.localeCompare(b.nombre, 'es') * sentido : (a.cantidadPor100g - b.cantidadPor100g) * sentido,
    );
  }, [detalle.datos, orden]);
  const ordenarPor = (columna: Columna) => setOrden((o) => ({ columna, ascendente: o.columna === columna ? !o.ascendente : columna === 'nombre' }));

  return (
    <Tarjeta id={`variedad-${v.id}`} className={`scroll-mt-24 overflow-hidden transition ${v.activo === false ? 'opacity-70' : ''} ${destacada ? 'ring-2 ring-marca-400' : ''}`}>
      <div className="flex items-start justify-between gap-3 p-5 pb-4">
        <div>
          <p className="font-medium text-slate-900">
            {nombreVariedad(v.variedad)} {v.activo === false && <Insignia tono="rojo">Dada de baja</Insignia>}
          </p>
          <p className="mt-2 inline-flex flex-wrap items-baseline gap-x-2 rounded-lg bg-marca-50 px-2.5 py-1 font-semibold text-marca-800 ring-1 ring-marca-200">
            <span className="text-lg">
              <MarcaEstimada estimacion={separarEstimacion(v.variedad).estimacion} />
              {formatearNumero(v.kcalPor100g)} kcal {base}
            </span>
            <span className="text-sm font-medium text-marca-700">
              · {formatearNumero(kcalPorPorcion)} kcal por porción ({porcion})
            </span>
          </p>
        </div>
        {esAdmin && (
          <div className="flex shrink-0 gap-1">
            {v.activo !== false ? (
              <>
                <Boton variante="fantasma" tamanio="sm" aria-label={`Editar ${v.variedad}`} onClick={onEditar}>
                  <Pencil className="size-4" />
                </Boton>
                <Boton variante="fantasma" tamanio="sm" aria-label={`Borrar ${v.variedad}`} onClick={onBorrar}>
                  <Trash2 className="size-4" />
                </Boton>
              </>
            ) : (
              tipo.activo !== false && (
                <Boton variante="fantasma" tamanio="sm" icono={<RotateCcw className="size-4" />} onClick={onReactivar}>
                  Reactivar
                </Boton>
              )
            )}
          </div>
        )}
      </div>
      <details className="group border-t border-slate-100" onToggle={(e) => e.currentTarget.open && setAbierta(true)}>
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
          Nutrientes{detalle.datos && ` (${detalle.datos.nutrientes.length})`}
          <ChevronDown className="size-4 text-slate-400 transition group-open:rotate-180" />
        </summary>
        {detalle.error ? (
          <p className="px-5 pb-3 text-sm text-rose-600">{detalle.error}</p>
        ) : !detalle.datos ? (
          <p className="px-5 pb-3 text-sm text-slate-500">Cargando…</p>
        ) : nutrientes.length === 0 ? (
          <p className="px-5 pb-3 text-sm text-slate-500">Sin nutrientes cargados.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-y border-slate-100 bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-2 text-left font-medium">
                  <BotonOrden texto="Nutriente" activo={orden.columna === 'nombre'} ascendente={orden.ascendente} onClick={() => ordenarPor('nombre')} />
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  <BotonOrden texto={base.replace('cada ', 'Cada ')} activo={orden.columna === 'cantidad'} ascendente={orden.ascendente} onClick={() => ordenarPor('cantidad')} alinearDerecha />
                </th>
                <th className="px-5 py-2 text-right font-medium">Porción ({porcion})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {nutrientes.map((n) => (
                <tr key={n.id}>
                  <td className={`px-5 py-1.5 ${colorNutriente(n.nombre, 'text-slate-700')}`}>{n.nombre}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-slate-900">
                    {formatearNumero(n.cantidadPor100g)} {n.unidadMedida}
                  </td>
                  <td className="px-5 py-1.5 text-right tabular-nums text-slate-500">
                    {formatearNumero(n.cantidadPorPorcion)} {n.unidadMedida}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </details>
    </Tarjeta>
  );
}

/** Encabezado de columna que ordena: muestra hacia dónde está ordenada. */
function BotonOrden({ texto, activo, ascendente, onClick, alinearDerecha = false }: { texto: string; activo: boolean; ascendente: boolean; onClick: () => void; alinearDerecha?: boolean }) {
  const Icono = !activo ? ArrowUpDown : ascendente ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Ordenar por ${texto.toLowerCase()}${activo ? (ascendente ? ', ahora de menor a mayor' : ', ahora de mayor a menor') : ''}`}
      className={`inline-flex items-center gap-1 rounded px-1 py-0.5 hover:bg-slate-200/60 hover:text-slate-800 ${activo ? 'text-slate-800' : ''} ${alinearDerecha ? 'flex-row-reverse' : ''}`}
    >
      {texto}
      <Icono className="size-3.5" />
    </button>
  );
}
