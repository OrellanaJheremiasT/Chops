# CHOPS · Cambios de P1 por archivo

Busca el archivo que tienes abierto en VS Code. Cada ficha explica para qué sirve el cambio y señala las líneas donde puedes verlo.

SKU es el código de una variante. Por ejemplo, dos presentaciones de un mismo producto pueden tener SKU distintos.

## Índice por archivo

- [InventoryPage.tsx](#archivo-inventorypage-tsx) — Consultar inventario.
- [stockRows.ts](#archivo-stockrows-ts) — Identificar una variante.
- [lowStock.ts](#archivo-lowstock-ts) — Definir qué significa stock bajo.
- [DemoMovements.tsx](#archivo-demomovements-tsx) — Registrar un movimiento.
- [physicalMovement.ts](#archivo-physicalmovement-ts) — Mover unidades entre ubicaciones.
- [stockLedger.ts](#archivo-stockledger-ts) — Conservar el inventario al recargar.
- [OperationsContext.tsx](#archivo-operationscontext-tsx) — Compartir los cambios entre pantallas.
- [LocationsPage.tsx](#archivo-locationspage-tsx) — Explicar por qué una ubicación está protegida.
- [locations.ts](#archivo-locations-ts) — Guardar sucursales y ubicaciones.
- [ProductsPage.tsx](#archivo-productspage-tsx) — Buscar y filtrar productos.
- [operationsHelpers.ts](#archivo-operationshelpers-ts) — Reconocer un código exacto.
- [products.ts](#archivo-products-ts) — Validar el catálogo antes de guardar.
- [LossesPage.tsx](#archivo-lossespage-tsx) — Registrar una merma.
- [StockCountPage.tsx](#archivo-stockcountpage-tsx) — Comparar un conteo físico.
- [LanguageContext.tsx](#archivo-languagecontext-tsx) — Mostrar instrucciones en español.
- [CheckoutPage.tsx](#archivo-checkoutpage-tsx) — Cobrar desde una exhibición.
- [physicalSale.ts](#archivo-physicalsale-ts) — Confirmar una venta completa.
- [DashboardPage.tsx](#archivo-dashboardpage-tsx) — Leer ventas, existencias y alertas.
- [physical-stock.test.mjs](#archivo-physical-stock-test-mjs) — Probar una transferencia.
- [physical-sale.test.mjs](#archivo-physical-sale-test-mjs) — Probar el cobro.
- [catalog-rules.test.mjs](#archivo-catalog-rules-test-mjs) — Probar las reglas de catálogo.
- [README.md](#archivo-readme-md) — Preparar el entorno y entender la demo.

<a id="archivo-inventorypage-tsx"></a>

## InventoryPage.tsx

`apps/web/src/pages/InventoryPage.tsx`

**Consultar inventario.** Al elegir una sucursal o un almacén, la tabla muestra las unidades disponibles en ese lugar.

**[Línea 152](../apps/web/src/pages/InventoryPage.tsx#L152)** — Calcula las filas con los filtros de sucursal y ubicación tanto en demo como con Spring.

```ts
const rows = useMemo(() => buildStockRows(snapshot, visibleLocations, locationId),
```


<a id="archivo-stockrows-ts"></a>

## stockRows.ts

`apps/web/src/features/inventory/stockRows.ts`

**Identificar una variante.** Cada fila conserva el código de barras del producto para poder encontrar la presentación correcta.

**[Línea 84](../apps/web/src/features/inventory/stockRows.ts#L84)** — Conserva el código de barras de la variante al construir su fila de inventario.

```ts
...(variant.barcode ? { barcode: variant.barcode } : {}),
```


<a id="archivo-lowstock-ts"></a>

## lowStock.ts

`apps/web/src/features/inventory/lowStock.ts`

**Definir qué significa stock bajo.** Lee el límite guardado en el navegador. Si nadie lo configuró, usa cinco unidades.

**[Línea 5](../apps/web/src/features/inventory/lowStock.ts#L5)** — Lee el umbral guardado y usa cinco unidades si falta un entero positivo válido.

```ts
return Number.isSafeInteger(n) && n > 0 ? n : 5;
```


<a id="archivo-demomovements-tsx"></a>

## DemoMovements.tsx

`apps/web/src/pages/DemoMovements.tsx`

**Registrar un movimiento.** El formulario permite elegir el almacén de origen y el de destino, incluso cuando ambos son del mismo tipo.

**[Líneas 205,219](../apps/web/src/pages/DemoMovements.tsx#L205)** — Ambos selectores ofrecen las ubicaciones guardadas. Puedes elegir A como origen y B como destino.

```ts
options={locationOptions()}
```


<a id="archivo-physicalmovement-ts"></a>

## physicalMovement.ts

`apps/web/src/demo/physicalMovement.ts`

**Mover unidades entre ubicaciones.** Si A tiene 20 unidades y envías 5 a B, A queda con 15 y B con 5. Si luego B intenta enviar 6, ambos saldos se conservan.

**[Líneas 19-20](../apps/web/src/demo/physicalMovement.ts#L19)** — Busca los extremos físicos activos que requiere cada tipo de movimiento. Dos almacenes pueden compartir tipo y tener IDs distintos.

```ts
const from = kind === "in" ? undefined : active.find(loc => loc.active && loc.id === action.from);
const to = kind === "out" ? undefined : active.find(loc => loc.active && loc.id === action.to);
```

**[Línea 27](../apps/web/src/demo/physicalMovement.ts#L27)** — Comprueba el saldo del origen antes de descontar unidades. La transferencia se rechaza si ese almacén no alcanza, aunque otro tenga stock.

```ts
if (quantity > available) return "Insufficient stock at the source location.";
```

**[Línea 32](../apps/web/src/demo/physicalMovement.ts#L32)** — Rechaza la entrada si el nuevo total es demasiado grande para representarlo con exactitud.

```ts
if (!Number.isSafeInteger(total)) return "Stock quantity limit exceeded.";
```

**[Línea 39](../apps/web/src/demo/physicalMovement.ts#L39)** — Guarda los IDs de origen y destino junto a las áreas históricas para poder distinguir almacenes del mismo tipo.

```ts
fromLocationId: from?.id ?? null, toLocationId: to?.id ?? null,
```

**[Línea 41](../apps/web/src/demo/physicalMovement.ts#L41)** — Publica la fila del SKU y la entrada de historial en el mismo resultado.

```ts
return { ...stock, balances: { ...stock.balances, [sku]: row }, operations: [entry, ...stock.operations] };
```


<a id="archivo-stockledger-ts"></a>

## stockLedger.ts

`apps/web/src/demo/stockLedger.ts`

**Conservar el inventario al recargar.** Recupera las existencias y el historial de este navegador. También convierte los datos guardados con el formato anterior.

**[Línea 90](../apps/web/src/demo/stockLedger.ts#L90)** — Migra el formato anterior usando sus saldos finales. Reprocesar el historial duplicaría los movimientos.

```ts
return migrateStock({ balances: data.balances, operations: data.operations });
```

**[Línea 102](../apps/web/src/demo/stockLedger.ts#L102)** — Si el inventario guardado no cumple las validaciones, comunica el error antes de sustituir los datos del navegador.

```ts
throw new Error("El inventario demo guardado tiene un formato inválido.");
```

**[Línea 111](../apps/web/src/demo/stockLedger.ts#L111)** — Guarda saldos e historial juntos bajo la clave existente.

```ts
writeStorage(key, JSON.stringify(next));
```


<a id="archivo-operationscontext-tsx"></a>

## OperationsContext.tsx

`apps/web/src/demo/OperationsContext.tsx`

**Compartir los cambios entre pantallas.** Cuando caja, mermas o conteos confirman una operación, las demás pantallas reciben los nuevos saldos y su historial.

**[Línea 77](../apps/web/src/demo/OperationsContext.tsx#L77)** — Suma los saldos físicos por tipo para las pantallas que todavía muestran totales de exhibición y almacén.

```ts
for (const loc of locations) total[loc.type] += state.balances[item.sku]?.[loc.id] ?? 0;
```

**[Línea 108](../apps/web/src/demo/OperationsContext.tsx#L108)** — Publica el resultado de caja una vez validado todo el carrito.

```ts
commit(sale.draft);
```

**[Línea 117](../apps/web/src/demo/OperationsContext.tsx#L117)** — Registra la salida como merma para diferenciarla de una venta.

```ts
commit({ ...next, operations: [{ ...entry, kind: "loss" }, ...rest] });
```

**[Línea 130](../apps/web/src/demo/OperationsContext.tsx#L130)** — Guarda el conteo y el saldo anterior para explicar el ajuste de inventario.

```ts
commit({ ...next, operations: [{ ...entry, kind: "count", counted, previous }, ...rest] });
```


<a id="archivo-locationspage-tsx"></a>

## LocationsPage.tsx

`apps/web/src/pages/LocationsPage.tsx`

**Explicar por qué una ubicación está protegida.** Si intentas cambiar o eliminar una ubicación con stock o movimientos, la pantalla explica el motivo.

**[Línea 50](../apps/web/src/pages/LocationsPage.tsx#L50)** — Muestra el motivo específico cuando el inventario impide cambiar o eliminar una ubicación.

```ts
if (error.status === 409 && error.message === "Location has stock or movement history") {
```


<a id="archivo-locations-ts"></a>

## locations.ts

`apps/web/src/demo/locations.ts`

**Guardar sucursales y ubicaciones.** Conserva las ubicaciones después de recargar y protege las que ya se usan. Aquí están las seis llamadas a saveLocations().

**[Líneas 237,259,276,296,330,347](../apps/web/src/demo/locations.ts#L237)** — Cada alta, edición o eliminación de sucursal o ubicación guarda el catálogo después de actualizarlo. En el alta de sucursal se incluyen sus dos áreas iniciales.

```ts
saveLocations();
```

**[Línea 271](../apps/web/src/demo/locations.ts#L271)** — Comprueba todas las ubicaciones de la sucursal antes de permitir que se elimine.

```ts
if (demoLocations.some(loc => loc.branchId === id && locationInUse(loc.id))) {
```

**[Línea 317](../apps/web/src/demo/locations.ts#L317)** — Bloquea el cambio de tipo o sucursal de una ubicación que ya tiene saldo o historial.

```ts
if ((updated.type !== previous.type || updated.branchId !== previous.branchId) && locationInUse(id)) {
```

**[Línea 342](../apps/web/src/demo/locations.ts#L342)** — Protege también la eliminación directa de una ubicación referenciada.

```ts
if (locationInUse(id)) throw new ApiError(409, "Location has stock or movement history");
```

**[Línea 349](../apps/web/src/demo/locations.ts#L349)** — Los selectores de operaciones ofrecen ubicaciones activas de sucursales activas y admiten almacenes centrales activos.

```ts
export function activeLocations() {
```


<a id="archivo-productspage-tsx"></a>

## ProductsPage.tsx

`apps/web/src/pages/ProductsPage.tsx`

**Buscar y filtrar productos.** Puedes elegir una categoría o escribir un SKU o código de barras exacto para encontrar el producto.

**[Línea 50](../apps/web/src/pages/ProductsPage.tsx#L50)** — Distingue un conflicto de código de barras de un SKU duplicado en el mensaje del formulario.

```ts
if (error.status === 409 && error.message.startsWith("Barcode already exists:")) {
```

**[Líneas 200-201](../apps/web/src/pages/ProductsPage.tsx#L200)** — Construye las opciones de categoría desde el catálogo y limita los resultados a la selección del usuario.

```ts
const categories = [...new Set(products.map(p => p.category))].sort();
const scoped = products.filter(p => !category || p.category === category);
```

**[Líneas 202-203](../apps/web/src/pages/ProductsPage.tsx#L202)** — Prioriza el producto con SKU o código exacto dentro de la categoría seleccionada.

```ts
const exact = query && scoped.find(p => p.variants.some(v => v.sku.toLowerCase() === query ||
(productsDemoMode && v.barcode?.toLowerCase() === query)));
```


<a id="archivo-operationshelpers-ts"></a>

## operationsHelpers.ts

`apps/web/src/demo/operationsHelpers.ts`

**Reconocer un código exacto.** Una búsqueda por código devuelve primero la variante identificada. Para búsquedas por texto se mantienen las coincidencias parciales.

**[Línea 17](../apps/web/src/demo/operationsHelpers.ts#L17)** — Prioriza una coincidencia exacta de SKU o código de barras antes de buscar coincidencias parciales.

```ts
const exact = query && items.find(i => i.sku === query || i.barcode.toUpperCase() === query);
```


<a id="archivo-products-ts"></a>

## products.ts

`apps/web/src/demo/products.ts`

**Validar el catálogo antes de guardar.** Evita que dos variantes compartan un código y protege los SKU vinculados a existencias o movimientos.

**[Línea 135](../apps/web/src/demo/products.ts#L135)** — Normaliza el SKU antes de comparar variantes. El código de barras se conserva como texto para mantener sus ceros iniciales.

```ts
const variants = input.variants.map(v => ({ ...v, sku: v.sku.trim().toUpperCase(), name: v.name.trim(), ...(v.barcode ? { barcode: v.barcode.trim() } : {}) }));
```

**[Líneas 136-138](../apps/web/src/demo/products.ts#L136)** — «Bebidas» y «BEBIDAS» utilizan la misma categoría.

```ts
const category = input.category.trim().replace(/\s+/g, " ");
const existing = products.find(p => p.category.toLowerCase() === category.toLowerCase());
const next = { ...input, name: input.name.trim(), category: existing?.category ?? category, variants };
```

**[Línea 142](../apps/web/src/demo/products.ts#L142)** — Rechaza precios fuera del límite o con más de dos decimales antes de publicar el producto.

```ts
next.price >= 10 ** 10 || Number(next.price.toFixed(2)) !== next.price) {
```

**[Líneas 149-150](../apps/web/src/demo/products.ts#L149)** — Rechaza SKU y códigos de barras repetidos, tanto dentro del formulario como frente a otras variantes.

```ts
if (skus.has(v.sku)) throw new ApiError(409, "SKU already exists: " + v.sku);
if (v.barcode && codes.has(v.barcode)) throw new ApiError(409, "Barcode already exists: " + v.barcode);
```

**[Líneas 163-164](../apps/web/src/demo/products.ts#L163)** — Antes de retirar un SKU comprueba sus saldos y movimientos históricos. Una variante con saldo cero puede seguir referenciada.

```ts
if (Object.values(ledger.balances[sku] ?? {}).some(q => (q ?? 0) > 0) ||
ledger.operations.some(op => op.sku === sku)) throw new ApiError(409, "SKU has stock or inventory history: " + sku);
```


<a id="archivo-lossespage-tsx"></a>

## LossesPage.tsx

`apps/web/src/pages/LossesPage.tsx`

**Registrar una merma.** Puedes elegir una variante recién creada y descontar las unidades dañadas o perdidas de una ubicación concreta.

**[Línea 43](../apps/web/src/pages/LossesPage.tsx#L43)** — Envía el ID de la ubicación elegida junto con la cantidad y el motivo de la merma.

```ts
const err = reportLoss(sku, Number(area), Number(quantity), reason, note);
```

**[Línea 105](../apps/web/src/pages/LossesPage.tsx#L105)** — Busca la variante en el catálogo editable para que también se puedan registrar mermas de productos nuevos.

```ts
{findItems(items, search)
```


<a id="archivo-stockcountpage-tsx"></a>

## StockCountPage.tsx

`apps/web/src/pages/StockCountPage.tsx`

**Comparar un conteo físico.** El conteo se compara con el saldo del lugar elegido. Las unidades de otro almacén quedan fuera de esa comparación.

**[Línea 22](../apps/web/src/pages/StockCountPage.tsx#L22)** — Compara el conteo con el saldo del SKU en esa ubicación concreta.

```ts
const current = physical[sku]?.[Number(area)] ?? 0;
```


<a id="archivo-languagecontext-tsx"></a>

## LanguageContext.tsx

`apps/web/src/i18n/LanguageContext.tsx`

**Mostrar instrucciones en español.** Añade los mensajes sobre cómo quitar una línea del carrito y dónde se guardan las operaciones demo.

**[Líneas 11-12](../apps/web/src/i18n/LanguageContext.tsx#L11)** — Traduce el aviso de eliminación explícita en caja y el texto sobre persistencia de la demo.

```ts
'Use Remove to delete this line.': 'Usa Quitar para eliminar esta línea.',
'Demo operations are saved in this browser.': 'Las operaciones demo se guardan en este navegador.',
```


<a id="archivo-checkoutpage-tsx"></a>

## CheckoutPage.tsx

`apps/web/src/pages/CheckoutPage.tsx`

**Cobrar desde una exhibición.** La ubicación elegida determina cuánto puedes vender. Una vez que agregas artículos, esa ubicación queda fija hasta vaciar el carrito.

**[Línea 70](../apps/web/src/pages/CheckoutPage.tsx#L70)** — Limita los puntos de venta a exhibiciones activas.

```ts
const exhibitions = activeLocations().filter(loc => loc.type === "exhibition");
```

**[Línea 75](../apps/web/src/pages/CheckoutPage.tsx#L75)** — Muestra el saldo del SKU en la exhibición seleccionada para que el cajero vea qué puede vender allí.

```ts
exhibitionStock: physical[item.sku]?.[Number(locationId)] ?? 0,
```

**[Línea 88](../apps/web/src/pages/CheckoutPage.tsx#L88)** — Usa la búsqueda por variante con prioridad para códigos exactos.

```ts
const matches = new Set(findItems(items, search).map(item => item.sku));
```

**[Línea 163](../apps/web/src/pages/CheckoutPage.tsx#L163)** — Al intentar bajar de una unidad, conserva la línea y explica cómo quitarla explícitamente.

```ts
setError("Use Remove to delete this line.");
```

**[Línea 222](../apps/web/src/pages/CheckoutPage.tsx#L222)** — Envía el carrito y el ID de exhibición al confirmar el cobro.

```ts
const sale = sell(cart, Number(locationId));
```

**[Línea 267](../apps/web/src/pages/CheckoutPage.tsx#L267)** — Mantiene fija la exhibición mientras haya artículos en el carrito.

```ts
<select id="sale-location" value={locationId} disabled={cart.length > 0}
```


<a id="archivo-physicalsale-ts"></a>

## physicalSale.ts

`apps/web/src/demo/physicalSale.ts`

**Confirmar una venta completa.** Prepara todas las salidas con el mismo comprobante. Si falta stock en una línea, se conserva el inventario anterior.

**[Línea 21](../apps/web/src/demo/physicalSale.ts#L21)** — Prepara cada salida con su comprobante y precio unitario en céntimos. El proveedor publica este borrador después de validar la última línea.

```ts
draft = { ...next, operations: [{ ...exit, receiptId: id, unitCents: prices.get(line.sku) }, ...rest] };
```


<a id="archivo-dashboardpage-tsx"></a>

## DashboardPage.tsx

`apps/web/src/pages/DashboardPage.tsx`

**Leer ventas, existencias y alertas.** El periodo filtra ventas y movimientos. Las existencias muestran el saldo actual de la sucursal elegida.

**[Línea 38](../apps/web/src/pages/DashboardPage.tsx#L38)** — Selecciona las ubicaciones de la sucursal para calcular el stock visible.

```ts
const locations = listLocations().filter(loc => branch === "all" || String(loc.branchId) === branch);
```

**[Líneas 43-44](../apps/web/src/pages/DashboardPage.tsx#L43)** — Incluye los movimientos del periodo que entraron o salieron de la sucursal elegida.

```ts
const operations = history.filter(op => new Date(op.createdAt) >= since &&
(ids.has(op.fromLocationId ?? -1) || ids.has(op.toLocationId ?? -1)));
```

**[Línea 47](../apps/web/src/pages/DashboardPage.tsx#L47)** — Cuenta como stock bajo únicamente el saldo positivo hasta el umbral. El saldo cero se muestra como agotado.

```ts
const low = totals.filter(qty => qty > 0 && qty <= threshold).length;
```

**[Líneas 65-66](../apps/web/src/pages/DashboardPage.tsx#L65)** — Identifica las salidas por venta y cuenta comprobantes únicos, aunque incluyan varias líneas. Reconoce además el formato histórico de comprobante.

```ts
const sales = operations.filter(op => op.kind === "out" && (op.receiptId === undefined ? /^CH-\d+$/.test(op.reason) : Boolean(op.receiptId)));
const receipts = new Set(sales.map(op => op.reason));
```

**[Línea 67](../apps/web/src/pages/DashboardPage.tsx#L67)** — Calcula ingresos con la cantidad y el precio registrado al vender, para que un cambio de precio posterior no altere el resultado.

```ts
const revenue = sales.reduce((sum, op) => sum + (op.unitCents ?? 0) * op.quantity, 0);
```

**[Líneas 69,72](../apps/web/src/pages/DashboardPage.tsx#L69)** — Ordena los productos por unidades vendidas y prepara los datos para la gráfica diaria.

```ts
const ranked = items.map(item => ({
const days = Array.from({ length: Number(range) }, (_, index) => {
```

**[Línea 119](../apps/web/src/pages/DashboardPage.tsx#L119)** — Persiste el umbral que usan el dashboard y la pantalla de inventario.

```ts
writeStorage(thresholdKey, String(n));
```

**[Línea 130](../apps/web/src/pages/DashboardPage.tsx#L130)** — Recuerda qué indicadores eligió mostrar el usuario al volver al dashboard.

```ts
writeStorage(prefsKey, JSON.stringify(next));
```

**[Línea 141](../apps/web/src/pages/DashboardPage.tsx#L141)** — Si falta el precio de una venta antigua, muestra una raya en lugar de presentar un ingreso incompleto.

```ts
{missingPrice ? "—" : "S/ " + (revenue / 100).toFixed(2)}
```


<a id="archivo-physical-stock-test-mjs"></a>

## physical-stock.test.mjs

`apps/web/tests/physical-stock.test.mjs`

**Probar una transferencia.** Simula dos almacenes y comprueba los saldos y el historial después de aceptar o rechazar un movimiento.

**[Líneas 11,17,20](../apps/web/tests/physical-stock.test.mjs#L11)** — Prueba el reparto de 15 y 5 unidades tras la transferencia y comprueba que los rechazos por saldo o por ubicación inactiva conservan el estado completo.

```ts
assert.deepEqual(next.balances.QA, { 2: 15, 3: 5 });
assert.deepEqual(next, before);
```


<a id="archivo-physical-sale-test-mjs"></a>

## physical-sale.test.mjs

`apps/web/tests/physical-sale.test.mjs`

**Probar el cobro.** Comprueba que vender tres unidades de una exhibición con diez deja siete, y que una venta rechazada conserva los saldos y el historial.

**[Líneas 14,16,19](../apps/web/tests/physical-sale.test.mjs#L14)** — Comprueba que una línea sin stock conserva todo el estado. En una venta válida verifica el saldo de ambas exhibiciones y el precio grabado en céntimos.

```ts
assert.deepEqual(start, before);
assert.deepEqual(ok.draft.balances, { A: {1: 7, 3: 2}, B: {1: 4} });
assert.equal(ok.draft.operations[0].unitCents, 125);
```


<a id="archivo-catalog-rules-test-mjs"></a>

## catalog-rules.test.mjs

`apps/web/tests/catalog-rules.test.mjs`

**Probar las reglas de catálogo.** Intenta guardar duplicados, un precio inválido y eliminar un SKU con historial. Comprueba que el catálogo conserve sus datos.

**[Líneas 14-18](../apps/web/tests/catalog-rules.test.mjs#L14)** — Prueba conflictos de SKU y código de barras, precisión del precio y protección histórica. Tras un rechazo compara el catálogo completo.

```ts
assert.throws(() => catalog.createProduct(input), /SKU/);
assert.throws(() => catalog.updateProduct(product.id, { ...input, price: 1.235 }), /Invalid/);
assert.throws(() => catalog.createProduct({ ...input, variants: [{ ...input.variants[0], sku: "QA-2" }] }), /Barcode/);
assert.deepEqual(catalog.listProducts(), before);
assert.throws(() => catalog.deleteProduct(before[0].id), /history/);
```


<a id="archivo-readme-md"></a>

## README.md

`README.md`

**Preparar el entorno y entender la demo.** Indica qué versión de Java requiere la API y qué datos se guardan en el navegador.

**[Línea 35](../README.md#L35)** — Describe el origen de los gráficos de ventas del dashboard.

```markdown
| **Dashboard** | Store KPIs, low-stock alerts, stock movements, loss metrics, and sales charts based on recorded demo exits |
```

**[Línea 46](../README.md#L46)** — Identifica las pantallas que actualizan el inventario local y explica de dónde lee inventario cuando se usa Spring.

```markdown
> **Demo-data notice:** Not every module currently shares the same backend data source. Some figures and transactions are illustrative. Demo checkout, losses and counts update the browser-local ledger by physical location. The dashboard uses this ledger. In development the inventory screen reads the separate Spring Boot ledger.
```

**[Línea 79](../README.md#L79)** — Actualiza el requisito de desarrollo a JDK 25 para que coincida con la compilación de la API.

```markdown
- [Java JDK 25](https://adoptium.net/)
```

## Verificación local registrada

- Node 24. Pasaron la instalación desde el lockfile, ESLint, las 10 pruebas web y la compilación de producción con base `/Chops/`.
- JDK 25. Maven completó `clean verify` con 44 pruebas de API aprobadas.
- Edge con Pages local. Se probaron una transferencia entre almacenes, un rechazo por falta de saldo, una venta de S/ 4,50, una merma, un conteo a cero y la persistencia del umbral y de los indicadores. Se recorrieron siete pantallas en inglés/español, en escritorio claro y móvil oscuro.
- Vite en desarrollo con Spring local. Inventario recibió respuestas HTTP 200 de productos, sucursales, ubicaciones y saldos.

## Comandos por commit

### Directorio de trabajo

```powershell
cd "C:\Users\orell\OneDrive\Desktop\CHOPS-dev"
git branch --show-current
```

### 1. Inventario por ubicación

```powershell
git add -- apps/web/src/demo/OperationsContext.tsx apps/web/src/demo/locations.ts apps/web/src/demo/operationsHelpers.ts
git add -- apps/web/src/demo/physicalMovement.ts apps/web/src/demo/physicalSale.ts apps/web/src/demo/stockLedger.ts
git add -- apps/web/src/features/inventory/lowStock.ts apps/web/src/features/inventory/stockRows.ts apps/web/src/i18n/LanguageContext.tsx
git add -- apps/web/src/pages/DemoMovements.tsx apps/web/src/pages/InventoryPage.tsx apps/web/src/pages/LocationsPage.tsx
git add -- apps/web/src/pages/LossesPage.tsx apps/web/src/pages/StockCountPage.tsx apps/web/tests/physical-stock.test.mjs
git commit -m "feat(inventario): llevar saldos e historial por ubicación"
```

### 2. Catálogo y búsqueda

```powershell
git add -- apps/web/src/demo/products.ts apps/web/src/pages/ProductsPage.tsx apps/web/tests/catalog-rules.test.mjs
git commit -m "fix(catalogo): validar variantes y filtrar productos por categoría"
```

### 3. Caja por exhibición

```powershell
git add -- apps/web/src/pages/CheckoutPage.tsx apps/web/tests/physical-sale.test.mjs
git commit -m "feat(caja): cobrar desde la exhibición seleccionada"
```

### 4. Indicadores del dashboard

```powershell
git add -- apps/web/src/pages/DashboardPage.tsx
git commit -m "feat(dashboard): calcular indicadores por sucursal y periodo"
```

### 5. Documentación y verificación

```powershell
git add -- README.md docs/cierre-bloques-p1.md
git commit -m "docs(p1): registrar cambios y verificación de los bloques"
```
