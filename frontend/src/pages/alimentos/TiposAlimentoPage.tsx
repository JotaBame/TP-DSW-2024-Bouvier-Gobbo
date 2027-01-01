// Caso de uso "Consultar alimentos": se busca por nombre (del alimento, de una variedad o de una marca)
// y sale una lista compacta de alimentos (Banana, Aceite de oliva...), de a una página por vez. Cada uno
// se abre para ver sus variedades. Se ve sin cuenta. Hasta que no se escribe algo no sale nada: son miles.
// La búsqueda queda en la dirección de la página, así se mantiene al volver de un alimento.
// Los admins ven también los dados de baja y pueden cargar alimentos nuevos.
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { useSesion } from '../../auth/SesionContext';
import { BotonArriba } from '../../components/BotonArriba';
import { ContenidoFilaTipo, FiltrosBusqueda, useBusquedaAlimentos, VerMas } from '../../components/alimentos/BusquedaAlimentos';
import { BotonEnlace } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Casilla } from '../../components/ui/Campo';
import { EncabezadoPagina, EstadoVacio, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';

/** Lo que recibe la página de un alimento para volver a esta búsqueda. */
export interface EstadoVolver {
  volverA: string;
}

export function TiposAlimentoPage() {
  const { usuario } = useSesion();
  const { search } = useLocation();
  const esAdmin = usuario?.esAdmin ?? false;
  const [verDadosDeBaja, setVerDadosDeBaja] = useState(false);
  const busqueda = useBusquedaAlimentos({ verDadosDeBaja: esAdmin && verDadosDeBaja, enDireccion: true });
  const { filas } = busqueda;
  const volver: EstadoVolver = { volverA: search };

  return (
    <>
      <EncabezadoPagina
        titulo="Alimentos"
        descripcion="Buscá un alimento para ver sus variedades, con calorías y nutrientes."
        acciones={
          esAdmin && (
            <BotonEnlace to="/alimentos/nuevo" icono={<Plus className="size-4" />}>
              Nuevo alimento
            </BotonEnlace>
          )
        }
      />

      <Tarjeta className="mb-5 p-4">
        <FiltrosBusqueda
          busqueda={busqueda}
          autoFocus
          extra={esAdmin && <Casilla etiqueta="Ver los dados de baja" checked={verDadosDeBaja} onChange={(e) => setVerDadosDeBaja(e.target.checked)} />}
        />
      </Tarjeta>

      {!busqueda.buscando ? (
        <EstadoVacio icono={<Search className="size-6" />} titulo="Escribí el nombre de un alimento" texto="Por ejemplo banana, avena o una marca. Alcanza con parte de las palabras." />
      ) : busqueda.error ? (
        <MensajeError mensaje={busqueda.error} onReintentar={busqueda.recargar} />
      ) : busqueda.cargando ? (
        <Cargando />
      ) : filas.length === 0 ? (
        <EstadoVacio icono={<Search className="size-6" />} titulo="No hay alimentos que coincidan" texto="Probá con otra búsqueda o sacá algún filtro." />
      ) : (
        <>
          <Tarjeta className="divide-y divide-slate-100 overflow-hidden">
            {filas.map((f) => (
              <Link
                key={f.id}
                to={`/alimentos/${f.id}${f.variedadCoincidente ? `#variedad-${f.variedadCoincidente.id}` : ''}`}
                state={volver}
                className={`group flex items-center gap-3 px-4 py-3 transition hover:bg-marca-50/60 ${f.dadoDeBaja ? 'opacity-60' : ''}`}
              >
                <ContenidoFilaTipo fila={f} />
                <ChevronRight className="size-4 shrink-0 text-slate-300 group-hover:text-marca-600" />
              </Link>
            ))}
          </Tarjeta>
          <VerMas busqueda={busqueda} />
        </>
      )}
      <BotonArriba />
    </>
  );
}
