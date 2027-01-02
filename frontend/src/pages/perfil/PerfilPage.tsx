// Perfil del usuario logueado: datos personales, historial de peso (gráfico, carga de un peso
// nuevo y cambio o borrado de los cargados) y cambio de contraseña. El peso se carga aparte porque cada peso queda en el historial.
import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, LogOut, Plus, Save, Scale } from 'lucide-react';
import { authServicio, perfilServicio } from '../../api/servicios';
import { useSesion } from '../../auth/SesionContext';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Campo, CampoContraseña } from '../../components/ui/Campo';
import { EncabezadoPagina, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { CamposPersonales, datosDesdeForm, FORM_PERSONAL_VACIO, formDesdeDatos, PESO_MAXIMO, PESO_MINIMO } from '../../components/CamposPersonales';
import { GraficoPeso } from '../../components/graficos/GraficoPeso';
import { ListaPesos } from '../../components/perfil/ListaPesos';
import { problemaDeContraseña, REQUISITOS_CONTRASEÑA } from '../../lib/contraseña';
import { erroresPorCampo } from '../../lib/errores';
import { formatearFecha, formatearNumero } from '../../lib/formato';

export function PerfilPage() {
  const { cerrarSesion, actualizarUsuario } = useSesion();
  const avisar = useAvisos();
  const perfil = useCarga(() => perfilServicio.ver(), []);
  const historial = useCarga(() => perfilServicio.historialPeso(), []);
  const [personales, setPersonales] = useState(FORM_PERSONAL_VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  const [pesoNuevo, setPesoNuevo] = useState('');
  const [errorPeso, setErrorPeso] = useState<string>();
  const [cargandoPeso, setCargandoPeso] = useState(false);

  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [erroresClave, setErroresClave] = useState<Record<string, string>>({});
  const [cambiando, setCambiando] = useState(false);
  // Después del primer intento (o de salir del campo), lo que le falta a la contraseña nueva se actualiza mientras se escribe.
  const [intentoClave, setIntentoClave] = useState(false);

  useEffect(() => {
    if (perfil.datos) setPersonales(formDesdeDatos(perfil.datos));
  }, [perfil.datos]);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setErrores({});
    try {
      // Sin el peso: si se mandara, quedaría una entrada repetida en el historial.
      const { peso: _peso, ...datos } = datosDesdeForm(personales);
      actualizarUsuario(await perfilServicio.modificar(datos));
      avisar('exito', 'Datos guardados.');
      await perfil.recargar();
    } catch (err) {
      setErrores(erroresPorCampo(err));
      avisar('error', mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  }

  async function cargarPeso(e: FormEvent) {
    e.preventDefault();
    setCargandoPeso(true);
    setErrorPeso(undefined);
    try {
      actualizarUsuario(await perfilServicio.modificar({ peso: Number(pesoNuevo) }));
      avisar('exito', 'Peso cargado.');
      setPesoNuevo('');
      await Promise.all([perfil.recargar(), historial.recargar()]);
    } catch (err) {
      setErrorPeso(erroresPorCampo(err).peso ?? mensajeDeError(err));
    } finally {
      setCargandoPeso(false);
    }
  }

  async function cambiarContraseña(e: FormEvent) {
    e.preventDefault();
    setIntentoClave(true);
    if (problemaDeContraseña(nueva)) return;
    setCambiando(true);
    setErroresClave({});
    try {
      await authServicio.cambiarContraseña(actual, nueva);
      avisar('exito', 'Contraseña cambiada.');
      setActual('');
      setNueva('');
      setIntentoClave(false);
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
  const pesos = historial.datos ?? [];
  const primero = pesos.at(-1);
  const cambio = primero && u.peso !== null ? u.peso - primero.peso : 0;

  return (
    <>
      <EncabezadoPagina
        titulo={`${u.nombres} ${u.apellido}`}
        descripcion={
          <span className="flex flex-wrap items-center gap-2">
            {u.email} {u.esAdmin && <Insignia tono="azul">Administrador</Insignia>}
          </span>
        }
        acciones={
          <Boton variante="secundario" icono={<LogOut className="size-4" />} onClick={cerrarSesion}>
            Cerrar sesión
          </Boton>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          <Tarjeta className="p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-medium text-slate-900">
                  <Scale className="size-4" /> Tu peso
                </h2>
                {u.peso !== null && (
                  <p className="mt-1 text-sm text-slate-500">
                    Hoy: <span className="text-lg font-semibold text-slate-900">{formatearNumero(u.peso)} kg</span>
                    {pesos.length > 1 && (
                      <span className={`ml-2 ${cambio < 0 ? 'text-marca-700' : cambio > 0 ? 'text-amber-700' : 'text-slate-500'}`}>
                        {cambio > 0 ? '+' : ''}
                        {formatearNumero(cambio)} kg desde el {formatearFecha(primero!.fecha)}
                      </span>
                    )}
                  </p>
                )}
              </div>
              <form onSubmit={cargarPeso} className="flex items-start gap-2">
                <Campo
                  etiqueta="Peso nuevo (kg)"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min={PESO_MINIMO}
                  max={PESO_MAXIMO}
                  required
                  value={pesoNuevo}
                  onChange={(e) => setPesoNuevo(e.target.value)}
                  error={errorPeso}
                  className="w-36"
                />
                <Boton type="submit" cargando={cargandoPeso} icono={<Plus className="size-4" />} className="mt-7">
                  Cargar
                </Boton>
              </form>
            </div>
            {historial.error && <MensajeError mensaje={historial.error} onReintentar={historial.recargar} />}
            {pesos.length > 0 ? (
              <>
                <GraficoPeso historial={pesos} />
                <ListaPesos
                  pesos={pesos}
                  onCambio={async () => {
                    const [actualizado] = await Promise.all([perfilServicio.ver(), historial.recargar()]);
                    actualizarUsuario(actualizado);
                    perfil.setDatos(actualizado);
                  }}
                />
              </>
            ) : (
              !historial.cargando && <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">Todavía no cargaste ningún peso.</p>
            )}
          </Tarjeta>

          <Tarjeta className="p-5">
            <form onSubmit={guardar} className="space-y-4">
              <h2 className="font-medium text-slate-900">Datos personales</h2>
              <CamposPersonales valores={personales} onCambio={setPersonales} errores={errores} sinPeso />
              <div className="flex justify-end">
                <Boton type="submit" cargando={guardando} icono={<Save className="size-4" />}>
                  Guardar
                </Boton>
              </div>
            </form>
          </Tarjeta>
        </div>

        <div className="space-y-6">
          <Tarjeta className="p-5">
            <form onSubmit={cambiarContraseña} className="space-y-4">
              <h2 className="flex items-center gap-2 font-medium text-slate-900">
                <KeyRound className="size-4" /> Cambiar contraseña
              </h2>
              <CampoContraseña etiqueta="Contraseña actual" autoComplete="current-password" required value={actual} onChange={(e) => setActual(e.target.value)} error={erroresClave.contraseñaActual} />
              <CampoContraseña
                etiqueta="Contraseña nueva"
                aclaracion={REQUISITOS_CONTRASEÑA}
                autoComplete="new-password"
                required
                value={nueva}
                onChange={(e) => setNueva(e.target.value)}
                // Al salir del campo ya dice lo que le falta, sin esperar a que se mande el formulario.
                onBlur={() => nueva && setIntentoClave(true)}
                error={(intentoClave ? problemaDeContraseña(nueva) : undefined) ?? erroresClave.contraseñaNueva}
              />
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
