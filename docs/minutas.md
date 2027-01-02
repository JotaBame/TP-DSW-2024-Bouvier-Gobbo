# Minutas de avance

Una por día de trabajo. Las horas son de Argentina.

## 22/12/2026
Seguí con el backend anterior:
* 17:19: cambios en la configuración del ORM, los paquetes y el TypeScript del proyecto.
* 17:40: saqué las migraciones para usar la sincronización del schema.
* 17:46: lo deshice y volví a las migraciones, porque me parecieron una forma más eficiente y más segura de editar los atributos de una entidad.

## 23/12/2026
Construí el backend y el frontend en base a la propuesta y los modelos que armé. La IA hizo la programación, y yo me encargué de hacer QA a su código y al prototipo de frontend.

* Arreglé el ORM y las migraciones del backend anterior.
* Mergeé la primera versión del back y del front (PR #1).
* En el QA pedí estas correcciones, que quedaron en main:
  * Calorías enteras, y hasta 100 unidades de un alimento por unidad en una comida.
  * Contraseña con mayúscula, minúscula y número, distinta de la actual.
  * Peso mínimo de 20 kg y fecha de nacimiento en pantalla como DD/MM/AAAA.
  * Mensajes de error sin palabras técnicas.
  * Un usuario demo por dieta (Volumen y Definición), cargados con el Seeder.
  * Al borrar un nutriente en uso, sacarlo de todos los alimentos con confirmación.
  * "Hoy" según la zona horaria del navegador.
* A la noche definí cómo tenía que ser el inicio: resumen de la dieta, calorías del día, próxima comida y accesos directos.
* Empecé a rehacer los modelos.

En el QA descubrí ambigüedades y que los modelos representaban pobremente la funcionalidad del sistema:
* La marca era un texto suelto del alimento. Hacía falta separar el tipo de alimento de sus variedades (TipoAlimento y Alimento).
* "Consumida" era un sí o no en ComidaDieta, sin fecha, así que no se podía llevar un registro por día (SeguimientoDiario).
* El usuario tenía un solo peso y no quedaba historial (historialPeso).
* El rol era admin o usuario, y una misma cuenta tiene que poder ser las dos cosas (esAdmin).

## 25/12/2026
Subí los modelos rehechos, que había empezado el 23/12, con todas las clases y atributos que faltaban. Me llevó más de un día.

Con los modelos actualizados está mejor representada la lógica de negocio, y hay mayor flexibilidad a la hora de implementar funcionalidades. Hubiese sido bastante más complicado implementar el seguimiento con el modelo viejo.

* Subí el modelo de dominio y las reglas de negocio nuevas (13:36 y 13:39), y el DER (21:01).
* Resolví las ambigüedades antes del segundo pase:
  * comida_dieta usa diaSemana y horario (en el DER había un error).
  * Un usuario puede no seguir ninguna dieta.
  * Para los alimentos por unidad, la porción de referencia es lo que pesa en promedio una unidad.
  * Si un cambio altera días pasados, se avisa y se pide confirmar antes de guardar.
* Mergeé el segundo pase del backend, con el modelo nuevo (PR #4).
* Actualicé el modelo y el DER con la duración de la dieta en días (22:59).
* Elegí ARGENFOODS como fuente de los alimentos, después de revisar su licencia.

## 26/12/2026
* Mergeé la documentación para levantar la app (PR #5) y la carga de alimentos de ARGENFOODS (PR #6).
* Mergeé el segundo pase del frontend, con el modelo nuevo (PR #7).

Ese día probé la app poco y nada.

## 27/12/2026
Me di cuenta de la importancia de la documentación y elegí llevarla al día.

* Corregí la proposal: links al modelo y al DER, y reglas y alcance al día (PR #8).
* Empecé a llevar las minutas.
* La migración nueva falló en mi compu, porque la base tenía datos del modelo viejo. Hay que borrar la base y volver a correr las migraciones y el seeder.
* Anoté como pendiente que no sea tan fácil borrar la base de datos.
* Pedí que el filtro por nutriente ordene los alimentos y las comidas del que más tiene al que menos, y que se reemplacen por valores reales cuatro datos imposibles de hierro y zinc de la tabla de ARGENFOODS (PR #9).

## 28/12/2026
* Mergeé el PR #9.
* Pedí que la documentación de la API se genere desde el código, con una página para probar cada ruta, y aprobé el plan (PR #11, abierto).
* Decidí sumar Open Food Facts a la base de alimentos. Bajé los productos de Argentina en 9 archivos y saqué los que tenían el título en árabe: quedaron 12.785 distintos, y 3.656 traen la información nutricional del envase.
* Agregué una regla de negocio: a un producto le puede faltar información nutricional, o puede estar incompleta o desactualizada.
* Definí que los productos en ml tengan sus propios tipos, y que los que no tienen una categoría clara queden afuera o en una categoría genérica.
* Plan: terminar la documentación y después arrancar con la siguiente iteración del sistema.

## 29/12/2026
Revisé la primera iteración del frontend generado por la IA. Descubrí un problema con el armado de dietas que requirió llevar el modelo a su tercera iteración, y pude empezar a cerrar el diseño de la página.

* Definí cómo se arma una dieta: primero se agregan las comidas, y después se elige, día por día, en qué horario va cada una.
* Subí el modelo de dominio actualizado (19:43).
* Agregué una regla de negocio: un alimento dado de baja se mantiene en las comidas ya armadas, aun cuando se copian, pero deja de aparecer en las listas y no puede agregarse a otras. Se notifica al usuario y se le sugiere cambiarlo.
* La carga de Open Food Facts quedó en el PR #12, con 3.471 productos. Dejé pendientes los que no traen kcal.

## 30/12/2026
* Revisé código del backend y pedí tres cambios: avisar a los usuarios cuando se modifica un alimento de sus comidas, en lugar de pedirle confirmación al admin; que solo el admin vea si un alimento está activo; y bajar el margen del aviso de calorías del 5 % al 2 %.
* Definí que las comidas que no se usan en ningún día se quitan solo de la dieta y siguen en Mis comidas, y que de cada alimento de una comida se guarda un solo dato, el total, por simplicidad.
* Corregí el modelo de dominio: cada comida de la dieta puede tener muchos seguimientos (0..N).
* Decidí sumar los productos que no traían kcal, con valores investigados y marcados como estimados o posiblemente imprecisos.
* Mergeé los PR #13 (backend) y #14 (front) con los cambios que pedí el 29/12.

## 31/12/2026
* Mergeé los PR que quedaban abiertos: #8, #10, #11 y #12.
* Revisé el armado de comidas, el buscador de alimentos y los avisos de la dieta, y pedí correcciones. Entre ellas, buscar por partes de palabra, sacar el filtro por nutriente y que los avisos digan cuánto falta o sobra.
* Dejé fuera de alcance que un usuario reporte datos de alimentos imprecisos, porque Open Food Facts ya permite actualizarlos.

## 01/01/2027
Se revisó el frontend y dejé una tanda de correcciones, relacionadas principalmente con el armado de dietas.

## 02/01/2027
Se desarrolló la tercera iteración del frontend.
