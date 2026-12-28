# API de Bizz Fitness

Todas las respuestas son JSON. Si sale bien vienen como `{ "datos": ... }`; si sale mal, como `{ "mensaje": "...", "detalles": ... }`.

Rutas con 🔒 piden el encabezado `Authorization: Bearer <token>`. Con 🛡️ además piden que el usuario sea admin (`esAdmin`). Los GET de nutrientes, tipos de alimento y alimentos se pueden usar sin cuenta; si llega un token, se tiene en cuenta (por ejemplo, para que un admin vea los dados de baja).

El front manda en todos los pedidos el encabezado `X-Zona-Horaria` con la zona del navegador (por ejemplo `America/Argentina/Buenos_Aires`). El backend lo usa para saber qué día es "hoy" para el usuario: seguimiento del día, edad para las kcalDiarias, fecha del historial de peso y fecha de creación de una dieta. Si no llega o no existe, usa la hora de Argentina.

## Errores

| Código | Cuándo |
|:-|:-|
| 400 | Datos inválidos (los detalles dicen qué campo). |
| 401 | Falta el token o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe, o no es tuyo. |
| 409 | Repetido (por ejemplo, un email ya registrado), en uso, o hace falta confirmar. |

### Confirmar cambios que alteran días pasados

Las calorías y los nutrientes de cada día se calculan con las comidas y los alimentos como están ahora. Si un cambio altera días que ya se marcaron como consumidos, la API responde 409 con `detalles: { "requiereConfirmacion": true }` y un `mensaje` para mostrarle al usuario. Si acepta, el front repite el mismo pedido con `?confirmar=true`.

Pasa en: editar los alimentos de una comida, sacar o cambiar una comida de una dieta, borrar una dieta, y (admin) cambiar las calorías o nutrientes de un alimento o la unidad o porción de un tipo de alimento.

## Auth

Las contraseñas necesitan al menos 8 caracteres, una mayúscula, una minúscula y un número. El peso de un usuario va de 20 a 500 kg.

| Método | Ruta | Qué hace |
|:-|:-|:-|
| POST | `/api/auth/registro` | Caso de uso "Usuario se registra". Cuerpo: datos personales (con `peso`, que queda en el historial), `email`, `contraseña`. Devuelve `token` y `usuario`. Nunca crea admins. |
| POST | `/api/auth/login` | Cuerpo: `email`, `contraseña`. Devuelve `token` y `usuario`. |
| GET | `/api/auth/yo` 🔒 | El usuario del token. |
| PUT | `/api/auth/contrasena` 🔒 | Cuerpo: `contraseñaActual`, `contraseñaNueva` (distinta de la actual). |

## Usuarios

`peso` en las respuestas es el último del historial. Mandar `peso` en un alta o un cambio agrega una entrada a `historialPesoUsuario` con la fecha de hoy.

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/usuarios/perfil` 🔒 | Tus datos. |
| PATCH | `/api/usuarios/perfil` 🔒 | Cambia tus datos personales (no `esAdmin`). |
| GET | `/api/usuarios/perfil/historial-peso` 🔒 | Tus pesos con su fecha, del más nuevo al más viejo. |
| GET | `/api/usuarios?esAdmin=true\|false` 🛡️ | Listado, opcionalmente solo admins o solo no admins. |
| GET | `/api/usuarios/:id` 🛡️ | Un usuario. |
| POST | `/api/usuarios` 🛡️ | Caso de uso "Administrador se registra": alta con `esAdmin`. |
| PUT, PATCH | `/api/usuarios/:id` 🛡️ | Modificar. Nadie puede quitarse el permiso de admin a sí mismo. |
| DELETE | `/api/usuarios/:id` 🛡️ | Borrar (también sus comidas, dietas, seguimientos e historial de peso). |

## Nutrientes

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/nutrientes?tipo=macro\|micro` | Listado. Sin cuenta. |
| GET | `/api/nutrientes/:id` | Uno. Sin cuenta. |
| POST, PUT, PATCH, DELETE | `/api/nutrientes[/:id]` 🛡️ | CRUD. Cuerpo: `nombre`, `unidadMedida`, `tipo`. Si algún alimento lo usa, el DELETE responde 409, salvo con `?sacarDeAlimentos=true`: lo saca de todos y lo borra. |
| GET | `/api/nutrientes/:id/alimentos` 🛡️ | Alimentos que lo tienen cargado (`nombre` del tipo y `variedad`). |

