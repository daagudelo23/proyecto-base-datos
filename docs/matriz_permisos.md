# Matriz de permisos – RutasVenezuela

Implementada en `db/03_seguridad.sql`. Cinco roles (grupos sin login) y una cuenta de servicio.

| Rol | Quién es | Cuenta de demostración |
|---|---|---|
| `rol_admin` | Administrador / soporte técnico | `u_admin` |
| `rol_funcionario` | Institución / funcionario público patrimonial | `u_funcionario` |
| `rol_guia` | Guía o baquiano | `u_guia` |
| `rol_comercio` | Comercio aliado | `u_comercio` |
| `rol_visitante` | Turista o ciudadano | `u_visitante` |
| (cuenta `app_backend`) | La API; sin privilegios propios, asume un rol con `SET ROLE` | `app_backend` |

Las contraseñas de las cuentas `u_*` y `app_backend` son solo de demostración local (ver el script).

## Privilegios de sistema

| Privilegio | Quién |
|---|---|
| `CONNECT` a la base `rutasvenezuela` | Los 5 roles y `app_backend` (nadie más) |
| `CREATEROLE` (crear y gestionar cuentas) | Solo `rol_admin` |
| `CREATE` en el esquema `public` | Nadie |

## Privilegios sobre objetos

C = crear (INSERT), L = leer (SELECT), A = actualizar (UPDATE), B = borrar (DELETE).
"propio" = solo sus filas (seguridad por filas, RLS).

| Objeto | Admin | Funcionario | Guía | Comercio | Visitante |
|---|---|---|---|---|---|
| Estado, municipio, parroquia, ubicación, categoría | CLAB | CLAB | L | L | L |
| Hito, clasificación, actividades, anclajes, recursos 3D | CLAB | CLAB | L | L | L |
| Vías, modalidades, paradas | CLAB | CLAB | L | L | L |
| Rutas fijas e itinerarios | CLAB | CLAB | CLAB propias | L | L |
| Rutas dinámicas e itinerarios | CLAB | L | L | L | CLAB propias |
| Servicios y su vínculo con rutas | CLAB | L | L | CLAB propios | L |
| Experiencias promocionales | CLAB | L | L | CLAB propias | L |
| Incidencias | CLAB | L, A, B, C (verifica y cierra) | C (reporta), L | C (reporta), L | C (reporta), L |
| Evaluaciones de experiencia | CLAB | L | L | L | C, A, B propias; L todas |
| Visitas a hitos, recorridos realizados | CLAB | L (estadísticas) | – | – | C, L propios (recorridos también A) |
| Credenciales digitales | CLAB | L (estadísticas) | L y A (solo canje) las que valida | L y A (solo canje) las que valida | C, L propias; A solo para cancelar |
| Perfil de visitante y necesidades de accesibilidad | CLAB | – | – | – | L, A propios (necesidades: CAB) |
| Comercio (cuenta bancaria y permiso sanitario) | CLAB | – | – | – | – |
| Usuarios (incluye `clave_hash`) | CLAB | – | – | – | – |

"–" significa sin acceso. Los roles de negocio nunca leen `usuario`, ni la cuenta bancaria ni el
permiso de los comercios.

## Procedimientos y funciones

| Objeto | Quién puede ejecutarlo |
|---|---|
| `eliminar_hito`, `eliminar_via`, `eliminar_parada` | Admin, funcionario |
| `quitar_item_itinerario` | Admin, funcionario, guía, visitante (solo en rutas propias por RLS) |
| `vencer_credenciales`, `hash_clave` | Admin |
| `autenticar_usuario`, `registrar_visitante` | Solo `app_backend` |
| `usuario_actual`, `hora_en_rango`, `parada_disponible_transbordo`, `incidencia_vigente` | Todos los roles |

## Cómo la API usa los roles

1. Se conecta como `app_backend`.
2. Autentica con `autenticar_usuario(identificador, clave)`, que devuelve `id_usuario` y `perfil`.
3. En cada transacción ejecuta `SET LOCAL ROLE rol_<perfil>` y `SET LOCAL app.id_usuario = <id>`.
4. Desde ahí, PostgreSQL aplica privilegios y seguridad por filas; la API no necesita filtrar a mano.

## Pruebas realizadas

59 casos probados contra la base (positivos y negativos por rol): lectura permitida y denegada, filas
propias vs. ajenas, permisos por columna, canje de credenciales, autenticación y registro.
