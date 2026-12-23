# Informe de CHOPS

**Guía funcional, técnica y de entrega**  
**Corte de la revisión:** 23 de diciembre de 2026 · `dev` en `29a144f`  
**Proyecto:** inventario y ventas para tiendas de conveniencia y pequeños comercios

## Cómo leer el informe

Este documento explica el uso, la arquitectura y la operación del proyecto. El [seguimiento P1–P3](informe-chops-plan.md) contiene las 32 tareas oficiales, cada subtarea de la especificación y la evidencia o el requisito que falta. El [mapa del repositorio](informe-chops-archivos.md) explica la función de cada archivo versionado en el corte revisado.

## Estado actual

CHOPS permite crear un catálogo, distribuir stock entre exhibición y almacén, registrar movimientos, vender desde caja, registrar mermas, conciliar conteos físicos y consultar o exportar reportes. Una venta confirmada descuenta existencias y deja una salida vinculada al comprobante. Las pantallas operativas usan una fuente común dentro de cada modo, por lo que el efecto de una operación se refleja al volver a consultar inventario o reportes.

El alcance del MVP es la operación de tienda con caja simulada. La facturación electrónica, los pagos reales, las devoluciones, el control avanzado de lotes, las compras a proveedores y la contabilidad quedan fuera del plan P1–P3. El nombre inicial fue StockFlow. El producto actual se llama CHOPS y conserva `com.stockflow` como paquete Java.

