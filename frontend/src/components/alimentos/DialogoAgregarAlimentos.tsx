// Ventana para agregar un alimento a una comida: se busca igual que en la página Alimentos, se elige
// primero el alimento y después la variedad. Elegir la variedad la agrega y cierra la ventana; al
// abrirla de nuevo vuelve al buscador.
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Search, X } from 'lucide-react';
import { tiposAlimentoServicio } from '../../api/servicios';
import { useCarga } from '../../hooks/useCarga';
import { formatearNumero, textoBase, textoPorcion } from '../../lib/formato';
import { nombreVariedad, normalizar, separarEstimacion } from '../../lib/texto';
import { Cargando } from '../ui/Cargando';
import { MarcaEstimada } from '../ui/MarcaEstimada';
import { EstadoVacio, MensajeError } from '../ui/Tarjeta';
import { ContenidoFilaTipo, FiltrosBusqueda, useBusquedaAlimentos, VerMas } from './BusquedaAlimentos';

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
  // El alimento elegido, y la variedad que coincidió con la búsqueda (para mostrarla primero).
  const [elegido, setElegido] = useState<{ idTipo: number; idVariedad?: number } | null>(null);

  // Al cerrar vuelve al buscador, para la próxima vez.
  useEffect(() => {
    if (!abierto) setElegido(null);
  }, [abierto]);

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
          Añadir alimento
        </h2>
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
          <X className="size-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        {elegido === null ? (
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
                      onClick={() => setElegido({ idTipo: f.id, idVariedad: f.variedadCoincidente?.id })}
                      className="group flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-marca-50/60"
                    >
                      <ContenidoFilaTipo fila={f} />
                      <ChevronRight className="size-4 shrink-0 text-slate-300 group-hover:text-marca-600" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <VerMas busqueda={busqueda} />
          </>
        ) : (
          <Variedades
            idTipo={elegido.idTipo}
            idDestacada={elegido.idVariedad}
            yaAgregados={yaAgregados}
            onElegir={(id) => {
              onAgregar(id);
              onCerrar();
            }}
            onVolver={() => setElegido(null)}
          />
        )}
      </div>

    </dialog>
  );
}

/** Con más variedades que estas, se puede buscar entre ellas. */
const VARIEDADES_PARA_BUSCAR = 6;

interface PropsVariedades {
  idTipo: number;
  /** La variedad que coincidió con la búsqueda: se resalta y se muestra de entrada. */
  idDestacada?: number;
  yaAgregados: Set<number>;
  onElegir: (idVariedad: number) => void;
  onVolver: () => void;
}

function Variedades({ idTipo, idDestacada, yaAgregados, onElegir, onVolver }: PropsVariedades) {
  const { datos: tipo, cargando, error, recargar } = useCarga(() => tiposAlimentoServicio.obtener(idTipo), [idTipo]);
  const [buscar, setBuscar] = useState('');
  const lista = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (tipo && idDestacada) lista.current?.querySelector(`[data-variedad="${idDestacada}"]`)?.scrollIntoView({ block: 'center' });
  }, [tipo, idDestacada]);

  // Al admin le llegan también las dadas de baja: no se pueden agregar a una comida.
  const activas = (tipo?.alimentos ?? []).filter((v) => v.activo !== false).sort((a, b) => nombreVariedad(a.variedad).localeCompare(nombreVariedad(b.variedad), 'es'));
  const visibles = activas.filter((v) => normalizar(nombreVariedad(v.variedad)).includes(normalizar(buscar)));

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
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">{tipo.nombre}</h3>
              <p className="text-sm text-slate-500">Porción de referencia: {textoPorcion(tipo.unidadMedida, tipo.porcionReferencia)}. Elegí la variedad.</p>
            </div>
            {activas.length > VARIEDADES_PARA_BUSCAR && (
              <div className="relative min-w-52 flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  aria-label="Buscar variedad"
                  placeholder="Buscar variedad..."
                  value={buscar}
                  onChange={(e) => setBuscar(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                  className="block w-full rounded-xl border-0 bg-white py-2 pr-3 pl-9 text-sm shadow-sm ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-marca-500 focus:outline-none"
                />
              </div>
            )}
          </div>
          {visibles.length === 0 ? (
            <EstadoVacio icono={<Search className="size-6" />} titulo="Ninguna variedad coincide" texto="Probá con otra búsqueda." />
          ) : (
            <ul ref={lista} className="divide-y divide-slate-100 overflow-hidden rounded-tarjeta bg-white shadow-sm ring-1 ring-slate-200/70">
              {visibles.map((v) => {
                const agregado = yaAgregados.has(v.id);
                const destacada = v.id === idDestacada;
                return (
                  <li key={v.id} data-variedad={v.id}>
                    <button
                      type="button"
                      disabled={agregado}
                      onClick={() => onElegir(v.id)}
                      aria-label={`Agregar ${tipo.nombre}, ${nombreVariedad(v.variedad)}`}
                      className={`group flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-marca-50/60 disabled:cursor-default disabled:hover:bg-transparent ${destacada ? 'bg-marca-50 ring-2 ring-marca-400 ring-inset' : ''}`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-900">{nombreVariedad(v.variedad)}</span>
                        <span className="block text-sm text-slate-500">
                          <MarcaEstimada estimacion={separarEstimacion(v.variedad).estimacion} />
                          {formatearNumero(v.kcalPor100g)} kcal {textoBase(tipo.unidadMedida)}
                        </span>
                      </span>
                      {agregado ? (
                        <span className="inline-flex items-center gap-1 text-sm text-marca-700">
                          <Check className="size-4" /> Ya está en la comida
                        </span>
                      ) : (
                        <ChevronRight className="size-4 shrink-0 text-slate-300 group-hover:text-marca-600" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </>
  );
}
