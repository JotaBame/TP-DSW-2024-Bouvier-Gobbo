// Crea el primer administrador con ADMIN_EMAIL y ADMIN_PASSWORD del .env.
// Los demás admins los crea un admin desde la app (POST /api/usuarios con rol "admin").
import 'dotenv/config';
import { z } from 'zod';
import { iniciarOrm, cerrarOrm, orm } from '../shared/db/orm.js';
import { conContexto } from '../shared/db/con-contexto.js';
import { NivelActividad, Rol, Sexo, Usuario } from '../modules/usuario/usuario.entity.js';
import { crearUsuario } from '../modules/usuario/usuario.service.js';
import { contraseña } from '../modules/usuario/usuario.schemas.js';

const { ADMIN_EMAIL, ADMIN_PASSWORD } = z
  .object({ ADMIN_EMAIL: z.email().toLowerCase(), ADMIN_PASSWORD: contraseña })
  .parse(process.env);

await iniciarOrm();
try {
  await conContexto(async () => {
    if (await orm().em.count(Usuario, { email: ADMIN_EMAIL })) {
      console.log(`Ya existe una cuenta con ${ADMIN_EMAIL}. No se cambió nada.`);
      return;
    }
    await crearUsuario({
      email: ADMIN_EMAIL,
      contraseña: ADMIN_PASSWORD,
      rol: Rol.ADMIN,
      nombres: 'Admin',
      apellido: 'Bizz Fitness',
      // Datos de relleno: el admin no usa el cálculo de calorías.
      sexo: Sexo.FEMENINO,
      nivelActividad: NivelActividad.BAJO,
      peso: 60,
      altura: 165,
      fechaNacimiento: '1990-01-01',
    });
    console.log(`Administrador creado: ${ADMIN_EMAIL}`);
  });
} finally {
  await cerrarOrm();
}
