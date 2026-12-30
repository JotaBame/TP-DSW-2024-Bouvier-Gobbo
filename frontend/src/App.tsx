// Rutas de la app. El inicio y Alimentos se ven con o sin sesión; las de /admin y cargar
// tipos de alimento solo las ve un admin; el resto pide estar logueado.
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { SesionProvider, useSesion } from './auth/SesionContext';
import { RutaProtegida } from './auth/RutaProtegida';
import { AvisosProvider } from './components/ui/Avisos';
import { LayoutPrincipal } from './layouts/LayoutPrincipal';
import { LoginPage } from './pages/auth/LoginPage';
import { RegistroPage } from './pages/auth/RegistroPage';
import { InicioPage } from './pages/inicio/InicioPage';
import { InicioInvitado } from './pages/inicio/InicioInvitado';
import { TiposAlimentoPage } from './pages/alimentos/TiposAlimentoPage';
import { TipoAlimentoPage } from './pages/alimentos/TipoAlimentoPage';
import { NuevoTipoAlimentoPage } from './pages/alimentos/NuevoTipoAlimentoPage';
import { ComidasPage } from './pages/comidas/ComidasPage';
import { ComidaFormPage } from './pages/comidas/ComidaFormPage';
import { DietasPage } from './pages/dietas/DietasPage';
import { DietaFormPage } from './pages/dietas/DietaFormPage';
import { CalendarioPage } from './pages/calendario/CalendarioPage';
import { HistorialPage } from './pages/historial/HistorialPage';
import { PerfilPage } from './pages/perfil/PerfilPage';
import { NutrientesPage } from './pages/admin/NutrientesPage';
import { DietasDeUsuarioPage } from './pages/admin/DietasDeUsuarioPage';
import { UsuariosPage } from './pages/admin/UsuariosPage';

/** Sin sesión, la invitación a entrar; con sesión, el día de su dieta (también para los admins). */
function Inicio() {
  const { usuario } = useSesion();
  return usuario ? <InicioPage /> : <InicioInvitado />;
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
              <Route path="alimentos" element={<TiposAlimentoPage />} />
              <Route path="alimentos/:id" element={<TipoAlimentoPage />} />
              <Route element={<RutaProtegida />}>
                <Route path="comidas" element={<ComidasPage />} />
                <Route path="comidas/nueva" element={<ComidaFormPage />} />
                <Route path="comidas/:id" element={<ComidaFormPage />} />
                <Route path="dietas" element={<DietasPage />} />
                <Route path="dietas/nueva" element={<DietaFormPage />} />
                <Route path="dietas/:id" element={<DietaFormPage />} />
                <Route path="calendario" element={<CalendarioPage />} />
                <Route path="historial" element={<HistorialPage />} />
                <Route path="perfil" element={<PerfilPage />} />
                <Route element={<RutaProtegida soloAdmin />}>
                  <Route path="alimentos/nuevo" element={<NuevoTipoAlimentoPage />} />
                  <Route path="admin/nutrientes" element={<NutrientesPage />} />
                  <Route path="admin/usuarios" element={<UsuariosPage />} />
                  <Route path="admin/usuarios/:id/dietas" element={<DietasDeUsuarioPage />} />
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
