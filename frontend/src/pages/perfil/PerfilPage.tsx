// Perfil del usuario logueado: datos personales, calorías diarias y cambio de contraseña.
import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, LogOut, Save } from 'lucide-react';
import { authServicio, perfilServicio } from '../../api/servicios';
import { useSesion } from '../../auth/SesionContext';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Campo } from '../../components/ui/Campo';
import { EncabezadoPagina, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { CamposPersonales, datosDesdeForm, FORM_PERSONAL_VACIO, formDesdeDatos } from '../../components/CamposPersonales';
import { erroresPorCampo } from '../../lib/errores';
import { formatearFecha, formatearKcal } from '../../lib/formato';

export function PerfilPage() {
  const { cerrarSesion, actualizarUsuario } = useSesion();
  const avisar = useAvisos();
  const perfil = useCarga(() => perfilServicio.ver(), []);
  const [personales, setPersonales] = useState(FORM_PERSONAL_VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [erroresClave, setErroresClave] = useState<Record<string, string>>({});
  const [cambiando, setCambiando] = useState(false);

  useEffect(() => {
    if (perfil.datos) setPersonales(formDesdeDatos(perfil.datos));
  }, [perfil.datos]);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setErrores({});
    try {
      actualizarUsuario(await perfilServicio.modificar(datosDesdeForm(personales)));
      avisar('exito', 'Datos guardados.');
      await perfil.recargar();
    } catch (err) {
      setErrores(erroresPorCampo(err));
      avisar('error', mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarContraseña(e: FormEvent) {
    e.preventDefault();
    setCambiando(true);
    setErroresClave({});
    try {
      await authServicio.cambiarContraseña(actual, nueva);
      avisar('exito', 'Contraseña cambiada.');
      setActual('');
      setNueva('');
    } catch (err) {
      setErroresClave(erroresPorCampo(err));
      avisar('error', mensajeDeError(err));
    } finally {
      setCambiando(false);
    }
  }

  if (perfil.cargando && !perfil.datos) return <Cargando />;
  if (perfil.error) return <MensajeError mensaje={perfil.error} onReintentar={perfil.recargar} />;
  const u = perfil.datos!;

  return (
    <>
      <EncabezadoPagina
        titulo={`${u.nombres} ${u.apellido}`}
        descripcion={
          <span className="flex flex-wrap items-center gap-2">
            {u.email} <Insignia tono={u.rol === 'admin' ? 'azul' : 'gris'}>{u.rol === 'admin' ? 'Administrador' : 'Usuario'}</Insignia>
          </span>
        }
        acciones={
          <Boton variante="secundario" icono={<LogOut className="size-4" />} onClick={cerrarSesion}>
            Cerrar sesión
          </Boton>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Tarjeta className="p-5">
          <form onSubmit={guardar} className="space-y-4">
            <h2 className="font-medium text-slate-900">Datos personales</h2>
            <CamposPersonales valores={personales} onCambio={setPersonales} errores={errores} />
            <div className="flex justify-end">
              <Boton type="submit" cargando={guardando} icono={<Save className="size-4" />}>
                Guardar
              </Boton>
            </div>
          </form>
        </Tarjeta>

        <div className="space-y-6">
          {u.rol === 'usuario' && (
            <Tarjeta className="p-5">
              <p className="text-sm text-slate-500">Calorías diarias de hoy</p>
              <p className="mt-1 text-3xl font-semibold text-marca-700">{formatearKcal(u.caloriasDiarias ?? 0)}</p>
              <p className="mt-2 text-xs text-slate-500">La suma de las comidas de hoy en la dieta que seguís.</p>
            </Tarjeta>
          )}
          <Tarjeta className="p-5">
            <form onSubmit={cambiarContraseña} className="space-y-4">
              <h2 className="flex items-center gap-2 font-medium text-slate-900">
                <KeyRound className="size-4" /> Cambiar contraseña
              </h2>
              <Campo etiqueta="Contraseña actual" type="password" autoComplete="current-password" required value={actual} onChange={(e) => setActual(e.target.value)} error={erroresClave.contraseñaActual} />
              <Campo etiqueta="Contraseña nueva" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={nueva} onChange={(e) => setNueva(e.target.value)} error={erroresClave.contraseñaNueva} ayuda="Al menos 8 caracteres, con una mayúscula, una minúscula y un número. Distinta de la actual." />
              <Boton type="submit" variante="secundario" cargando={cambiando} className="w-full">
                Cambiar contraseña
              </Boton>
            </form>
          </Tarjeta>
          <p className="text-center text-xs text-slate-400">Registrado el {formatearFecha(u.fechaRegistro.slice(0, 10))}</p>
        </div>
      </div>
    </>
  );
}
