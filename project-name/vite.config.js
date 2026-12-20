import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// dirección del backend (src/app.ts, PUERTO en src/shared/constantes.ts)
const URL_API = 'http://localhost:3000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // las llamadas a /api se redirigen al backend, así el front y la API no necesitan CORS
  server: { proxy: { '/api': URL_API } },
  preview: { proxy: { '/api': URL_API } },
})
