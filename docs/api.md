# API de Bizz Fitness

Todas las respuestas son JSON. Si sale bien vienen como `{ "datos": ... }`; si sale mal, como `{ "mensaje": "...", "detalles": ... }`.

Rutas con 🔒 piden el encabezado `Authorization: Bearer <token>`. Con 🛡️ además piden rol admin. Con 🌐 se pueden usar sin cuenta; si llega un token válido, se tiene en cuenta (por ejemplo, para que un admin vea los alimentos dados de baja).

El front manda en todos los pedidos el encabezado `X-Zona-Horaria` con la zona del navegador (por ejemplo `America/Argentina/Buenos_Aires`). El backend lo usa para saber qué día es "hoy" para el usuario: calorías del perfil, seguimiento sin fecha y fecha de creación de una dieta. Si no llega o no existe, usa la hora de Argentina.

## Errores

| Código | Cuándo |
|:-|:-|
| 400 | Datos inválidos (los detalles dicen qué campo). |
| 401 | Falta el token o venció. |
| 403 | El rol no tiene permiso. |
| 404 | No existe, o no es tuyo. |
| 409 | Repetido (por ejemplo, un email ya registrado) o en uso. |

## Auth

Las contraseñas necesitan al menos 8 caracteres, una mayúscula, una minúscula y un número. El peso de un usuario va de 20 a 500 kg.

| Método | Ruta | Qué hace |
|:-|:-|:-|
| POST | `/api/auth/registro` | Caso de uso "Usuario se registra". Cuerpo: datos personales, `email`, `contraseña`. Devuelve `token` y `usuario`. |
| POST | `/api/auth/login` | Cuerpo: `email`, `contraseña`. Devuelve `token` y `usuario`. |
| GET | `/api/auth/yo` 🔒 | El usuario del token. |
| PUT | `/api/auth/contrasena` 🔒 | Cuerpo: `contraseñaActual`, `contraseñaNueva` (distinta de la actual). |

## Usuarios

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/usuarios/perfil` 🔒 | Tus datos, con `/caloriasDiarias`. |
| PATCH | `/api/usuarios/perfil` 🔒 | Cambia tus datos personales. |
| GET | `/api/usuarios?rol=` 🛡️ | Listado, opcionalmente por rol. |
| GET | `/api/usuarios/:id` 🛡️ | Un usuario. |
| POST | `/api/usuarios` 🛡️ | Caso de uso "Administrador se registra": alta con `rol`. |
| PUT, PATCH | `/api/usuarios/:id` 🛡️ | Modificar. |
| DELETE | `/api/usuarios/:id` 🛡️ | Borrar (también sus comidas y dietas). |

## Nutrientes

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/nutrientes?tipo=macro\|micro` 🌐 | Listado (lo usa el buscador de alimentos para filtrar). |
| GET | `/api/nutrientes/:id` 🌐 | Uno. |
| POST, PUT, PATCH, DELETE | `/api/nutrientes[/:id]` 🛡️ | CRUD. Cuerpo: `nombre`, `unidadMedida`, `tipo`. Si algún alimento lo usa, el DELETE responde 409, salvo con `?sacarDeAlimentos=true`: lo saca de todos y lo borra. |
| GET | `/api/nutrientes/:id/alimentos` 🛡️ | Alimentos que lo tienen cargado. |

