// Rutas de la app. El inicio y Alimentos se ven con o sin sesión; las de /admin solo las ve
// el rol admin; el resto pide estar logueado.
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { SesionProvider, useSesion } from './auth/SesionContext';
import { RutaProtegida } from './auth/RutaProtegida';
import { AvisosProvider } from './components/ui/Avisos';
import { LayoutPrincipal } from './layouts/LayoutPrincipal';
import { LoginPage } from './pages/auth/LoginPage';
import { RegistroPage } from './pages/auth/RegistroPage';
import { InicioPage } from './pages/inicio/InicioPage';
import { InicioInvitado } from './pages/inicio/InicioInvitado';
import { CalendarioPage } from './pages/calendario/CalendarioPage';
import { ComidasPage } from './pages/comidas/ComidasPage';
import { ComidaFormPage } from './pages/comidas/ComidaFormPage';
import { DietasPage } from './pages/dietas/DietasPage';
import { DietaFormPage } from './pages/dietas/DietaFormPage';
import { AlimentosPage } from './pages/alimentos/AlimentosPage';
import { AlimentoFormPage } from './pages/alimentos/AlimentoFormPage';
import { NutrientesPage } from './pages/admin/NutrientesPage';
import { UsuariosPage } from './pages/admin/UsuariosPage';
import { PerfilPage } from './pages/perfil/PerfilPage';

/** Sin sesión, la invitación a entrar. El admin no tiene dieta: su inicio es el listado de alimentos. */
function Inicio() {
  const { usuario } = useSesion();
  if (!usuario) return <InicioInvitado />;
  return usuario.rol === 'admin' ? <Navigate to="/alimentos" replace /> : <InicioPage />;
}

export function App() {
  return (
    <BrowserRouter>
      <AvisosProvider>
        <SesionProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/registro" element={<RegistroPage />} />
            <Route element={<LayoutPrincipal />}>
              <Route index element={<Inicio />} />
              <Route path="alimentos" element={<AlimentosPage />} />
              <Route element={<RutaProtegida />}>
                <Route path="perfil" element={<PerfilPage />} />
                <Route element={<RutaProtegida roles={['usuario']} />}>
                  <Route path="comidas" element={<ComidasPage />} />
                  <Route path="comidas/nueva" element={<ComidaFormPage />} />
                  <Route path="comidas/:id" element={<ComidaFormPage />} />
                  <Route path="dietas" element={<DietasPage />} />
                  <Route path="dietas/nueva" element={<DietaFormPage />} />
                  <Route path="dietas/:id" element={<DietaFormPage />} />
                  <Route path="calendario" element={<CalendarioPage />} />
                </Route>
                <Route element={<RutaProtegida roles={['admin']} />}>
                  <Route path="alimentos/nuevo" element={<AlimentoFormPage />} />
                  <Route path="alimentos/:id" element={<AlimentoFormPage />} />
                  <Route path="admin/nutrientes" element={<NutrientesPage />} />
                  <Route path="admin/usuarios" element={<UsuariosPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SesionProvider>
      </AvisosProvider>
    </BrowserRouter>
  );
}
