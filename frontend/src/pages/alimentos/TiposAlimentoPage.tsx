// Caso de uso "Consultar alimentos": se busca por nombre (del alimento o de una variedad) y sale una
// lista compacta de alimentos (Banana, Aceite de oliva...). Cada uno se abre para ver sus variedades.
// Se ve sin cuenta. Hasta que no se escribe algo no sale nada: son miles.
// Los admins ven también los dados de baja y pueden cargar alimentos nuevos.
import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { useSesion } from '../../auth/SesionContext';
import { BotonArriba } from '../../components/BotonArriba';
import { AvisoHayMas, ContenidoFilaTipo, FiltrosBusqueda, useBusquedaAlimentos } from '../../components/alimentos/BusquedaAlimentos';
import { BotonEnlace } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Casilla } from '../../components/ui/Campo';
import { EncabezadoPagina, EstadoVacio, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';

export function TiposAlimentoPage() {
  const { usuario } = useSesion();
  const esAdmin = usuario?.esAdmin ?? false;
  const [verDadosDeBaja, setVerDadosDeBaja] = useState(false);
  const busqueda = useBusquedaAlimentos({ verDadosDeBaja: esAdmin && verDadosDeBaja });
  const { filas } = busqueda;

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
        <EstadoVacio icono={<Search className="size-6" />} titulo="Escribí el nombre de un alimento" texto="Por ejemplo banana, avena o una marca. Aparecen los alimentos y las variedades que coinciden." />
      ) : busqueda.error ? (
        <MensajeError mensaje={busqueda.error} onReintentar={busqueda.recargar} />
      ) : busqueda.cargando ? (
        <Cargando />
      ) : filas.length === 0 ? (
        <EstadoVacio icono={<Search className="size-6" />} titulo="No hay alimentos que coincidan" texto="Probá con otra búsqueda o sacá algún filtro." />
      ) : (
        <>
          <p className="mb-2 px-1 text-sm text-slate-600">
            {filas.length} {filas.length === 1 ? 'alimento' : 'alimentos'}
            {busqueda.hayMas && ' (y hay más)'}
          </p>
          <Tarjeta className={`divide-y divide-slate-100 overflow-hidden ${busqueda.actualizando ? 'opacity-60' : ''}`}>
            {filas.map((f) => (
              <Link key={f.id} to={`/alimentos/${f.id}`} className={`group flex items-center gap-3 px-4 py-3 transition hover:bg-marca-50/60 ${f.dadoDeBaja ? 'opacity-60' : ''}`}>
                <ContenidoFilaTipo fila={f} />
                <ChevronRight className="size-4 shrink-0 text-slate-300 group-hover:text-marca-600" />
              </Link>
            ))}
          </Tarjeta>
          <AvisoHayMas busqueda={busqueda} />
        </>
      )}
      <BotonArriba />
    </>
  );
}