## Tipos de alimento

Un tipo de alimento es el alimento en general (por ejemplo, "Banana"). Sus variedades o marcas son los alimentos.

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/tipos-alimento` | Listado, sin cuenta. Filtros: `nombre`, `vegano`, `vegetariano`, `incluirInactivos` (solo admin). |
| GET | `/api/tipos-alimento/:id` | Uno, con sus variedades. Sin cuenta. |
| POST | `/api/tipos-alimento` 🛡️ | Cuerpo: `nombre`, `unidadMedida` (`g`, `ml` o `unidad`), `porcionReferencia` (opcional, 100 si no viene), `esVegetariano`, `esVegano`. |
| PUT, PATCH | `/api/tipos-alimento/:id` 🛡️ | Modificar. Cambiar `unidadMedida` o `porcionReferencia` puede pedir confirmación. |
| DELETE | `/api/tipos-alimento/:id` 🛡️ | Si ninguna comida usa sus variedades, se borra con ellas (204). Si alguna las usa, se da de baja con todas sus variedades (200). |
| POST | `/api/tipos-alimento/:id/reactivar` 🛡️ | Lo reactiva con todas sus variedades. |

`porcionReferencia` va en g o ml. En los tipos que se miden por unidad (`unidad`) es lo que pesa en promedio una unidad, por ejemplo 50 g para un huevo.

## Alimentos

Cada alimento es una variedad de un tipo de alimento. Está activo solo si él y su tipo lo están.

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/alimentos` | Listado, sin cuenta. Filtros: `nombre` (busca en el tipo y en la variedad), `tipoAlimento` (id), `vegano`, `vegetariano`, `nutriente` (id) e `incluirInactivos` (solo admin). Con `nutriente`, salen solo los que lo tienen, ordenados de los que más tienen cada 100 g a los que menos. |
| GET | `/api/alimentos/:id` | Sin cuenta. Detalle con su valor nutricional: cada nutriente con `cantidadPor100g` y `cantidadPorPorcion`. |
| POST | `/api/alimentos` 🛡️ | Caso de uso "Administrador añade alimentos". Cuerpo: `tipoAlimentoId`, `variedad`, `kcalPor100g` (entero, de 0 a 10000), `nutrientes: [{ nutrienteId, cantidadPor100g }]` (puede ir vacío). |
| PUT, PATCH | `/api/alimentos/:id` 🛡️ | Modificar. Cambiar calorías o nutrientes puede pedir confirmación. |
| DELETE | `/api/alimentos/:id` 🛡️ | Caso de uso "Administrador elimina alimento": si ninguna comida lo usa se borra (204); si alguna lo usa queda con `activo: false` (200) y se le sugiere a quien lo usa que lo cambie. |
| POST | `/api/alimentos/:id/reactivar` 🛡️ | Vuelve a `activo: true`. Su tipo tiene que estar activo. |

`kcalPor100g` y `cantidadPor100g` son cada 100 g (o 100 ml). `kcalPorPorcion` es lo mismo para una porción de referencia.

