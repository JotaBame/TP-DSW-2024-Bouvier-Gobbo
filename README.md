# Bizz Fitness

TP de Desarrollo de Software (UTN FRRo). Una app para armar comidas, repartirlas en una dieta semanal y hacer el seguimiento de lo que se come cada día.

* Propuesta: [proposal.md](proposal.md)
* Modelo de dominio: [docs/MD.drawio.svg](docs/MD.drawio.svg)
* DER: [docs/DER.drawio.svg](docs/DER.drawio.svg)
* Índice de la documentación: [docs/README.md](docs/README.md)
* API: [docs/api.md](docs/api.md)

## Estructura

| Carpeta | Qué tiene |
|:-|:-|
| `backend/` | API REST: Express 5, TypeScript, MikroORM 6 y MySQL. |
| `frontend/` | App web: React 19, Vite, TypeScript y Tailwind. |
| `docs/` | Diagramas en draw.io y documentación de la API. |

## Requisitos

* Node.js 22.22.2 o más nuevo dentro de la 22, 24.15.0 o más nuevo dentro de la 24, o 26 en adelante (`node -v` lo muestra). Con uno más viejo los tests del front no arrancan.
* pnpm 10 (`corepack enable` lo instala).
* MySQL 8.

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
7. Opcional, datos de prueba con el Seeder de MikroORM (`pnpm --filter backend seeder:run`, código en `backend/src/seeders/`): nutrientes, tipos de alimento con sus variedades, los alimentos de ARGENFOODS y los productos envasados de Open Food Facts (ver [Datos de alimentos](#datos-de-alimentos)) y dos usuarios, cada uno con sus comidas y la dieta que sigue:
   * `volumen@bizzfitness.local`, contraseña `Volumen123`: dieta de Volumen, con las mismas comidas todos los días y snacks que cambian según el día.
   * `definicion@bizzfitness.local`, contraseña `Definicion123`: dieta de Definición, con un menú distinto cada día.
8. Levantar todo, cada uno en su terminal:
   * `pnpm dev:back` (API en http://localhost:3000, con su documentación para probarla en http://localhost:3000/api/docs)
   * `pnpm dev:front` (app en http://localhost:5173)

## Volver a levantarla después de un cambio en el modelo

Cuando main trae una migración que no convierte los datos viejos (como la del modelo nuevo de diciembre 2026), hay que empezar con la base vacía. En PowerShell, en la carpeta del repo:

```
git checkout main
git pull
pnpm install
```

En MySQL (Workbench, o `mysql -u root -p`):

```sql
DROP DATABASE bizz;
CREATE DATABASE bizz;
```

De vuelta en PowerShell:

```
pnpm --filter backend migration:up
pnpm --filter backend admin:create
pnpm --filter backend seeder:run
```

Y después `pnpm dev:back` y `pnpm dev:front`, cada uno en su terminal. La base de los tests (`bizz_test`) no hace falta borrarla: los tests la vacían solos.

## Migraciones

El esquema de la base sale de las entidades de MikroORM y se cambia solo con migraciones.

* Después de cambiar una entidad: `pnpm --filter backend migration:create nombre-del-cambio`
* Para aplicarlas: `pnpm --filter backend migration:up`
* Para deshacer la última: `pnpm --filter backend migration:down`

El servidor también aplica las pendientes al arrancar.

La migración del modelo nuevo (`Migration20261226013351_modelo_nuevo`) no convierte datos viejos. Si tu base tenía datos del modelo anterior, borrala y creala de nuevo antes de aplicar las migraciones, y después corré el seeder:

```sql
DROP DATABASE bizz;
CREATE DATABASE bizz;
```

## Datos de alimentos

**Unidad y porción de cada tipo:** salen de `backend/scripts/reference-portions.json`, que cita la fuente de cada valor: la tabla de porciones del Código Alimentario Argentino (cap. V, Res. GMC 47/03), los pesos por unidad de la Facultad de Medicina de la UBA y, donde no hay otra, la porción de los envases. Los tipos sin fuente quedan en 100 g y los informes de `backend/src/seeders/data/` los listan.

Los productos envasados salen de **Open Food Facts** (https://world.openfoodfacts.org), una base colaborativa disponible bajo la [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/); cada dato, bajo la Database Contents License (DbCL). Los cargan voluntarios desde los envases, así que pueden faltar, estar incompletos o desactualizados. Se cargan solo los productos de Argentina con los valores del envase. A los que el envase no trae las kcal se les estiman (con proteínas, carbohidratos y grasas del envase si los trae, con la mediana de productos parecidos que sí tienen kcal, o con el alimento específico que dice su nombre según `backend/scripts/kcal-groups.json`, que cita de dónde sale cada valor). Los de tipos con kcal muy distintas entre productos (yogures, quesos, fiambres, café) entran con la mediana de su subtipo o su tipo y su variedad termina en "(kcal estimadas, posiblemente imprecisas)"; se cargan sin nutrientes y su variedad termina en "(kcal estimadas)". El informe dice cuántos entraron por cada método y cuánto erra la estimación; qué quedó afuera y por qué está en `backend/src/seeders/data/openfoodfacts-informe.md`, y el JSON lo arma `backend/scripts/import-openfoodfacts.py`. Ese JSON es una base derivada de Open Food Facts, así que se comparte bajo la misma licencia (ODbL).

Los alimentos genéricos salen de **ARGENFOODS, Tabla de Composición de Alimentos, © 2024, Universidad Nacional de Luján**: https://www.argenfood.unlu.edu.ar/Tablas/Tabla.htm (actualizada el 12/9/2024). Compilación: Sara J. Closa, M.C. de Landeta. Programador y diseño web: Mariano Santinelli.

Fuentes de datos de la tabla, según su página de fuentes: Centro de Investigación en Tecnología Pesquera (CITEP) - Mar del Plata; Industria; Instituto de Investigación y Desarrollo en Tecnología Pesquera (INIDEP) - Mar del Plata; Instituto de Tecnología de Carnes - INTA Castelar; Instituto Nacional de tecnología industrial - Centro de investigación y tecnología de carnes - INTI Carnes; Literatura científica; Tabla de Composición Química de Alimentos - Instituto Nacional de Nutrición, ed. 1945; Universidad de Buenos Aires - Facultad de Farmacia y Bioquímica; Universidad Nacional de Jujuy - Centro de Investigación en Tecnología de Alimentos; Universidad Nacional de La Plata - Facultad de Medicina (Programa PROPIA); Universidad Nacional de Luján - Programa de Composición de Alimentos y Base de Datos de Composición; Universidad Nacional de Mar del Plata - Facultad de Ciencias Exactas y Naturales; Universidad Nacional del Litoral - Fac. de Bioquímica y Cs. Biológicas - Cátedra de Bromatología. "Todos los datos que contiene son analíticos o calculados a partir de esos valores."

Su licencia autoriza el uso sin fines comerciales, sin mutilaciones de la obra, citando a los autores, a los titulares del derecho de autor y la referencia electrónica completa. Por eso los valores se cargan tal cual vienen en la tabla, y la cita aparece al pie de la app. Las únicas excepciones son las kcal estimadas y los nutrientes corregidos de abajo: no pasan por datos de ARGENFOODS, su variedad lo dice y el informe cita de dónde salen.

**Kcal estimadas:** 46 alimentos de la tabla no traen kcal y el modelo las pide. Para esos, las kcal no son de ARGENFOODS: se calculan con los factores de Atwater (4 kcal por gramo de proteínas y de carbohidratos, 9 por gramo de grasas), que son los mismos que ARGENFOODS dice usar para la energía de su tabla, con los gramos de la propia fila y, donde faltan, los de un alimento parecido de la misma tabla. Su variedad termina en "(kcal estimadas)" y el informe dice qué valores y qué referencia se usaron en cada uno. Sus nutrientes sí son los de la tabla.

**Nutrientes corregidos:** 4 valores de la tabla no son posibles para esos alimentos: son cientos de veces más altos que en las filas parecidas de la misma tabla y que en otra tabla de composición. Están así en el PDF de ARGENFOODS. Se cargan los de **USDA FoodData Central** (SR Legacy, dominio público), y la variedad termina en "(hierro de USDA)", "(zinc de USDA)" o "(hierro y zinc de USDA)":

| Alimento (grupo y Nº de fila) | Nutriente | En la tabla | Se carga | Fuente |
|---|---|---|---|---|
| Ricota de leche entera (Leche 338) | Hierro | 258 mg | 0,13 mg | USDA SR Legacy "Cheese, ricotta, whole milk" (FDC 170851) |
| Yogur descremado (Leche 341) | Hierro | 93 mg | 0,09 mg | USDA SR Legacy "Yogurt, plain, skim milk" (FDC 170887) |
| Yogur descremado (Leche 341) | Zinc | 372 mg | 0,97 mg | USDA SR Legacy "Yogurt, plain, skim milk" (FDC 170887) |
| Dulce de leche para repostería (ProdAz 548) | Zinc | 87 mg | 0,79 mg | USDA SR Legacy "Dulce de Leche" |

Para comparar, en la misma tabla: Ricotta semidescremada 0,4 mg de hierro; Yogur descremado fortificado con Ca 0,1 mg de hierro y 0,5 mg de zinc; los otros dulces de leche, de 0,7 a 0,8 mg de zinc. Las correcciones están en `NUTRIENT_CORRECTIONS` del script.

**Frutas:** en el PDF de Frutas el renglón de encabezados no corresponde a los datos (los números caen bajo "Carbohidratos disponibles" y "Fibra", pero son cenizas, sodio, potasio...). Se leen con el orden de columnas de los otros grupos. Con ese orden, agua + proteínas + grasas + carbohidratos + cenizas da 100 g y las kcal coinciden en todas las frutas. Los valores no se tocan.

* `backend/src/seeders/data/argenfoods.json`: los datos que carga el seeder (`FoodDataSeeder`).
* `backend/src/seeders/data/argenfoods-informe.md`: qué quedó afuera, qué se estimó, qué se corrigió y qué valores de la tabla se ven raros.
* `backend/scripts/import-food-data.py`: arma esos dos archivos a partir de los PDF de grupos de la tabla. Solo hace falta si cambian los PDF, las reglas de tipos o las correcciones; necesita Python 3.10+ y `pdftotext` (Poppler): `python backend/scripts/import-food-data.py <carpeta con los PDF>`

## Calorías diarias

`/kcalDiarias` de una dieta se calcula con la ecuación de Mifflin-St Jeor, con los datos del usuario y su último peso del historial:

* Gasto en reposo: 10 × peso (kg) + 6,25 × altura (cm) − 5 × edad (años), más 5 en hombres o menos 161 en mujeres.
* Se multiplica por el nivel de actividad: bajo 1,2, medio 1,55, alto 1,725.
* Se le restan 500 kcal si el peso objetivo de la dieta es menor que el peso actual, se le suman 500 si es mayor, y queda igual si son iguales.
* Si las comidas de un día de la dieta se alejan más de un 2,5% de ese valor, la API devuelve un aviso (no impide guardarla).

Con esas kcal y el mismo peso salen los gramos de cada macronutriente por día (`macrosDiarios`):

* Proteínas: 1,6 g por kg de peso.
* Grasas: el 30% de las kcal diarias, a 9 kcal por gramo.
* Carbohidratos: las kcal que sobran, a 4 kcal por gramo (0 si no sobra nada).

Fuentes: Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO. "A new predictive equation for resting energy expenditure in healthy individuals". The American Journal of Clinical Nutrition, 1990; 51(2): 241-247. Para las proteínas, Morton RW y otros, "A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults", British Journal of Sports Medicine, 2018; 52(6): 376-384. Para las grasas, el máximo del 30% que recomienda la OMS en su hoja informativa "Alimentación sana". El código está en `backend/src/modules/calorias/calorias.ts`.

## Seguimiento diario

* Cuando el usuario usa la app, con la zona horaria de su navegador, se crean en pendiente las comidas de hoy de la dieta que sigue, y lo que quedó pendiente de días anteriores pasa a omitido.
* El usuario marca una comida de hoy como consumida (cumplido) y la puede desmarcar.
* El servidor borra una vez por día los seguimientos de más de 3 meses.
* Cada seguimiento (SeguimientoComida) guarda su día y horario: si después se cambia el horario en la dieta, el historial queda como fue.
* Las calorías y los nutrientes de cada día se calculan con las comidas como están ahora. Antes de un cambio del usuario que altera días ya consumidos (editar una comida, sacar una comida de la dieta, borrar la dieta), la API pide confirmación. Si el admin cambia un alimento, no se le pide: se avisa a quienes lo tienen en una comida.

## Documentación de la API

Se genera a partir del código, con [OpenAPI](https://www.openapis.org/), el formato estándar para describir una API:

* **Página para probar cada ruta** (Swagger UI): http://localhost:3000/api/docs, con el backend levantado. Para las rutas que piden cuenta: ejecutá `POST /api/auth/login`, copiá el `token` y pegalo en **Authorize**.
* **Para leer sin levantar nada:** [docs/api.md](docs/api.md).

Los caminos, lo que recibe cada ruta y quién la puede usar se leen de las rutas y de sus schemas de zod. A mano se escribe solo qué hace y qué devuelve cada una, en el `*.docs.ts` de su módulo.

Después de cambiar una ruta, un schema o un `*.docs.ts`: `pnpm --filter backend docs:generate` vuelve a escribir `docs/api.md`. Si falta describir una ruta, si una respuesta no coincide con lo escrito o si `docs/api.md` quedó viejo, fallan los tests.

## Tests

* Todo: `pnpm test`
* Backend: tests unitarios de los cálculos de calorías y tests de integración de las rutas, la dieta y el seguimiento (usan la base `bizz_test`), y tests de que la documentación de la API esté completa y al día.
* Frontend: test de componente del inicio (dieta que seguís, próxima comida, marcar, duración) y tests de las cuentas de calorías del front, que tienen que dar igual que las del backend.
* End-to-end (navegador real), con el backend levantado y los datos demo cargados:
  ```
  pnpm --filter frontend exec playwright install chromium
  pnpm --filter frontend test:e2e
  ```
  Si ya tenés Chrome instalado, en vez de `playwright install` podés pasarle su ruta: `CHROME_PATH=/ruta/a/chrome pnpm --filter frontend test:e2e`.

## Login y roles

* Al iniciar sesión la API devuelve un token JWT. El front lo guarda y lo manda en cada pedido en el encabezado `Authorization: Bearer <token>`.
* La contraseña tiene que tener al menos 8 caracteres, una mayúscula, una minúscula y un número. Al cambiarla, la nueva tiene que ser distinta de la actual.
* La contraseña se guarda con bcrypt (un hash), nunca tal cual.
* Un usuario con `esAdmin` además gestiona tipos de alimento, alimentos, nutrientes y usuarios. Todos, admins incluidos, usan la app igual: sus comidas, sus dietas y su seguimiento.
