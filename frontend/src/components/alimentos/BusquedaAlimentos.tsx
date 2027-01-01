// La búsqueda de alimentos de la página Alimentos, para usarla también al armar una comida:
// se escribe un nombre (del alimento, de una variedad o de una marca, aunque sea parte de las
// palabras) y sale una lista compacta de alimentos, de a una página por vez, primero los que mejor
// coinciden. Hasta que no se escribe algo no sale nada. Si lo que coincide es una variedad, se
// muestra en verde al lado.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ArrowDownAZ, ArrowDownWideNarrow, ArrowUpAZ, Leaf, Search, Sprout } from 'lucide-react';
import { tiposAlimentoServicio, type TipoEncontrado } from '../../api/servicios';
import { mensajeDeError } from '../../hooks/useCarga';
import { useDemorado } from '../../hooks/useDemorado';
import { formatearNumero, textoPorcion } from '../../lib/formato';
import { nombreVariedad, separarEstimacion, type Estimacion } from '../../lib/texto';
import type { UnidadAlimento } from '../../models';
import { Boton } from '../ui/Boton';
import { Casilla } from '../ui/Campo';
import { MarcaEstimada } from '../ui/MarcaEstimada';
import { Insignia } from '../ui/Tarjeta';

/** Letras que hay que escribir para que empiece la búsqueda. */
const LETRAS_MINIMAS = 2;

/** Los órdenes posibles, en el orden en que los recorre el botón. Vacío = los que más se parecen primero. */
const ORDENES = ['', 'az', 'za'] as const;
type Orden = (typeof ORDENES)[number];

const ORDEN: Record<Orden, { texto: string; Icono: typeof ArrowDownAZ; api?: 'asc' | 'desc' }> = {
  '': { texto: 'Los más parecidos primero', Icono: ArrowDownWideNarrow },
  az: { texto: 'Nombre: A a Z', Icono: ArrowDownAZ, api: 'asc' },
  za: { texto: 'Nombre: Z a A', Icono: ArrowUpAZ, api: 'desc' },
};

/** Un alimento de la lista. */
export interface FilaTipo {
  id: number;
  nombre: string;
  unidadMedida: UnidadAlimento;
  porcionReferencia: number;
  esVegetariano: boolean;
  esVegano: boolean;
  /** Solo lo ve el admin: el alimento está dado de baja. */
  dadoDeBaja: boolean;
  /** Cuántas variedades tiene y entre cuántas kcal van, si el backend los manda. */
  variedades?: number;
  kcalMinima?: number;
  kcalMaxima?: number;
  /** Si lo buscado no está en el nombre del alimento sino en una variedad: la que mejor coincide. */
  variedadCoincidente: { id: number; nombre: string; estimacion: Estimacion } | null;
}

/** Dónde se guarda la búsqueda: en la dirección de la página (así se mantiene al volver) o solo en pantalla. */
function useValor(clave: string, enDireccion: boolean): [string, (valor: string) => void] {
  const [parametros, setParametros] = useSearchParams();
  const [local, setLocal] = useState('');
  if (!enDireccion) return [local, setLocal];
  return [
    parametros.get(clave) ?? '',
    (valor) =>
      setParametros(
        (actuales) => {
          const siguientes = new URLSearchParams(actuales);
          if (valor) siguientes.set(clave, valor);
          else siguientes.delete(clave);
          return siguientes;
        },
        { replace: true },
      ),
  ];
}

export function useBusquedaAlimentos({ verDadosDeBaja = false, enDireccion = false }: { verDadosDeBaja?: boolean; enDireccion?: boolean } = {}) {
  const [texto, setTexto] = useValor('buscar', enDireccion);
  const [vegano, setVegano] = useValor('vegano', enDireccion);
  const [vegetariano, setVegetariano] = useValor('vegetariano', enDireccion);
  const [ordenEnTexto, setOrden] = useValor('orden', enDireccion);
  const orden: Orden = (ORDENES as readonly string[]).includes(ordenEnTexto) ? (ordenEnTexto as Orden) : '';
  const nombre = useDemorado(texto.trim());
  const buscando = nombre.length >= LETRAS_MINIMAS;

  // Los alimentos encontrados, de todas las páginas pedidas hasta ahora.
  const [encontrados, setEncontrados] = useState<TipoEncontrado[]>([]);
  const [pagina, setPagina] = useState(1);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const filtro = JSON.stringify({ nombre, vegano, vegetariano, verDadosDeBaja, orden });

  // Una búsqueda nueva vuelve a la primera página.
  useEffect(() => {
    setPagina(1);
    setEncontrados([]);
  }, [filtro]);

  useEffect(() => {
    if (!buscando) {
      setEncontrados([]);
      setHayMas(false);
      setError(null);
      return;
    }
    let vigente = true;
    setCargando(true);
    setError(null);
    tiposAlimentoServicio
      .buscar({
        nombre,
        vegano: vegano === '1' || undefined,
        vegetariano: vegetariano === '1' || undefined,
        incluirInactivos: verDadosDeBaja || undefined,
        orden: ORDEN[orden].api,
        pagina,
      })
      .then(({ datos, hayMas: mas }) => {
        if (!vigente) return;
        setHayMas(mas);
        setEncontrados((previos) => {
          if (pagina === 1) return datos;
          const vistos = new Set(previos.map((t) => t.id));
          return [...previos, ...datos.filter((t) => !vistos.has(t.id))];
        });
      })
      .catch((e) => vigente && setError(mensajeDeError(e)))
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtro, pagina, buscando, intento]);

  // El backend ya los manda ordenados: primero los que coinciden por el nombre del alimento, después por una variedad.
  const filas = useMemo(() => encontrados.map(aFila), [encontrados]);

  return {
    texto,
    setTexto,
    vegano: vegano === '1',
    setVegano: (si: boolean) => setVegano(si ? '1' : ''),
    vegetariano: vegetariano === '1',
    setVegetariano: (si: boolean) => setVegetariano(si ? '1' : ''),
    orden,
    cambiarOrden: () => setOrden(ORDENES[(ORDENES.indexOf(orden) + 1) % ORDENES.length]),
    buscando,
    filas,
    hayMas,
    verMas: () => setPagina((p) => p + 1),
    /** Cargando la primera página (todavía no hay nada para mostrar). */
    cargando: buscando && cargando && encontrados.length === 0,
    /** Cargando otra página, o una búsqueda nueva con la anterior todavía en pantalla. */
    actualizando: cargando && encontrados.length > 0,
    error,
    recargar: () => setIntento((i) => i + 1),
  };
}

