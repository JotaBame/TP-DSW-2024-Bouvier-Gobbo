<!-- Generado con "pnpm --filter backend docs:generate". No lo edites a mano: los textos están en backend/src. -->

# API de Bizz Fitness

Para probar las rutas, levantá el backend y abrí http://localhost:3000/api/docs. El documento OpenAPI está en http://localhost:3000/api/openapi.json.

Todas las respuestas son JSON. Si sale bien vienen como `{ "datos": ... }`; si sale mal, como `{ "mensaje": "...", "detalles": ... }`.

**Iniciar sesión.** `POST /api/auth/login` (o `/registro`) devuelve un `token`. Las rutas que piden cuenta lo esperan en el encabezado `Authorization: Bearer <token>`. En la página de prueba se pega una sola vez, en el botón **Authorize**.

**Zona horaria.** El front manda en todos los pedidos el encabezado `X-Zona-Horaria` con la zona del navegador (por ejemplo `America/Argentina/Buenos_Aires`). El backend lo usa para saber qué día es "hoy" para el usuario. Si no llega o no existe, usa la hora de Argentina.

**Confirmar cambios que alteran días pasados.** Las calorías y los nutrientes de cada día se calculan con las comidas y los alimentos como están ahora. Si un cambio altera días que ya se marcaron como consumidos, la API responde 409 con `detalles: { "requiereConfirmacion": true }` y un `mensaje` para mostrarle al usuario. Si acepta, el front repite el mismo pedido con `?confirmar=true`.

Las rutas con 🔒 piden iniciar sesión, y las que tienen 🛡️ además piden ser admin.

