// Listado de las comidas del usuario, con los filtros del modelo.
import { useState } from 'react';
import { Link } from 'react-router';
import { Plus, TriangleAlert, UtensilsCrossed } from 'lucide-react';
import { comidasServicio } from '../../api/servicios';
import { useCarga } from '../../hooks/useCarga';
import { useDemorado } from '../../hooks/useDemorado';
import { BotonEnlace } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { FILTRO_VACIO, FiltrosNutricionales } from '../../components/FiltrosNutricionales';
import { formatearKcal } from '../../lib/formato';

export function ComidasPage() {
  const [filtro, setFiltro] = useState(FILTRO_VACIO);
  const f = useDemorado(filtro);
  const { datos, error, cargando, recargar } = useCarga(
    () =>
      comidasServicio.listar({
        nombre: f.nombre || undefined,
        vegana: f.vegano || undefined,
        vegetariana: f.vegetariano || undefined,
        nutriente: f.nutriente ? Number(f.nutriente) : undefined,
      }),
    [f],
  );
  const hayFiltros = JSON.stringify(f) !== JSON.stringify(FILTRO_VACIO);

  return (
    <>
      <EncabezadoPagina
        titulo="Mis comidas"
        descripcion="Tus recetas, armadas con los alimentos del catálogo."
        acciones={
          <BotonEnlace to="/comidas/nueva" icono={<Plus className="size-4" />}>
            Nueva comida
          </BotonEnlace>
        }
      />
      <FiltrosNutricionales valores={filtro} onCambio={setFiltro} placeholder="Nombre de la comida" />

      {error && <MensajeError mensaje={error} onReintentar={recargar} />}
      {cargando && !datos && <Cargando />}
      {datos && datos.length === 0 && (
        <EstadoVacio
          icono={<UtensilsCrossed className="size-6" />}
          titulo={hayFiltros ? 'Ninguna comida cumple los filtros' : 'Todavía no armaste comidas'}
          texto={hayFiltros ? 'Probá sacando algún filtro.' : 'Una comida junta alimentos con sus cantidades y calcula las calorías.'}
        />
      )}
      {datos && datos.length > 0 && (
        <ul className={`grid gap-3 sm:grid-cols-2 xl:grid-cols-3 ${cargando ? 'opacity-60' : ''}`}>
          {datos.map((c) => (
            <li key={c.id}>
              <Link to={`/comidas/${c.id}`} className="block h-full">
                <Tarjeta className="h-full p-4 transition hover:ring-marca-300">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-medium text-slate-900">{c.nombre}</h3>
                    <span className="shrink-0 text-sm font-semibold text-marca-700">{formatearKcal(c.calorias)}</span>
                  </div>
                  {c.descripcion && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{c.descripcion}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Insignia>{c.cantidadAlimentos} alimento(s)</Insignia>
                    {c.tieneAlimentosDadosDeBaja && (
                      <Insignia tono="ambar">
                        <TriangleAlert className="mr-1 size-3" /> Reemplazá un alimento
                      </Insignia>
                    )}
                  </div>
                </Tarjeta>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
