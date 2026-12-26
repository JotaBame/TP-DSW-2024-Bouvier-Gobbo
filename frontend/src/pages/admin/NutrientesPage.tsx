// CRUD simple de nutrientes (solo admin): se edita en la misma lista.
import { useState, type FormEvent } from 'react';
import { FlaskConical, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { nutrientesServicio } from '../../api/servicios';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Campo, Selector } from '../../components/ui/Campo';
import { Dialogo } from '../../components/ui/Dialogo';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { erroresPorCampo } from '../../lib/errores';
import { NOMBRE_TIPO } from '../../lib/formato';
import type { Nutriente, TipoNutriente } from '../../models';

type Datos = Omit<Nutriente, 'id'>;
const VACIO: Datos = { nombre: '', unidadMedida: '', tipo: 'macro' };

export function NutrientesPage() {
  const avisar = useAvisos();
  const { datos, error, cargando, recargar } = useCarga(() => nutrientesServicio.listar(), []);
  /** null = nada abierto; 0 = alta; otro = id que se edita. */
  const [editando, setEditando] = useState<number | null>(null);
  const [form, setForm] = useState<Datos>(VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [aBorrar, setABorrar] = useState<Nutriente | null>(null);
  /** Alimentos que usan el nutriente a borrar. null mientras se cargan. */
  const [usos, setUsos] = useState<{ id: number; nombre: string; variedad: string }[] | null>(null);
  const [borrando, setBorrando] = useState(false);

  function abrir(n?: Nutriente) {
    setErrores({});
    setEditando(n?.id ?? 0);
    setForm(n ? { nombre: n.nombre, unidadMedida: n.unidadMedida, tipo: n.tipo } : VACIO);
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setErrores({});
    try {
      if (editando === 0) await nutrientesServicio.crear(form);
      else await nutrientesServicio.modificar(editando!, form);
      avisar('exito', 'Nutriente guardado.');
      setEditando(null);
      await recargar();
    } catch (err) {
      setErrores(erroresPorCampo(err));
      avisar('error', mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  }

  /** Abre la confirmación y busca qué alimentos lo usan, para mostrarlos. */
  async function pedirBorrado(n: Nutriente) {
    setABorrar(n);
    setUsos(null);
    try {
      setUsos(await nutrientesServicio.alimentosQueLoUsan(n.id));
    } catch (err) {
      setABorrar(null);
      avisar('error', mensajeDeError(err));
    }
  }

  async function borrar() {
    if (!aBorrar || usos === null) return;
    setBorrando(true);
    try {
      await nutrientesServicio.eliminar(aBorrar.id, usos.length > 0);
      avisar('exito', usos.length > 0 ? `Nutriente sacado de ${usos.length} alimento(s) y borrado.` : 'Nutriente borrado.');
      setABorrar(null);
      await recargar();
    } catch (err) {
      avisar('error', mensajeDeError(err));
    } finally {
      setBorrando(false);
    }
  }

  const formulario = (
    <form onSubmit={guardar} className="grid gap-3 p-4 sm:grid-cols-[1fr_8rem_12rem_auto] sm:items-end">
      <Campo etiqueta="Nombre" required maxLength={60} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} error={errores.nombre} />
      <Campo etiqueta="Unidad" required maxLength={10} placeholder="g, mg, µg" value={form.unidadMedida} onChange={(e) => setForm({ ...form, unidadMedida: e.target.value })} error={errores.unidadMedida} />
      <Selector etiqueta="Tipo" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as TipoNutriente })}>
        <option value="macro">{NOMBRE_TIPO.macro}</option>
        <option value="micro">{NOMBRE_TIPO.micro}</option>
      </Selector>
      <div className="flex gap-2">
        <Boton type="submit" cargando={guardando} icono={<Save className="size-4" />}>
          Guardar
        </Boton>
        <Boton type="button" variante="fantasma" onClick={() => setEditando(null)} aria-label="Cancelar" icono={<X className="size-4" />} />
      </div>
    </form>
  );

  return (
    <>
      <EncabezadoPagina
        titulo="Nutrientes"
        descripcion="Macro y micronutrientes que se cargan en cada alimento."
        acciones={
          <Boton icono={<Plus className="size-4" />} onClick={() => abrir()} disabled={editando === 0}>
            Nuevo nutriente
          </Boton>
        }
      />
      {error && <MensajeError mensaje={error} onReintentar={recargar} />}
      {cargando && !datos && <Cargando />}
      {editando === 0 && <Tarjeta className="mb-4">{formulario}</Tarjeta>}
      {datos?.length === 0 && editando !== 0 && <EstadoVacio icono={<FlaskConical className="size-6" />} titulo="No hay nutrientes cargados" />}
      {datos && datos.length > 0 && (
        <Tarjeta className="overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {datos.map((n) =>
              editando === n.id ? (
                <li key={n.id} className="bg-slate-50">
                  {formulario}
                </li>
              ) : (
                <li key={n.id} className="flex items-center gap-4 px-4 py-3">
                  <span className="flex-1 font-medium text-slate-900">{n.nombre}</span>
                  <span className="w-16 text-sm text-slate-500">{n.unidadMedida}</span>
                  <Insignia tono={n.tipo === 'macro' ? 'azul' : 'gris'}>{NOMBRE_TIPO[n.tipo]}</Insignia>
                  <button type="button" onClick={() => abrir(n)} aria-label={`Editar ${n.nombre}`} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                    <Pencil className="size-4" />
                  </button>
                  <button type="button" onClick={() => void pedirBorrado(n)} aria-label={`Borrar ${n.nombre}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ),
            )}
          </ul>
        </Tarjeta>
      )}
      <Dialogo
        abierto={aBorrar !== null}
        titulo={`¿Borrar ${aBorrar?.nombre ?? ''}?`}
        textoConfirmar={usos && usos.length > 0 ? 'Sacar de todos y borrar' : 'Borrar'}
        peligroso
        cargando={borrando || usos === null}
        onConfirmar={borrar}
        onCancelar={() => setABorrar(null)}
      >
        {usos === null ? (
          'Buscando qué alimentos lo usan...'
        ) : usos.length === 0 ? (
          'Ningún alimento lo usa.'
        ) : (
          <>
            <p>Lo usan estos alimentos. Si confirmás, se saca de todos y se borra:</p>
            <ul className="mt-2 max-h-48 list-disc overflow-y-auto pl-5">
              {usos.map((a) => (
                <li key={a.id}>
                  {a.nombre} <span className="text-slate-400">({a.variedad})</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Dialogo>
    </>
  );
}
