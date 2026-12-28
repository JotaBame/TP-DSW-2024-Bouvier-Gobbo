# Evidencia de los tests automáticos

Corridos el 28/12/2026 sobre `main` (commit `bdf5fa9`), con Node 22 y MySQL 8.0. Pasan los 46 del backend y los 8 del frontend.

Para correrlos de nuevo: `pnpm test` (ver [Tests](../README.md#tests) en el README).

## Backend

Tests unitarios de los cálculos de calorías y de las fechas, y tests de integración de las rutas contra una base MySQL de prueba.

```
 RUN  v4.1.12 backend

 ✓ test/rutas-protegidas.test.ts > rutas protegidas > sin token o con un token falso responde 401 35ms
 ✓ test/rutas-protegidas.test.ts > rutas protegidas > alimentos, sus tipos y los nutrientes se ven sin cuenta, pero cargarlos la pide 47ms
 ✓ test/rutas-protegidas.test.ts > rutas protegidas > el registro público no permite crearse admin y guarda el primer peso 757ms
 ✓ test/rutas-protegidas.test.ts > rutas protegidas > un usuario común no puede cargar tipos de alimento ni alimentos (403) y un admin sí 828ms
 ✓ test/rutas-protegidas.test.ts > caso de uso: usuario arma comida > calcula las calorías de cada alimento y el total, y nadie más puede verla 734ms
 ✓ test/rutas-protegidas.test.ts > caso de uso: usuario arma comida > otro usuario la copia con su código y le queda como propia 401ms
 ✓ test/rutas-protegidas.test.ts > caso de uso: usuario arma comida > no deja poner más de 100 unidades de un alimento por unidad 453ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > arma una dieta, avisa si un día se aleja de las kcalDiarias y la sigue 544ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > crea el pendiente de hoy, lo marca como consumido y lo puede desmarcar 933ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > lo pendiente de días anteriores pasa a omitido y se completan los días que faltan 500ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > pide confirmar antes de editar una comida ya consumida 417ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > al cambiar de dieta se borran los pendientes de hoy de la anterior y los cumplidos se quedan 469ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > la duración de la dieta es opcional, en días enteros, y se puede sacar 419ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > borrar una dieta con cumplidos pide confirmación y se los lleva 434ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > otro usuario copia la dieta con su código, con sus comidas como propias 800ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > el servidor borra los seguimientos de más de 3 meses 9ms
 ✓ test/rutas-protegidas.test.ts > tipos de alimento: baja y reactivación > dar de baja un tipo usado da de baja sus variedades, y reactivarlo las reactiva 785ms
 ✓ test/rutas-protegidas.test.ts > perfil e historial de peso > cambiar el peso agrega una entrada al historial 463ms
 ✓ test/rutas-protegidas.test.ts > perfil e historial de peso > el admin puede borrar a un usuario que sigue una dieta 434ms
 ✓ test/rutas-protegidas.test.ts > validaciones > rechaza una contraseña sin mayúscula, minúscula y número 4ms
 ✓ test/rutas-protegidas.test.ts > validaciones > no deja cambiar la contraseña por la misma 373ms
 ✓ test/rutas-protegidas.test.ts > validaciones > rechaza un peso menor a 20 kg 3ms
 ✓ test/rutas-protegidas.test.ts > validaciones > rechaza calorías con decimales o que no son un número 406ms
 ✓ test/rutas-protegidas.test.ts > filtro de alimentos por nutriente > muestra los que tienen el nutriente, de los que más tienen cada 100 g a los que menos, con los demás filtros 463ms
 ✓ test/rutas-protegidas.test.ts > filtro de alimentos por nutriente > ordena las comidas por cuánto tienen del nutriente cada 100 g de comida y deja afuera las que no tienen 471ms
 ✓ test/rutas-protegidas.test.ts > admin borra un nutriente que usan alimentos > pide confirmación, muestra los alimentos y con la confirmación lo saca de todos y lo borra 445ms
 ✓ test/rutas-protegidas.test.ts > zona horaria del cliente > la fecha de creación de una dieta usa el día de la zona que manda el front 400ms
 ✓ src/shared/fechas.test.ts > hoyIso > devuelve el día de hoy en la zona pedida 18ms
 ✓ src/shared/fechas.test.ts > esZonaHorariaValida > acepta zonas que existen y rechaza las que no 1ms
 ✓ src/shared/fechas.test.ts > fechaHoraLocal > guarda la hora de reloj tal cual y se puede leer el día y el horario 1ms
 ✓ src/modules/calorias/calorias.test.ts > kcalDeAlimento > cuenta cada 100 g para los alimentos en gramos 2ms
 ✓ src/modules/calorias/calorias.test.ts > kcalDeAlimento > cuenta cada 100 ml para los líquidos 0ms
 ✓ src/modules/calorias/calorias.test.ts > kcalDeAlimento > pasa las unidades a gramos con lo que pesa una unidad 0ms
 ✓ src/modules/calorias/calorias.test.ts > porciones y nutrientes > kcalPorPorcion usa la porción de referencia 0ms
 ✓ src/modules/calorias/calorias.test.ts > porciones y nutrientes > un nutriente se cuenta igual que las calorías 0ms
 ✓ src/modules/calorias/calorias.test.ts > kcalDeComida > suma las calorías de cada alimento 0ms
 ✓ src/modules/calorias/calorias.test.ts > kcalDeComida > da 0 para una comida sin alimentos 0ms
 ✓ src/modules/calorias/calorias.test.ts > nutrienteCada100gDeComida > divide lo que suma el nutriente por lo que pesa la comida, contando unidades y ml 0ms
 ✓ src/modules/calorias/calorias.test.ts > nutrienteCada100gDeComida > un alimento sin el nutriente suma peso pero no nutriente 0ms
 ✓ src/modules/calorias/calorias.test.ts > nutrienteCada100gDeComida > da 0 para una comida sin alimentos 0ms
 ✓ src/modules/calorias/calorias.test.ts > kcalDiarias (Mifflin-St Jeor) > calcula la edad según si ya cumplió años 0ms
 ✓ src/modules/calorias/calorias.test.ts > kcalDiarias (Mifflin-St Jeor) > gasto en reposo: 10·peso + 6,25·altura − 5·edad + 5 (hombres) o − 161 (mujeres) 0ms
 ✓ src/modules/calorias/calorias.test.ts > kcalDiarias (Mifflin-St Jeor) > multiplica por la actividad y ajusta 500 kcal según el objetivo de peso 0ms
 ✓ src/modules/calorias/calorias.test.ts > compararConKcalDiarias > avisa si el día se aleja más de 5% 1ms
 ✓ src/modules/calorias/calorias.test.ts > porcentaje > redondea al entero 0ms
 ✓ src/modules/calorias/calorias.test.ts > porcentaje > no divide por cero 0ms

 Test Files  3 passed (3)
      Tests  46 passed (46)
   Duration  16.27s (transform 604ms, setup 0ms, import 1.89s, tests 13.82s, environment 0ms)
```

## Frontend

Tests de componente de la pantalla de inicio y tests unitarios de las cuentas de calorías.

```
 RUN  v4.1.12 frontend

 ✓ src/lib/calorias.test.ts > calorías > los alimentos por unidad se pasan a gramos con lo que pesa una unidad 2ms
 ✓ src/lib/calorias.test.ts > calorías > en gramos y ml la cantidad ya es la que se usa 0ms
 ✓ src/lib/calorias.test.ts > calorías > calorías diarias con Mifflin-St Jeor, actividad y ±500 según el objetivo 0ms
 ✓ src/lib/calorias.test.ts > calorías > avisa solo si el día se aleja más de un 5% 1ms
 ✓ src/pages/inicio/InicioPage.test.tsx > InicioPage > muestra la dieta, cuánto lleva con ella y la próxima comida según la hora 145ms
 ✓ src/pages/inicio/InicioPage.test.tsx > InicioPage > marca la próxima comida y, si no quedan más, no muestra ninguna hasta mañana 138ms
 ✓ src/pages/inicio/InicioPage.test.tsx > InicioPage > avisa cuando terminó la duración de la dieta 33ms
 ✓ src/pages/inicio/InicioPage.test.tsx > InicioPage > sin dieta, invita a armar una 28ms

 Test Files  2 passed (2)
      Tests  8 passed (8)
   Duration  2.03s (transform 330ms, setup 379ms, import 604ms, tests 351ms, environment 1.57s)
```

## End-to-end

Pendiente: falta sumar la salida de `pnpm --filter frontend test:e2e`.
