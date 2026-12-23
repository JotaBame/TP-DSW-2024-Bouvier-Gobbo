// Las dietas del usuario. Elige cuál sigue; esa es la que aparece en "Hoy".
import { useState } from 'react';
import { Link } from 'react-router';
import { CalendarDays, CircleCheck, Plus, Target, Trash2 } from 'lucide-react';
import { dietasServicio } from '../../api/servicios';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Dialogo } from '../../components/ui/Dialogo';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { formatearFecha, formatearNumero } from '../../lib/formato';
import type { DietaResumen } from '../../models';

export function DietasPage() {
  const avisar = useAvisos();
  const { datos, error, cargando, recargar } = useCarga(() => dietasServicio.listar(), []);
  const [eligiendo, setEligiendo] = useState<number | null>(null);
  const [aBorrar, setABorrar] = useState<DietaResumen | null>(null);
  const [borrando, setBorrando] = useState(false);

  async function seleccionar(d: DietaResumen) {
    setEligiendo(d.id);
    try {
      await dietasServicio.seleccionar(d.id);
      avisar('exito', 'Ahora seguís esta dieta.');
      await recargar();
    } catch (e) {
      avisar('error', mensajeDeError(e));
    } finally {
      setEligiendo(null);
    }
  }

  async function borrar() {
    if (!aBorrar) return;
    setBorrando(true);
    try {
      await dietasServicio.eliminar(aBorrar.id);
      avisar('exito', 'Dieta borrada.');
      setABorrar(null);
      await recargar();
    } catch (e) {
      avisar('error', mensajeDeError(e));
    } finally {
      setBorrando(false);
    }
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Mis dietas"
        descripcion="Cada dieta es una semana que se repite. Elegí cuál seguís."
        acciones={
          <Link to="/dietas/nueva">
            <Boton icono={<Plus className="size-4" />}>Nueva dieta</Boton>
          </Link>
        }
      />
      {error && <MensajeError mensaje={error} onReintentar={recargar} />}
      {cargando && !datos && <Cargando />}
      {datos?.length === 0 && (
        <EstadoVacio
          icono={<CalendarDays className="size-6" />}
          titulo="Todavía no tenés dietas"
          texto="Primero armá algunas comidas y después repartilas en los días de la semana."
        />
      )}
      {datos && datos.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {datos.map((d) => (
            <li key={d.id}>
              <Tarjeta className={`flex h-full flex-col gap-3 p-5 ${d.seleccionada ? 'ring-2 ring-marca-500' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium text-slate-900">{d.objetivoDieta}</h3>
                    <p className="text-sm text-slate-500">Creada el {formatearFecha(d.fechaCreacion)}</p>
                  </div>
                  {d.seleccionada && (
                    <Insignia tono="verde">
                      <CircleCheck className="mr-1 size-3" /> La que seguís
                    </Insignia>
                  )}
                </div>
                <div className="flex gap-4 text-sm text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Target className="size-4 text-slate-400" /> {formatearNumero(d.pesoObjetivo)} kg
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="size-4 text-slate-400" /> {d.cantidadComidas} comida(s) por semana
                  </span>
                </div>
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <Link to={`/dietas/${d.id}`}>
                    <Boton variante="secundario" tamanio="sm">
                      Ver semana
                    </Boton>
                  </Link>
                  {!d.seleccionada && (
                    <Boton tamanio="sm" cargando={eligiendo === d.id} onClick={() => seleccionar(d)}>
                      Seguir esta dieta
                    </Boton>
                  )}
                  <Boton variante="fantasma" tamanio="sm" icono={<Trash2 className="size-4" />} onClick={() => setABorrar(d)} className="ml-auto" aria-label="Borrar dieta" />
                </div>
              </Tarjeta>
            </li>
          ))}
        </ul>
      )}
      <Dialogo abierto={aBorrar !== null} titulo="¿Borrar esta dieta?" textoConfirmar="Borrar" peligroso cargando={borrando} onConfirmar={borrar} onCancelar={() => setABorrar(null)}>
        Las comidas no se borran, solo el calendario de esta dieta.
      </Dialogo>
    </>
  );
}
