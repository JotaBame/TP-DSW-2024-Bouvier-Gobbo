// Rutas de la app. Las de /admin solo las ve el rol admin; el resto pide estar logueado.
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { SesionProvider, useSesion } from './auth/SesionContext';
import { RutaProtegida } from './auth/RutaProtegida';
import { AvisosProvider } from './components/ui/Avisos';
import { AppLayout } from './layouts/AppLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { RegistroPage } from './pages/auth/RegistroPage';
import { HoyPage } from './pages/hoy/HoyPage';
import { ComidasPage } from './pages/comidas/ComidasPage';
import { ComidaFormPage } from './pages/comidas/ComidaFormPage';
import { DietasPage } from './pages/dietas/DietasPage';
import { DietaFormPage } from './pages/dietas/DietaFormPage';
import { AlimentosPage } from './pages/alimentos/AlimentosPage';
import { AlimentoFormPage } from './pages/alimentos/AlimentoFormPage';
import { NutrientesPage } from './pages/admin/NutrientesPage';
import { UsuariosPage } from './pages/admin/UsuariosPage';
import { PerfilPage } from './pages/perfil/PerfilPage';

/** El admin no tiene dieta: su inicio es el listado de alimentos. */
function Inicio() {
  const { usuario } = useSesion();
  return usuario?.rol === 'admin' ? <Navigate to="/alimentos" replace /> : <HoyPage />;
}

export function App() {
  return (
    <BrowserRouter>
      <AvisosProvider>
        <SesionProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/registro" element={<RegistroPage />} />
            <Route element={<RutaProtegida />}>
              <Route element={<AppLayout />}>
                <Route index element={<Inicio />} />
                <Route path="alimentos" element={<AlimentosPage />} />
                <Route path="perfil" element={<PerfilPage />} />
                <Route element={<RutaProtegida roles={['usuario']} />}>
                  <Route path="comidas" element={<ComidasPage />} />
                  <Route path="comidas/nueva" element={<ComidaFormPage />} />
                  <Route path="comidas/:id" element={<ComidaFormPage />} />
                  <Route path="dietas" element={<DietasPage />} />
                  <Route path="dietas/nueva" element={<DietaFormPage />} />
                  <Route path="dietas/:id" element={<DietaFormPage />} />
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
