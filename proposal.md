# Propuesta TP DSW

## Grupo
### Integrantes
* 50970 - Bouvier, Juan

### Repositorios
* [fullstack app](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo)

### Pull requests
* [#1 Bizz Fitness con el modelo de dominio nuevo: backend, frontend y docs](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/1)
* [#4 Backend con el modelo de dominio y el DER nuevos](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/4)
* [#5 Docs: volver a levantarla y clases del modelo en proposal](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/5)
* [#6 Alimentos de ARGENFOODS en el seeder](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/6)
* [#7 Front con el modelo nuevo](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/7)
* [#8 proposal: links al MD y al DER, variedades y lista de PRs](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/8)
* [#9 Filtro por nutriente ordenado y 4 valores de ARGENFOODS corregidos](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/9)
* [#10 docs: minutas, índice y evidencia de los tests](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/10)
* [#11 Documentación de la API generada desde el código](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/11)
* [#12 Carga los productos envasados de Open Food Facts](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/12)
* [#13 Backend del feedback del 29/12: códigos que rearman comidas y dietas, búsqueda acotada, avisos y SeguimientoComida](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/13)
* [#14 Front del feedback del 29/12, con el backend del PR #13](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/14)
* [#15 Kcal estimadas para más productos de Open Food Facts](https://github.com/JotaBame/TP-DSW-2024-Bouvier-Gobbo/pull/15)

### Tecnologías
* Backend: Node.js, Express, TypeScript, MikroORM (con migraciones) y MySQL.
* Frontend: React con Vite y TypeScript, en lugar de Angular, sujeto a aprobación del profesor. Lo elijo por aprendizaje y porque es el framework de front con más búsquedas laborales; asumo la responsabilidad de cumplir los requisitos del TP con esta tecnología.

## Tema
### Descripción
La función principal es realizar un seguimiento de dietas, asignar comidas para las distintas horas del día y establecer los objetivos de peso.

Bizz Fitness ayuda a seguir una dieta. Un administrador carga los alimentos con sus calorías y nutrientes cada 100 g, cada 100 ml o por unidad, y los clasifica como veganos o vegetarianos. Cada usuario arma sus comidas con esos alimentos y ve sus calorías. Con sus comidas arma dietas semanales que se repiten, elige cuál sigue, y la app le avisa con una notificación del navegador a la hora de cada comida. El usuario la marca como consumida y ve cuántas calorías lleva en el día y qué parte de las comidas del día representa.

### Modelo
* Modelo de dominio: [docs/MD.drawio.svg](docs/MD.drawio.svg)
* DER: [docs/DER.drawio.svg](docs/DER.drawio.svg)

Clases del modelo de dominio (con los nombres del DER):
* **Usuario:** nombres, apellido, email, sexo (masculino | femenino), nivelActividad (bajo | medio | alto), contraseña, esAdmin, altura, fechaNacimiento, fechaRegistro. Arma sus Comidas, crea sus Dietas y sigue una Dieta o ninguna (dieta_actual).
* **historialPesoUsuario:** peso, fecha. Un Usuario tiene uno o más.
* **Nutriente:** nombre, unidadMedida, tipo (Macro | Micro).
* **TipoAlimento:** nombre, unidadMedida, porcionReferencia, esVegetariano, esVegano, activo. Tiene sus variedades (Alimento).
* **Alimento** (variedad de un TipoAlimento): variedad, kcalPor100g, activo, /kcalPorPorcion. La imagen queda pendiente.
* **nutriente_alimento** (entre Alimento y Nutriente): cantidadPor100g, /cantidadPorPorcion.
* **Comida:** nombre, descripcion. La arma un Usuario.
* **alimento_comida** (entre Comida y Alimento): cantidadAlimento.
* **Dieta:** fechaCreacion, pesoObjetivo, objetivoDieta, /kcalDiarias, duracionEnDias (opcional). La crea un Usuario.
* **comida_dieta** (entre Dieta y Comida): diaSemana, horario.
* **SeguimientoComida** (de una comida_dieta, que puede tener ninguno o muchos): diaSemana, horario, fechaHora, estado (pendiente | cumplido | omitido).

Atributos derivados:
* /kcalPorPorcion de Alimento y /cantidadPorPorcion de nutriente_alimento: lo que corresponde a una porcionReferencia de su TipoAlimento.
* /kcalDiarias de Dieta: ecuación de Mifflin-St Jeor con los datos del Usuario y su último peso, por su nivel de actividad, con 500 kcal menos o más según el pesoObjetivo (ver el README).

Fuera de alcance:
* Funcionalidades de red social (publicar dietas y comidas para otros usuarios, buscar las de otros, likes, comentarios y guardar recetas de otros).
* La posibilidad de que un usuario reporte datos de alimentos imprecisos, porque Open Food Facts ya tiene la funcionalidad de actualizar estos datos.

Reglas de Negocio:
* Cada tipo de alimento tiene su unidad de medida y una porción de referencia realista, que es el tamaño default de la porción. Los que se comen por unidad, como el huevo, se cargan por cantidad de unidades.
* Cada comida mostrara su total de nutrientes y calorias; y tambien mostrara cuanto aporta cada alimento que la compone.
* Cada alimento posee variedades como pueden ser Bananas bolivianas y ecuatorianas o marcas de Aceite de Oliva.
* El usuario recibe notificaciones de la pagina cuando es hora de un alimento.
* El usuario puede buscar comidas filtrando por vegetariano y vegano, por micronutrientes, y por macronutrientes.
* Cada alimento puede mostrar su valor nutricional por separado
* Es posible que a un producto le falte información nutricional, o que la misma se encuentre incompleta o desactualizada.
* El usuario puede copiar una comida o dieta mediante su codigo. El código no se guarda: lleva adentro la comida o la dieta y permite rearmarla aunque la original se haya borrado.
* Dieta calcula las kcalDiarias en base a los datos del usuario;
* En caso que las ComidaDieta no alcanzen o superen el total por un margen mayor al 2%, se advertira al usuario.
* Un alimento dado de baja se mantiene en las Comidas ya armadas, aun cuando se copian; pero deja de aparecer en las listas y no puede agregarse a otras Comidas. El usuario recibe notificaciones del alimento dado de baja y se le sugiere cambiarlo.
* Si un administrador modifica un alimento, se notifica a los usuarios que lo tienen en alguna de sus Comidas para que revisen su valor nutricional.
* Solo los administradores pueden ver si un alimento está activo y la ficha de un alimento dado de baja.
* Al guardar una dieta, las Comidas que no se usan en ningún día de la semana se quitan de la dieta, pero se mantienen entre las comidas del usuario.
* Un usuario puede usar cualquier Codigo de comida o dieta. 
* La Comida calcula su valor nutricional total cuando necesite mostrarlo
* Los SeguimientoComida se eliminan después de 3 meses.
* El usuario solo puede hacer seguimiento de una dieta.
* Los administradores tienen acceso a la misma funcionalidad que los usuarios comunes.
* kiloCalorías no se consideran nutrientes.
* La home page calcula la cantidad de calorias consumidas en el dia en base a comidaDieta
* Un Alimento se considera diferente de una variedad Vegana o Vegetariana del mismo.
* Fuera de alcance: funcionalidad como red social
  * El usuario puede publicar sus dietas y comidas y buscar las de otros usuarios.
  * Usuarios puedan dar Like y Comentar sobre recetas. 
  * Usuarios pueden guardar recetas de otros usuarios.

## Alcance Funcional

### Casos de uso
|CUU|Nombre|Detalle|
|:-|:-|:-|
|1|Usuario arma receta|Arma una comida con alimentos y cantidades; el sistema calcula las calorías de cada alimento y el total.|
|2|Administrador añade alimentos|Carga un tipo de alimento con su unidad de medida, su porción de referencia y si es vegano o vegetariano, y sus variedades (alimentos) con sus calorías y nutrientes (pueden quedar incompletos).|
|3|Usuario arma dieta|Reparte sus comidas en los días de la semana con un horario. Puede poner una comida todos los días y después editar cada día.|
|4|Usuario consulta dieta semanal|Ve la dieta que sigue organizada por día, con las calorías de cada día.|
|5|Usuario se registra|Crea su cuenta con sus datos personales.|
|6|Administrador se registra|Un administrador da de alta a otro administrador.|
|7|Usuario realiza seguimiento|A la hora de cada comida recibe una notificación del navegador, la marca como consumida y ve las calorías consumidas en el día y el porcentaje de las comidas del día que representa.|
|8|Administrador elimina alimento|Si ninguna comida lo usa, se borra. Si alguna lo usa, queda dado de baja (activo = falso) y a los dueños de esas comidas se les avisa que lo reemplacen.|

### Alcance Mínimo

Regularidad:
|Req|Detalle|
|:-|:-|
|CRUD simple|1. CRUD Nutriente|
|CRUD dependiente|1. CRUD Alimento {depende de} CRUD TipoAlimento|
|Listado<br>+<br>detalle|1. Listado de alimentos filtrado por nombre, vegano, vegetariano y nutriente, muestra nombre del tipo, variedad y calorías => detalle muestra los datos del alimento y sus nutrientes|
|CUU/Epic|1. Usuario arma receta|

Adicionales para Aprobación
|Req|Detalle|
|:-|:-|
|CRUD|1. CRUD Usuario<br>2. CRUD Nutriente<br>3. CRUD TipoAlimento<br>4. CRUD Alimento<br>5. CRUD Comida<br>6. CRUD Dieta|
|CUU/Epic|1. Usuario arma dieta<br>2. Usuario realiza seguimiento|

Niveles de acceso: el administrador gestiona alimentos, nutrientes y usuarios; el usuario gestiona sus comidas y sus dietas.

### Alcance Adicional Voluntario

|Req|Detalle|
|:-|:-|
|Listados|1. Listado de comidas filtrado por vegana, vegetariana y nutriente|
|CUU/Epic|1. Usuario consulta dieta semanal<br>2. Administrador elimina alimento|
