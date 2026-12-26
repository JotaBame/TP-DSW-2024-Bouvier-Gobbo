// Un tipo de alimento con sus variedades: calorías y nutrientes cada 100 g (o ml) y por porción.
// Se ve sin cuenta. Los admins editan acá el tipo y cada variedad, las dan de baja o las borran.
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Leaf, Pencil, Plus, RotateCcw, Sprout, Trash2 } from 'lucide-react';
import { alimentosServicio, tiposAlimentoServicio } from '../../api/servicios';
import { useSesion } from '../../auth/SesionContext';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useConfirmacion } from '../../hooks/useConfirmacion';
import { FormTipoAlimento } from '../../components/alimentos/FormTipoAlimento';
import { FormVariedad, type ValoresVariedad } from '../../components/alimentos/FormVariedad';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Dialogo } from '../../components/ui/Dialogo';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { erroresPorCampo } from '../../lib/errores';
import { formatearNumero, NOMBRE_UNIDAD, textoBase, textoPorcion } from '../../lib/formato';
import type { Alimento, DatosTipoAlimento, TipoAlimento } from '../../models';

/** Qué variedad se está editando: una existente (por id) o una nueva. */
type Edicion = { tipo: 'variedad'; id: number } | { tipo: 'nueva' } | { tipo: 'alimento' } | null;
/** Lo que se va a borrar o dar de baja, para el diálogo. */
type ABorrar = { tipo: 'alimento' } | { tipo: 'variedad'; variedad: Alimento } | null;

async function cargar(id: number): Promise<{ tipo: TipoAlimento; variedades: Alimento[] }> {
  const tipo = await tiposAlimentoServicio.obtener(id);
  // El tipo trae solo el resumen de cada variedad; los nutrientes vienen en el detalle.
  const variedades = await Promise.all(tipo.alimentos.map((a) => alimentosServicio.obtener(a.id)));
  return { tipo, variedades };
}

