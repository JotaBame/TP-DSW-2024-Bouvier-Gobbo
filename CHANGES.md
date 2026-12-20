# Cambios para terminar el TP (Bizz Fitness)

Se completó lo que faltaba del alcance mínimo y del alcance para aprobación de `proposal.md`, manteniendo la estructura, los nombres en castellano y el estilo del proyecto (Express + mysql2 + React/Vite). El alcance adicional voluntario no se hizo.

## Cómo correrlo

1. **Base de datos** (MySQL 8 o MariaDB): `mysql -u root -p < docs/TP-DSW.sql`. El script crea la base `tp`, el usuario `dsw/1234` y datos de ejemplo. Se puede volver a correr: borra y recrea las tablas.
2. **API** (en la carpeta raíz): `pnpm install`, después `pnpm build && pnpm start` o `pnpm start:dev`. Queda en http://localhost:3000.
3. **Frontend** (en `project-name`): `pnpm install`, después `pnpm dev`. Abrir la dirección que muestra Vite (http://localhost:5173). Vite redirige `/api` a la API, así que no hace falta CORS.

**Todo en un solo proceso** (como queda en un hosting): `pnpm build:produccion` y después `pnpm start`. La API sirve también el sitio en http://localhost:3000.

Los valores que se pueden ajustar están juntos:
- Backend: `src/shared/constantes.ts` (puerto, base nutricional de 100 g, duración de la suscripción, tipos de objetivo).
- Frontend: `project-name/src/config.js` (demoras, límites, cantidades por defecto, textos de opciones) y las variables CSS al principio de `project-name/src/index.css` (colores, tamaños, espacios, radios, tema oscuro).

## Qué faltaba y qué se agregó

| Requisito | Antes | Ahora |
|---|---|---|
| CRUD Usuario | Andaba a medias | Completo, con validaciones |
| CRUD Alimento | Repositorio incompleto, sin calorías | Completo, con calorías cada 100 g y filtros |
| CRUD Nutriente | Usaba un arreglo en memoria | Completo en MySQL |
| CRUD Receta (depende de Alimento) | Rutas sin conectar | Completo, con ingredientes y calorías totales |
| CRUD AlimentoReceta | Imports rotos | Completo |
| CRUD Objetivo (depende de Usuario) | En memoria | En MySQL, con tipo de objetivo y recetas elegidas |
| CRUD Categoría Suscripción | En memoria, `update` rompía Express | En MySQL, con precio vigente |
| Precio, Suscripción | Archivos vacíos | Módulos completos |
| Listado de alimentos (nombre, valor nutricional cada 100 g) → detalle | No existía | Filtros por nombre, marca, rango de calorías y nutriente mínimo |
| Listado de recetas → detalle completo | No existía | Búsqueda, "Mis recetas" y detalle con ingredientes y calorías |
| CUU Registrar alimento, receta, usuario, suscripción | No existían | Pantallas completas |
| Alcance mínimo: calorías por alimento y total; elegir objetivo | No existía | Calculadora (`POST /api/alimentos/calorias`) y página "Mi objetivo" |

### Backend
- Módulos nuevos o completados: `precio` y `suscripcion` (estaban vacíos), repositorios en MySQL para `objetivo`, `categoria` y `nutriente`, y los métodos que faltaban (`update`, `delete`) en el resto.
- Todas las rutas conectadas en `src/app.ts`: `/api/usuarios`, `/api/alimentos`, `/api/nutriente`, `/api/alimentoNutriente`, `/api/receta`, `/api/alimentoReceta`, `/api/objetivos`, `/api/categorias`, `/api/precios`, `/api/suscripciones` (se respetaron los nombres de los `.http`).
- Ayudas compartidas nuevas en `src/shared/`: constantes, cálculo de calorías, fechas, limpieza de datos de entrada, transacciones y manejo de errores. Los errores de MySQL se responden con mensajes claros (por ejemplo 409 si se repite un email o se borra algo en uso, y 400 si faltan datos o son inválidos). Antes caían como error 500.
- `docs/TP-DSW.sql` reescrito: las tablas coinciden con lo que usan los repositorios, tiene claves foráneas, restricciones y datos de ejemplo (2 usuarios, 12 alimentos con su valor nutricional, 7 nutrientes, 2 recetas, 2 categorías con precios, 1 objetivo y registros del diario de los últimos días).
- Se agregó el script `pnpm start` al `package.json` raíz.
- Archivos `.http` completados para probar cada módulo con REST Client.

### Frontend
- Se conservaron `App.jsx`, `Benvenuti`, `Recera`, `BarraBusqueda`, `Margen` y `Banner`, el logo, la foto del cheesecake y los textos originales. Los botones de Registrarse e Iniciar sesión ahora funcionan (antes iban a chatgpt.com).
- Páginas nuevas en `project-name/src/paginas/`: inicio, calculadora, alimentos (listado, detalle, alta), recetas (listado, detalle, alta), mi objetivo, membresía (planes, mis suscripciones y administración de categorías y precios), nutrientes, usuarios y registro.
- Componentes comunes en `componentes_comunes.jsx` (botones, tarjetas, ventanas, formularios, tabla CRUD, gráfico de macronutrientes) para que todas las pantallas se vean igual.
- `index.css` y `componentes.css` rehechos con variables, diseño adaptable a celulares y tema oscuro automático.
- `index.html`: idioma español, título "Bizz Fitness" y el moai como ícono.

## Agregado después: diario de consumo (Mi día)

Cada usuario anota lo que comió cada día (alimentos o recetas, con su cantidad) por momento: desayuno, almuerzo, merienda, cena y colación. La pantalla muestra las calorías del día contra la meta del objetivo vigente y un gráfico de los últimos 7 días para ir a días anteriores.

**Backend**
- Módulo nuevo `src/objects/consumo/` (entidad, repositorio, controlador, rutas y `.http`) en `/api/consumos`:
  - CRUD de registros, con filtros `?idUsuario=`, `?fecha=` o `?desde=` y `?hasta=`. Cada registro vuelve con su nombre y sus calorías.
  - `GET /api/consumos/dia?idUsuario=&fecha=`: los registros agrupados por momento, el total, la meta y cuánto falta.
  - `GET /api/consumos/historial?idUsuario=&hasta=&dias=`: calorías y meta de cada día, incluidos los días sin registros.
- Tabla `consumos` en `docs/TP-DSW.sql`. Cada registro es un alimento (cantidad en g o ml) o una receta (cantidad = cuántas recetas, 0.5 es media), nunca los dos. Los datos de ejemplo usan fechas relativas a hoy, así el diario siempre tiene días recientes.
- No se puede borrar un alimento o una receta que está en el diario (409, igual que con las recetas). Si se borra el usuario, se borra su diario.
- Objetivos: columna nueva opcional `caloriasDiarias`, la meta por día. Si queda vacía, la meta se estima con el peso: peso x 30 kcal, menos 500 para bajar de peso o más 300 para aumentar masa muscular. Esos números están en `src/shared/constantes.ts` y son solo una referencia general. Sin un objetivo vigente en ese día, el diario no muestra meta.

**Frontend**
- Página nueva `paginas/diario.jsx` ("Mi día" en el menú, `#/diario`). Tiene el navegador de días (no deja ir a días futuros), una tarjeta por momento con agregar, editar y borrar, el anillo de calorías contra la meta, el reparto por momento y el gráfico de 7 días (en la meta, por debajo o por encima, con la línea de la meta).
- Ventana para anotar: elegir alimento o receta, la cantidad (con botones rápidos de ½, 1, 1½ y 2 recetas), el momento y una vista previa de las calorías.
- Enganches en código existente: la entrada del menú y la ruta en `App.jsx`, un resumen de hoy y un acceso en la portada, y en Mi objetivo el campo opcional de meta diaria y la meta en cada tarjeta.
- Valores ajustables en `config.js` (momentos y sus íconos, días del gráfico, porciones rápidas, margen del 10 % para "en la meta") y estilos con las mismas variables de color, en claro y oscuro.

**Probado**: todos los endpoints nuevos contra MariaDB (alta, edición, cambio de alimento a receta, borrado, filtros, resúmenes y errores 400, 404 y 409) y la pantalla completa con un recorrido automático (anotar, editar, mover de momento, borrar, cambiar de día, usar el gráfico y la meta estimada). Tampoco esta vez se pudo ver en un navegador real.

## Agregado después: listo para publicar en un hosting

- **Conexión a MySQL por variables de entorno**: `src/DB/conexiones-mysql.ts` lee `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD` y `MYSQLDATABASE`, los mismos nombres que usa Railway. Si no están definidas usa los valores de siempre (`127.0.0.1`, `3306`, `dsw`, `1234`, `tp`), así en tu PC sigue andando igual.
- **Archivo `.env` opcional**: `.env.example` muestra las variables. Para cambiarlas en tu PC, copialo como `.env` (ya está en `.gitignore`). Lo lee `src/shared/entorno.ts` sin librerías extra. Las variables del sistema o del hosting tienen prioridad sobre el archivo.
- **Puerto**: `PUERTO` en `constantes.ts` usa la variable `PORT` que indican los hostings, o 3000.
- **Un solo proceso**: si existe `project-name/dist`, Express sirve el sitio compilado (`src/shared/sitio.ts`, carpeta en `CARPETA_FRONTEND` de `constantes.ts`). Las rutas `/api` siguen igual, y cualquier otra devuelve `index.html`. En desarrollo la carpeta no existe y no cambia nada: el sitio lo sigue sirviendo Vite.
- **Scripts**: `pnpm build:produccion` compila la API y el sitio, y `pnpm start` corre todo. Compila sin el modo incremental, porque `tsconfig.tsbuildinfo` hacía que `tsc` no generara archivos cuando faltaba la carpeta `dist`.
- **`railway.json`**: le indica a Railway esos dos comandos, así no hay que cargarlos a mano.
- **`.nvmrc`**: estaba guardado en UTF-16 y los hostings no lo leen bien. Ahora es texto común con la misma versión (`v22.14.0`), y `package.json` pide Node 22 o más nuevo.

Probado: con `pnpm build:produccion` y `pnpm start` responden la API (`/api/...`, incluido el 404 en JSON), la página, las imágenes y los archivos del sitio desde el mismo puerto. También se probó que la conexión toma los datos de un `.env`, que las variables del sistema le ganan al archivo y que `PORT` cambia el puerto.

## Código existente que se cambió (y por qué)

- `usuarios.controlador.ts` y `alimento.controlador.ts`: `req.body.sanitize…Input.id` hacía caer el servidor al actualizar o borrar. Ahora usan `req.params.id`.
- `usuarios.rutas.ts`: la ruta PATCH no estaba conectada a la función `patch`, que ya existía.
- `nutriente.controlador.ts`: `update` guardaba `req.body` sin limpiar en vez de los datos validados.
- `categoria.controlador.ts`: `update(id, req, res)` tenía una firma incorrecta y rompía Express.
- `alimentoNutriente.entidad.ts`: `idNutriente` era un arreglo y tiene que ser un número.
- `alimentoNutriente`, `alimentoReceta`, `receta`: los imports sin `.js` fallaban al ejecutar con ESM.
- `alimento.entidad.ts`: `presentacion` pasó de `File` a texto (dirección de una imagen) y se agregó `calorias`, que pide el alcance mínimo.
- `objetivo.entidad.ts`: se agregó `tipo` (bajar, mantener o aumentar). Antes, un PATCH sin recetas las borraba todas. Ahora solo se reemplazan si se mandan.
- `conexiones-mysql.ts`: fechas como texto `AAAA-MM-DD` y números decimales como números, para que no se corran de día ni lleguen como texto.
- Con `PATCH`, los campos que no se mandan ya no se pisan con `NULL`.
- Los repositorios reescritos ya no tienen los arreglos de prueba en memoria que no se usaban.
- `dist/` se recompiló desde cero. El `dist/shared/orm.js` (MikroORM) no tenía código fuente ni dependencias, así que quedó afuera.

No se tocaron y siguen como estaban: `server.js` (un "hola mundo" en CommonJS que no corre con `"type": "module"`), `src/objects/alimentos/alimento.ts` (una clase vieja duplicada) y los archivos vacíos de `src/objects/alimentos/alimentos/`. Se pueden borrar si no los usan.

## Decisiones tomadas donde el enunciado no decía

- **Calorías**: se guardan en el alimento, cada 100 g o 100 ml. Los nutrientes también se cargan cada 100 unidades. Las calorías de una receta se calculan con sus ingredientes.
- **Iniciar sesión**: el modelo no tiene contraseñas, así que iniciar sesión es elegir un usuario registrado. Se usa para saber quién crea recetas, objetivos y suscripciones.
- **Categoría Suscripción**: cada categoría (Premium, Deluxe) tiene un historial de precios. Se cobra el precio más reciente que ya empezó. La suscripción dura 30 días, se guarda el monto cobrado y no puede superponerse con otra del mismo usuario. "Renovar" empieza el día después de que termina la actual.
- **Pago**: es simulado. La suscripción queda registrada al confirmar.
- **Tipo de usuario**: sigue siendo un texto libre. El formulario ofrece Free y Vip, y muestra igual valores viejos (como el de Mordecai).
- **Altas con varias partes** (alimento con nutrientes, receta con ingredientes): si falla una parte, se borra lo creado para no dejar datos a medias.

## Cómo se probó

- La API compila (`pnpm build`) y se probaron todos los endpoints contra MariaDB 10.11, incluidos los casos de error.
- El frontend pasa `pnpm lint` y `pnpm build`. Se recorrieron todas las pantallas y los casos de uso (registro, objetivo, suscripción y renovación, receta, alimento con nutriente, filtros) con la API real, sin errores en consola.
- No se pudo abrir un navegador real en el entorno de prueba, así que vale la pena mirar las pantallas en modo claro y oscuro.

## Para revisar

- Si prefieren volver a MikroORM, el proyecto sigue con mysql2 como estaba en el código fuente.
- El enunciado menciona una imagen del modelo de dominio que no venía en el zip. El modelo de `docs/TP-DSW.sql` sale de las entidades del código.
