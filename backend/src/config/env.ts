// Lee y valida las variables de entorno una sola vez.
// Si falta una o tiene un formato inválido, la app no arranca y dice cuál es.
import 'dotenv/config';
import { z } from 'zod';

const esquemaEnv = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().startsWith('mysql://', 'DATABASE_URL tiene que empezar con mysql://'),
  DATABASE_URL_TEST: z.string().startsWith('mysql://').optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET tiene que tener al menos 32 caracteres'),
  JWT_DURACION: z.string().default('8h'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((valor) => valor.split(',').map((origen) => origen.trim()).filter(Boolean)),
});

const resultado = esquemaEnv.safeParse(process.env);

if (!resultado.success) {
  console.error('Variables de entorno inválidas:');
  for (const problema of resultado.error.issues) {
    console.error(`  - ${problema.path.join('.')}: ${problema.message}`);
  }
  process.exit(1);
}

export const env = resultado.data;

/** URL de la base según el entorno: en los tests usa la base de pruebas. */
export const urlBaseDeDatos =
  env.NODE_ENV === 'test' ? (env.DATABASE_URL_TEST ?? env.DATABASE_URL) : env.DATABASE_URL;