## Comidas (solo las tuyas)

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/comidas` 🔒 | Listado. Filtros: `nombre`, `vegana`, `vegetariana`, `nutriente` (id). Con `nutriente`, salen solo las que lo tienen, ordenadas de las que más tienen cada 100 g de comida a las que menos (los alimentos por unidad pasan a gramos con su porción de referencia y 1 ml cuenta como 1 g). |
| GET | `/api/comidas/:id` 🔒 | Detalle: el total de calorías y de cada nutriente, y cuánto aporta cada alimento. |
| POST | `/api/comidas` 🔒 | Caso de uso "Usuario arma receta". Cuerpo: `nombre`, `descripcion`, `alimentos: [{ alimentoId, cantidadAlimento }]`. `cantidadAlimento` va en la unidad del tipo: g, ml o unidades (hasta 100 unidades). Le genera su `codigoCompartir`. |
| PUT, PATCH | `/api/comidas/:id` 🔒 | Modificar. Cambiar sus alimentos puede pedir confirmación. |
| DELETE | `/api/comidas/:id` 🔒 | Borrar (no se puede si está en alguna dieta). |
| POST | `/api/comidas/copiar` 🔒 | Cuerpo: `codigo` (8 letras y números). Copia cualquier comida como tuya, con un código nuevo. |

`tieneAlimentosDadosDeBaja: true` indica que hay que sugerirle al usuario cambiar un alimento.

## Dietas (solo las tuyas)

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/dietas` 🔒 | Listado. `seguida` dice cuál seguís. |
| GET | `/api/dietas/seguida?dia=` 🔒 | Caso de uso "Usuario consulta dieta semanal": la dieta que seguís, por día, o `null`. |
| GET | `/api/dietas/:id?dia=` 🔒 | Una dieta con su semana. |
| POST | `/api/dietas` 🔒 | Caso de uso "Usuario arma dieta". Cuerpo: `pesoObjetivo`, `objetivoDieta`, `duracionEnDias` (opcional: cuántos días piensa seguirla, de 1 a 3650; `null` o sin mandar, no tiene fin), `comidas: [{ comidaId, diaSemana, horario }]`. `diaSemana: "todos"` la pone los 7 días. Le genera su `codigoCompartir`. |
| POST | `/api/dietas/:id/seguir` 🔒 | Seguir esa dieta. Se borran los pendientes de hoy de la que seguías (los cumplidos se quedan) y se crean los de la nueva. |
| POST | `/api/dietas/dejar-de-seguir` 🔒 | No seguir ninguna. |
| PUT, PATCH | `/api/dietas/:id` 🔒 | Modificar. En `comidas`, las que vienen con `id` (ya existían) se actualizan, las nuevas se crean y las que faltan se borran. Sacar o cambiar una comida ya consumida pide confirmación. |
| DELETE | `/api/dietas/:id` 🔒 | Borrar, con sus seguimientos. Si tiene comidas consumidas, pide confirmación. |
| POST | `/api/dietas/copiar` 🔒 | Cuerpo: `codigo`. Copia cualquier dieta como tuya, con sus comidas (como comidas tuyas) y su duración. La copia empieza hoy. |

Cada dieta trae `kcalDiarias` (ver "Calorías diarias" en el README) y, en su semana, las calorías de cada día con `diferencia`, `porcentajeDiferencia` y `fueraDeMargen`. `avisos` lista en palabras los días que se alejan más de un 5%. Avisar no impide guardarla.

## Seguimiento

| Método | Ruta | Qué hace |
|:-|:-|:-|
| GET | `/api/seguimiento?fecha=AAAA-MM-DD` 🔒 | Caso de uso "Usuario realiza seguimiento". Sin `fecha`, hoy. Antes deja al día los seguimientos (pendientes de hoy, omitidos de días anteriores). Devuelve cada comida del día con su `seguimientoId`, `horario` y `estado` (`pendiente`, `cumplido` u `omitido`), `caloriasConsumidas`, `caloriasDelDia`, `nutrientesConsumidos`, `kcalDiarias` de la dieta que seguís y los porcentajes. |
| PUT | `/api/seguimiento/:seguimientoId` 🔒 | Cuerpo: `consumida` (true marca cumplido, false vuelve a pendiente). Solo para las comidas de hoy. |

Lo pendiente pasa solo a omitido al día siguiente. Los seguimientos se borran a los 3 meses.
