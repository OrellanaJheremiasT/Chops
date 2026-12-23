# P2-1 · Contrato HTTP de CHOPS

Referencia para las pantallas de CHOPS que consumen Spring. La base de todas las rutas de las tablas es `/api/v1`. En desarrollo, Vite reenvía las peticiones a Spring. En producción, el cliente antepone el origen configurado en `VITE_API_URL`. Pages bajo `/Chops/` usa datos demo cuando esa variable está vacía. Si falla una solicitud al backend, la web muestra el error. [Cliente HTTP](../apps/web/src/api/client.ts)

La API guarda los datos en memoria por instancia. Un reinicio borra el historial y los cierres. Ventas, inventario y mermas requieren sesión para consultar o escribir. Catálogo, ubicaciones y reportes conservan el acceso anterior. Si se pierde la respuesta de una escritura, consultar el historial antes de repetirla.

## Sesión de desarrollo

El perfil Spring `dev` habilita una cuenta local llamada `operator`. Al arrancar, el backend requiere una contraseña definida en `CHOPS_DEV_PASSWORD`. La sesión reside en memoria en el servidor, caduca tras 30 minutos de inactividad y se identifica mediante la cookie `JSESSIONID` con `HttpOnly` y `SameSite=Strict`. El navegador puede usar estas rutas bajo el mismo origen mediante el proxy de Vite.

| Método y ruta | Entrada | Respuesta |
| --- | --- | --- |
| POST /auth/login | JSON con `username` y `password` de texto, obligatorios | 200 con `{"username":"operator"}` y cookie de sesión. 400 por cuerpo inválido; 401 con `Invalid credentials` por credenciales incorrectas. |
| GET /auth/session | Cookie de la sesión iniciada | 200 con `{"username":"operator"}`. Una sesión ausente, desconocida o caducada devuelve Problem Detail 401 con `Session required`. |
| POST /auth/logout | JSON `{}` y cookie de sesión | 204 con cuerpo vacío. Invalida la sesión en el servidor. También devuelve 204 si ya estaba cerrada. |
| GET /auth/profile | Cookie de sesión | 200 con `fullName`, `storeName`, `email` y `photo`. |
| PUT /auth/profile | Perfil completo. Nombre y tienda de hasta 120 caracteres, correo de hasta 254 y foto JPEG como URL de datos o texto vacío. | 200 con el perfil guardado, 400 por datos inválidos o 409 por correo ocupado. |
| PUT /auth/password | `currentPassword` y `newPassword` de 12 a 128 caracteres para la nueva clave | 204 al cambiar la clave, 400 por contraseña actual incorrecta o datos inválidos. |
| POST /auth/register | JSON con `username` (3–32 letras ASCII, números, punto, guion o guion bajo) y `password` (12–128 caracteres) | 201 con el nombre en minúsculas y una sesión iniciada. 400 por datos inválidos y 409 si el nombre ya está registrado, sin distinguir mayúsculas. |

Todas las operaciones de `/sales`, `/inventory/**` y `/losses` requieren la cookie. Un cliente anterior que las llamaba sin sesión recibe 401 antes de que Spring lea o modifique el inventario. Para migrar el cliente, iniciar sesión y conservar la cookie en las llamadas siguientes. El perfil predeterminado también exige sesión en estos recursos; la cuenta de prueba se habilita con el perfil `dev`. Los reportes públicos todavía incluyen resúmenes de ventas y existencias.

El registro web también admite un correo en `username` (hasta 254 caracteres). En ese caso requiere `fullName` y `storeName` de hasta 120 caracteres cada uno. El booleano opcional `updates` guarda la preferencia de novedades. El acceso admite el correo o un usuario existente, seguido de la contraseña. Las cuentas se guardan en memoria hasta reiniciar la API. En **Cuenta → Cerrar sesión** se finaliza el acceso. La bienvenida de Pages ofrece acceso a la demo local.

Para probarlo en PowerShell 7, desde `services/api`, elige una contraseña local. El perfil de desarrollo solo se activa para esta ejecución:

```powershell
$env:CHOPS_DEV_PASSWORD = Read-Host 'Contraseña local de operator' -MaskInput
try {
    .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev" "-Dspring-boot.run.arguments=--server.address=127.0.0.1"
} finally {
    Remove-Item Env:CHOPS_DEV_PASSWORD
}
```