export type BusquedaAlimentos = ReturnType<typeof useBusquedaAlimentos>;

function aFila(t: TipoEncontrado): FilaTipo {
  return {
    id: t.id,
    nombre: t.nombre,
    unidadMedida: t.unidadMedida,
    porcionReferencia: t.porcionReferencia,
    esVegano: t.esVegano,
    esVegetariano: t.esVegetariano,
    dadoDeBaja: t.activo === false,
    variedades: t.cantidadVariedades,
    kcalMinima: t.kcalMinima ?? undefined,
    kcalMaxima: t.kcalMaxima ?? undefined,
    variedadCoincidente: t.coincidencia
      ? {
          id: t.coincidencia.id,
          nombre: nombreVariedad(t.coincidencia.variedad),
          estimacion: separarEstimacion(t.coincidencia.variedad).estimacion,
        }
      : null,
  };
}

/** El buscador, el orden y las casillas. "extra" va con las casillas. */
export function FiltrosBusqueda({ busqueda: b, extra, autoFocus = false }: { busqueda: BusquedaAlimentos; extra?: React.ReactNode; autoFocus?: boolean }) {
  const { texto, Icono } = ORDEN[b.orden];
  return (
    <div className="space-y-3">
      <div className="relative">
        <label htmlFor="buscar-alimento" className="sr-only">
          Buscar
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-slate-400" />
        <input
          id="buscar-alimento"
          type="search"
          autoFocus={autoFocus}
          placeholder="Escribe nombre del alimento..."
          value={b.texto}
          onChange={(e) => b.setTexto(e.target.value)}
          // Enter no tiene que mandar ningún formulario que esté alrededor.
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          className="block w-full rounded-xl border-0 bg-white py-3 pr-3 pl-11 text-base text-slate-800 shadow-sm ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-marca-500 focus:outline-none"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={b.cambiarOrden}
          className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          aria-label={`Cambiar el orden. Ahora: ${texto}`}
        >
          <Icono className="size-4" /> {texto}
        </button>
        <div className="flex flex-wrap items-center gap-5">
          {extra}
          <Casilla etiqueta="Vegano" checked={b.vegano} onChange={(e) => b.setVegano(e.target.checked)} />
          <Casilla etiqueta="Vegetariano" checked={b.vegetariano} onChange={(e) => b.setVegetariano(e.target.checked)} />
        </div>
      </div>
    </div>
  );
}

/** Lo que se ve en cada fila de la lista: nombre, la variedad que coincide, insignias y calorías. */
export function ContenidoFilaTipo({ fila: f }: { fila: FilaTipo }) {
  const base = f.unidadMedida === 'ml' ? '100 ml' : '100 g';
  const hayKcal = f.kcalMinima !== undefined && f.kcalMaxima !== undefined;
  const kcal = !hayKcal
    ? ''
    : f.kcalMinima === f.kcalMaxima
      ? formatearNumero(f.kcalMinima!)
      : `${formatearNumero(f.kcalMinima!)} a ${formatearNumero(f.kcalMaxima!)}`;
  return (
    <>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium text-slate-900 group-hover:text-marca-800">{f.nombre}</span>
          {f.variedadCoincidente && (
            <span className="font-medium text-marca-600">
              ({f.variedadCoincidente.nombre}
              {f.variedadCoincidente.estimacion !== 'no' && ' '}
              <MarcaEstimada estimacion={f.variedadCoincidente.estimacion} />)
            </span>
          )}
          {f.esVegano ? (
            <Insignia tono="verde">
              <Sprout className="mr-1 size-3" /> Vegano
            </Insignia>
          ) : f.esVegetariano ? (
            <Insignia tono="verde">
              <Leaf className="mr-1 size-3" /> Vegetariano
            </Insignia>
          ) : null}
          {f.unidadMedida === 'unidad' && <Insignia>{textoPorcion(f.unidadMedida, f.porcionReferencia)}</Insignia>}
          {f.dadoDeBaja && <Insignia tono="rojo">Dado de baja</Insignia>}
        </div>
        {hayKcal && (
          <p className="text-sm text-slate-500">
            {kcal} kcal cada {base}
          </p>
        )}
      </div>
      {f.variedades !== undefined && f.variedades > 1 && <span className="shrink-0 text-xs text-slate-500">{f.variedades} variedades</span>}
    </>
  );
}

/** Debajo de la lista: el botón para la página siguiente. */
export function VerMas({ busqueda: b }: { busqueda: BusquedaAlimentos }) {
  if (!b.hayMas) return null;
  return (
    <div className="mt-4 flex justify-center">
      <Boton variante="secundario" cargando={b.actualizando} onClick={b.verMas}>
        Ver más alimentos
      </Boton>
    </div>
  );
}
