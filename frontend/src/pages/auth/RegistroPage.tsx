import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useSesion } from '../../auth/SesionContext';
import { Boton } from '../../components/ui/Boton';
import { Campo } from '../../components/ui/Campo';
import { MensajeError } from '../../components/ui/Tarjeta';
import { CamposPersonales, FORM_PERSONAL_VACIO, datosDesdeForm } from '../../components/CamposPersonales';
import { mensajeDeError } from '../../hooks/useCarga';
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

  if (usuario) return <Navigate to="/" replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={errores.email} />
          <Campo
            etiqueta="Contraseña"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={contraseña}
            onChange={(e) => setContraseña(e.target.value)}
            error={errores.contraseña}
            ayuda="Al menos 8 caracteres, con una mayúscula, una minúscula y un número."
          />
        </div>
        <CamposPersonales valores={personales} onCambio={setPersonales} errores={errores} />
        <Boton type="submit" cargando={enviando} className="w-full">
          Crear cuenta
        </Boton>
      </form>
    </AuthLayout>
  );
}
