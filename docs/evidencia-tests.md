# Evidencia de los tests automáticos

Corridos el 31/12/2026 sobre `main` (commit `3e4dc21`), con Node 22 y MySQL 8.0. Pasan los 89 del backend y los 8 del frontend.

Para correrlos de nuevo: `pnpm test` (ver [Tests](../README.md#tests) en el README).

## Backend

Tests unitarios de los cálculos de calorías y de las fechas, tests de integración de las rutas contra una base MySQL de prueba, y tests de que la documentación de la API esté completa y al día.

```
 RUN  v4.1.12 backend

 ✓ test/rutas-protegidas.test.ts > rutas protegidas > sin token o con un token falso responde 401 28ms
 ✓ test/rutas-protegidas.test.ts > rutas protegidas > alimentos, sus tipos y los nutrientes se ven sin cuenta, pero cargarlos la pide 26ms
 ✓ test/rutas-protegidas.test.ts > rutas protegidas > el registro público no permite crearse admin y guarda el primer peso 665ms
 ✓ test/rutas-protegidas.test.ts > rutas protegidas > un usuario común no puede cargar tipos de alimento ni alimentos (403) y un admin sí 697ms
 ✓ test/rutas-protegidas.test.ts > caso de uso: usuario arma comida > calcula las calorías de cada alimento y el total, y nadie más puede verla 674ms
 ✓ test/rutas-protegidas.test.ts > caso de uso: usuario arma comida > otro usuario la copia con su código y le queda como propia 347ms
 ✓ test/rutas-protegidas.test.ts > caso de uso: usuario arma comida > no deja poner más de 100 unidades de un alimento por unidad 277ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > arma una dieta, avisa si un día se aleja de las kcalDiarias y la sigue 389ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > crea el pendiente de hoy, lo marca como consumido y lo puede desmarcar 732ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > lo pendiente de días anteriores pasa a omitido y se completan los días que faltan 423ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > pide confirmar antes de editar una comida ya consumida 383ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > al cambiar de dieta se borran los pendientes de hoy de la anterior y los cumplidos se quedan 426ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > la duración de la dieta es opcional, en días enteros, y se puede sacar 336ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > borrar una dieta con cumplidos pide confirmación y se los lleva 363ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > otro usuario copia la dieta con su código, con sus comidas como propias 685ms
 ✓ test/rutas-protegidas.test.ts > casos de uso: dieta y seguimiento > el servidor borra los seguimientos de más de 3 meses 9ms
 ✓ test/rutas-protegidas.test.ts > tipos de alimento: baja y reactivación > dar de baja un tipo usado da de baja sus variedades, y reactivarlo las reactiva 691ms
 ✓ test/rutas-protegidas.test.ts > perfil e historial de peso > cambiar el peso agrega una entrada al historial 335ms
 ✓ test/rutas-protegidas.test.ts > perfil e historial de peso > el admin puede borrar a un usuario que sigue una dieta 279ms
 ✓ test/rutas-protegidas.test.ts > validaciones > rechaza una contraseña sin mayúscula, minúscula y número 3ms
 ✓ test/rutas-protegidas.test.ts > validaciones > no deja cambiar la contraseña por la misma 329ms
 ✓ test/rutas-protegidas.test.ts > validaciones > rechaza un peso menor a 20 kg 3ms
 ✓ test/rutas-protegidas.test.ts > validaciones > rechaza calorías con decimales o que no son un número 314ms
 ✓ test/rutas-protegidas.test.ts > filtro de alimentos por nutriente > muestra los que tienen el nutriente, de los que más tienen cada 100 g a los que menos, con los demás filtros 420ms
 ✓ test/rutas-protegidas.test.ts > filtro de alimentos por nutriente > ordena las comidas por cuánto tienen del nutriente cada 100 g de comida y deja afuera las que no tienen 372ms
 ✓ test/rutas-protegidas.test.ts > admin borra un nutriente que usan alimentos > pide confirmación, muestra los alimentos y con la confirmación lo saca de todos y lo borra 385ms
 ✓ test/rutas-protegidas.test.ts > zona horaria del cliente > la fecha de creación de una dieta usa el día de la zona que manda el front 370ms
 ✓ test/rutas-protegidas.test.ts > usuario nuevo para lo que sigue > se registra y arma una comida 668ms
 ✓ test/rutas-protegidas.test.ts > búsqueda de alimentos y "activo" solo para el admin > si el texto coincide con una variedad sale su tipo, y quien no es admin no ve las dadas de baja ni "activo" 757ms
 ✓ test/rutas-protegidas.test.ts > búsqueda de alimentos y "activo" solo para el admin > sin al menos 2 letras o un tipo no lista nada, y devuelve hasta 50 avisando si hay más 806ms
 ✓ test/rutas-protegidas.test.ts > búsqueda de alimentos y "activo" solo para el admin > el admin cambia un alimento ya usado sin confirmación, y se avisa a quien lo tiene en una comida hasta que la abre 702ms
 ✓ test/rutas-protegidas.test.ts > armado de dieta y dietas de cada usuario para el admin > sin objetivo se llama "Dieta N" y no deja dos comidas a la misma hora el mismo día 379ms
 ✓ test/rutas-protegidas.test.ts > armado de dieta y dietas de cada usuario para el admin > el admin ve las dietas de cada usuario, y un usuario común no 976ms
 ✓ test/rutas-protegidas.test.ts > códigos para compartir que rearman la comida o la dieta > una comida se importa aunque la original se haya borrado, y un alimento borrado queda afuera con aviso 1017ms
 ✓ test/rutas-protegidas.test.ts > códigos para compartir que rearman la comida o la dieta > una dieta se importa con sus comidas, días y horarios, y un código roto o de otra cosa no sirve 679ms
 ✓ test/rutas-protegidas.test.ts > SeguimientoComida guarda su día y horario > si después se cambia el horario en la dieta, el seguimiento cumplido queda como fue 454ms
 ✓ test/rutas-protegidas.test.ts > el resto de las rutas > sesión: quién soy, perfil y cambio de contraseña 1273ms
 ✓ test/rutas-protegidas.test.ts > el resto de las rutas > un admin da de alta, ve y modifica usuarios 655ms
 ✓ test/rutas-protegidas.test.ts > el resto de las rutas > un admin modifica nutrientes, tipos y alimentos, y los reactiva 420ms
 ✓ test/rutas-protegidas.test.ts > el resto de las rutas > reemplaza y borra comidas, lista dietas y deja de seguir una 437ms
 ✓ test/rutas-protegidas.test.ts > documentación > cada respuesta coincide con lo que dice su documentación 0ms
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
 ✓ src/modules/calorias/calorias.test.ts > compararConKcalDiarias > avisa si el día se aleja más de 2% 1ms
 ✓ src/modules/calorias/calorias.test.ts > porcentaje > redondea al entero 0ms
 ✓ src/modules/calorias/calorias.test.ts > porcentaje > no divide por cero 0ms
 ✓ test/documentacion.test.ts > documentación de la API > describe todas las rutas, y ninguna que no exista 2ms
 ✓ test/documentacion.test.ts > documentación de la API > lee bien quién puede usar cada ruta 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de POST /api/auth/registro es válido 2ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de POST /api/auth/login es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PUT /api/auth/contrasena es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PATCH /api/usuarios/perfil es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de POST /api/usuarios es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PUT /api/usuarios/{id} es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PATCH /api/usuarios/{id} es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de POST /api/nutrientes es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PUT /api/nutrientes/{id} es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PATCH /api/nutrientes/{id} es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de POST /api/tipos-alimento es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PUT /api/tipos-alimento/{id} es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PATCH /api/tipos-alimento/{id} es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de POST /api/alimentos es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PUT /api/alimentos/{id} es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PATCH /api/alimentos/{id} es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de POST /api/comidas/copiar es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de POST /api/comidas es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PUT /api/comidas/{id} es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PATCH /api/comidas/{id} es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de POST /api/dietas/copiar es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de POST /api/dietas es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PUT /api/dietas/{id} es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PATCH /api/dietas/{id} es válido 1ms
 ✓ test/documentacion.test.ts > documentación de la API > el ejemplo de PUT /api/seguimiento/{seguimientoId} es válido 0ms
 ✓ test/documentacion.test.ts > documentación de la API > docs/api.md está al día (si no, corré: pnpm --filter backend docs:generate) 35ms
 ✓ test/documentacion.test.ts > documentación de la API > sirve la página y el documento OpenAPI 164ms
 ✓ src/shared/fechas.test.ts > hoyIso > devuelve el día de hoy en la zona pedida 16ms
 ✓ src/shared/fechas.test.ts > esZonaHorariaValida > acepta zonas que existen y rechaza las que no 1ms
 ✓ src/shared/fechas.test.ts > fechaHoraLocal > guarda la hora de reloj tal cual y se puede leer el día y el horario 1ms

 Test Files  4 passed (4)
      Tests  89 passed (89)
   Duration  24.00s (transform 557ms, setup 0ms, import 2.39s, tests 21.05s, environment 0ms)
```

## Frontend

Tests de componente de la pantalla de inicio y tests unitarios de las cuentas de calorías.

```
 RUN  v4.1.12 frontend

 ✓ src/lib/calorias.test.ts > calorías > los alimentos por unidad se pasan a gramos con lo que pesa una unidad 2ms
 ✓ src/lib/calorias.test.ts > calorías > en gramos y ml la cantidad ya es la que se usa 0ms
 ✓ src/lib/calorias.test.ts > calorías > calorías diarias con Mifflin-St Jeor, actividad y ±500 según el objetivo 0ms
 ✓ src/lib/calorias.test.ts > calorías > avisa solo si el día se aleja más de un 2% 0ms
 ✓ src/pages/inicio/InicioPage.test.tsx > InicioPage > muestra la dieta, cuánto lleva con ella y la próxima comida según la hora 109ms
 ✓ src/pages/inicio/InicioPage.test.tsx > InicioPage > marca la próxima comida y, si no quedan más, no muestra ninguna hasta mañana 131ms
 ✓ src/pages/inicio/InicioPage.test.tsx > InicioPage > avisa cuando terminó la duración de la dieta 21ms
 ✓ src/pages/inicio/InicioPage.test.tsx > InicioPage > sin dieta, invita a armar una 29ms

 Test Files  2 passed (2)
      Tests  8 passed (8)
   Duration  1.88s (transform 250ms, setup 459ms, import 430ms, tests 297ms, environment 1.67s)
```

## End-to-end

Pendiente: falta sumar la salida de `pnpm --filter frontend test:e2e`.
