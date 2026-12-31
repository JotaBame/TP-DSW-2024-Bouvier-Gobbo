// La búsqueda de alimentos de la página Alimentos, para usarla también al armar una comida:
// se escribe un nombre (del alimento o de una variedad), se puede filtrar por nutriente, vegano y
// vegetariano, y sale una lista compacta de alimentos. Hasta que no se escribe algo no sale nada.
import { useMemo, useState } from 'react';
import { ArrowDownAZ, ArrowDownWideNarrow, ArrowUpAZ, ArrowUpNarrowWide, Leaf, Search, Sprout } from 'lucide-react';
import { alimentosServicio, tiposAlimentoServicio } from '../../api/servicios';
import { useCarga } from '../../hooks/useCarga';
import { useDemorado } from '../../hooks/useDemorado';
import { formatearNumero, textoPorcion } from '../../lib/formato';
import type { AlimentoResumen, UnidadAlimento } from '../../models';
import { BuscadorNutriente } from '../BuscadorNutriente';
import { Casilla } from '../ui/Campo';
import { Insignia } from '../ui/Tarjeta';

/** Letras que hay que escribir para que empiece la búsqueda. */
const LETRAS_MINIMAS = 2;

/** Un alimento de la lista, con un resumen de sus variedades que coinciden. */
export interface FilaTipo {
  id: number;
  nombre: string;
  unidadMedida: UnidadAlimento;
  porcionReferencia: number;
  esVegano: boolean;
  esVegetariano: boolean;
  /** Solo lo ve el admin: el alimento, o todas sus variedades encontradas, están dadas de baja. */
  dadoDeBaja: boolean;
  variedades: number;
  kcalMinima: number | null;
  kcalMaxima: number | null;
  /** Posición en el orden por concentración del nutriente (la API los manda de más a menos). */
  orden: number;
}

export function useBusquedaAlimentos({ verDadosDeBaja = false }: { verDadosDeBaja?: boolean } = {}) {
  const [texto, setTexto] = useState('');
  const [nutriente, setNutriente] = useState('');
  const [vegano, setVegano] = useState(false);
  const [vegetariano, setVegetariano] = useState(false);
  const [ascendente, setAscendente] = useState(true);
  const nombre = useDemorado(texto.trim());
  const buscando = nombre.length >= LETRAS_MINIMAS;

  const filtro = { nombre, vegano: vegano || undefined, vegetariano: vegetariano || undefined, incluirInactivos: verDadosDeBaja || undefined };
  const idNutriente = buscando && nutriente ? Number(nutriente) : undefined;
  const variedades = useCarga(
    () => (buscando ? alimentosServicio.listar({ ...filtro, nutriente: idNutriente }) : Promise.resolve({ datos: [], hayMas: false })),
    [buscando, JSON.stringify(filtro), idNutriente],
  );
  // Los alimentos que coinciden por nombre aunque todavía no tengan variedades.
  const tipos = useCarga(() => (buscando && !idNutriente ? tiposAlimentoServicio.listar(filtro) : Promise.resolve([])), [buscando, JSON.stringify(filtro), idNutriente]);

  const filas = useMemo(() => {
    const porTipo = agruparPorTipo(variedades.datos?.datos ?? []);
    for (const t of tipos.datos ?? []) {
      if (!porTipo.has(t.id)) {
        porTipo.set(t.id, { ...t, dadoDeBaja: t.activo === false, variedades: 0, kcalMinima: null, kcalMaxima: null, orden: Number.MAX_SAFE_INTEGER });
      }
    }
    const lista = [...porTipo.values()];
    const sentido = ascendente ? 1 : -1;
    // Con nutriente: por concentración (de más a menos, o al revés). Sin nutriente: por nombre.
    return idNutriente ? lista.sort((a, b) => (a.orden - b.orden) * sentido) : lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') * sentido);
  }, [variedades.datos, tipos.datos, ascendente, idNutriente]);

  return {
    texto,
    setTexto,
    nutriente,
    setNutriente,
    vegano,
    setVegano,
    vegetariano,
    setVegetariano,
    ascendente,
    invertirOrden: () => setAscendente((a) => !a),
    porNutriente: idNutriente !== undefined,
    buscando,
    filas,
    /** Quedaron variedades afuera: hay que escribir algo más preciso. */
    hayMas: variedades.datos?.hayMas ?? false,
    cargando: buscando && ((variedades.cargando && !variedades.datos) || (tipos.cargando && !tipos.datos)),
    actualizando: variedades.cargando,
    error: variedades.error ?? tipos.error,
    recargar: () => void Promise.all([variedades.recargar(), tipos.recargar()]),
  };
}