Para probarlo desde la web, inicia Vite con `npm run dev` en `apps/web` y abre [Iniciar sesión](http://localhost:5173/login). Introduce `operator` y la contraseña elegida al arrancar Spring. La pantalla confirma la sesión consultando la ruta protegida y vuelve a reconocer al usuario al recargar. El menú de desarrollo también incluye el enlace. La demo estática de Pages conserva su acceso habitual.

Para comprobar los códigos HTTP desde otra terminal PowerShell 7, ejecuta el recorrido. La primera lectura devuelve 401. Después de introducir la misma contraseña, el login y la lectura con la cookie devuelven 200. Una lectura independiente sigue devolviendo 401.

```powershell
$auth = 'http://127.0.0.1:8080/api/v1/auth'
(Invoke-WebRequest "$auth/session" -SkipHttpErrorCheck).StatusCode
$body = @{ username = 'operator'; password = Read-Host 'Contraseña' -MaskInput } | ConvertTo-Json
try {
    (Invoke-WebRequest "$auth/login" -Method Post -ContentType application/json -Body $body -SessionVariable operador).StatusCode
} finally {
    Remove-Variable body
}
Invoke-RestMethod "$auth/session" -WebSession $operador
(Invoke-WebRequest "$auth/session" -SkipHttpErrorCheck).StatusCode
```

## Formato HTTP y errores

La web envía `Accept: application/json` y, al enviar un cuerpo, `Content-Type: application/json`. Las respuestas correctas contienen JSON salvo el borrado, que devuelve 204 con cuerpo vacío. Los listados son arrays sin paginación y pueden devolver `[]`. Los identificadores de catálogo, ubicación, venta y movimiento son enteros JSON. Los instantes se serializan en ISO 8601 UTC. Los importes se expresan en unidades monetarias decimales salvo los campos que indican céntimos.

Spring devuelve los errores de validación y dominio como Problem Detail (`application/problem+json`). La web usa el estado HTTP y el texto de `detail`. Si falta ese texto, usa `HTTP <estado>`. Un error de red puede ocurrir sin respuesta HTTP. Ejemplo de una salida con saldo insuficiente:

```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "Insufficient stock",
  "instance": "/api/v1/inventory/movements"
}
```

**400** indica JSON ilegible, campos inválidos, parámetros numéricos mal formados o una combinación de campos inválida. **404** indica un recurso o referencia inexistente. **409** indica que la operación entra en conflicto con el estado actual. Los textos de dominio citados abajo conservan el inglés y la puntuación del backend porque la web interpreta varios de ellos. Los fallos de deserialización o de validación del DTO pueden producir un detalle genérico de Spring. [Manejador de errores](../services/api/src/main/java/com/stockflow/shared/ApiExceptionHandler.java)

## Salud, catálogo y ubicaciones

`GET /health` devuelve 200. El indicador de conexión comprueba `status`, `application` y que `version` sea texto. Respuesta actual: `{"status":"UP","application":"Chops API","version":"1.0.0"}`.

Las colecciones `/products`, `/branches` y `/locations` comparten este patrón. En la tabla, **R** representa el recurso devuelto y **E** los campos de entrada definidos debajo.

| Método y ruta relativa | Entrada | Respuesta | Errores de dominio o validación |
| --- | --- | --- | --- |
| GET colección | — | 200 · R[] | — |
| GET colección/{id} | ID en la ruta | 200 · R | 404 si falta el recurso |
| POST colección | E | 201 · R y cabecera `Location` con la ruta del recurso | 400 validación, 409 duplicado, 404 si la sucursal referenciada no existe |
| PUT colección/{id} | E completo | 200 · R | 400 validación, 404 recurso o referencia, 409 conflicto |
| DELETE colección/{id} | ID en la ruta | 204 | 404 recurso ausente, 409 historial protegido o área activa obligatoria |

| Recurso | Campos de entrada | Campos de respuesta |
| --- | --- | --- |
| Producto | `name` texto (1–150), `category` texto (1–100), `price` decimal ≥ 0 (10 enteros, hasta 2 decimales), `variants` array de 1–100 variantes, `revision` texto opcional | `id`, `name`, `category`, `price`, `variants`, `revision` opaca |
| Variante, dentro de `variants` | `sku` texto (1–64), `name` texto (1–100), `barcode` texto opcional (hasta 64) | `sku` normalizado, `name`, `barcode` (cadena vacía si carece de código) |
| Sucursal | `name` texto (1–120), `address` texto (1–240), `active` booleano | Campos de entrada más `id` |
| Ubicación | `name` texto (1–120), `description` texto opcional (hasta 240), `type` = `exhibition` o `warehouse`, `branchId` entero opcional o nulo, `active` booleano | `id`, `name`, `description`, `type`, `branchId`, `active` |

El catálogo recorta y convierte los SKU a mayúsculas. El código de barras viaja como texto para conservar ceros iniciales. Al editar una variante del mismo SKU, omitir `barcode` conserva el anterior y enviar `""` lo borra. La web devuelve en el PUT la `revision` que recibió al leer el producto. Una revisión obsoleta devuelve 409 con `Product has changed`. Los clientes anteriores pueden omitirla. Otros conflictos son `SKU already exists: <SKU>`, `Barcode already exists: <código>`, `Cannot remove a SKU with inventory history` y `Cannot delete a product with inventory history`.

Crear una sucursal crea sus ubicaciones iniciales de exhibición y almacén. Una exhibición requiere sucursal (400, `Exhibition must belong to a branch`). Un almacén central admite `branchId: null`. Un nombre duplicado devuelve 409 con `A branch with this name already exists` o `Location name already exists in this branch`. Al modificar ubicaciones, `Each branch must retain an active exhibition and warehouse` protege las áreas obligatorias. El historial impide borrar recursos referenciados y cambiar el tipo o sucursal de una ubicación con movimientos. El stock impide desactivar una ubicación o sucursal con saldo. Las referencias inexistentes producen `Product not found`, `Branch not found` o `Storage location not found`.

## Inventario, caja y mermas

| Método y ruta | Entrada | Respuesta correcta | Errores principales |
| --- | --- | --- | --- |
| GET /inventory/balances | Filtros opcionales `branchId`, `locationId`, `sku` | 200 · Saldo[]; incluye cero para variantes sin movimientos | 404 si el filtro referencia un recurso inexistente |
| GET /inventory/movements | Filtros opcionales `sku`, `locationId` (origen o destino) | 200 · Movimiento[], más recientes primero | Una búsqueda sin coincidencias devuelve 200 y lista vacía |
| POST /inventory/movements | Registro de movimiento | 201 · Movimiento | 400 cantidad o extremos, 404 SKU o ubicación, 409 actividad, saldo o límite |
| GET /inventory/counts | — | 200 · Conteo[] | — |
| POST /inventory/counts | Registro de conteo | 201 · Conteo | 400 cantidad, 404 referencia, 409 actividad, límite o discrepancia con el saldo esperado |
| GET /sales | — | 200 · Venta[] | — |
| POST /sales | Registro de venta | 201 · Venta | 400 líneas o pago, 404 referencia, 409 precio, ubicación o stock |
| GET /losses | — | 200 · Merma[] | — |
| POST /losses | Registro de merma | 201 · Merma | 400 cantidad o clasificación, 404 referencia, 409 actividad o stock |

- **Saldo.** `{sku, locationId, branchId, locationType, quantity}`. El SKU es texto, `branchId` admite nulo y `locationType` usa los tipos de ubicación del catálogo. Las cantidades representan unidades enteras. El inventario total admite hasta 9 007 199 254 740 991 unidades.
- **Movimiento.** Enviar `{kind, sku, fromLocationId, toLocationId, quantity, reason}`. `quantity` es un entero positivo; `2.0` representa dos unidades y `1.7` devuelve 400. `reason` es texto opcional de hasta 240 caracteres. `IN` requiere solo destino, `OUT` solo origen y `TRANSFER` ambos, distintos. El extremo sin uso se omite o se envía nulo. La respuesta añade `id` y `createdAt`. Un traslado modifica ambos saldos y conserva el total del SKU.
- **Conteo.** Enviar `{sku, locationId, expected, counted, note}`. Los dos saldos son enteros entre cero y el límite del inventario. `note` es opcional (250 caracteres). Devuelve `{id, createdAt, sku, fromLocationId, toLocationId, previous, counted, reason}`. El ID coincide con el movimiento de ajuste. El extremo de origen identifica una disminución y el de destino un aumento. El saldo obsoleto devuelve `Stock changed. Review the count before saving.`; un conteo sin diferencia devuelve `Physical count matches recorded stock. No adjustment needed.`. Ambos son 409 sin ajuste.
- **Venta.** Enviar `{locationId, lines, method, paid}` con al menos una línea `{sku, quantity, unitPrice}`. La ubicación debe ser una exhibición activa. La cantidad es positiva y el precio mostrado admite hasta dos decimales. `cash` exige cubrir el total y `card` exige el importe exacto. `paid` admite hasta 13 dígitos enteros y dos decimales. Devuelve `{id, createdAt, locationId, lines, total, method, paid, change}` y añade `subtotal` a cada línea. El servidor valida todas las líneas antes de descontar stock. Pago inválido: 400, `Invalid payment amount`. Precio obsoleto: 409, `The catalog changed. Review the cart before paying.`.
- **Merma.** Enviar `{sku, locationId, quantity, reason, note}`. La cantidad es positiva. Los valores exactos de `reason` son `Expired`, `Quality`, `Damaged`, `Confirmed Theft` y `Other`; `note` es opcional (250 caracteres). Devuelve `{id, createdAt, sku, fromLocationId, quantity, reason, note}`. La merma genera una salida en la ubicación indicada.

Los rechazos de inventario conservan saldos e historial. Los detalles de dominio incluyen `SKU not found: <SKU>` (404) y `Location is inactive`, `Branch is inactive`, `Sale location must be an exhibition`, `Insufficient stock` y `Stock quantity limit exceeded` (409).

### Ejemplo de transferencia

Supongamos que existen el SKU `CAFE-250`, el almacén 11 con cinco unidades y la exhibición 12 con cero. Enviar este cuerpo a `POST /api/v1/inventory/movements`:

```json
{"kind":"TRANSFER","sku":"CAFE-250","fromLocationId":11,"toLocationId":12,"quantity":2,"reason":"Reposición"}
```

La respuesta 201 contiene el movimiento registrado. El ID y el instante de este ejemplo son ilustrativos.

```json
{"id":8,"createdAt":"2026-12-21T15:00:00Z","kind":"TRANSFER","sku":"CAFE-250","fromLocationId":11,"toLocationId":12,"quantity":2,"reason":"Reposición"}
```

Consultar `GET /api/v1/inventory/balances?sku=CAFE-250` muestra tres unidades en 11 y dos en 12. Intentar después trasladar cuatro desde 11 devuelve el 409 del ejemplo inicial y conserva ambos saldos.

## Reportes y cierres

| Método y ruta | Entrada | Respuesta correcta | Errores principales |
| --- | --- | --- | --- |
| GET /reports | — | 200 · Reporte | — |
| GET /reports/closings | — | 200 · Cierre[], más recientes primero | — |
| POST /reports/closings | `{name, start, end, timeZone, lastMovementId}` | 201 · Cierre | 400 período o zona, 409 período duplicado o historial modificado |

**Reporte.** `{products, branches, locations, balances, operations}`. Los cuatro primeros campos son arrays de los recursos definidos arriba. Cada elemento de `operations` contiene `id` (texto del ID de movimiento), `createdAt`, `kind` (`in`, `out`, `transfer`, `loss` o `count`), `sku`, `quantity`, `from`, `to`, `reason`, `fromLocationId`, `toLocationId` y `receiptId`. Los extremos sin uso son nulos. `from` y `to` describen tipos de ubicación. Una venta es una salida vinculada por `receiptId` (`CH-<id de venta>`) y lleva `unitCents` con el precio original en céntimos. En otras operaciones `receiptId` es nulo. Solo los conteos incluyen `previous` y `counted`.

**Crear cierre.** Enviar un nombre de hasta 80 caracteres, fechas inclusivas `YYYY-MM-DD`, zona horaria del navegador (p. ej. `America/Lima`) y el ID numérico del movimiento más reciente al leer el reporte, o cero con historial vacío. Devuelve `{id, name, start, end, timeZone, createdAt, operations, stockSnapshot, locationBalances}`. El ID es un UUID de texto. `operations` recoge los movimientos del período según esa zona. `stockSnapshot` agrupa los saldos por SKU como `{"CAFE-250":{"exhibition":2,"warehouse":3}}` y `locationBalances` contiene el detalle de Saldo[]. Ambos reflejan las existencias al crear el cierre.

Un intervalo invertido devuelve `Choose a valid period.` y una zona desconocida devuelve `Invalid time zone` (400). Repetir las fechas devuelve `This period has already been closed.`; si el historial avanzó desde la lectura, devuelve `Stock changed. Review the report before closing.` (409).

## Verificación

Los [clientes de la web](../apps/web/src/api) muestran qué peticiones envía cada pantalla. Las [pruebas HTTP de operaciones](../services/api/src/test/java/com/stockflow/inventory/controller/OperationsHttpTest.java), [cantidades](../services/api/src/test/java/com/stockflow/inventory/controller/InventoryQuantityHttpTest.java) y [reportes](../services/api/src/test/java/com/stockflow/reports/controller/ReportHttpTest.java) comprueban solicitudes, respuestas y rechazos. Las [pruebas de la web](../apps/web/tests) cubren los clientes y la selección API/demo. Los comandos para repetirlas están en el [README](../README.md#quality-checks).
