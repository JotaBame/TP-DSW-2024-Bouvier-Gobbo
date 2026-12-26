// Caso de uso "Consultar alimentos": la lista de tipos de alimento (Banana, Aceite de oliva...).
// Cada tipo se abre para ver sus variedades con calorías y nutrientes. Se ve sin cuenta.
// Los admins ven también los dados de baja y pueden cargar tipos nuevos.
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Apple, Leaf, Plus, Sprout } from 'lucide-react';
import { alimentosServicio, tiposAlimentoServicio } from '../../api/servicios';
import { useSesion } from '../../auth/SesionContext';
import { useCarga } from '../../hooks/useCarga';
import { useDemorado } from '../../hooks/useDemorado';
import { FiltrosNutricionales, FILTRO_VACIO } from '../../components/FiltrosNutricionales';
import { BotonEnlace } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Casilla } from '../../components/ui/Campo';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError } from '../../components/ui/Tarjeta';
import { formatearNumero, textoPorcion } from '../../lib/formato';
import { normalizar } from '../../lib/texto';
import type { AlimentoResumen, TipoAlimentoResumen } from '../../models';

interface Resumen {
  variedades: number;
  kcalMinima: number;
  kcalMaxima: number;
}

export function TiposAlimentoPage() {
  const { usuario } = useSesion();
  const esAdmin = usuario?.esAdmin ?? false;
  const [filtro, setFiltro] = useState(FILTRO_VACIO);
  const [verDadosDeBaja, setVerDadosDeBaja] = useState(false);
  const nombre = useDemorado(filtro.nombre);
  const incluirInactivos = esAdmin && verDadosDeBaja ? true : undefined;
  const nutriente = filtro.nutriente ? Number(filtro.nutriente) : undefined;
  const vegano = filtro.vegano || undefined;
  const vegetariano = filtro.vegetariano || undefined;

  const tipos = useCarga(() => tiposAlimentoServicio.listar({ vegano, vegetariano, incluirInactivos }), [vegano, vegetariano, incluirInactivos]);
  // Las variedades sirven para buscar también por variedad o por nutriente, y para mostrar cuántas tiene cada tipo.
  const variedades = useCarga(
    () => alimentosServicio.listar({ nombre: nombre || undefined, vegano, vegetariano, nutriente, incluirInactivos }),
    [nombre, vegano, vegetariano, nutriente, incluirInactivos],
  );

  const resumenes = useMemo(() => resumirPorTipo(variedades.datos ?? []), [variedades.datos]);
  const visibles = useMemo(() => {
    const buscado = normalizar(nombre);
    return (tipos.datos ?? []).filter((t) => {
      if (resumenes.has(t.id)) return true;
      // Un tipo sin variedades que coincidan se muestra solo si se busca por su nombre (y no por nutriente).
      return !nutriente && normalizar(t.nombre).includes(buscado);
    });
  }, [tipos.datos, resumenes, nombre, nutriente]);

  const cargando = (tipos.cargando && !tipos.datos) || (variedades.cargando && !variedades.datos);
  const error = tipos.error ?? variedades.error;

  return (
    <>
      <EncabezadoPagina
        titulo="Alimentos"
        descripcion="Elegí un alimento para ver sus variedades, con calorías y nutrientes."
        acciones={
          esAdmin && (
            <BotonEnlace to="/alimentos/nuevo" icono={<Plus className="size-4" />}>
              Nuevo alimento
            </BotonEnlace>
          )
        }
      />
      <FiltrosNutricionales valores={filtro} onCambio={setFiltro} placeholder="Banana, aceite, Quaker..." />
      {esAdmin && (
        <div className="-mt-3 mb-5">
          <Casilla etiqueta="Ver también los dados de baja" checked={verDadosDeBaja} onChange={(e) => setVerDadosDeBaja(e.target.checked)} />
        </div>
      )}

      {error ? (
        <MensajeError mensaje={error} onReintentar={() => void Promise.all([tipos.recargar(), variedades.recargar()])} />
      ) : cargando ? (
        <Cargando />
      ) : visibles.length === 0 ? (
        <EstadoVacio icono={<Apple className="size-6" />} titulo="No hay alimentos que coincidan" texto="Probá con otra búsqueda o sacá algún filtro." />
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-500">
            {visibles.length} {visibles.length === 1 ? 'alimento' : 'alimentos'}
          </p>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibles.map((t) => (
              <li key={t.id}>
                <TarjetaTipo tipo={t} resumen={resumenes.get(t.id)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function resumirPorTipo(variedades: AlimentoResumen[]): Map<number, Resumen> {
  const resumenes = new Map<number, Resumen>();
  for (const v of variedades) {
    const r = resumenes.get(v.tipoAlimentoId);
    if (!r) resumenes.set(v.tipoAlimentoId, { variedades: 1, kcalMinima: v.kcalPor100g, kcalMaxima: v.kcalPor100g });
    else {
      r.variedades++;
      r.kcalMinima = Math.min(r.kcalMinima, v.kcalPor100g);
      r.kcalMaxima = Math.max(r.kcalMaxima, v.kcalPor100g);
    }
  }
  return resumenes;
}

function TarjetaTipo({ tipo, resumen }: { tipo: TipoAlimentoResumen; resumen?: Resumen }) {
  const base = tipo.unidadMedida === 'ml' ? '100 ml' : '100 g';
  const kcal = resumen
    ? resumen.kcalMinima === resumen.kcalMaxima
      ? `${formatearNumero(resumen.kcalMinima)} kcal cada ${base}`
      : `${formatearNumero(resumen.kcalMinima)} a ${formatearNumero(resumen.kcalMaxima)} kcal cada ${base}`
    : 'Sin variedades cargadas';
  return (
    <Link
      to={`/alimentos/${tipo.id}`}
      className={`flex h-full flex-col gap-2 rounded-tarjeta bg-white p-4 shadow-tarjeta ring-1 ring-slate-900/5 transition hover:ring-marca-300 ${tipo.activo ? '' : 'opacity-60'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-slate-900">{tipo.nombre}</p>
        {resumen && resumen.variedades > 1 && (
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{resumen.variedades} variedades</span>
        )}
      </div>
      <p className="text-sm text-slate-500">{kcal}</p>
      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
        {tipo.esVegano ? (
          <Insignia tono="verde">
            <Sprout className="mr-1 size-3" /> Vegano
          </Insignia>
        ) : tipo.esVegetariano ? (
          <Insignia tono="verde">
            <Leaf className="mr-1 size-3" /> Vegetariano
          </Insignia>
        ) : null}
        {tipo.unidadMedida === 'unidad' && <Insignia>{textoPorcion(tipo.unidadMedida, tipo.porcionReferencia)}</Insignia>}
        {!tipo.activo && <Insignia tono="rojo">Dado de baja</Insignia>}
      </div>
    </Link>
  );
}
