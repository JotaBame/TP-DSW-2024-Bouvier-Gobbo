// Punto de entrada: conecta la base, aplica las migraciones pendientes y escucha el puerto.
import { env } from './config/env.js';
import { iniciarOrm, cerrarOrm } from './shared/db/orm.js';
import { crearApp } from './app.js';
import { programarLimpieza } from './modules/seguimiento/limpieza.js';

const orm = await iniciarOrm();
const pendientes = await orm.getMigrator().up();
if (pendientes.length) console.log(`Migraciones aplicadas: ${pendientes.map((m) => m.name).join(', ')}`);

const limpieza = programarLimpieza(orm);

const servidor = crearApp().listen(env.PORT, () => {
  console.log(`API escuchando en http://localhost:${env.PORT}`);
});

// Cierre prolijo (Ctrl+C o cuando el hosting reinicia).
for (const senal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(senal, () => {
    clearInterval(limpieza);
    servidor.close(() => void cerrarOrm().then(() => process.exit(0)));
  });
}
