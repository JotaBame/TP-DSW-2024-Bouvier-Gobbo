// Ventana para agregar alimentos a una comida: se busca igual que en la página Alimentos,
// se elige primero el alimento y después sus variedades. Queda abierta para agregar varios.
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Plus, Search, X } from 'lucide-react';
import { tiposAlimentoServicio } from '../../api/servicios';
import { useCarga } from '../../hooks/useCarga';
import { formatearNumero, textoBase, textoPorcion } from '../../lib/formato';
import { conMayuscula } from '../../lib/texto';
import { Boton } from '../ui/Boton';
import { Cargando } from '../ui/Cargando';
import { EstadoVacio, MensajeError } from '../ui/Tarjeta';
import { AvisoHayMas, ContenidoFilaTipo, FiltrosBusqueda, useBusquedaAlimentos } from './BusquedaAlimentos';

interface Props {
  abierto: boolean;
  /** Variedades que ya están en la comida. */
  yaAgregados: Set<number>;
  onAgregar: (idVariedad: number) => void;
  onCerrar: () => void;
}

export function DialogoAgregarAlimentos({ abierto, yaAgregados, onAgregar, onCerrar }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const busqueda = useBusquedaAlimentos();
  const [idTipo, setIdTipo] = useState<number | null>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (abierto && !dialogo.open) {
      if (typeof dialogo.showModal === 'function') dialogo.showModal();
      else dialogo.setAttribute('open', '');
    }
    if (!abierto && dialogo.open) {
      if (typeof dialogo.close === 'function') dialogo.close();
      else dialogo.removeAttribute('open');
    }
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="titulo-agregar-alimentos"
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      className="m-auto flex h-[min(46rem,calc(100dvh-2rem))] w-[min(52rem,calc(100%-1.5rem))] flex-col rounded-tarjeta bg-fondo p-0 shadow-2xl backdrop:bg-slate-900/40 backdrop:backdrop-blur-sm not-open:hidden"
    >
      <div className="flex items-center justify-between gap-3 border-b-4 border-gris bg-white px-5 py-4">
        <h2 id="titulo-agregar-alimentos" className="text-lg font-semibold text-slate-900">
          Añadir alimentos
        </h2>
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
          <X className="size-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        {idTipo === null ? (
          <>
            <div className="mb-4 rounded-tarjeta bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
              <FiltrosBusqueda busqueda={busqueda} autoFocus />
            </div>
            {!busqueda.buscando ? (
              <EstadoVacio icono={<Search className="size-6" />} titulo="Escribí el nombre de un alimento" texto="Elegí el alimento y después sus variedades." />
            ) : busqueda.error ? (
              <MensajeError mensaje={busqueda.error} onReintentar={busqueda.recargar} />
            ) : busqueda.cargando ? (
              <Cargando />
            ) : busqueda.filas.length === 0 ? (
              <EstadoVacio icono={<Search className="size-6" />} titulo="No hay alimentos que coincidan" texto="Probá con otra búsqueda o sacá algún filtro." />
            ) : (
              <ul className={`divide-y divide-slate-100 overflow-hidden rounded-tarjeta bg-white shadow-sm ring-1 ring-slate-200/70 ${busqueda.actualizando ? 'opacity-60' : ''}`}>
                {busqueda.filas.map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      disabled={f.variedades === 0}
                      onClick={() => setIdTipo(f.id)}
                      className="group flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-marca-50/60 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <ContenidoFilaTipo fila={f} />
                      <ChevronRight className="size-4 shrink-0 text-slate-300 group-hover:text-marca-600" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <AvisoHayMas busqueda={busqueda} />
          </>
        ) : (
          <Variedades idTipo={idTipo} yaAgregados={yaAgregados} onAgregar={onAgregar} onVolver={() => setIdTipo(null)} />
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3">
        <p className="text-sm text-slate-500">
          {yaAgregados.size} {yaAgregados.size === 1 ? 'alimento' : 'alimentos'} en la comida
        </p>
        <Boton onClick={onCerrar}>Listo</Boton>
      </div>
    </dialog>
  );
}

function Variedades({ idTipo, yaAgregados, onAgregar, onVolver }: { idTipo: number; yaAgregados: Set<number>; onAgregar: (id: number) => void; onVolver: () => void }) {
  const { datos: tipo, cargando, error, recargar } = useCarga(() => tiposAlimentoServicio.obtener(idTipo), [idTipo]);
  return (
    <>
      <button
        type="button"
        onClick={onVolver}
        className="mb-4 flex w-full items-center gap-2 rounded-xl bg-gris/20 px-4 py-2.5 text-sm font-medium text-slate-700 ring-1 ring-gris/40 transition hover:bg-gris/35 hover:text-slate-900"
      >
        <ArrowLeft className="size-4" /> Volver a la búsqueda
      </button>
      {error ? (
        <MensajeError mensaje={error} onReintentar={recargar} />
      ) : cargando || !tipo ? (
        <Cargando />
      ) : (
        <>
          <h3 className="text-lg font-semibold text-slate-900">{tipo.nombre}</h3>
          <p className="mb-3 text-sm text-slate-500">Porción de referencia: {textoPorcion(tipo.unidadMedida, tipo.porcionReferencia)}. Elegí las variedades.</p>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-tarjeta bg-white shadow-sm ring-1 ring-slate-200/70">
            {tipo.alimentos
              // Al admin le llegan también las dadas de baja: no se pueden agregar a una comida.
              .filter((v) => v.activo !== false)
              .sort((a, b) => a.variedad.localeCompare(b.variedad, 'es'))
              .map((v) => {
                const agregado = yaAgregados.has(v.id);
                return (
                  <li key={v.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900">{conMayuscula(v.variedad)}</p>
                      <p className="text-sm text-slate-500">
                        {formatearNumero(v.kcalPor100g)} kcal {textoBase(tipo.unidadMedida)}
                      </p>
                    </div>
                    {agregado ? (
                      <span className="inline-flex items-center gap-1 text-sm text-marca-700">
                        <Check className="size-4" /> Agregado
                      </span>
                    ) : (
                      <Boton tamanio="sm" variante="secundario" icono={<Plus className="size-4" />} onClick={() => onAgregar(v.id)} aria-label={`Agregar ${tipo.nombre}, ${v.variedad}`}>
                        Agregar
                      </Boton>
                    )}
                  </li>
                );
              })}
          </ul>
        </>
      )}
    </>
  );
}