## Alimentos

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/alimentos` 🌐 | Listado. Filtros: `nombre`, `marca`, `vegano`, `vegetariano`, `nutriente` (id) e `incluirInactivos` (solo admin). |
| GET | `/api/alimentos/:id` 🌐 | Detalle con sus nutrientes. |
| POST | `/api/alimentos` 🛡️ | Caso de uso "Administrador añade alimentos". Cuerpo: `nombre`, `marca`, `unidadMedida` (`g`, `ml` o `unidad`), `kcalCada100g`, `esVegetariano`, `esVegano`, `nutrientes: [{ nutrienteId, cantidadCada100g }]` (puede ir vacío). |
| PUT, PATCH | `/api/alimentos/:id` 🛡️ | Modificar. |
| DELETE | `/api/alimentos/:id` 🛡️ | Caso de uso "Administrador elimina alimento": si ninguna comida lo usa se borra (204); si alguna lo usa queda con `activo: false` (200). |
| POST | `/api/alimentos/:id/reactivar` 🛡️ | Vuelve a `activo: true`. |

`kcalCada100g` y `cantidadCada100g` son cada 100 g, cada 100 ml o por unidad, según `unidadMedida`. `kcalCada100g` es un entero entre 0 y 10000.

## Comidas (solo las tuyas)

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/comidas` 🔒 | Listado. Filtros: `nombre`, `vegana`, `vegetariana`, `nutriente` (id). |
| GET | `/api/comidas/:id` 🔒 | Detalle: cada alimento con su `cantidadUnidad` y sus `/calorias`, el total y los nutrientes. |
| POST | `/api/comidas` 🔒 | Caso de uso "Usuario arma receta". Cuerpo: `nombre`, `descripcion`, `alimentos: [{ alimentoId, cantidadUnidad }]`. Un alimento por unidad puede ir hasta 100 unidades. |
| PUT, PATCH | `/api/comidas/:id` 🔒 | Modificar. |
| DELETE | `/api/comidas/:id` 🔒 | Borrar. |

`tieneAlimentosDadosDeBaja: true` indica que hay que reemplazar un alimento.

## Dietas (solo las tuyas)

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/dietas` 🔒 | Listado. |
| GET | `/api/dietas/seleccionada?dia=` 🔒 | Caso de uso "Usuario consulta dieta semanal": la dieta que seguís, por día. |
| GET | `/api/dietas/:id?dia=` 🔒 | Una dieta con su semana. |
| POST | `/api/dietas` 🔒 | Caso de uso "Usuario arma dieta". Cuerpo: `pesoObjetivo`, `objetivoDieta`, `comidas: [{ comidaId, diaSemana, horario }]`. `diaSemana: "todos"` la pone los 7 días. |
| POST | `/api/dietas/:id/seleccionar` 🔒 | Elegir la dieta que seguís (las demás se desmarcan). |
| PUT, PATCH | `/api/dietas/:id` 🔒 | Modificar. En `comidas`, las que vienen con `id` (ya existían) se actualizan, las nuevas se crean y las que faltan se borran. |
| DELETE | `/api/dietas/:id` 🔒 | Borrar. |

## Seguimiento

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/seguimiento?fecha=AAAA-MM-DD` 🔒 | Caso de uso "Usuario realiza seguimiento": las comidas del día en la dieta seleccionada (cada una con `diaSemana` y `horario`), `caloriasConsumidas`, `caloriasDiarias`, `porcentajeDeComidas` y `porcentajeDeCalorias`. |
| PUT | `/api/seguimiento/:comidaDietaId` 🔒 | Cuerpo: `consumida` (true o false). |

Pendiente: cuándo y cómo vuelven las comidas a "no consumidas" al empezar la semana.

## Inicio

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/inicio` 🔒 | Todo lo que muestra la pantalla de inicio en un pedido. `tieneDieta`: si eligió una dieta para seguir. `dieta`: `objetivoDieta`, `fechaCreacion`, `diasConLaDieta`, `semanasConLaDieta` (semanas completas desde que se creó), `comidasMarcadasEnLaSemana` y `comidasDeLaSemana`. `hoy`: lo mismo que `/api/seguimiento` para hoy. `proximaComida`: la primera de hoy sin consumir cuyo horario no pasó; si hoy no queda ninguna, la primera de los días siguientes (con `fecha` y `esHoy`). `null` si no hay dieta. |

Los días y la hora de "ahora" salen de la zona del encabezado `X-Zona-Horaria`. Como el modelo no guarda desde cuándo seguís una dieta, las semanas se cuentan desde su fecha de creación.
