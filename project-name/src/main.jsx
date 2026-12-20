import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './componentes.css'
import App from './App.jsx'
import { ProveedorAvisos, ProveedorSesion } from './contexto.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ProveedorAvisos>
      <ProveedorSesion>
        <App />
      </ProveedorSesion>
    </ProveedorAvisos>
  </StrictMode>,
)