El prototipo P1 está operativo y cuenta con una verificación de aceptación registrada. P2 ya ofrece una API REST y una sesión de desarrollo. Quedan requisitos de autorización por empresa y rol, documentación OpenAPI y pruebas vinculadas a esos requisitos. P3 requiere PostgreSQL, migraciones, persistencia y aceptación integral sobre ese almacenamiento. Parte del trabajo de P3 tiene precedentes en memoria, como la prueba de ventas concurrentes y los datos de ejemplo del navegador. El [seguimiento detallado](informe-chops-plan.md#resumen-de-las-32-tareas) acredita 14 tareas cumplidas, 10 parciales y 8 pendientes.

| Entorno | Fuente de datos | Duración y acceso |
| --- | --- | --- |
| GitHub Pages bajo `/Chops/` | Catálogo, ubicaciones, operaciones y cierres de la demo del navegador. | Se conservan en el almacenamiento de ese origen y perfil. Se abre desde **Abrir demo** y funciona sin cuenta. |
| Vite en desarrollo | API Spring a través del proxy `/api`, por defecto en `localhost:8080`. | Los registros viven en la instancia de Spring. Para entrar desde la web se usa el perfil `dev`. |
| Compilación con `VITE_API_URL` | API Spring en el origen configurado al compilar. | Tiene los mismos límites de memoria y sesión de Spring. Se requiere un despliegue compatible con la política de cookies y CORS. |

Los datos de la demo y los de la API son independientes. Si falla una solicitud, la web presenta el error y permanece en modo API. Reiniciar Spring reinicia cuentas de desarrollo, catálogos creados, saldos, historial y cierres. Un archivo descargado sirve como registro de consulta y el repositorio carece de un flujo de restauración de ese archivo. [README](../README.md) · [Contrato HTTP](contrato-api-v1.md) · [Cliente HTTP](../apps/web/src/api/client.ts)

## Conceptos del negocio

| Concepto | Qué representa en CHOPS |
| --- | --- |
| Producto y variante | El producto agrupa presentaciones. Por ejemplo, «Café» puede tener «250 g» y «500 g». Cada variante se opera por su SKU. En el contrato actual el precio pertenece al producto. |
| SKU y código de barras | El SKU identifica una variante, se recorta y se convierte a mayúsculas. El código de barras es opcional y se almacena como texto para conservar ceros iniciales. Los códigos presentes deben ser únicos en el catálogo actual. |
| Sucursal y ubicación | La sucursal representa la tienda. Sus ubicaciones pueden ser de exhibición o almacén. Un almacén central puede carecer de sucursal. La caja vende desde una exhibición activa. |
| Saldo | Cantidad de una variante en una ubicación. Un SKU puede tener 15 unidades en almacén y 5 en exhibición simultáneamente. |
| Movimiento | Evento que explica una entrada, salida o transferencia. Una transferencia incluye los dos extremos en un registro. Una venta, merma o conteo con diferencia también tiene un movimiento asociado. |
| Merma y conteo | La merma registra una causa conocida y descuenta stock. El conteo compara lo registrado con lo observado. Un faltante sin explicación se registra como diferencia de conteo y el robo confirmado tiene su propia clasificación. |
| Cierre de período | Copia de las operaciones del período y de los saldos que existían al crear el cierre, con detalle por ubicación. El saldo guardado corresponde al momento de creación, incluso si el período corresponde a fechas anteriores. |
| Empresa y rol | El plan usa una empresa como ámbito de datos y una membresía para asignar rol y sucursales. En `dev` ya hay cuentas de sesión, mientras que los datos operativos todavía forman un ámbito compartido. |

## Pantallas y recorrido de trabajo

Las rutas se muestran relativas a la aplicación. En Pages se antepone `/Chops`.

| Ruta | Uso |
| --- | --- |
| `/`, `/login`, `/register` | Bienvenida y, en modo API, entrada y registro. La bienvenida enlaza al proyecto y permite abrir la demo en Pages. |
| `/dashboard` | Indicadores de venta, existencias, alertas y mermas. Permite configurar el umbral de stock bajo y trabajar con el filtro de sucursal disponible. |
| `/products` | Consulta, creación y edición de productos y variantes. Incluye búsqueda, categorías e información de existencias. El historial protege los SKU ya usados. |
| `/locations` | Administra sucursales y ubicaciones. Crear una sucursal crea su exhibición y almacén iniciales. |
| `/inventory` | Consulta existencias por variante con filtros de sucursal, ubicación, tipo y disponibilidad. El umbral distingue unidades bajas de agotado. |
| `/inventory/count` | Registra una cantidad observada. Si cambia el saldo durante el conteo o la cantidad observada coincide con el registro, el ajuste se rechaza. Cero es un conteo válido. |
| `/checkout` | Selecciona exhibición, busca variantes, arma el carrito y confirma efectivo o tarjeta simulada. Muestra comprobante y ventas recientes. |
| `/stock-movements` | Registra recepción, salida o traslado y consulta el historial. Disponible en ambos modos. |
| `/losses` | Registra y consulta mermas por caducidad, calidad, daño, robo confirmado u otro motivo. |
| `/reports` | Filtra operaciones, resume resultados, descarga CSV/JSON y guarda cierres. Cada cierre comprende el período y una copia del stock actual. |
| `/account` | En modo API, edita datos del perfil, foto y contraseña. El menú ofrece cerrar sesión. |

### Ejemplo de principio a fin

1. En **Productos**, crea «Café» a S/ 4,50, con la variante «250 g», el SKU `CAFE-250` y el código `000123`. Busca por SKU y por el código completo para comprobar que apuntan a la misma variante.
2. En **Ubicaciones**, crea una sucursal. En **Movimientos**, recibe 20 unidades en su almacén y transfiere 5 a su exhibición. En **Inventario** deben aparecer 15 en almacén, 5 en exhibición y 20 en total.
3. En **Caja**, selecciona esa exhibición. Vende 3 unidades. El comprobante totaliza S/ 13,50 y el saldo queda en 15 de almacén y 2 de exhibición. El historial refleja la salida y Reportes puede atribuirla a la venta.
4. Intenta sacar 3 unidades desde esa exhibición. La operación se rechaza y siguen las mismas 2 unidades con el mismo historial. Caja también limita la cantidad que se puede añadir.
5. En **Conteo**, indica 1 unidad física donde el sistema registra 2. Al aceptar, se genera un ajuste de una unidad por faltante. En **Reportes** filtra por la sucursal, comprueba las operaciones y descarga un CSV de consulta o un JSON. [Acta de aceptación P1](p1-11.md)

## Arquitectura y reglas

```text
React Router → página → cliente tipado de apps/web/src/api → HTTP /api/v1
             │                                               ↓
             │                                   controlador Spring y DTO
             │                                               ↓
             │                                   servicio Java y estado en RAM
             │
             └─ Modo demo → contexto y reglas de demo → almacenamiento del navegador
```

**Web.** `main.tsx` monta React con React Router. `App.tsx` instala el idioma, el tema, las confirmaciones, la navegación y la protección de sesión. Las páginas coordinan formularios y muestran carga, errores y resultados. `features` concentra cálculos de stock y reportes. `components` reúne controles y patrones reutilizables. El cliente HTTP incluye la cookie, admite abortar lecturas y convierte los Problem Detail en errores tipados. Las páginas y los hooks que cargan datos descartan resultados de solicitudes que ya perdieron vigencia. [Aplicación](../apps/web/src/App.tsx) · [Lecturas de API](../apps/web/src/components/useApiSnapshot.ts)

**API.** Cada área tiene su controlador y servicio. El controlador recibe HTTP y valida las entradas. Los servicios validan disponibilidad, cambios que afectarían al historial y coherencia de referencias. `InventoryService` mantiene saldos por `StockKey(sku, locationId)` y el historial. Su sección crítica coordina la escritura de inventario con operaciones dependientes, como venta, merma y cambios de catálogo o ubicación con referencias. Es coherencia de proceso y se pierde al reiniciar. [Servicio de inventario](../services/api/src/main/java/com/stockflow/inventory/service/InventoryService.java)

**Cantidades y dinero.** Una operación común exige cantidades enteras positivas. El conteo permite cero. `2.0` equivale a 2, `1.7` se rechaza por HTTP con 400. El stock agregado está limitado a 9 007 199 254 740 991 para conservar exactitud en el navegador. Java calcula importes con `BigDecimal` y la demo usa céntimos enteros en operaciones monetarias. La venta valida el precio actual, valida todas las líneas y registra el precio aceptado. El efectivo debe cubrir el total y la tarjeta simulada debe igualarlo. [Contrato de operaciones](contrato-api-v1.md#inventario-caja-y-mermas)

**Historia y cierres.** Una transferencia válida descuenta y suma exactamente lo mismo. Los conflictos por saldo, precio obsoleto o ubicación inactiva se rechazan antes de generar una operación parcial. Una salida manual se distingue de una venta por el vínculo con el comprobante. El cierre usa fechas inclusivas en una zona horaria y verifica el ID de movimiento más reciente antes de guardar. El reporte de mermas de API carece de estimaciones de costo porque el catálogo actual carece de costo unitario. [Contrato de reportes](contrato-api-v1.md#reportes-y-cierres)

**Demo local.** Los catálogos, el historial y los saldos se leen desde claves versionadas. El libro de operaciones coordina escrituras entre pestañas mediante Web Locks, disponibles en un contexto seguro como HTTPS o localhost. Lee de nuevo bajo el bloqueo y publica el estado después de guardar. La migración demo conserva datos de versiones anteriores que agrupaban existencias por tipo y los reasigna a ubicaciones físicas. El estado operativo y las preferencias del navegador tienen claves distintas. [Libro demo](../apps/web/src/demo/stockLedger.ts) · [Migración demo](../apps/web/src/demo/migrateStock.ts)

### Sesión y permisos actuales

Con el perfil Spring `dev` se puede entrar como `operator` o crear una cuenta de desarrollo. Las credenciales se verifican con el proveedor de autenticación de Spring Security y la sesión reside en el servidor. La cookie `JSESSIONID` usa `HttpOnly` y `SameSite=Strict`. La sesión caduca tras 30 minutos de inactividad y el cierre de sesión la invalida. La API exige sesión en ventas, inventario y mermas, incluso en lecturas. Catálogo, ubicaciones, salud y reportes conservan el acceso público. La web restringe las rutas de la aplicación por sesión. La matriz de permisos por rol, el aislamiento de empresas y la validación de su ámbito por sucursal corresponden a P2-3. [Contrato de sesión](contrato-api-v1.md#sesión-de-desarrollo) · [Interceptor de sesión](../services/api/src/main/java/com/stockflow/auth/StockSessionConfig.java)

### API para quien integra un cliente

Todas las rutas siguientes se prefijan con `/api/v1`. El [contrato HTTP](contrato-api-v1.md) incluye DTO, campos, filtros, ejemplos JSON y los textos de error que consume la web.

| Recurso | Operaciones disponibles |
| --- | --- |
| `/health` | GET de salud. |
| `/auth/login`, `/auth/register`, `/auth/logout` | POST en perfil `dev`. |
| `/auth/session`, `/auth/profile`, `/auth/password` | GET de sesión, GET/PUT de perfil, PUT de contraseña. |
| `/products`, `/branches`, `/locations` | GET de colección y por ID, POST, PUT y DELETE. Las variantes viajan dentro de `products`. |
| `/inventory/balances` | GET con filtros `sku`, `branchId` y `locationId`. |
| `/inventory/movements` | GET con filtros `sku` y `locationId`, POST con `IN`, `OUT` o `TRANSFER`. |
| `/inventory/counts`, `/sales`, `/losses` | GET de historial y POST de registro. |
| `/reports`, `/reports/closings` | GET de reporte, GET/POST de cierres. |

Las respuestas correctas suelen ser 200, 201 al crear y 204 sin cuerpo al borrar o cerrar sesión. Los errores de dominio se expresan mediante Problem Detail. 400 indica entrada inválida, 401 sesión ausente o credenciales incorrectas, 404 referencia inexistente y 409 conflicto con el estado actual. Un fallo de red puede ocurrir después de que el servidor guarde una escritura. Como una segunda solicitud puede duplicar el efecto, se consulta el historial antes de reintentar una operación cuya confirmación se perdió.

## Arranque y comprobaciones

Requisitos del código revisado: Git, Node 24, npm y JDK 25. El plan de noviembre mencionaba Java 21 y la configuración vigente exige 25. Maven Wrapper viene incluido. Desde `services/api` en PowerShell 7:

```powershell
$env:CHOPS_DEV_PASSWORD = Read-Host 'Contraseña local de operator' -MaskInput
try {
  .\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=dev' '-Dspring-boot.run.arguments=--server.address=127.0.0.1'
} finally {
  Remove-Item Env:CHOPS_DEV_PASSWORD
}
```

La API local usa `http://localhost:8080` y se comprueba con `GET /api/v1/health`. En otra terminal, desde `apps/web`:

```powershell
npm.cmd ci
npm.cmd run dev
```

Abre `http://localhost:5173/`, selecciona **Iniciar sesión** y usa `operator` con la contraseña elegida. Si Spring usa otro puerto, establece `CHOPS_DEV_PROXY_TARGET` con el origen correspondiente antes de iniciar Vite. Para preparar la demo local, compila con `VITE_API_URL` vacía y ejecuta `npm.cmd run preview`. Abre `/Chops/` en la dirección que indique Vite. En Pages, el workflow copia `index.html` a `404.html` para que React Router pueda resolver rutas profundas al recargarlas.

| Variable | Dónde se lee | Función |
| --- | --- | --- |
| `CHOPS_DEV_PASSWORD` | Spring con perfil `dev` | Contraseña inicial de `operator`. |
| `CHOPS_DEV_PROXY_TARGET` | Vite en desarrollo | Origen del proxy `/api`. Predeterminado `http://localhost:8080`. |
| `VITE_API_URL` | Vite al compilar para producción | Origen de API. Al estar vacía se activa la demo. |
| `CHOPS_CORS_ALLOWED_ORIGINS` | Spring | Lista de orígenes admitidos, separados por comas. La opción vacía mantiene acceso de navegador del mismo origen. |

Para verificar web, ejecuta `npm.cmd ci`, `npm.cmd run lint`, `npm.cmd test` y `npm.cmd run build` en `apps/web`. Para verificar API, ejecuta `.\mvnw.cmd clean verify` en `services/api`. En Linux usa `npm` y `./mvnw`. Las reglas de contribución piden partir de `dev`, comprobar el diff y los contratos, registrar las pruebas y obtener autorización para commits, pushes y PR. [README](../README.md) · [Reglas del repositorio](../AGENTS.md)

## Evidencia de aceptación

| Prueba del plan | Evidencia en el corte revisado |
| --- | --- |
| T-01 · Búsqueda de variante | El acta P1 registra SKU exacto, código con ceros y distinción entre `000123` y `0001234`. |
| T-02 · Saldo por almacén | El acta registra 13 y 2 unidades independientes para el mismo SKU tras un traslado. |
| T-03 · Venta | El recorrido prueba 10 → 7, comprobante de S/ 13,50 y salida vinculada. |
| T-04 · Stock insuficiente | El recorrido y los tests cubren rechazo y conservación de saldos e historial. |
| T-05 · Concurrencia | `SaleServiceTest` cubre concurrencia de ventas sobre el servicio en memoria. Queda la prueba concurrente contra PostgreSQL. |
| T-06 · Multiempresa | Pendiente de identidades, membresías y filtros por empresa. |
| T-07 · Transferencia | El acta y las pruebas de inventario cubren conservación del total y trazabilidad de los dos extremos. |
| T-08 · Reinicio con datos | Pendiente. El almacenamiento actual de Spring se reinicia con el proceso. |
| T-09 · Reintento idempotente | Pendiente de una clave de idempotencia aceptada y almacenada por operación. |
| T-10 · Seguridad | Los tests HTTP cubren el 401 y el uso o cierre de una sesión válida. El 403 por rol y ámbito queda pendiente. |

El [acta P1 del 20 de diciembre](p1-11.md) registra recorridos en Edge con demo bajo `/Chops/`, API aislada, pantallas de 320, 768 y 1440 px, y variantes de idioma y tema. Su cifra de 26 pruebas web y 52 de Spring corresponde al corte de ese día. El registro del 2 de diciembre documenta problemas de versiones anteriores que se corrigieron después, entre ellos la separación entre Caja e Inventario en demo, la búsqueda exacta por código y el manejo del foco de Productos.

### Comprobaciones de esta revisión

| Comprobación | Resultado |
| --- | --- |
| Web de `29a144f` en copia aislada | Con Node 24.22.0 pasaron la instalación limpia desde el lockfile con caché local, ESLint, **28 pruebas** y el build de la demo. También se compiló con `VITE_API_URL` y se comprobó que el bundle incorpora el origen configurado. |
| API de `29a144f` en copia aislada | Con JDK 25.0.5.1, `clean verify` produjo el JAR ejecutable y pasaron **56 pruebas**. El entorno requirió usar Maven sin conexión, evitar el bloqueo de su caché de solo lectura y cargar explícitamente el agente de Mockito durante las pruebas. |
| API real por el proxy de Vite | Se comprobó salud, rechazo sin sesión, login y logout. Tras recibir 20, transferir 5 y vender 3, quedaron 15 en almacén y 2 en exhibición con tres movimientos. Una salida de 3 desde la exhibición devolvió 409 y conservó ambos saldos y el historial. |
| Preview estático | La entrada y nueve rutas profundas bajo `/Chops/` sirvieron el HTML con la ruta correcta a recursos. Esta comprobación se realizó por HTTP. La evidencia de interacción en navegador, dispositivos, temas e idioma corresponde al acta P1. |
| Ejecuciones remotas | En `dev` pasaron [Chops CI](https://github.com/OrellanaJheremiasT/Chops/actions/runs/51226813798) y [API tests](https://github.com/OrellanaJheremiasT/Chops/actions/runs/51226813818). El merge `f781126` en `main` contiene el mismo árbol versionado y pasaron [Chops CI](https://github.com/OrellanaJheremiasT/Chops/actions/runs/51228556111), [API tests](https://github.com/OrellanaJheremiasT/Chops/actions/runs/51228556118) y el [despliegue en Pages](https://github.com/OrellanaJheremiasT/Chops/actions/runs/51228556368). |

La validación actual de Pages acredita la publicación estática. La aceptación de una web publicada que envíe cookies a un backend en otro origen sigue abierta en P2-10. El [seguimiento de P3](informe-chops-plan.md) identifica las verificaciones de reinicio, rollback y concurrencia que requieren la base de datos.

## Dónde revisar un comportamiento

| Si necesitas entender o mantener… | Empieza por… |
| --- | --- |
| Un formulario o pantalla | La fila de su ruta en este informe y el archivo de `apps/web/src/pages`. Sigue sus imports hacia `components`, `features` y `api`. |
| Un campo JSON o un mensaje de rechazo | El contrato HTTP, el DTO correspondiente y la prueba del controlador en `services/api/src/test`. |
| Un saldo, traslado o rechazo de venta | `InventoryService` y `SaleService` en API. En Demo, `physicalMovement.ts`, `physicalSale.ts` y `stockLedger.ts`. Comprueba saldos e historial antes y después. |
| Una cifra de Dashboard o Reportes | `ReportService` para la instantánea de API y `operationTotals.ts` para agregaciones web. La asociación del comprobante distingue venta de salida ordinaria. |
| Una sesión que deja de funcionar | `RequireSession.tsx`, `session.ts`, `DevelopmentSessionController.java`, `StockSessionConfig.java` y las propiedades de cookie y perfil. |
| Un problema exclusivo de Pages | `vite.config.ts`, `main.tsx`, `client.ts` y `deploy.yml`. Esos archivos determinan la base, las rutas y la fuente de datos. |

El [mapa del repositorio](informe-chops-archivos.md) enlaza los archivos de la tabla y sus pruebas. El [seguimiento P1–P3](informe-chops-plan.md) conserva el historial de aceptación al nivel de cada requisito.

## Referencias de mantenimiento

- [Auditoría de noviembre](refactorizacion.md), con problemas detectados y decisiones de separación, bloqueo y CI.
- [Cierre técnico de P1](cierre-bloques-p1.md), con el historial de cambios por archivo. [Versión PDF](cierre-bloques-p1.pdf)
- [Correcciones P1 del 11 de diciembre](cambios-p1-2026-12-11.pdf), con guardado, concurrencia entre pestañas y búsqueda exacta.
- [Bitácora de cambios del repositorio](../COMMITS.md), con listas de archivos de los lotes de integración y diseño.
- [Especificación técnica P1–P3 del 22 de noviembre](../../CHOPS_Especificacion_Tecnica_P1_P3_para_Codex.pdf), fuente local situada en el Escritorio. El [plan original de StockFlow](../../StockFlow_Codex.md) aporta el contexto de las 32 tareas.
