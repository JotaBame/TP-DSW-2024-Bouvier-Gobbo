# Bizz Fitness

TP de Desarrollo de Software (UTN FRRo). Una app para armar comidas, repartirlas en una dieta semanal y hacer el seguimiento de lo que se come cada día.

* Propuesta: [proposal.md](proposal.md)
* Modelo de dominio: [docs/modelo-de-dominio.drawio](docs/modelo-de-dominio.drawio)
* DER: [docs/der.drawio](docs/der.drawio)
* API: [docs/api.md](docs/api.md)

## Estructura

| Carpeta | Qué tiene |
|:-|:-|
| `backend/` | API REST: Express 5, TypeScript, MikroORM 6 y MySQL. |
| `frontend/` | App web: React 19, Vite, TypeScript y Tailwind. |
| `docs/` | Diagramas en draw.io y documentación de la API. |

## Requisitos

* Node.js 22 o más nuevo.
* pnpm 10 (`corepack enable` lo instala).
* MySQL 8 o MariaDB.

## Cómo levantarlo

1. Instalar dependencias desde la raíz: `pnpm install`
2. Crear la base y un usuario en MySQL:
   ```sql
   CREATE DATABASE bizz;
   CREATE DATABASE bizz_test;
   CREATE USER 'bizz'@'localhost' IDENTIFIED BY 'una-contraseña';
   GRANT ALL ON bizz.* TO 'bizz'@'localhost';
   GRANT ALL ON bizz_test.* TO 'bizz'@'localhost';
   ```
3. Copiar `backend/.env.example` como `backend/.env` y completar los valores.
4. Copiar `frontend/.env.example` como `frontend/.env`.
5. Crear las tablas con las migraciones: `pnpm --filter backend migration:up`
6. Crear el primer administrador (usa `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env`): `pnpm --filter backend admin:create`
7. Opcional, datos de prueba con el Seeder de MikroORM (`pnpm --filter backend seeder:run`, código en `backend/src/seeders/`): alimentos, nutrientes y dos usuarios, cada uno con sus comidas y su dieta:
   * `volumen@bizzfitness.local`, contraseña `Volumen123`: dieta de Volumen, con las mismas comidas todos los días y snacks que cambian según el día.
   * `definicion@bizzfitness.local`, contraseña `Definicion123`: dieta de Definición, con un menú distinto cada día.
8. Levantar todo, cada uno en su terminal:
   * `pnpm dev:back` (API en http://localhost:3000)
   * `pnpm dev:front` (app en http://localhost:5173)

## Migraciones

El esquema de la base sale de las entidades de MikroORM y se cambia solo con migraciones.

* Después de cambiar una entidad: `pnpm --filter backend migration:create nombre-del-cambio`
* Para aplicarlas: `pnpm --filter backend migration:up`
* Para deshacer la última: `pnpm --filter backend migration:down`

El servidor también aplica las pendientes al arrancar.

## Tests

* Todo: `pnpm test`
* Backend: tests unitarios de los cálculos de calorías y tests de integración de las rutas, la dieta y el seguimiento (usan la base `bizz_test`).
* Frontend: tests de componente del inicio (con y sin sesión), del calendario semanal y de armar una comida, y test de la regla de la próxima comida.
* End-to-end (navegador real), con el backend levantado y los datos demo cargados:
  ```
  pnpm --filter frontend exec playwright install chromium
  pnpm --filter frontend test:e2e
  ```

## Login y roles

* Al iniciar sesión la API devuelve un token JWT. El front lo guarda y lo manda en cada pedido en el encabezado `Authorization: Bearer <token>`.
* La contraseña tiene que tener al menos 8 caracteres, una mayúscula, una minúscula y un número. Al cambiarla, la nueva tiene que ser distinta de la actual.
* La contraseña se guarda con bcrypt (un hash), nunca tal cual.
* Hay dos roles: `admin` gestiona alimentos, nutrientes y usuarios; `usuario` gestiona sus comidas y sus dietas.
