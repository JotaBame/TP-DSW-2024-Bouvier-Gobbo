// Las dietas del usuario: cuál sigue (la del inicio y el calendario), seguir otra o dejar de seguir,
// copiar una dieta con su código y borrar.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { CalendarDays, CircleCheck, Flag, Plus, Target, Trash2 } from 'lucide-react';
import { dietasServicio } from '../../api/servicios';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useConfirmacion } from '../../hooks/useConfirmacion';
import { CopiarPorCodigo } from '../../components/CopiarPorCodigo';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton, BotonEnlace } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Dialogo } from '../../components/ui/Dialogo';
import { AvisoAlimentosModificados } from '../../components/AvisoAlimentosModificados';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { formatearFecha, formatearNumero } from '../../lib/formato';
import type { DietaResumen } from '../../models';

export function DietasPage() {
  const navegar = useNavigate();
  const avisar = useAvisos();
  const { datos, error, cargando, recargar } = useCarga(() => dietasServicio.listar(), []);
  const { conConfirmacion, dialogoConfirmacion } = useConfirmacion('Sí, borrar');
  const [cambiando, setCambiando] = useState<number | null>(null);
  const [aBorrar, setABorrar] = useState<DietaResumen | null>(null);

  async function seguir(d: DietaResumen) {
    setCambiando(d.id);
    try {
      if (d.seguida) {
        await dietasServicio.dejarDeSeguir();
        avisar('exito', 'Ya no seguís ninguna dieta.');
      } else {
        await dietasServicio.seguir(d.id);
        avisar('exito', 'Ahora seguís esta dieta.');
      }
      await recargar();
    } catch (e) {
      avisar('error', mensajeDeError(e));
    } finally {
      setCambiando(null);
    }
  }

  async function borrar() {
    if (!aBorrar) return;
    const dieta = aBorrar;
    setABorrar(null);
    try {
      // Si ya marcaste comidas de esta dieta, la API pide confirmar otra vez: esos días se borran con ella.
      const resultado = await conConfirmacion((confirmar) => dietasServicio.eliminar(dieta.id, confirmar));
      if (resultado.cancelado) return;
      avisar('exito', 'Dieta borrada.');
      await recargar();
    } catch (e) {
      avisar('error', mensajeDeError(e));
    }
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Mis dietas"
        descripcion="Cada dieta es una semana que se repite. La que seguís es la del inicio y el calendario."
        acciones={
          <>
            <CopiarPorCodigo
              que="dieta"
              copiar={async (codigo) => {
                const { datos, mensaje } = await dietasServicio.copiar(codigo);
                return { id: datos.id, mensaje };
              }}
              alCopiar={(id, mensaje) => {
                avisar('exito', 'Dieta importada con sus comidas.');
                if (mensaje) avisar('advertencia', mensaje);
                navegar(`/dietas/${id}`);
              }}
            />
            <BotonEnlace to="/dietas/nueva" icono={<Plus className="size-4" />}>
              Nueva dieta
            </BotonEnlace>
          </>
        }
      />
      <AvisoAlimentosModificados />
      {error && <MensajeError mensaje={error} onReintentar={recargar} />}
      {cargando && !datos && <Cargando />}
      {datos?.length === 0 && (
        <EstadoVacio
          icono={<CalendarDays className="size-6" />}
          titulo="Todavía no tenés dietas"
          texto="Armá algunas comidas y después repartilas en los días de la semana. También podés copiar la dieta de otro usuario con su código."
          accion={
            <BotonEnlace to="/dietas/nueva" icono={<Plus className="size-4" />}>
              Armar una dieta
            </BotonEnlace>
          }
        />
      )}
      {datos && datos.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {datos.map((d) => (
            <li key={d.id}>
              <Tarjeta className={`flex h-full flex-col gap-3 p-5 ${d.seguida ? 'ring-2 ring-marca-500' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link to={`/dietas/${d.id}`} className="font-medium text-slate-900 hover:text-marca-700">
                      {d.objetivoDieta}
                    </Link>
                    <p className="text-sm text-slate-500">Creada el {formatearFecha(d.fechaCreacion)}</p>
                  </div>
                  {d.seguida && (
                    <Insignia tono="verde">
                      <CircleCheck className="mr-1 size-3" /> La que seguís
                    </Insignia>
                  )}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Target className="size-4 text-slate-400" /> Objetivo {formatearNumero(d.pesoObjetivo)} kg
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="size-4 text-slate-400" /> {d.cantidadComidas} {d.cantidadComidas === 1 ? 'comida' : 'comidas'} por semana
                  </span>
                  {d.duracionEnDias !== null && (
                    <span className="flex items-center gap-1.5">
                      <Flag className="size-4 text-slate-400" /> {d.duracionEnDias} días
                    </span>
                  )}
                </div>
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <BotonEnlace to={`/dietas/${d.id}`} variante="secundario" tamanio="sm">
                    Ver semana
                  </BotonEnlace>
                  <Boton variante={d.seguida ? 'fantasma' : 'primario'} tamanio="sm" cargando={cambiando === d.id} onClick={() => seguir(d)}>
                    {d.seguida ? 'Dejar de seguir' : 'Seguir esta dieta'}
                  </Boton>
                  <Boton variante="fantasma" tamanio="sm" onClick={() => setABorrar(d)} className="ml-auto" aria-label={`Borrar la dieta ${d.objetivoDieta}`}>
                    <Trash2 className="size-4" />
                  </Boton>
                </div>
              </Tarjeta>
            </li>
          ))}
        </ul>
      )}
      <Dialogo abierto={aBorrar !== null} titulo="¿Borrar esta dieta?" textoConfirmar="Borrar" peligroso onConfirmar={borrar} onCancelar={() => setABorrar(null)}>
        Las comidas no se borran, solo la semana de esta dieta.
      </Dialogo>
      {dialogoConfirmacion}
    </>
  );
}