export type BusquedaAlimentos = ReturnType<typeof useBusquedaAlimentos>;

function agruparPorTipo(variedades: AlimentoResumen[]): Map<number, FilaTipo> {
  const filas = new Map<number, FilaTipo>();
  variedades.forEach((v, posicion) => {
    const f = filas.get(v.tipoAlimentoId);
    if (!f) {
      filas.set(v.tipoAlimentoId, {
        id: v.tipoAlimentoId,
        nombre: v.nombre,
        unidadMedida: v.unidadMedida,
        porcionReferencia: v.porcionReferencia,
        esVegano: v.esVegano,
        esVegetariano: v.esVegetariano,
        dadoDeBaja: v.activo === false,
        variedades: 1,
        kcalMinima: v.kcalPor100g,
        kcalMaxima: v.kcalPor100g,
        orden: posicion,
      });
    } else {
      f.variedades++;
      f.kcalMinima = Math.min(f.kcalMinima ?? v.kcalPor100g, v.kcalPor100g);
      f.kcalMaxima = Math.max(f.kcalMaxima ?? v.kcalPor100g, v.kcalPor100g);
      // Se ve dado de baja solo si todas sus variedades lo están.
      f.dadoDeBaja &&= v.activo === false;
    }
  });
  return filas;
}

/** El buscador, el filtro por nutriente, el orden y las casillas. "extra" va con las casillas. */
export function FiltrosBusqueda({ busqueda: b, extra, autoFocus = false }: { busqueda: BusquedaAlimentos; extra?: React.ReactNode; autoFocus?: boolean }) {
  const IconoOrden = b.porNutriente ? (b.ascendente ? ArrowDownWideNarrow : ArrowUpNarrowWide) : b.ascendente ? ArrowDownAZ : ArrowUpAZ;
  const textoOrden = b.porNutriente ? (b.ascendente ? 'Más concentrado primero' : 'Menos concentrado primero') : b.ascendente ? 'Nombre: A a Z' : 'Nombre: Z a A';
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[2fr_3fr] md:items-start">
      <div>
        <label htmlFor="buscar-alimento" className="mb-1.5 block text-sm font-medium text-slate-700">
          Buscar
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            id="buscar-alimento"
            type="search"
            autoFocus={autoFocus}
            placeholder="Escribe nombre del alimento..."
            value={b.texto}
            onChange={(e) => b.setTexto(e.target.value)}
            // Enter no tiene que mandar ningún formulario que esté alrededor.
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            className="block w-full rounded-xl border-0 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-800 shadow-sm ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-marca-500 focus:outline-none"
          />
        </div>
      </div>
      <BuscadorNutriente
        etiqueta="Buscar por concentración de nutriente:"
        valor={b.nutriente}
        onCambio={b.setNutriente}
        deshabilitado={!b.buscando}
        ayudaDeshabilitado="Primero buscá un alimento"
      />
      <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
        <button
          type="button"
          onClick={b.invertirOrden}
          className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          aria-label={`Ordenar. Ahora: ${textoOrden}`}
        >
          <IconoOrden className="size-4" /> {textoOrden}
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

/** Lo que se ve en cada fila de la lista: nombre, insignias y calorías. */
export function ContenidoFilaTipo({ fila: f }: { fila: FilaTipo }) {
  const base = f.unidadMedida === 'ml' ? '100 ml' : '100 g';
  const kcal =
    f.kcalMinima === null
      ? 'Sin variedades cargadas'
      : f.kcalMinima === f.kcalMaxima
        ? `${formatearNumero(f.kcalMinima)} kcal cada ${base}`
        : `${formatearNumero(f.kcalMinima)} a ${formatearNumero(f.kcalMaxima!)} kcal cada ${base}`;
  return (
    <>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-slate-900 group-hover:text-marca-800">{f.nombre}</span>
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
        <p className="text-sm text-slate-500">{kcal}</p>
      </div>
      {f.variedades > 1 && <span className="shrink-0 text-xs text-slate-500">{f.variedades} variedades</span>}
    </>
  );
}

/** Cuando la búsqueda trae más de lo que se muestra. */
export function AvisoHayMas({ busqueda }: { busqueda: BusquedaAlimentos }) {
  if (!busqueda.hayMas) return null;
  return <p className="mt-3 px-1 text-center text-sm text-slate-500">Hay más alimentos con ese nombre. Escribí algo más preciso para encontrarlos.</p>;
}