export function TipoAlimentoPage() {
  const id = Number(useParams().id);
  const navegar = useNavigate();
  const { usuario } = useSesion();
  const esAdmin = usuario?.esAdmin ?? false;
  const avisar = useAvisos();
  const { datos, error, cargando, recargar } = useCarga(() => cargar(id), [id]);
  const { conConfirmacion, dialogoConfirmacion } = useConfirmacion();
  const [edicion, setEdicion] = useState<Edicion>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [aBorrar, setABorrar] = useState<ABorrar>(null);

  if (cargando && !datos) return <Cargando />;
  if (error) return <MensajeError mensaje={error} onReintentar={recargar} />;
  const { tipo, variedades: todas } = datos!;
  const variedades = esAdmin ? todas : todas.filter((v) => v.activo);

  async function guardar(accion: (confirmar: boolean) => Promise<unknown>, exito: string) {
    setGuardando(true);
    setErrores({});
    try {
      const resultado = await conConfirmacion(accion);
      if (resultado.cancelado) return;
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

  const guardarTipo = (d: DatosTipoAlimento) => guardar((confirmar) => tiposAlimentoServicio.modificar(tipo.id, d, confirmar), 'Alimento guardado.');
  const guardarVariedad = (v: ValoresVariedad, idVariedad?: number) =>
    guardar(
      (confirmar) =>
        idVariedad
          ? alimentosServicio.modificar(idVariedad, { tipoAlimentoId: tipo.id, ...v }, confirmar)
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
      <Link to="/alimentos" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" /> Alimentos
      </Link>

      {edicion?.tipo === 'alimento' ? (
        <Tarjeta className="mb-6 p-5">
          <h1 className="mb-4 text-lg font-semibold text-slate-900">Editar {tipo.nombre}</h1>
          <FormTipoAlimento inicial={tipo} guardando={guardando} errores={errores} textoGuardar="Guardar" onGuardar={guardarTipo} onCancelar={() => setEdicion(null)} />
        </Tarjeta>
      ) : (
        <EncabezadoPagina
          titulo={tipo.nombre}
          descripcion={
            <span className="flex flex-wrap items-center gap-2">
              Se mide en {NOMBRE_UNIDAD[tipo.unidadMedida]} · porción de referencia: {textoPorcion(tipo.unidadMedida, tipo.porcionReferencia)}
              {tipo.esVegano ? (
                <Insignia tono="verde">
                  <Sprout className="mr-1 size-3" /> Vegano
                </Insignia>
              ) : tipo.esVegetariano ? (
                <Insignia tono="verde">
                  <Leaf className="mr-1 size-3" /> Vegetariano
                </Insignia>
              ) : null}
              {!tipo.activo && <Insignia tono="rojo">Dado de baja</Insignia>}
            </span>
          }
          acciones={
            esAdmin && (
              <>
                {tipo.activo ? (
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

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-medium text-slate-900">Variedades</h2>
        {esAdmin && tipo.activo && edicion?.tipo !== 'nueva' && (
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

      {variedades.length === 0 && edicion?.tipo !== 'nueva' ? (
        <EstadoVacio icono={<Leaf className="size-6" />} titulo="Todavía no tiene variedades" texto={esAdmin ? 'Agregale la primera.' : undefined} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {variedades.map((v) =>
            edicion?.tipo === 'variedad' && edicion.id === v.id ? (
              <FormVariedad
                key={v.id}
                unidadMedida={tipo.unidadMedida}
                inicial={{ variedad: v.variedad, kcalPor100g: v.kcalPor100g, nutrientes: v.nutrientes.map((n) => ({ nutrienteId: n.id, cantidadPor100g: n.cantidadPor100g })) }}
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
                esAdmin={esAdmin}
                onEditar={() => { setErrores({}); setEdicion({ tipo: 'variedad', id: v.id }); }}
                onBorrar={() => setABorrar({ tipo: 'variedad', variedad: v })}
                onReactivar={() => reactivar(() => alimentosServicio.reactivar(v.id), 'Variedad reactivada.')}
              />
            ),
          )}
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
      {dialogoConfirmacion}
    </>
  );
}

function TarjetaVariedad({
  tipo,
  variedad: v,
  esAdmin,
  onEditar,
  onBorrar,
  onReactivar,
}: {
  tipo: TipoAlimento;
  variedad: Alimento;
  esAdmin: boolean;
  onEditar: () => void;
  onBorrar: () => void;
  onReactivar: () => void;
}) {
  const base = textoBase(tipo.unidadMedida);
  const porcion = textoPorcion(tipo.unidadMedida, tipo.porcionReferencia);
  return (
    <Tarjeta className={`overflow-hidden ${v.activo ? '' : 'opacity-70'}`}>
      <div className="flex items-start justify-between gap-3 p-5 pb-3">
        <div>
          <p className="font-medium text-slate-900">
            {v.variedad} {!v.activo && <Insignia tono="rojo">Dada de baja</Insignia>}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            <span className="text-lg font-semibold text-marca-700">{formatearNumero(v.kcalPor100g)} kcal</span> {base}
            <span className="mx-1.5 text-slate-300">·</span>
            {formatearNumero(v.kcalPorPorcion)} kcal por porción ({porcion})
          </p>
        </div>
        {esAdmin && (
          <div className="flex shrink-0 gap-1">
            {v.activo ? (
              <>
                <Boton variante="fantasma" tamanio="sm" aria-label={`Editar ${v.variedad}`} onClick={onEditar}>
                  <Pencil className="size-4" />
                </Boton>
                <Boton variante="fantasma" tamanio="sm" aria-label={`Borrar ${v.variedad}`} onClick={onBorrar}>
                  <Trash2 className="size-4" />
                </Boton>
              </>
            ) : (
              tipo.activo && (
                <Boton variante="fantasma" tamanio="sm" icono={<RotateCcw className="size-4" />} onClick={onReactivar}>
                  Reactivar
                </Boton>
              )
            )}
          </div>
        )}
      </div>
      {v.nutrientes.length === 0 ? (
        <p className="border-t border-slate-100 px-5 py-3 text-sm text-slate-500">Sin nutrientes cargados.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="border-y border-slate-100 bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-2 text-left font-medium">Nutriente</th>
              <th className="px-3 py-2 text-right font-medium">{base.replace('cada ', 'Cada ')}</th>
              <th className="px-5 py-2 text-right font-medium">Porción ({porcion})</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {v.nutrientes.map((n) => (
              <tr key={n.id}>
                <td className="px-5 py-1.5 text-slate-700">{n.nombre}</td>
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
    </Tarjeta>
  );
}