Grupos: [Auth](#auth), [Usuarios](#usuarios), [Nutrientes](#nutrientes), [Tipos de alimento](#tipos-de-alimento), [Alimentos](#alimentos), [Comidas](#comidas), [Dietas](#dietas), [Seguimiento](#seguimiento) y [Qué devuelve](#qué-devuelve).

## Auth

Registro, inicio de sesión y contraseña.

| Ruta |  | Qué hace |
|:-|:-|:-|
| [POST /api/auth/registro](#post-apiauthregistro) |  | Crea tu cuenta e inicia sesión. |
| [POST /api/auth/login](#post-apiauthlogin) |  | Inicia sesión. |
| [GET /api/auth/yo](#get-apiauthyo) | 🔒 | El usuario del token. |
| [PUT /api/auth/contrasena](#put-apiauthcontrasena) | 🔒 | Cambia tu contraseña. |

### POST /api/auth/registro

Crea tu cuenta e inicia sesión.

Sin cuenta.

Caso de uso "Usuario se registra". El `peso` queda en el historial. Nunca crea admins.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombres` | texto | sí | hasta 80 caracteres |
| `apellido` | texto | sí | hasta 80 caracteres |
| `sexo` | `masculino`, `femenino` | sí |  |
| `nivelActividad` | `bajo`, `medio`, `alto` | sí |  |
| `peso` | número | sí | desde 20, hasta 500 |
| `altura` | entero | sí | desde 50, hasta 260 |
| `fechaNacimiento` | fecha AAAA-MM-DD | sí |  |
| `email` | email | sí |  |
| `contraseña` | texto | sí | Con al menos una mayúscula, una minúscula y un número. mínimo 8 caracteres, hasta 72 caracteres |

Ejemplo:

```json
{
  "nombres": "Ana",
  "apellido": "Pérez",
  "sexo": "femenino",
  "nivelActividad": "medio",
  "peso": 62.5,
  "altura": 165,
  "fechaNacimiento": "1999-03-10",
  "email": "ana@ejemplo.com",
  "contraseña": "Ejemplo123"
}
```

| Código | Respuesta |
|:-|:-|
| 201 | Se creó. `datos`: [Sesion](#sesion). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 409 | Ya hay un usuario con ese email. |

### POST /api/auth/login

Inicia sesión.

Sin cuenta.

Copiá el `token` de la respuesta y pegalo en **Authorize** para probar las rutas que piden cuenta.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `email` | email | sí |  |
| `contraseña` | texto | sí |  |

Ejemplo:

```json
{
  "email": "ana@ejemplo.com",
  "contraseña": "Ejemplo123"
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Sesion](#sesion). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | El email o la contraseña son incorrectos. |

### GET /api/auth/yo

El usuario del token.

🔒 Pide iniciar sesión.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Usuario](#usuario). |
| 401 | Falta el token, no es válido o venció. |

### PUT /api/auth/contrasena

Cambia tu contraseña.

🔒 Pide iniciar sesión.

La nueva tiene que ser distinta de la actual.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `contraseñaActual` | texto | sí |  |
| `contraseñaNueva` | texto | sí | Con al menos una mayúscula, una minúscula y un número. mínimo 8 caracteres, hasta 72 caracteres |

Ejemplo:

```json
{
  "contraseñaActual": "Ejemplo123",
  "contraseñaNueva": "Ejemplo456"
}
```

| Código | Respuesta |
|:-|:-|
| 204 | Salió bien. No devuelve nada. |
| 400 | La contraseña actual no es correcta. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |

## Usuarios

El perfil propio y, para los admins, la gestión de usuarios. Mandar `peso` en un alta o un cambio agrega una entrada al historial con la fecha de hoy.

| Ruta |  | Qué hace |
|:-|:-|:-|
| [GET /api/usuarios/perfil](#get-apiusuariosperfil) | 🔒 | Tus datos. |
| [PATCH /api/usuarios/perfil](#patch-apiusuariosperfil) | 🔒 | Cambia tus datos personales. |
| [GET /api/usuarios/perfil/historial-peso](#get-apiusuariosperfilhistorial-peso) | 🔒 | Tus pesos con su fecha, del más nuevo al más viejo. |
| [PATCH /api/usuarios/perfil/historial-peso/{id}](#patch-apiusuariosperfilhistorial-pesoid) | 🔒 | Cambia uno de tus pesos. |
| [DELETE /api/usuarios/perfil/historial-peso/{id}](#delete-apiusuariosperfilhistorial-pesoid) | 🔒 | Borra uno de tus pesos. |
| [GET /api/usuarios](#get-apiusuarios) | 🛡️ | Listado de usuarios. |
| [POST /api/usuarios](#post-apiusuarios) | 🛡️ | Da de alta un usuario, que puede ser admin. |
| [GET /api/usuarios/{id}](#get-apiusuariosid) | 🛡️ | Un usuario. |
| [PUT /api/usuarios/{id}](#put-apiusuariosid) | 🛡️ | Reemplaza todos los datos de un usuario, menos la contraseña. |
| [PATCH /api/usuarios/{id}](#patch-apiusuariosid) | 🛡️ | Cambia algunos datos de un usuario. |
| [DELETE /api/usuarios/{id}](#delete-apiusuariosid) | 🛡️ | Borra un usuario. |
| [GET /api/usuarios/{id}/dietas](#get-apiusuariosiddietas) | 🛡️ | Las dietas de un usuario, sin sus comidas. |
| [GET /api/usuarios/{id}/dietas/{dietaId}](#get-apiusuariosiddietasdietaid) | 🛡️ | Una dieta de un usuario, con su semana. |

### GET /api/usuarios/perfil

Tus datos.

🔒 Pide iniciar sesión.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Usuario](#usuario). |
| 401 | Falta el token, no es válido o venció. |

### PATCH /api/usuarios/perfil

Cambia tus datos personales.

🔒 Pide iniciar sesión.

Se mandan solo los campos que cambian. `email` y `esAdmin` no se pueden cambiar acá.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombres` | texto | no | hasta 80 caracteres |
| `apellido` | texto | no | hasta 80 caracteres |
| `sexo` | `masculino`, `femenino` | no |  |
| `nivelActividad` | `bajo`, `medio`, `alto` | no |  |
| `peso` | número | no | desde 20, hasta 500 |
| `altura` | entero | no | desde 50, hasta 260 |
| `fechaNacimiento` | fecha AAAA-MM-DD | no |  |

Ejemplo:

```json
{
  "peso": 61.8
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Usuario](#usuario). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |

### GET /api/usuarios/perfil/historial-peso

Tus pesos con su fecha, del más nuevo al más viejo.

🔒 Pide iniciar sesión.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: lista de [PesoDelHistorial](#pesodelhistorial). |
| 401 | Falta el token, no es válido o venció. |

### PATCH /api/usuarios/perfil/historial-peso/{id}

Cambia uno de tus pesos.

🔒 Pide iniciar sesión.

Solo cambia el peso: la fecha queda como estaba. Si es el más nuevo, cambia tu peso actual y con él las calorías diarias de tus dietas.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `peso` | número | sí | desde 20, hasta 500 |

Ejemplo:

```json
{
  "peso": 61.2
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [PesoDelHistorial](#pesodelhistorial). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | Ese peso no existe o no es tuyo. No existe, o no es tuyo. |

### DELETE /api/usuarios/perfil/historial-peso/{id}

Borra uno de tus pesos.

🔒 Pide iniciar sesión.

Si era el más nuevo, tu peso actual pasa a ser el anterior.

| Código | Respuesta |
|:-|:-|
| 204 | Salió bien. No devuelve nada. |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | Ese peso no existe o no es tuyo. No existe, o no es tuyo. |
| 409 | Es el único peso que tenés: se puede cambiar, pero no borrar. |

### GET /api/usuarios

Listado de usuarios.

🛡️ Pide iniciar sesión con un usuario admin.

Con `esAdmin=true`, solo los admins. Con `esAdmin=false`, solo los que no son admins.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `esAdmin` | `true`, `false` |

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: lista de [Usuario](#usuario). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |

### POST /api/usuarios

Da de alta un usuario, que puede ser admin.

🛡️ Pide iniciar sesión con un usuario admin.

Caso de uso "Administrador se registra".

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombres` | texto | sí | hasta 80 caracteres |
| `apellido` | texto | sí | hasta 80 caracteres |
| `sexo` | `masculino`, `femenino` | sí |  |
| `nivelActividad` | `bajo`, `medio`, `alto` | sí |  |
| `peso` | número | sí | desde 20, hasta 500 |
| `altura` | entero | sí | desde 50, hasta 260 |
| `fechaNacimiento` | fecha AAAA-MM-DD | sí |  |
| `email` | email | sí |  |
| `contraseña` | texto | sí | Con al menos una mayúscula, una minúscula y un número. mínimo 8 caracteres, hasta 72 caracteres |
| `esAdmin` | true o false | sí |  |

Ejemplo:

```json
{
  "nombres": "Ana",
  "apellido": "Pérez",
  "sexo": "femenino",
  "nivelActividad": "medio",
  "peso": 62.5,
  "altura": 165,
  "fechaNacimiento": "1999-03-10",
  "email": "ana@ejemplo.com",
  "contraseña": "Ejemplo123",
  "esAdmin": true
}
```

| Código | Respuesta |
|:-|:-|
| 201 | Se creó. `datos`: [Usuario](#usuario). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 409 | Ya hay un usuario con ese email. |

### GET /api/usuarios/{id}

Un usuario.

🛡️ Pide iniciar sesión con un usuario admin.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Usuario](#usuario). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |

### PUT /api/usuarios/{id}

Reemplaza todos los datos de un usuario, menos la contraseña.

🛡️ Pide iniciar sesión con un usuario admin.

Nadie puede quitarse el permiso de admin a sí mismo.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombres` | texto | sí | hasta 80 caracteres |
| `apellido` | texto | sí | hasta 80 caracteres |
| `sexo` | `masculino`, `femenino` | sí |  |
| `nivelActividad` | `bajo`, `medio`, `alto` | sí |  |
| `peso` | número | sí | desde 20, hasta 500 |
| `altura` | entero | sí | desde 50, hasta 260 |
| `fechaNacimiento` | fecha AAAA-MM-DD | sí |  |
| `email` | email | sí |  |
| `esAdmin` | true o false | sí |  |

Ejemplo:

```json
{
  "nombres": "Ana",
  "apellido": "Pérez",
  "sexo": "femenino",
  "nivelActividad": "medio",
  "peso": 62.5,
  "altura": 165,
  "fechaNacimiento": "1999-03-10",
  "email": "ana@ejemplo.com",
  "esAdmin": false
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Usuario](#usuario). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |
| 409 | Ya hay un usuario con ese email. |

### PATCH /api/usuarios/{id}

Cambia algunos datos de un usuario.

🛡️ Pide iniciar sesión con un usuario admin.

Nadie puede quitarse el permiso de admin a sí mismo.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombres` | texto | no | hasta 80 caracteres |
| `apellido` | texto | no | hasta 80 caracteres |
| `sexo` | `masculino`, `femenino` | no |  |
| `nivelActividad` | `bajo`, `medio`, `alto` | no |  |
| `peso` | número | no | desde 20, hasta 500 |
| `altura` | entero | no | desde 50, hasta 260 |
| `fechaNacimiento` | fecha AAAA-MM-DD | no |  |
| `email` | email | no |  |
| `esAdmin` | true o false | no |  |

Ejemplo:

```json
{
  "nivelActividad": "alto"
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Usuario](#usuario). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |
| 409 | Ya hay un usuario con ese email. |

### DELETE /api/usuarios/{id}

Borra un usuario.

🛡️ Pide iniciar sesión con un usuario admin.

También se borran sus comidas, sus dietas, sus seguimientos y su historial de peso. Nadie puede borrarse a sí mismo.

| Código | Respuesta |
|:-|:-|
| 204 | Salió bien. No devuelve nada. |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |

### GET /api/usuarios/{id}/dietas

Las dietas de un usuario, sin sus comidas.

🛡️ Pide iniciar sesión con un usuario admin.

Para que el admin vea las dietas de cada usuario. Solo las ve: no las puede cambiar.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: lista de [DietaResumen](#dietaresumen). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |

### GET /api/usuarios/{id}/dietas/{dietaId}

Una dieta de un usuario, con su semana.

🛡️ Pide iniciar sesión con un usuario admin.

Con `dia` trae solo ese día.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `dia` | `domingo`, `lunes`, `martes`, `miercoles`, `jueves`, `viernes`, `sabado` |

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Dieta](#dieta). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | El usuario no existe, o esa dieta no es suya. No existe. |

## Nutrientes

Los macro y micronutrientes que puede tener un alimento.

| Ruta |  | Qué hace |
|:-|:-|:-|
| [GET /api/nutrientes](#get-apinutrientes) |  | Listado de nutrientes. |
| [POST /api/nutrientes](#post-apinutrientes) | 🛡️ | Agrega un nutriente. |
| [GET /api/nutrientes/{id}](#get-apinutrientesid) |  | Un nutriente. |
| [PUT /api/nutrientes/{id}](#put-apinutrientesid) | 🛡️ | Reemplaza todos los datos de un nutriente. |
| [PATCH /api/nutrientes/{id}](#patch-apinutrientesid) | 🛡️ | Cambia algunos datos de un nutriente. |
| [DELETE /api/nutrientes/{id}](#delete-apinutrientesid) | 🛡️ | Borra un nutriente. |
| [GET /api/nutrientes/{id}/alimentos](#get-apinutrientesidalimentos) | 🛡️ | Alimentos que tienen cargado ese nutriente. |

### GET /api/nutrientes

Listado de nutrientes.

Sin cuenta. Si llega un token, se tiene en cuenta.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `tipo` | `macro`, `micro` |

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: lista de [Nutriente](#nutriente). |
| 400 | Datos inválidos: los detalles dicen qué campo. |

### POST /api/nutrientes

Agrega un nutriente.

🛡️ Pide iniciar sesión con un usuario admin.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombre` | texto | sí | hasta 60 caracteres |
| `unidadMedida` | texto | sí | hasta 10 caracteres |
| `tipo` | `macro`, `micro` | sí |  |

Ejemplo:

```json
{
  "nombre": "Vitamina K",
  "unidadMedida": "µg",
  "tipo": "micro"
}
```

| Código | Respuesta |
|:-|:-|
| 201 | Se creó. `datos`: [Nutriente](#nutriente). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 409 | Ya hay un nutriente con ese nombre. |

### GET /api/nutrientes/{id}

Un nutriente.

Sin cuenta. Si llega un token, se tiene en cuenta.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Nutriente](#nutriente). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 404 | No existe. |

### PUT /api/nutrientes/{id}

Reemplaza todos los datos de un nutriente.

🛡️ Pide iniciar sesión con un usuario admin.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombre` | texto | sí | hasta 60 caracteres |
| `unidadMedida` | texto | sí | hasta 10 caracteres |
| `tipo` | `macro`, `micro` | sí |  |

Ejemplo:

```json
{
  "nombre": "Vitamina K",
  "unidadMedida": "µg",
  "tipo": "micro"
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Nutriente](#nutriente). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |
| 409 | Ya hay un nutriente con ese nombre. |

### PATCH /api/nutrientes/{id}

Cambia algunos datos de un nutriente.

🛡️ Pide iniciar sesión con un usuario admin.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombre` | texto | no | hasta 60 caracteres |
| `unidadMedida` | texto | no | hasta 10 caracteres |
| `tipo` | `macro`, `micro` | no |  |

Ejemplo:

```json
{
  "unidadMedida": "mg"
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Nutriente](#nutriente). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |
| 409 | Ya hay un nutriente con ese nombre. |

### DELETE /api/nutrientes/{id}

Borra un nutriente.

🛡️ Pide iniciar sesión con un usuario admin.

Con `sacarDeAlimentos=true` primero se saca de todos los alimentos que lo usan.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `sacarDeAlimentos` | `true`, `false` |

| Código | Respuesta |
|:-|:-|
| 204 | Salió bien. No devuelve nada. |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |
| 409 | Lo usa algún alimento y no vino `sacarDeAlimentos=true`. |

### GET /api/nutrientes/{id}/alimentos

Alimentos que tienen cargado ese nutriente.

🛡️ Pide iniciar sesión con un usuario admin.

Sirve para ver a cuáles afecta antes de borrarlo.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: lista de [AlimentoQueLoUsa](#alimentoquelousa). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |

## Tipos de alimento

Un tipo de alimento es el alimento en general (por ejemplo, "Banana"). Sus variedades o marcas son los alimentos.

| Ruta |  | Qué hace |
|:-|:-|:-|
| [GET /api/tipos-alimento](#get-apitipos-alimento) |  | Buscador de tipos de alimento (el de armar comida). |
| [POST /api/tipos-alimento](#post-apitipos-alimento) | 🛡️ | Agrega un tipo de alimento. |
| [GET /api/tipos-alimento/{id}](#get-apitipos-alimentoid) |  | Un tipo de alimento con sus variedades. |
| [PUT /api/tipos-alimento/{id}](#put-apitipos-alimentoid) | 🛡️ | Reemplaza todos los datos de un tipo de alimento. |
| [PATCH /api/tipos-alimento/{id}](#patch-apitipos-alimentoid) | 🛡️ | Cambia algunos datos de un tipo de alimento. |
| [DELETE /api/tipos-alimento/{id}](#delete-apitipos-alimentoid) | 🛡️ | Borra un tipo de alimento o lo da de baja. |
| [POST /api/tipos-alimento/{id}/reactivar](#post-apitipos-alimentoidreactivar) | 🛡️ | Reactiva un tipo de alimento con todas sus variedades. |

### GET /api/tipos-alimento

Buscador de tipos de alimento (el de armar comida).

Sin cuenta. Si llega un token, se tiene en cuenta.

`nombre` busca por partes de palabra, sin importar tildes ni mayúsculas: cada palabra tiene que aparecer en el nombre del tipo o en su variedad, en cualquier orden (por ejemplo, "pure tomate arcor" encuentra "Tomate envasado: Puré de tomate (Arcor)"). Devuelve de a 20 por página (`pagina`, empieza en 1). Primero salen los tipos cuyo nombre coincide. Después, los que coinciden por una variedad, con esa variedad en `coincidencia`. Sin `orden`, cada grupo va del que mejor coincide al que peor; con `orden=asc` o `desc`, por nombre. Quien no es admin no ve los tipos sin variedades activas. `incluirInactivos` solo lo tiene en cuenta si lo pide un admin.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `nombre` | texto |
| `vegano` | `true`, `false` |
| `vegetariano` | `true`, `false` |
| `incluirInactivos` | `true`, `false` |
| `orden` | `asc`, `desc` |
| `pagina` | entero |

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: lista de objeto. |
| 400 | Datos inválidos: los detalles dicen qué campo. |

### POST /api/tipos-alimento

Agrega un tipo de alimento.

🛡️ Pide iniciar sesión con un usuario admin.

Si no viene `porcionReferencia`, es 100. Un alimento vegano también tiene que ser vegetariano.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombre` | texto | sí | hasta 100 caracteres |
| `unidadMedida` | `g`, `ml`, `unidad` | sí |  |
| `porcionReferencia` | número | no | mayor a 0, hasta 10000 |
| `esVegetariano` | true o false | sí |  |
| `esVegano` | true o false | sí |  |

Ejemplo:

```json
{
  "nombre": "Banana",
  "unidadMedida": "unidad",
  "porcionReferencia": 120,
  "esVegetariano": true,
  "esVegano": true
}
```

| Código | Respuesta |
|:-|:-|
| 201 | Se creó. `datos`: [TipoAlimentoConVariedades](#tipoalimentoconvariedades). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 409 | Ya hay un tipo de alimento con ese nombre. |

### GET /api/tipos-alimento/{id}

Un tipo de alimento con sus variedades.

Sin cuenta. Si llega un token, se tiene en cuenta.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [TipoAlimentoConVariedades](#tipoalimentoconvariedades). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 404 | No existe, o está dado de baja y no lo pide un admin. No existe. |

### PUT /api/tipos-alimento/{id}

Reemplaza todos los datos de un tipo de alimento.

🛡️ Pide iniciar sesión con un usuario admin.

Cambiar la unidad o la porción no pide confirmación: se avisa a quienes tienen sus variedades en una comida. Un alimento vegano también tiene que ser vegetariano.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombre` | texto | sí | hasta 100 caracteres |
| `unidadMedida` | `g`, `ml`, `unidad` | sí |  |
| `porcionReferencia` | número | no | mayor a 0, hasta 10000 |
| `esVegetariano` | true o false | sí |  |
| `esVegano` | true o false | sí |  |

Ejemplo:

```json
{
  "nombre": "Banana",
  "unidadMedida": "unidad",
  "porcionReferencia": 120,
  "esVegetariano": true,
  "esVegano": true
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [TipoAlimentoConVariedades](#tipoalimentoconvariedades). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |
| 409 | Ya hay un tipo de alimento con ese nombre. |

### PATCH /api/tipos-alimento/{id}

Cambia algunos datos de un tipo de alimento.

🛡️ Pide iniciar sesión con un usuario admin.

Cambiar la unidad o la porción no pide confirmación: se avisa a quienes tienen sus variedades en una comida. Un alimento vegano también tiene que ser vegetariano.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombre` | texto | no | hasta 100 caracteres |
| `unidadMedida` | `g`, `ml`, `unidad` | no |  |
| `porcionReferencia` | número | no | mayor a 0, hasta 10000 |
| `esVegetariano` | true o false | no |  |
| `esVegano` | true o false | no |  |

Ejemplo:

```json
{
  "porcionReferencia": 110
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [TipoAlimentoConVariedades](#tipoalimentoconvariedades). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |
| 409 | Ya hay un tipo de alimento con ese nombre. |

### DELETE /api/tipos-alimento/{id}

Borra un tipo de alimento o lo da de baja.

🛡️ Pide iniciar sesión con un usuario admin.

Si ninguna comida usa sus variedades, se borra con ellas (204). Si alguna las usa, se da de baja con todas sus variedades (200).

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [TipoAlimentoConVariedades](#tipoalimentoconvariedades), y un `mensaje` para el usuario. |
| 204 | Salió bien. No devuelve nada. |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |

### POST /api/tipos-alimento/{id}/reactivar

Reactiva un tipo de alimento con todas sus variedades.

🛡️ Pide iniciar sesión con un usuario admin.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [TipoAlimentoConVariedades](#tipoalimentoconvariedades). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |

## Alimentos

Cada alimento es una variedad de un tipo de alimento. Está activo solo si él y su tipo lo están; `activo` lo ve solo el admin.

| Ruta |  | Qué hace |
|:-|:-|:-|
| [GET /api/alimentos](#get-apialimentos) |  | Listado de alimentos, sin sus nutrientes. |
| [POST /api/alimentos](#post-apialimentos) | 🛡️ | Agrega un alimento. |
| [GET /api/alimentos/{id}](#get-apialimentosid) |  | Un alimento con su valor nutricional. |
| [PUT /api/alimentos/{id}](#put-apialimentosid) | 🛡️ | Reemplaza todos los datos de un alimento. |
| [PATCH /api/alimentos/{id}](#patch-apialimentosid) | 🛡️ | Cambia algunos datos de un alimento. |
| [DELETE /api/alimentos/{id}](#delete-apialimentosid) | 🛡️ | Borra un alimento o lo da de baja. |
| [POST /api/alimentos/{id}/reactivar](#post-apialimentosidreactivar) | 🛡️ | Reactiva un alimento. |

### GET /api/alimentos

Listado de alimentos, sin sus nutrientes.

Sin cuenta. Si llega un token, se tiene en cuenta.

Hace falta `nombre` con al menos 2 letras o `tipoAlimento`: sin eso devuelve una lista vacía. `nombre` busca por partes de palabra, sin importar tildes ni mayúsculas: cada palabra tiene que aparecer en el nombre del tipo o en su variedad, en cualquier orden (por ejemplo, "pure tomate arcor" encuentra "Tomate envasado: Puré de tomate (Arcor)"). Devuelve de a 20 por página (`pagina`, empieza en 1). Primero salen los de tipos cuyo nombre coincide y después los que coinciden por la variedad, del que mejor coincide al que peor. `tipoAlimento` va con su id. `incluirInactivos` solo lo tiene en cuenta si lo pide un admin.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `nombre` | texto |
| `tipoAlimento` | entero |
| `vegano` | `true`, `false` |
| `vegetariano` | `true`, `false` |
| `incluirInactivos` | `true`, `false` |
| `pagina` | entero |

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: lista de [AlimentoResumen](#alimentoresumen). |
| 400 | Datos inválidos: los detalles dicen qué campo. |

### POST /api/alimentos

Agrega un alimento.

🛡️ Pide iniciar sesión con un usuario admin.

Caso de uso "Administrador añade alimentos". `nutrientes` puede ir vacío, pero no puede repetir ninguno.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `tipoAlimentoId` | entero | sí | mayor a 0 |
| `variedad` | texto | sí | hasta 100 caracteres |
| `kcalPor100g` | entero | sí | desde 0, hasta 10000 |
| `nutrientes` | lista de objeto | sí |  |
| `nutrientes[].nutrienteId` | entero | sí | mayor a 0 |
| `nutrientes[].cantidadPor100g` | número | sí | desde 0 |

Ejemplo:

```json
{
  "tipoAlimentoId": 1,
  "variedad": "Ecuador",
  "kcalPor100g": 89,
  "nutrientes": [
    {
      "nutrienteId": 1,
      "cantidadPor100g": 1.1
    }
  ]
}
```

| Código | Respuesta |
|:-|:-|
| 201 | Se creó. `datos`: [Alimento](#alimento). |
| 400 | El tipo está dado de baja o algún nutriente no existe. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | El tipo de alimento no existe. |

### GET /api/alimentos/{id}

Un alimento con su valor nutricional.

Sin cuenta. Si llega un token, se tiene en cuenta.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Alimento](#alimento). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 404 | No existe, o está dado de baja y no lo pide un admin. No existe. |

### PUT /api/alimentos/{id}

Reemplaza todos los datos de un alimento.

🛡️ Pide iniciar sesión con un usuario admin.

Cambiar las calorías, los nutrientes o el tipo no pide confirmación: se avisa a quienes lo tienen en una comida (ver `GET /api/comidas/avisos`). `nutrientes` puede ir vacío, pero no puede repetir ninguno.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `tipoAlimentoId` | entero | sí | mayor a 0 |
| `variedad` | texto | sí | hasta 100 caracteres |
| `kcalPor100g` | entero | sí | desde 0, hasta 10000 |
| `nutrientes` | lista de objeto | sí |  |
| `nutrientes[].nutrienteId` | entero | sí | mayor a 0 |
| `nutrientes[].cantidadPor100g` | número | sí | desde 0 |

Ejemplo:

```json
{
  "tipoAlimentoId": 1,
  "variedad": "Ecuador",
  "kcalPor100g": 89,
  "nutrientes": [
    {
      "nutrienteId": 1,
      "cantidadPor100g": 1.1
    }
  ]
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Alimento](#alimento). |
| 400 | El tipo está dado de baja o algún nutriente no existe. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |

### PATCH /api/alimentos/{id}

Cambia algunos datos de un alimento.

🛡️ Pide iniciar sesión con un usuario admin.

Cambiar las calorías, los nutrientes o el tipo no pide confirmación: se avisa a quienes lo tienen en una comida (ver `GET /api/comidas/avisos`). `nutrientes` puede ir vacío, pero no puede repetir ninguno.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `tipoAlimentoId` | entero | no | mayor a 0 |
| `variedad` | texto | no | hasta 100 caracteres |
| `kcalPor100g` | entero | no | desde 0, hasta 10000 |
| `nutrientes` | lista de objeto | no |  |
| `nutrientes[].nutrienteId` | entero | sí | mayor a 0 |
| `nutrientes[].cantidadPor100g` | número | sí | desde 0 |

Ejemplo:

```json
{
  "kcalPor100g": 92
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Alimento](#alimento). |
| 400 | El tipo está dado de baja o algún nutriente no existe. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |

### DELETE /api/alimentos/{id}

Borra un alimento o lo da de baja.

🛡️ Pide iniciar sesión con un usuario admin.

Caso de uso "Administrador elimina alimento". Si ninguna comida lo usa, se borra (204). Si alguna lo usa, queda dado de baja (200) y se le sugiere a quien lo usa que lo cambie.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [AlimentoResumen](#alimentoresumen), y un `mensaje` para el usuario. |
| 204 | Salió bien. No devuelve nada. |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |

### POST /api/alimentos/{id}/reactivar

Reactiva un alimento.

🛡️ Pide iniciar sesión con un usuario admin.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [AlimentoResumen](#alimentoresumen). |
| 400 | Su tipo de alimento está dado de baja: hay que reactivarlo primero. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 403 | Hace falta ser admin. |
| 404 | No existe. |

## Comidas

Las comidas que armó el usuario. Cada uno trabaja solo con las suyas.

| Ruta |  | Qué hace |
|:-|:-|:-|
| [GET /api/comidas](#get-apicomidas) | 🔒 | Listado de tus comidas. |
| [POST /api/comidas](#post-apicomidas) | 🔒 | Arma una comida. |
| [GET /api/comidas/avisos](#get-apicomidasavisos) | 🔒 | Cuántos alimentos de tus comidas cambió el admin, y en qué comidas. |
| [POST /api/comidas/copiar](#post-apicomidascopiar) | 🔒 | Importa una comida con su código, como tuya. |
| [GET /api/comidas/{id}](#get-apicomidasid) | 🔒 | Una comida, con sus calorías, sus nutrientes y lo que aporta cada alimento. |
| [PUT /api/comidas/{id}](#put-apicomidasid) | 🔒 | Reemplaza todos los datos de una comida. |
| [PATCH /api/comidas/{id}](#patch-apicomidasid) | 🔒 | Cambia algunos datos de una comida. |
| [DELETE /api/comidas/{id}](#delete-apicomidasid) | 🔒 | Borra una comida. |

### GET /api/comidas

Listado de tus comidas.

🔒 Pide iniciar sesión.

`nombre` busca en el nombre de la comida. Una comida sin alimentos no es vegana ni vegetariana.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `nombre` | texto |
| `vegana` | `true`, `false` |
| `vegetariana` | `true`, `false` |

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: lista de [ComidaResumen](#comidaresumen). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |

### POST /api/comidas

Arma una comida.

🔒 Pide iniciar sesión.

Caso de uso "Usuario arma receta". `cantidadAlimento` va en la unidad de su tipo de alimento: g, ml o unidades (hasta 100 unidades). No se puede repetir un alimento.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombre` | texto | sí | hasta 100 caracteres |
| `descripcion` | texto | sí | hasta 2000 caracteres |
| `alimentos` | lista de objeto | sí | al menos 1 |
| `alimentos[].alimentoId` | entero | sí | mayor a 0 |
| `alimentos[].cantidadAlimento` | número | sí | mayor a 0, hasta 100000 |

Ejemplo:

```json
{
  "nombre": "Desayuno",
  "descripcion": "Avena con banana",
  "alimentos": [
    {
      "alimentoId": 1,
      "cantidadAlimento": 50
    }
  ]
}
```

| Código | Respuesta |
|:-|:-|
| 201 | Se creó. `datos`: [Comida](#comida). |
| 400 | Algún alimento no existe, está dado de baja o pasa el máximo de unidades. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |

### GET /api/comidas/avisos

Cuántos alimentos de tus comidas cambió el admin, y en qué comidas.

🔒 Pide iniciar sesión.

Para la barra de comidas o dietas. Una comida deja de contar cuando la abrís (`GET /api/comidas/{id}`).

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: objeto con `alimentosModificados` y `comidas`. |
| 401 | Falta el token, no es válido o venció. |

### POST /api/comidas/copiar

Importa una comida con su código, como tuya.

🔒 Pide iniciar sesión.

Sirve aunque la original ya no exista. Un alimento dado de baja se copia igual; uno que el admin borró queda afuera, y `mensaje` lo dice.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `codigo` | texto | sí | El código entero: empieza con C1. (comida) o D1. (dieta) y distingue mayúsculas. hasta 20000 caracteres |

Ejemplo:

```json
{
  "codigo": "C1.q1bKU7JSckktTqwszctX0lFKUbJScixLzUtUSM7PU0hKzEvMS1TSUUpUsoqONtQxNYiNrQUA"
}
```

| Código | Respuesta |
|:-|:-|
| 201 | Se creó. `datos`: [Comida](#comida), y un `mensaje` para el usuario. |
| 400 | El código está roto, es de una dieta, o ninguno de sus alimentos existe ya. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |

### GET /api/comidas/{id}

Una comida, con sus calorías, sus nutrientes y lo que aporta cada alimento.

🔒 Pide iniciar sesión.

Al abrirla, se limpia el aviso de alimentos modificados de esa comida.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Comida](#comida). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | No existe, o no es tuyo. |

### PUT /api/comidas/{id}

Reemplaza todos los datos de una comida.

🔒 Pide iniciar sesión.

Cambiar sus alimentos puede pedir confirmación. `cantidadAlimento` va en la unidad de su tipo de alimento: g, ml o unidades (hasta 100 unidades). No se puede repetir un alimento.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `confirmar` | `true`, `false` |

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombre` | texto | sí | hasta 100 caracteres |
| `descripcion` | texto | sí | hasta 2000 caracteres |
| `alimentos` | lista de objeto | sí | al menos 1 |
| `alimentos[].alimentoId` | entero | sí | mayor a 0 |
| `alimentos[].cantidadAlimento` | número | sí | mayor a 0, hasta 100000 |

Ejemplo:

```json
{
  "nombre": "Desayuno",
  "descripcion": "Avena con banana",
  "alimentos": [
    {
      "alimentoId": 1,
      "cantidadAlimento": 50
    }
  ]
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Comida](#comida). |
| 400 | Algún alimento no existe, está dado de baja o pasa el máximo de unidades. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | No existe, o no es tuyo. |
| 409 | Cambia días ya consumidos: hay que repetir el pedido con `?confirmar=true`. |

### PATCH /api/comidas/{id}

Cambia algunos datos de una comida.

🔒 Pide iniciar sesión.

Cambiar sus alimentos puede pedir confirmación. `cantidadAlimento` va en la unidad de su tipo de alimento: g, ml o unidades (hasta 100 unidades). No se puede repetir un alimento.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `confirmar` | `true`, `false` |

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `nombre` | texto | no | hasta 100 caracteres |
| `descripcion` | texto | no | hasta 2000 caracteres |
| `alimentos` | lista de objeto | no | al menos 1 |
| `alimentos[].alimentoId` | entero | sí | mayor a 0 |
| `alimentos[].cantidadAlimento` | número | sí | mayor a 0, hasta 100000 |

Ejemplo:

```json
{
  "nombre": "Desayuno de avena"
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Comida](#comida). |
| 400 | Algún alimento no existe, está dado de baja o pasa el máximo de unidades. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | No existe, o no es tuyo. |
| 409 | Cambia días ya consumidos: hay que repetir el pedido con `?confirmar=true`. |

### DELETE /api/comidas/{id}

Borra una comida.

🔒 Pide iniciar sesión.

| Código | Respuesta |
|:-|:-|
| 204 | Salió bien. No devuelve nada. |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | No existe, o no es tuyo. |
| 409 | Está en alguna de tus dietas: hay que sacarla primero. |

## Dietas

Las dietas semanales que armó el usuario. Cada uno trabaja solo con las suyas.

| Ruta |  | Qué hace |
|:-|:-|:-|
| [GET /api/dietas](#get-apidietas) | 🔒 | Listado de tus dietas, sin sus comidas. |
| [POST /api/dietas](#post-apidietas) | 🔒 | Arma una dieta. |
| [GET /api/dietas/seguida](#get-apidietasseguida) | 🔒 | La dieta que seguís con su semana, o null si no seguís ninguna. |
| [POST /api/dietas/copiar](#post-apidietascopiar) | 🔒 | Importa una dieta con su código, como tuya. |
| [POST /api/dietas/dejar-de-seguir](#post-apidietasdejar-de-seguir) | 🔒 | Deja de seguir la dieta que seguías. |
| [GET /api/dietas/{id}](#get-apidietasid) | 🔒 | Una dieta con su semana. |
| [PUT /api/dietas/{id}](#put-apidietasid) | 🔒 | Reemplaza todos los datos de una dieta. |
| [PATCH /api/dietas/{id}](#patch-apidietasid) | 🔒 | Cambia algunos datos de una dieta. |
| [DELETE /api/dietas/{id}](#delete-apidietasid) | 🔒 | Borra una dieta con sus seguimientos. |
| [POST /api/dietas/{id}/seguir](#post-apidietasidseguir) | 🔒 | Empieza a seguir una dieta. |

### GET /api/dietas

Listado de tus dietas, sin sus comidas.

🔒 Pide iniciar sesión.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: lista de [DietaResumen](#dietaresumen). |
| 401 | Falta el token, no es válido o venció. |

### POST /api/dietas

Arma una dieta.

🔒 Pide iniciar sesión.

Caso de uso "Usuario arma dieta". Sin `objetivoDieta` (o vacío) se llama "Dieta 1", "Dieta 2"... `diaSemana: "todos"` pone la comida los 7 días. Sin `duracionEnDias` (o con null) no tiene fecha de fin.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `pesoObjetivo` | número | sí | mayor a 0, hasta 500 |
| `objetivoDieta` | texto | no | hasta 200 caracteres |
| `duracionEnDias` | entero o null | no | desde 1, hasta 3650 |
| `comidas` | lista de objeto | sí | al menos 1 |
| `comidas[].id` | entero | no | mayor a 0 |
| `comidas[].comidaId` | entero | sí | mayor a 0 |
| `comidas[].diaSemana` | `domingo`, `lunes`, `martes`, `miercoles`, `jueves`, `viernes`, `sabado` o `todos` | sí |  |
| `comidas[].horario` | texto | sí | HH:MM, de 24 horas. |

Ejemplo:

```json
{
  "pesoObjetivo": 60,
  "objetivoDieta": "Definición",
  "duracionEnDias": 90,
  "comidas": [
    {
      "comidaId": 1,
      "diaSemana": "todos",
      "horario": "08:00"
    }
  ]
}
```

| Código | Respuesta |
|:-|:-|
| 201 | Se creó. `datos`: [Dieta](#dieta). |
| 400 | Alguna comida de la lista no existe o no es tuya. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |

### GET /api/dietas/seguida

La dieta que seguís con su semana, o null si no seguís ninguna.

🔒 Pide iniciar sesión.

Caso de uso "Usuario consulta dieta semanal". Con `dia` trae solo ese día.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `dia` | `domingo`, `lunes`, `martes`, `miercoles`, `jueves`, `viernes`, `sabado` |

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Dieta](#dieta) o null. |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |

### POST /api/dietas/copiar

Importa una dieta con su código, como tuya.

🔒 Pide iniciar sesión.

Sirve aunque la original ya no exista. Se arman sus comidas como comidas tuyas, con sus días, horarios y duración. La copia empieza hoy. Un alimento que el admin borró queda afuera, y `mensaje` lo dice.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `codigo` | texto | sí | El código entero: empieza con C1. (comida) o D1. (dieta) y distingue mayúsculas. hasta 20000 caracteres |

Ejemplo:

```json
{
  "codigo": "D1.HcoxCgIxEEDRqyy_nmIsFJ1O8BYhxZiNEJBZIUSQZU_lEbyYaPngrSwYl3pr0Ur7vAPhgR1UmAd2UqFgaSX-rftrxIIwY5yfNXwqS0xXDw9HcCylnew15y0L_UcV7iNqR9CjqZLz9gU"
}
```

| Código | Respuesta |
|:-|:-|
| 201 | Se creó. `datos`: [Dieta](#dieta), y un `mensaje` para el usuario. |
| 400 | El código está roto, es de una comida, o ninguno de sus alimentos existe ya. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |

### POST /api/dietas/dejar-de-seguir

Deja de seguir la dieta que seguías.

🔒 Pide iniciar sesión.

Se borran sus pendientes de hoy. Los cumplidos se quedan.

| Código | Respuesta |
|:-|:-|
| 204 | Salió bien. No devuelve nada. |
| 401 | Falta el token, no es válido o venció. |

### GET /api/dietas/{id}

Una dieta con su semana.

🔒 Pide iniciar sesión.

Con `dia` trae solo ese día.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `dia` | `domingo`, `lunes`, `martes`, `miercoles`, `jueves`, `viernes`, `sabado` |

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Dieta](#dieta). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | No existe, o no es tuyo. |

### PUT /api/dietas/{id}

Reemplaza todos los datos de una dieta.

🔒 Pide iniciar sesión.

En `comidas`, las que vienen con `id` se actualizan, las que vienen sin `id` se agregan y las que faltan se sacan. Sacar o cambiar una ya consumida pide confirmación. Si `objetivoDieta` viene vacío (o falta en un PUT), toma un nombre genérico.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `confirmar` | `true`, `false` |

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `pesoObjetivo` | número | sí | mayor a 0, hasta 500 |
| `objetivoDieta` | texto | no | hasta 200 caracteres |
| `duracionEnDias` | entero o null | no | desde 1, hasta 3650 |
| `comidas` | lista de objeto | sí | al menos 1 |
| `comidas[].id` | entero | no | mayor a 0 |
| `comidas[].comidaId` | entero | sí | mayor a 0 |
| `comidas[].diaSemana` | `domingo`, `lunes`, `martes`, `miercoles`, `jueves`, `viernes`, `sabado` o `todos` | sí |  |
| `comidas[].horario` | texto | sí | HH:MM, de 24 horas. |

Ejemplo:

```json
{
  "pesoObjetivo": 60,
  "objetivoDieta": "Definición",
  "duracionEnDias": 90,
  "comidas": [
    {
      "comidaId": 1,
      "diaSemana": "todos",
      "horario": "08:00"
    }
  ]
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Dieta](#dieta). |
| 400 | Alguna comida de la lista no existe o no es tuya. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | No existe, o no es tuyo. |
| 409 | Cambia días ya consumidos: hay que repetir el pedido con `?confirmar=true`. |

### PATCH /api/dietas/{id}

Cambia algunos datos de una dieta.

🔒 Pide iniciar sesión.

En `comidas`, las que vienen con `id` se actualizan, las que vienen sin `id` se agregan y las que faltan se sacan. Sacar o cambiar una ya consumida pide confirmación. Si `objetivoDieta` viene vacío (o falta en un PUT), toma un nombre genérico.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `confirmar` | `true`, `false` |

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `pesoObjetivo` | número | no | mayor a 0, hasta 500 |
| `objetivoDieta` | texto | no | hasta 200 caracteres |
| `duracionEnDias` | entero o null | no | desde 1, hasta 3650 |
| `comidas` | lista de objeto | no | al menos 1 |
| `comidas[].id` | entero | no | mayor a 0 |
| `comidas[].comidaId` | entero | sí | mayor a 0 |
| `comidas[].diaSemana` | `domingo`, `lunes`, `martes`, `miercoles`, `jueves`, `viernes`, `sabado` o `todos` | sí |  |
| `comidas[].horario` | texto | sí | HH:MM, de 24 horas. |

Ejemplo:

```json
{
  "objetivoDieta": "Mantener el peso"
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Dieta](#dieta). |
| 400 | Alguna comida de la lista no existe o no es tuya. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | No existe, o no es tuyo. |
| 409 | Cambia días ya consumidos: hay que repetir el pedido con `?confirmar=true`. |

### DELETE /api/dietas/{id}

Borra una dieta con sus seguimientos.

🔒 Pide iniciar sesión.

Si tiene comidas consumidas, pide confirmación.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `confirmar` | `true`, `false` |

| Código | Respuesta |
|:-|:-|
| 204 | Salió bien. No devuelve nada. |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | No existe, o no es tuyo. |
| 409 | Cambia días ya consumidos: hay que repetir el pedido con `?confirmar=true`. |

### POST /api/dietas/{id}/seguir

Empieza a seguir una dieta.

🔒 Pide iniciar sesión.

Se borran los pendientes de hoy de la que seguías (los cumplidos se quedan) y se crean los de la nueva.

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [Dieta](#dieta). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | No existe, o no es tuyo. |

## Seguimiento

Qué comidas de la dieta consumió el usuario cada día. Lo pendiente pasa solo a omitido al día siguiente, y los seguimientos se borran a los 3 meses.

| Ruta |  | Qué hace |
|:-|:-|:-|
| [GET /api/seguimiento](#get-apiseguimiento) | 🔒 | Un día de seguimiento: sus comidas, su estado y las calorías. |
| [PUT /api/seguimiento/{seguimientoId}](#put-apiseguimientoseguimientoid) | 🔒 | Marca una comida de hoy como consumida, o la desmarca. |

### GET /api/seguimiento

Un día de seguimiento: sus comidas, su estado y las calorías.

🔒 Pide iniciar sesión.

Caso de uso "Usuario realiza seguimiento". Sin `fecha`, hoy. Antes deja al día los seguimientos: crea los pendientes de hoy y pasa a omitidos los de días anteriores.

En la URL, opcionales:

| Parámetro | Tipo |
|:-|:-|
| `fecha` | fecha AAAA-MM-DD |

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: [DiaDeSeguimiento](#diadeseguimiento). |
| 400 | Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |

### PUT /api/seguimiento/{seguimientoId}

Marca una comida de hoy como consumida, o la desmarca.

🔒 Pide iniciar sesión.

`consumida: true` la pasa a cumplido y `false` la vuelve a pendiente.

Cuerpo:

| Campo | Tipo | Obligatorio | Notas |
|:-|:-|:-|:-|
| `consumida` | true o false | sí |  |

Ejemplo:

```json
{
  "consumida": true
}
```

| Código | Respuesta |
|:-|:-|
| 200 | Salió bien. `datos`: objeto con `seguimientoId` y `estado`. |
| 400 | La comida no es de hoy. Datos inválidos: los detalles dicen qué campo. |
| 401 | Falta el token, no es válido o venció. |
| 404 | Esa comida no está en tu seguimiento. No existe, o no es tuyo. |

## Qué devuelve

Los objetos que vienen en `datos`, y el que llega cuando hay un error.

### Alimento

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `nombre` | texto | El nombre de su tipo de alimento. |
| `unidadMedida` | `g`, `ml`, `unidad` |  |
| `porcionReferencia` | número | En g o ml. Si se mide por unidad, lo que pesa en promedio una unidad. |
| `esVegetariano` | true o false |  |
| `esVegano` | true o false |  |
| `activo` | true o false | Solo lo ve el admin: true solo si el alimento y su tipo están activos. |
| `tipoAlimentoId` | número |  |
| `variedad` | texto |  |
| `kcalPor100g` | número | Cada 100 g (o 100 ml). |
| `kcalPorPorcion` | número | Para una porción de referencia. |
| `nutrientes` | lista de objeto |  |
| `nutrientes[].id` | número |  |
| `nutrientes[].nombre` | texto |  |
| `nutrientes[].unidadMedida` | texto | g, mg, µg... |
| `nutrientes[].tipo` | `macro`, `micro` |  |
| `nutrientes[].cantidadPor100g` | número |  |
| `nutrientes[].cantidadPorPorcion` | número |  |

### AlimentoQueLoUsa

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `nombre` | texto | El nombre de su tipo de alimento. |
| `variedad` | texto |  |

### AlimentoResumen

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `nombre` | texto | El nombre de su tipo de alimento. |
| `unidadMedida` | `g`, `ml`, `unidad` |  |
| `porcionReferencia` | número | En g o ml. Si se mide por unidad, lo que pesa en promedio una unidad. |
| `esVegetariano` | true o false |  |
| `esVegano` | true o false |  |
| `activo` | true o false | Solo lo ve el admin: true solo si el alimento y su tipo están activos. |
| `tipoAlimentoId` | número |  |
| `variedad` | texto |  |
| `kcalPor100g` | número | Cada 100 g (o 100 ml). |
| `kcalPorPorcion` | número | Para una porción de referencia. |

### Comida

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `nombre` | texto |  |
| `descripcion` | texto |  |
| `codigoCompartir` | texto | No se guarda: lleva adentro la comida entera, así sirve aunque después se borre. Empieza con `C1.`, distingue mayúsculas y puede tener cientos de caracteres. |
| `cantidadAlimentos` | número |  |
| `calorias` | número |  |
| `tieneAlimentosDadosDeBaja` | true o false | Si es true, hay que sugerirle al usuario que cambie algún alimento. |
| `tieneAlimentosModificados` | true o false | Si es true, el admin cambió el valor nutricional de algún alimento y el usuario todavía no abrió la comida. |
| `esVegana` | true o false |  |
| `esVegetariana` | true o false |  |
| `alimentos` | lista de objeto | Cuánto aporta cada alimento. |
| `alimentos[].alimentoId` | número |  |
| `alimentos[].tipoAlimentoId` | número |  |
| `alimentos[].nombre` | texto |  |
| `alimentos[].variedad` | texto |  |
| `alimentos[].unidadMedida` | `g`, `ml`, `unidad` |  |
| `alimentos[].cantidadAlimento` | número |  |
| `alimentos[].calorias` | número |  |
| `alimentos[].nutrientes` | lista de objeto |  |
| `alimentos[].nutrientes[].id` | número |  |
| `alimentos[].nutrientes[].nombre` | texto |  |
| `alimentos[].nutrientes[].unidadMedida` | texto | g, mg, µg... |
| `alimentos[].nutrientes[].cantidad` | número | En la unidadMedida del nutriente. |
| `alimentos[].activo` | true o false | false si el alimento o su tipo están dados de baja: hay que sugerir cambiarlo. |
| `alimentos[].alimentoModificado` | true o false | Si el admin lo cambió desde la última vez que se abrió la comida. |
| `alimentos[].esVegano` | true o false |  |
| `alimentos[].esVegetariano` | true o false |  |
| `nutrientes` | lista de [NutrienteSumado](#nutrientesumado) | El total de toda la comida. |

### ComidaResumen

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `nombre` | texto |  |
| `descripcion` | texto |  |
| `codigoCompartir` | texto | No se guarda: lleva adentro la comida entera, así sirve aunque después se borre. Empieza con `C1.`, distingue mayúsculas y puede tener cientos de caracteres. |
| `cantidadAlimentos` | número |  |
| `calorias` | número |  |
| `tieneAlimentosDadosDeBaja` | true o false | Si es true, hay que sugerirle al usuario que cambie algún alimento. |
| `tieneAlimentosModificados` | true o false | Si es true, el admin cambió el valor nutricional de algún alimento y el usuario todavía no abrió la comida. |

### DiaDeSeguimiento

| Campo | Tipo | Notas |
|:-|:-|:-|
| `fecha` | fecha AAAA-MM-DD |  |
| `diaSemana` | `domingo`, `lunes`, `martes`, `miercoles`, `jueves`, `viernes`, `sabado` |  |
| `comidas` | lista de objeto |  |
| `comidas[].seguimientoId` | número |  |
| `comidas[].comidaDietaId` | número |  |
| `comidas[].comidaId` | número |  |
| `comidas[].nombre` | texto |  |
| `comidas[].horario` | texto | HH:MM, de 24 horas. |
| `comidas[].estado` | `pendiente`, `cumplido`, `omitido` |  |
| `comidas[].calorias` | número |  |
| `comidas[].tieneAlimentosDadosDeBaja` | true o false | Si es true, hay que sugerirle al usuario que cambie algún alimento. |
| `caloriasConsumidas` | número |  |
| `caloriasDelDia` | número |  |
| `nutrientesConsumidos` | lista de [NutrienteSumado](#nutrientesumado) |  |
| `comidasConsumidas` | número |  |
| `comidasDelDia` | número |  |
| `porcentajeDeComidas` | número | Qué parte de las comidas del día ya consumió. |
| `porcentajeDeCalorias` | número | Qué parte de las calorías del día ya consumió. |
| `dieta` | objeto o null | La dieta que sigue, o null. |
| `dieta.id` | número |  |
| `dieta.objetivoDieta` | texto |  |
| `kcalDiarias` |  | Las de la dieta que sigue, o null. |
| `macrosDiarios` | [MacrosDiarios](#macrosdiarios) o null | Los gramos por día de la dieta que sigue, o null. |
| `porcentajeDeKcalDiarias` | número | Qué parte de las kcalDiarias ya consumió. |

### Dieta

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `fechaCreacion` | fecha AAAA-MM-DD |  |
| `pesoObjetivo` | número | En kg. |
| `objetivoDieta` | texto |  |
| `duracionEnDias` |  | null si no tiene fecha de fin. |
| `codigoCompartir` | texto | No se guarda: lleva adentro la dieta entera, con sus comidas, días y horarios. Empieza con `D1.`, distingue mayúsculas y puede tener cientos de caracteres. |
| `seguida` | true o false | Si es la dieta que seguís. |
| `cantidadComidas` | número |  |
| `kcalDiarias` | número | Las que necesita el usuario por día (ver "Calorías diarias" en el README). |
| `macrosDiarios` | [MacrosDiarios](#macrosdiarios) |  |
| `semana` | lista de objeto |  |
| `semana[].diaSemana` | `domingo`, `lunes`, `martes`, `miercoles`, `jueves`, `viernes`, `sabado` |  |
| `semana[].comidas` | lista de objeto |  |
| `semana[].comidas[].id` | número | El de la comida en la dieta. Se manda en el PUT o PATCH para conservarla. |
| `semana[].comidas[].comidaId` | número |  |
| `semana[].comidas[].nombre` | texto |  |
| `semana[].comidas[].horario` | texto | HH:MM, de 24 horas. |
| `semana[].comidas[].calorias` | número |  |
| `semana[].comidas[].tieneAlimentosDadosDeBaja` | true o false | Si es true, hay que sugerirle al usuario que cambie algún alimento. |
| `semana[].calorias` | número |  |
| `semana[].diferencia` | número | Calorías del día menos kcalDiarias. |
| `semana[].porcentajeDiferencia` | número |  |
| `semana[].fueraDeMargen` | true o false | true si el día se aleja más de un 2,5% de las kcalDiarias. |
| `avisos` | lista de texto | En palabras, los días fuera de margen. No impiden guardar la dieta. |

### DietaResumen

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `fechaCreacion` | fecha AAAA-MM-DD |  |
| `pesoObjetivo` | número | En kg. |
| `objetivoDieta` | texto |  |
| `duracionEnDias` |  | null si no tiene fecha de fin. |
| `codigoCompartir` | texto | No se guarda: lleva adentro la dieta entera, con sus comidas, días y horarios. Empieza con `D1.`, distingue mayúsculas y puede tener cientos de caracteres. |
| `seguida` | true o false | Si es la dieta que seguís. |
| `cantidadComidas` | número |  |

### Error

Lo que devuelve la API cuando algo sale mal.

| Campo | Tipo | Notas |
|:-|:-|:-|
| `mensaje` | texto | Para mostrarle al usuario. |
| `detalles` | lista de objeto o objeto | Si los datos no son válidos (400), una lista con el `campo` y el `problema` de cada uno. Si hace falta confirmar (409), `{ "requiereConfirmacion": true }`. |
| `detalles.requiereConfirmacion` | `true` |  |

### MacrosDiarios

Gramos por día, enteros (ver "Calorías diarias" en el README).

| Campo | Tipo | Notas |
|:-|:-|:-|
| `proteinas` | número | 1,6 g por kg del último peso. |
| `grasas` | número | El 30% de las kcalDiarias (9 kcal por gramo). |
| `carbohidratos` | número | Las kcal que sobran (4 kcal por gramo). 0 si no sobra nada. |

### Nutriente

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `nombre` | texto |  |
| `unidadMedida` | texto | g, mg, µg... |
| `tipo` | `macro`, `micro` |  |

### NutrienteSumado

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `nombre` | texto |  |
| `unidadMedida` | texto | g, mg, µg... |
| `tipo` | `macro`, `micro` |  |
| `cantidad` | número | En la unidadMedida del nutriente. |

### PesoDelHistorial

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `fecha` | fecha AAAA-MM-DD |  |
| `peso` | número | En kg. |

### Sesion

| Campo | Tipo | Notas |
|:-|:-|:-|
| `token` | texto | JWT para el encabezado `Authorization: Bearer <token>`. |
| `usuario` | [Usuario](#usuario) |  |

### TipoAlimentoConVariedades

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `nombre` | texto |  |
| `unidadMedida` | `g`, `ml`, `unidad` |  |
| `porcionReferencia` | número | En g o ml. Si se mide por unidad, lo que pesa en promedio una unidad. |
| `esVegetariano` | true o false |  |
| `esVegano` | true o false |  |
| `activo` | true o false | Solo lo ve el admin. A los demás no les llegan los dados de baja. |
| `alimentos` | lista de objeto | Sus variedades. Quien no es admin no ve las dadas de baja, ni su `activo`. |
| `alimentos[].id` | número |  |
| `alimentos[].variedad` | texto |  |
| `alimentos[].kcalPor100g` | número |  |
| `alimentos[].activo` | true o false |  |

### Usuario

Nunca trae la contraseña.

| Campo | Tipo | Notas |
|:-|:-|:-|
| `id` | número |  |
| `nombres` | texto |  |
| `apellido` | texto |  |
| `email` | texto |  |
| `sexo` | `masculino`, `femenino` |  |
| `nivelActividad` | `bajo`, `medio`, `alto` |  |
| `esAdmin` | true o false |  |
| `peso` |  | En kg: el último del historial. |
| `altura` | número | En cm. |
| `fechaNacimiento` | fecha AAAA-MM-DD |  |
| `fechaRegistro` | fecha y hora |  |
