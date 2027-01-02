import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useSesion } from '../../auth/SesionContext';
import { Boton } from '../../components/ui/Boton';
import { Campo, CampoContraseña } from '../../components/ui/Campo';
import { MensajeError } from '../../components/ui/Tarjeta';
import { CamposPersonales, FORM_PERSONAL_VACIO, datosDesdeForm } from '../../components/CamposPersonales';
import { mensajeDeError } from '../../hooks/useCarga';
import { problemaDeContraseña, REQUISITOS_CONTRASEÑA } from '../../lib/contraseña';
import { erroresPorCampo } from '../../lib/errores';
import { AuthLayout } from './AuthLayout';

export function RegistroPage() {
  const { usuario, registrarse } = useSesion();
  const navegar = useNavigate();
  const [personales, setPersonales] = useState(FORM_PERSONAL_VACIO);
  const [email, setEmail] = useState('');
  const [contraseña, setContraseña] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  // Después del primer intento (o de salir del campo), lo que le falta a la contraseña se actualiza mientras se escribe.
  const [intento, setIntento] = useState(false);
  const faltaEnContraseña = intento ? problemaDeContraseña(contraseña) : undefined;

  if (usuario) return <Navigate to="/" replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setIntento(true);
    if (problemaDeContraseña(contraseña)) return;
    setEnviando(true);
    setError(null);
    setErrores({});
    try {
      await registrarse({ ...datosDesdeForm(personales), email, contraseña });
      navegar('/', { replace: true });
    } catch (err) {
      setError(mensajeDeError(err));
      setErrores(erroresPorCampo(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthLayout
      ancho="max-w-lg"
      titulo="Creá tu cuenta"
      subtitulo={
        <>
          ¿Ya tenés cuenta?{' '}
          <Link to="/login" className="font-medium text-marca-600 hover:text-marca-700">
            Iniciá sesión
          </Link>
        </>
      }
    >
      <form onSubmit={enviar} className="space-y-5">
        {error && <MensajeError mensaje={error} />}
        <Campo etiqueta="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={errores.email} />
        <CampoContraseña
          etiqueta="Contraseña"
          aclaracion={REQUISITOS_CONTRASEÑA}
          autoComplete="new-password"
          required
          value={contraseña}
          onChange={(e) => setContraseña(e.target.value)}
          // Al salir del campo ya dice lo que le falta, sin esperar a que se mande el formulario.
          onBlur={() => contraseña && setIntento(true)}
          error={faltaEnContraseña ?? errores.contraseña}
        />
        <CamposPersonales valores={personales} onCambio={setPersonales} errores={errores} />
        <Boton type="submit" cargando={enviando} className="w-full">
          Crear cuenta
        </Boton>
      </form>
    </AuthLayout>
  );
}
