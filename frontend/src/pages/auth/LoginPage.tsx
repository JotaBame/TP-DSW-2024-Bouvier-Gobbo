import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useSesion } from '../../auth/SesionContext';
import { Boton } from '../../components/ui/Boton';
import { Campo, CampoContraseña } from '../../components/ui/Campo';
import { MensajeError } from '../../components/ui/Tarjeta';
import { mensajeDeError } from '../../hooks/useCarga';
import { AuthLayout } from './AuthLayout';

export function LoginPage() {
  const { usuario, iniciarSesion } = useSesion();
  const navegar = useNavigate();
  const desde = (useLocation().state as { desde?: string } | null)?.desde ?? '/';
  const [email, setEmail] = useState('');
  const [contraseña, setContraseña] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={desde} replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await iniciarSesion(email, contraseña);
      navegar(desde, { replace: true });
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthLayout
      titulo="Iniciá sesión"
      subtitulo={
        <>
          ¿No tenés cuenta?{' '}
          <Link to="/registro" className="font-medium text-marca-600 hover:text-marca-700">
            Registrate
          </Link>
        </>
      }
    >
      <form onSubmit={enviar} className="space-y-5">
        {error && <MensajeError mensaje={error} />}
        <Campo etiqueta="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <CampoContraseña etiqueta="Contraseña" autoComplete="current-password" required value={contraseña} onChange={(e) => setContraseña(e.target.value)} />
        <Boton type="submit" cargando={enviando} className="w-full">
          Entrar
        </Boton>
      </form>
    </AuthLayout>
  );
}
