// Catálogo de alimentos. Lo ven todos; el admin además los crea, edita y elimina
// (caso de uso "Admin elimina alimento": si alguna comida lo usa, queda dado de baja).
import { useState } from 'react';
import { Link } from 'react-router';
import { Apple, Leaf, Pencil, Plus, RotateCcw, Sprout, Trash2 } from 'lucide-react';
import { alimentosServicio } from '../../api/servicios';
import { useSesion } from '../../auth/SesionContext';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useDemorado } from '../../hooks/useDemorado';
import { useAvisos } from '../../components/ui/Avisos';
import { BotonEnlace } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Casilla } from '../../components/ui/Campo';
import { Dialogo } from '../../components/ui/Dialogo';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { FILTRO_VACIO, FiltrosNutricionales } from '../../components/FiltrosNutricionales';
import { formatearNumero, textoBase } from '../../lib/formato';
import type { AlimentoResumen } from '../../models';

export function AlimentosPage() {
  const { usuario } = useSesion();
  const esAdmin = usuario?.rol === 'admin';
  const avisar = useAvisos();
  const [filtro, setFiltro] = useState(FILTRO_VACIO);
  const [verDadosDeBaja, setVerDadosDeBaja] = useState(false);
  const f = useDemorado(filtro);
  const { datos, error, cargando, recargar } = useCarga(
    () =>
      alimentosServicio.listar({
        nombre: f.nombre || undefined,
        vegano: f.vegano || undefined,
        vegetariano: f.vegetariano || undefined,
        nutriente: f.nutriente ? Number(f.nutriente) : undefined,
        incluirInactivos: (esAdmin && verDadosDeBaja) || undefined,
      }),
    [f, verDadosDeBaja, esAdmin],
  );
  const [aEliminar, setAEliminar] = useState<AlimentoResumen | null>(null);
  const [eliminando, setEliminando] = useState(false);

  async function eliminar() {
    if (!aEliminar) return;
    setEliminando(true);
    try {
      const dadoDeBaja = await alimentosServicio.eliminar(aEliminar.id);
      avisar('exito', dadoDeBaja ? 'Lo usan comidas: quedó dado de baja y se notifica a usuarios que lo hayan utilizado.' : 'Alimento eliminado.');
      setAEliminar(null);
      await recargar();
    } catch (e) {
      avisar('error', mensajeDeError(e));
    } finally {
      setEliminando(false);
    }
  }

  async function reactivar(a: AlimentoResumen) {
    try {
      await alimentosServicio.reactivar(a.id);
      avisar('exito', `${a.nombre} vuelve a estar disponible.`);
      await recargar();
    } catch (e) {
      avisar('error', mensajeDeError(e));
    }
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Alimentos"
        descripcion="Calorías y nutrientes cada 100 g, cada 100 ml o por unidad."
        acciones={
          esAdmin && (
            <BotonEnlace to="/alimentos/nuevo" icono={<Plus className="size-4" />}>
              Nuevo alimento
            </BotonEnlace>
          )
        }
      />
      <FiltrosNutricionales valores={filtro} onCambio={setFiltro} placeholder="Nombre del alimento" />
      {esAdmin && (
        <div className="-mt-3 mb-5">
          <Casilla etiqueta="Mostrar también los dados de baja" checked={verDadosDeBaja} onChange={(e) => setVerDadosDeBaja(e.target.checked)} />
        </div>
      )}

      {error && <MensajeError mensaje={error} onReintentar={recargar} />}
      {cargando && !datos && <Cargando />}
      {datos?.length === 0 && <EstadoVacio icono={<Apple className="size-6" />} titulo="No hay alimentos que cumplan los filtros" />}
      {datos && datos.length > 0 && (
        <Tarjeta className={`overflow-hidden ${cargando ? 'opacity-60' : ''}`}>
          <ul className="divide-y divide-slate-100">
            {datos.map((a) => (
              <li key={a.id} className={`flex items-center gap-4 px-4 py-3 ${a.activo ? '' : 'bg-slate-50'}`}>
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-marca-50 text-marca-600">
                  <Apple className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-medium ${a.activo ? 'text-slate-900' : 'text-slate-500'}`}>{a.nombre}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{a.marca}</span>
                    {a.esVegano && (
                      <Insignia tono="verde">
                        <Sprout className="mr-1 size-3" /> Vegano
                      </Insignia>
                    )}
                    {a.esVegetariano && !a.esVegano && (
                      <Insignia tono="verde">
                        <Leaf className="mr-1 size-3" /> Vegetariano
                      </Insignia>
                    )}
                    {!a.activo && <Insignia tono="ambar">Dado de baja</Insignia>}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums text-slate-900">{formatearNumero(a.kcalCada100g)} kcal</p>
                  <p className="text-xs text-slate-500">{textoBase(a.unidadMedida)}</p>
                </div>
                {esAdmin && (
                  <div className="flex gap-1">
                    <Link to={`/alimentos/${a.id}`} aria-label={`Editar ${a.nombre}`} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                      <Pencil className="size-4" />
                    </Link>
                    {a.activo ? (
                      <button type="button" onClick={() => setAEliminar(a)} aria-label={`Eliminar ${a.nombre}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                        <Trash2 className="size-4" />
                      </button>
                    ) : (
                      <button type="button" onClick={() => reactivar(a)} aria-label={`Reactivar ${a.nombre}`} className="rounded-lg p-2 text-slate-400 hover:bg-marca-50 hover:text-marca-700">
                        <RotateCcw className="size-4" />
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}

      <Dialogo abierto={aEliminar !== null} titulo={`¿Eliminar ${aEliminar?.nombre ?? ''}?`} textoConfirmar="Eliminar" peligroso cargando={eliminando} onConfirmar={eliminar} onCancelar={() => setAEliminar(null)}>
        Si alguna comida lo usa, no se borra: queda dado de baja y se notifica a usuarios que lo hayan utilizado.
      </Dialogo>
    </>
  );
}
