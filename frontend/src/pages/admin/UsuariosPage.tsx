// Usuarios del sistema (solo admin). Caso de uso "Administrador se registra": un admin da de alta a otro.
// Cualquier usuario puede ser admin además de usar la app. Dar o sacar el permiso pide confirmar,
// y nadie puede sacárselo a sí mismo.
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { ClipboardList, Plus, Save, Shield, ShieldOff, Trash2, Users, X } from 'lucide-react';
import { usuariosServicio } from '../../api/servicios';
import { useSesion } from '../../auth/SesionContext';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Campo, CampoContraseña, Casilla, Selector } from '../../components/ui/Campo';
import { Dialogo } from '../../components/ui/Dialogo';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { CamposPersonales, datosDesdeForm, FORM_PERSONAL_VACIO } from '../../components/CamposPersonales';
import { erroresPorCampo } from '../../lib/errores';
import { formatearFecha } from '../../lib/formato';
import type { Usuario } from '../../models';

type FiltroAdmin = '' | 'si' | 'no';

export function UsuariosPage() {
  const { usuario: yo } = useSesion();
  const avisar = useAvisos();
  const [filtroAdmin, setFiltroAdmin] = useState<FiltroAdmin>('');
  const { datos, error, cargando, recargar } = useCarga(() => usuariosServicio.listar(filtroAdmin === '' ? undefined : filtroAdmin === 'si'), [filtroAdmin]);

  const [creando, setCreando] = useState(false);
  const [personales, setPersonales] = useState(FORM_PERSONAL_VACIO);
  const [email, setEmail] = useState('');
  const [contraseña, setContraseña] = useState('');
  const [esAdmin, setEsAdmin] = useState(false);
  const [cambiarPermiso, setCambiarPermiso] = useState<Usuario | null>(null);
  const [cambiando, setCambiando] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [aBorrar, setABorrar] = useState<Usuario | null>(null);
  const [borrando, setBorrando] = useState(false);

  async function crear(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setErrores({});
    try {
      await usuariosServicio.crear({ ...datosDesdeForm(personales), email, contraseña, esAdmin });
      avisar('exito', 'Usuario creado.');
      setCreando(false);
      setPersonales(FORM_PERSONAL_VACIO);
      setEmail('');
      setContraseña('');
      setEsAdmin(false);
      await recargar();
    } catch (err) {
      setErrores(erroresPorCampo(err));
      avisar('error', mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarPermiso() {
    if (!cambiarPermiso) return;
    setCambiando(true);
    try {
      await usuariosServicio.modificar(cambiarPermiso.id, { esAdmin: !cambiarPermiso.esAdmin });
      avisar('exito', cambiarPermiso.esAdmin ? 'Le sacaste el permiso de administrador.' : 'Ahora es administrador.');
      setCambiarPermiso(null);
      await recargar();
    } catch (err) {
      avisar('error', mensajeDeError(err));
    } finally {
      setCambiando(false);
    }
  }

  async function borrar() {
    if (!aBorrar) return;
    setBorrando(true);
    try {
      await usuariosServicio.eliminar(aBorrar.id);
      avisar('exito', 'Usuario borrado.');
      setABorrar(null);
      await recargar();
    } catch (err) {
      avisar('error', mensajeDeError(err));
    } finally {
      setBorrando(false);
    }
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Usuarios"
        acciones={
          !creando && (
            <Boton icono={<Plus className="size-4" />} onClick={() => setCreando(true)}>
              Nuevo usuario
            </Boton>
          )
        }
      />

      {creando && (
        <Tarjeta className="mb-6 p-5">
          <form onSubmit={crear} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium text-slate-900">Nuevo usuario</h2>
              <button type="button" onClick={() => setCreando(false)} aria-label="Cerrar" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="size-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo etiqueta="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={errores.email} />
              <CampoContraseña etiqueta="Contraseña" autoComplete="new-password" required minLength={8} maxLength={72} value={contraseña} onChange={(e) => setContraseña(e.target.value)} error={errores.contraseña} ayuda="Al menos 8 caracteres, con una mayúscula, una minúscula y un número." />
            </div>
            <Casilla etiqueta="Es administrador (además de poder usar la app)" checked={esAdmin} onChange={(e) => setEsAdmin(e.target.checked)} />
            <CamposPersonales valores={personales} onCambio={setPersonales} errores={errores} />
            <div className="flex justify-end">
              <Boton type="submit" cargando={guardando} icono={<Save className="size-4" />}>
                Crear usuario
              </Boton>
            </div>
          </form>
        </Tarjeta>
      )}

      <div className="mb-4 w-48">
        <Selector etiqueta="Mostrar" value={filtroAdmin} onChange={(e) => setFiltroAdmin(e.target.value as FiltroAdmin)}>
          <option value="">Todos</option>
          <option value="si">Administradores</option>
          <option value="no">Sin permiso de administrador</option>
        </Selector>
      </div>

      {error && <MensajeError mensaje={error} onReintentar={recargar} />}
      {cargando && !datos && <Cargando />}
      {datos?.length === 0 && <EstadoVacio icono={<Users className="size-6" />} titulo="No hay usuarios con ese filtro" />}
      {datos && datos.length > 0 && (
        <Tarjeta className="overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {datos.map((u) => (
              <li key={u.id} className="flex items-center gap-4 px-4 py-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                  {u.nombres[0]}
                  {u.apellido[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-900">
                    {u.nombres} {u.apellido}
                  </p>
                  <p className="truncate text-sm text-slate-500">{u.email}</p>
                </div>
                <span className="hidden text-sm text-slate-500 sm:block">Desde el {formatearFecha(u.fechaRegistro.slice(0, 10))}</span>
                {u.esAdmin && (
                  <Insignia tono="azul">
                    <Shield className="mr-1 size-3" /> Admin
                  </Insignia>
                )}
                <Link
                  to={`/admin/usuarios/${u.id}/dietas`}
                  aria-label={`Ver las dietas de ${u.nombres}`}
                  title="Ver sus dietas"
                  className="rounded-lg p-2 text-slate-400 hover:bg-marca-50 hover:text-marca-700"
                >
                  <ClipboardList className="size-4" />
                </Link>
                <button
                  type="button"
                  disabled={u.id === yo?.id}
                  onClick={() => setCambiarPermiso(u)}
                  aria-label={u.esAdmin ? `Sacarle el permiso de administrador a ${u.nombres}` : `Hacer administrador a ${u.nombres}`}
                  title={u.id === yo?.id ? 'No podés cambiar tu propio permiso' : u.esAdmin ? 'Sacar permiso de administrador' : 'Hacer administrador'}
                  className="rounded-lg p-2 text-slate-400 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  {u.esAdmin ? <ShieldOff className="size-4" /> : <Shield className="size-4" />}
                </button>
                <button
                  type="button"
                  disabled={u.id === yo?.id}
                  onClick={() => setABorrar(u)}
                  aria-label={`Borrar a ${u.nombres}`}
                  title={u.id === yo?.id ? 'No podés borrarte a vos mismo' : undefined}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}
      <Dialogo abierto={aBorrar !== null} titulo={`¿Borrar a ${aBorrar?.nombres ?? ''}?`} textoConfirmar="Borrar" peligroso cargando={borrando} onConfirmar={borrar} onCancelar={() => setABorrar(null)}>
        Se borran también sus comidas, dietas, seguimientos e historial de peso.
      </Dialogo>
      <Dialogo
        abierto={cambiarPermiso !== null}
        titulo={cambiarPermiso?.esAdmin ? `¿Sacarle el permiso de administrador a ${cambiarPermiso.nombres}?` : `¿Hacer administrador a ${cambiarPermiso?.nombres ?? ''}?`}
        textoConfirmar={cambiarPermiso?.esAdmin ? 'Sacar permiso' : 'Hacer administrador'}
        peligroso={cambiarPermiso?.esAdmin}
        cargando={cambiando}
        onConfirmar={confirmarPermiso}
        onCancelar={() => setCambiarPermiso(null)}
      >
        {cambiarPermiso?.esAdmin
          ? 'Va a poder seguir usando la app, pero ya no va a cargar alimentos, nutrientes ni usuarios.'
          : 'Va a poder cargar y borrar alimentos, nutrientes y usuarios, además de usar la app como siempre.'}
      </Dialogo>
    </>
  );
}
