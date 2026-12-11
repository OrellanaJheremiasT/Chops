# CHOPS · Cierre de los cinco bloques pendientes de P1

Los cambios están en la copia `CHOPS-dev`, rama `dev`. Ejecuta los bloques en orden desde la raíz del repositorio. Cada grupo prepara únicamente sus archivos. Puedes inspeccionarlo con `git diff --cached` antes de confirmar.

```powershell
cd "C:\Users\orell\OneDrive\Desktop\CHOPS-dev"
git branch --show-current
```

## 1. Inventario por ubicación

Cada SKU conserva un saldo independiente por ubicación física. Movimientos, conteos, mermas y filtros usan ese mismo saldo.
La migración conserva el historial anterior. Una transferencia rechazada deja intactos ambos saldos y el historial.

### Código y explicación

- [apps/web/src/demo/stockLedger.ts, línea 90](../apps/web/src/demo/stockLedger.ts#L90)  
  ``return migrateStock({ balances: data.balances, operations: data.operations });``  
  Migra el formato anterior usando sus saldos finales. Reprocesar el historial duplicaría los movimientos.

- [apps/web/src/demo/stockLedger.ts, línea 102](../apps/web/src/demo/stockLedger.ts#L102)  
  ``throw new Error("El inventario demo guardado tiene un formato inválido.");``  
  Si el inventario guardado no cumple las validaciones, comunica el error antes de sustituir los datos del navegador.

- [apps/web/src/demo/stockLedger.ts, línea 111](../apps/web/src/demo/stockLedger.ts#L111)  
  ``writeStorage(key, JSON.stringify(next));``  
  Guarda saldos e historial juntos bajo la clave existente.

- [apps/web/src/demo/physicalMovement.ts, líneas 19-20](../apps/web/src/demo/physicalMovement.ts#L19)  
  ``const from = kind === "in" ? undefined : active.find(loc => loc.active && loc.id === action.from); const to = kind === "out" ? undefined : active.find(loc => loc.active && loc.id === action.to);``  
  Busca los extremos físicos activos que requiere cada tipo de movimiento. Dos almacenes pueden compartir tipo y tener IDs distintos.

- [apps/web/src/demo/physicalMovement.ts, línea 27](../apps/web/src/demo/physicalMovement.ts#L27)  
  ``if (quantity > available) return "Insufficient stock at the source location.";``  
  Comprueba el saldo del origen antes de descontar unidades. La transferencia se rechaza si ese almacén no alcanza, aunque otro tenga stock.

- [apps/web/src/demo/physicalMovement.ts, línea 32](../apps/web/src/demo/physicalMovement.ts#L32)  
  ``if (!Number.isSafeInteger(total)) return "Stock quantity limit exceeded.";``  
  Impide que el saldo del destino exceda la precisión entera segura.

- [apps/web/src/demo/physicalMovement.ts, línea 39](../apps/web/src/demo/physicalMovement.ts#L39)  
  ``fromLocationId: from?.id ?? null, toLocationId: to?.id ?? null,``  
  Guarda los IDs de origen y destino junto a las áreas históricas para poder distinguir almacenes del mismo tipo.

- [apps/web/src/demo/physicalMovement.ts, línea 41](../apps/web/src/demo/physicalMovement.ts#L41)  
  ``return { ...stock, balances: { ...stock.balances, [sku]: row }, operations: [entry, ...stock.operations] };``  
  Publica la fila del SKU y la entrada de historial en el mismo resultado.

- [apps/web/src/demo/OperationsContext.tsx, línea 77](../apps/web/src/demo/OperationsContext.tsx#L77)  
  ``for (const loc of locations) total[loc.type] += state.balances[item.sku]?.[loc.id] ?? 0;``  
  Suma los saldos físicos por tipo para las pantallas que todavía muestran totales de exhibición y almacén.

- [apps/web/src/demo/OperationsContext.tsx, línea 108](../apps/web/src/demo/OperationsContext.tsx#L108)  
  ``commit(sale.draft);``  
  Publica el resultado de caja una vez validado todo el carrito.

- [apps/web/src/demo/OperationsContext.tsx, línea 117](../apps/web/src/demo/OperationsContext.tsx#L117)  
  ``commit({ ...next, operations: [{ ...entry, kind: "loss" }, ...rest] });``  
  Registra la salida como merma para diferenciarla de una venta.

- [apps/web/src/demo/OperationsContext.tsx, línea 130](../apps/web/src/demo/OperationsContext.tsx#L130)  
  ``commit({ ...next, operations: [{ ...entry, kind: "count", counted, previous }, ...rest] });``  
  Guarda el conteo y el saldo anterior para explicar el ajuste de inventario.

- [apps/web/src/demo/physicalSale.ts, línea 21](../apps/web/src/demo/physicalSale.ts#L21)  
  ``draft = { ...next, operations: [{ ...exit, receiptId: id, unitCents: prices.get(line.sku) }, ...rest] };``  
  Prepara cada salida con su comprobante y precio unitario en céntimos. El proveedor publica este borrador después de validar la última línea.

- [apps/web/src/demo/locations.ts, líneas 237,259,276,296,330,347](../apps/web/src/demo/locations.ts#L237)  
  ``saveLocations();``  
  Cada alta, edición o eliminación de sucursal o ubicación guarda el catálogo después de actualizarlo. En el alta de sucursal se incluyen sus dos áreas iniciales.

- [apps/web/src/demo/locations.ts, línea 271](../apps/web/src/demo/locations.ts#L271)  
  ``if (demoLocations.some(loc => loc.branchId === id && locationInUse(loc.id))) {``  
  Comprueba todas las ubicaciones de la sucursal antes de permitir que se elimine.

- [apps/web/src/demo/locations.ts, línea 317](../apps/web/src/demo/locations.ts#L317)  
  ``if ((updated.type !== previous.type || updated.branchId !== previous.branchId) && locationInUse(id)) {``  
  Bloquea el cambio de tipo o sucursal de una ubicación que ya tiene saldo o historial.

- [apps/web/src/demo/locations.ts, línea 342](../apps/web/src/demo/locations.ts#L342)  
  ``if (locationInUse(id)) throw new ApiError(409, "Location has stock or movement history");``  
  Protege también la eliminación directa de una ubicación referenciada.

- [apps/web/src/demo/locations.ts, línea 349](../apps/web/src/demo/locations.ts#L349)  
  ``export function activeLocations() {``  
  Los selectores de operaciones ofrecen ubicaciones activas de sucursales activas y admiten almacenes centrales activos.

- [apps/web/src/pages/DemoMovements.tsx, líneas 205,219](../apps/web/src/pages/DemoMovements.tsx#L205)  
  ``options={locationOptions()}``  
  Los selectores de origen y destino usan el catálogo de ubicaciones. el historial resuelve sus nombres a partir de los IDs guardados.

- [apps/web/src/pages/LocationsPage.tsx, línea 50](../apps/web/src/pages/LocationsPage.tsx#L50)  
  ``if (error.status === 409 && error.message === "Location has stock or movement history") {``  
  Muestra el motivo específico cuando el inventario impide cambiar o eliminar una ubicación.

- [apps/web/src/demo/operationsHelpers.ts, línea 17](../apps/web/src/demo/operationsHelpers.ts#L17)  
  ``const exact = query && items.find(i => i.sku === query || i.barcode.toUpperCase() === query);``  
  Prioriza una coincidencia exacta de SKU o código de barras antes de buscar coincidencias parciales.

- [apps/web/src/pages/LossesPage.tsx, línea 105](../apps/web/src/pages/LossesPage.tsx#L105)  
  ``{findItems(items, search)``  
  Busca la variante en el catálogo editable para que también se puedan registrar mermas de productos nuevos.

- [apps/web/src/pages/LossesPage.tsx, línea 43](../apps/web/src/pages/LossesPage.tsx#L43)  
  ``const err = reportLoss(sku, Number(area), Number(quantity), reason, note);``  
  Envía el ID de la ubicación elegida junto con la cantidad y el motivo de la merma.

- [apps/web/src/pages/StockCountPage.tsx, línea 22](../apps/web/src/pages/StockCountPage.tsx#L22)  
  ``const current = physical[sku]?.[Number(area)] ?? 0;``  
  Compara el conteo con el saldo del SKU en esa ubicación concreta.

- [apps/web/src/pages/InventoryPage.tsx, línea 152](../apps/web/src/pages/InventoryPage.tsx#L152)  
  ``const rows = useMemo(() => buildStockRows(snapshot, visibleLocations, locationId),``  
  Calcula las filas con los filtros de sucursal y ubicación tanto en demo como con Spring.

- [apps/web/src/features/inventory/stockRows.ts, línea 84](../apps/web/src/features/inventory/stockRows.ts#L84)  
  ``...(variant.barcode ? { barcode: variant.barcode } : {}),``  
  Conserva el código de barras de la variante al construir su fila de inventario.

- [apps/web/src/features/inventory/lowStock.ts, línea 5](../apps/web/src/features/inventory/lowStock.ts#L5)  
  ``return Number.isSafeInteger(n) && n > 0 ? n : 5;``  
  Lee el umbral guardado y usa cinco unidades si falta un entero positivo válido.

- [apps/web/src/i18n/LanguageContext.tsx, líneas 11-12](../apps/web/src/i18n/LanguageContext.tsx#L11)  
  ``'Use Remove to delete this line.': 'Usa Quitar para eliminar esta línea.', 'Demo operations are saved in this browser.': 'Las operaciones demo se guardan en este navegador.',``  
  Traduce el aviso de eliminación explícita en caja y el texto sobre persistencia de la demo.

- [apps/web/tests/physical-stock.test.mjs, líneas 11,17,20](../apps/web/tests/physical-stock.test.mjs#L11)  
  ``assert.deepEqual(next.balances.QA, { 2: 15, 3: 5 }); assert.deepEqual(next, before);``  
  Prueba el reparto de 15 y 5 unidades tras la transferencia y comprueba que los rechazos por saldo o por ubicación inactiva conservan el estado completo.

```powershell
git add -- apps/web/src/demo/OperationsContext.tsx apps/web/src/demo/locations.ts apps/web/src/demo/operationsHelpers.ts
git add -- apps/web/src/demo/physicalMovement.ts apps/web/src/demo/physicalSale.ts apps/web/src/demo/stockLedger.ts
git add -- apps/web/src/features/inventory/lowStock.ts apps/web/src/features/inventory/stockRows.ts apps/web/src/i18n/LanguageContext.tsx
git add -- apps/web/src/pages/DemoMovements.tsx apps/web/src/pages/InventoryPage.tsx apps/web/src/pages/LocationsPage.tsx
git add -- apps/web/src/pages/LossesPage.tsx apps/web/src/pages/StockCountPage.tsx apps/web/tests/physical-stock.test.mjs
git commit -m "feat(inventario): llevar saldos e historial por ubicación"
```

## 2. Catálogo y búsqueda

El catálogo demo normaliza los SKU, reutiliza categorías equivalentes y rechaza códigos duplicados, precios inválidos y eliminaciones con stock o historial.
Productos filtra por categoría y prioriza el código exacto. Los códigos de barras conservan sus ceros iniciales.

### Código y explicación

- [apps/web/src/demo/products.ts, línea 135](../apps/web/src/demo/products.ts#L135)  
  ``const variants = input.variants.map(v => ({ ...v, sku: v.sku.trim().toUpperCase(), name: v.name.trim(), ...(v.barcode ? { barcode: v.barcode.trim() } : {}) }));``  
  Normaliza el SKU antes de comparar variantes. El código de barras se conserva como texto para mantener sus ceros iniciales.

- [apps/web/src/demo/products.ts, líneas 136-138](../apps/web/src/demo/products.ts#L136)  
  ``const category = input.category.trim().replace(/\s+/g, " "); const existing = products.find(p => p.category.toLowerCase() === category.toLowerCase()); const next = { ...input, name: input.name.trim(), category: existing?.category ?? category, variants };``  
  Limpia espacios en la categoría y reutiliza la grafía existente cuando solo cambian las mayúsculas.

- [apps/web/src/demo/products.ts, línea 142](../apps/web/src/demo/products.ts#L142)  
  ``next.price >= 10 ** 10 || Number(next.price.toFixed(2)) !== next.price) {``  
  Rechaza precios fuera del límite o con más de dos decimales antes de publicar el producto.

- [apps/web/src/demo/products.ts, líneas 149-150](../apps/web/src/demo/products.ts#L149)  
  ``if (skus.has(v.sku)) throw new ApiError(409, "SKU already exists: " + v.sku); if (v.barcode && codes.has(v.barcode)) throw new ApiError(409, "Barcode already exists: " + v.barcode);``  
  Rechaza SKU y códigos de barras repetidos, tanto dentro del formulario como frente a otras variantes.

- [apps/web/src/demo/products.ts, líneas 163-164](../apps/web/src/demo/products.ts#L163)  
  ``if (Object.values(ledger.balances[sku] ?? {}).some(q => (q ?? 0) > 0) || ledger.operations.some(op => op.sku === sku)) throw new ApiError(409, "SKU has stock or inventory history: " + sku);``  
  Antes de retirar un SKU comprueba sus saldos y movimientos históricos. Una variante con saldo cero puede seguir referenciada.

- [apps/web/src/pages/ProductsPage.tsx, líneas 200-201](../apps/web/src/pages/ProductsPage.tsx#L200)  
  ``const categories = [...new Set(products.map(p => p.category))].sort(); const scoped = products.filter(p => !category || p.category === category);``  
  Construye las opciones de categoría desde el catálogo y limita los resultados a la selección del usuario.

- [apps/web/src/pages/ProductsPage.tsx, líneas 202-203](../apps/web/src/pages/ProductsPage.tsx#L202)  
  ``const exact = query && scoped.find(p => p.variants.some(v => v.sku.toLowerCase() === query || (productsDemoMode && v.barcode?.toLowerCase() === query)));``  
  Prioriza el producto con SKU o código exacto dentro de la categoría seleccionada.

- [apps/web/src/pages/ProductsPage.tsx, línea 50](../apps/web/src/pages/ProductsPage.tsx#L50)  
  ``if (error.status === 409 && error.message.startsWith("Barcode already exists:")) {``  
  Distingue un conflicto de código de barras de un SKU duplicado en el mensaje del formulario.

- [apps/web/tests/catalog-rules.test.mjs, líneas 14-18](../apps/web/tests/catalog-rules.test.mjs#L14)  
  ``assert.throws(() => catalog.createProduct(input), /SKU/); assert.throws(() => catalog.updateProduct(product.id, { ...input, price: 1.235 }), /Invalid/); assert.throws(() => catalog.createProduct({ ...input, variants: [{ ...input.variants[0], sku: "QA-2" }] }), /Barcode/); assert.deepEqual(catalog.listProducts(), before); assert.throws(() => catalog.deleteProduct(before[0].id), /history/);``  
  Prueba conflictos de SKU y código de barras, precisión del precio y protección histórica. Tras un rechazo compara el catálogo completo.

```powershell
git add -- apps/web/src/demo/products.ts apps/web/src/pages/ProductsPage.tsx apps/web/tests/catalog-rules.test.mjs
git commit -m "fix(catalogo): validar variantes y filtrar productos por categoría"
```

## 3. Caja por exhibición

Caja muestra las existencias de la exhibición elegida y mantiene esa ubicación mientras haya artículos en el carrito.
La venta registra el precio en céntimos y confirma todas las líneas juntas. Al bajar de una unidad, la pantalla indica cómo quitar la línea explícitamente.

### Código y explicación

- [apps/web/src/pages/CheckoutPage.tsx, línea 70](../apps/web/src/pages/CheckoutPage.tsx#L70)  
  ``const exhibitions = activeLocations().filter(loc => loc.type === "exhibition");``  
  Limita los puntos de venta a exhibiciones activas.

- [apps/web/src/pages/CheckoutPage.tsx, línea 75](../apps/web/src/pages/CheckoutPage.tsx#L75)  
  ``exhibitionStock: physical[item.sku]?.[Number(locationId)] ?? 0,``  
  Muestra el saldo del SKU en la exhibición seleccionada para que el cajero vea qué puede vender allí.

- [apps/web/src/pages/CheckoutPage.tsx, línea 88](../apps/web/src/pages/CheckoutPage.tsx#L88)  
  ``const matches = new Set(findItems(items, search).map(item => item.sku));``  
  Usa la búsqueda por variante con prioridad para códigos exactos.

- [apps/web/src/pages/CheckoutPage.tsx, línea 163](../apps/web/src/pages/CheckoutPage.tsx#L163)  
  ``setError("Use Remove to delete this line.");``  
  Al intentar bajar de una unidad, conserva la línea y explica cómo quitarla explícitamente.

- [apps/web/src/pages/CheckoutPage.tsx, línea 222](../apps/web/src/pages/CheckoutPage.tsx#L222)  
  ``const sale = sell(cart, Number(locationId));``  
  Envía el carrito y el ID de exhibición al confirmar el cobro.

- [apps/web/src/pages/CheckoutPage.tsx, línea 267](../apps/web/src/pages/CheckoutPage.tsx#L267)  
  ``<select id="sale-location" value={locationId} disabled={cart.length > 0}``  
  Mantiene fija la exhibición mientras haya artículos en el carrito.

- [apps/web/tests/physical-sale.test.mjs, líneas 14,16,19](../apps/web/tests/physical-sale.test.mjs#L14)  
  ``assert.deepEqual(start, before); assert.deepEqual(ok.draft.balances, { A: {1: 7, 3: 2}, B: {1: 4} }); assert.equal(ok.draft.operations[0].unitCents, 125);``  
  Comprueba que una línea sin stock conserva todo el estado. En una venta válida verifica el saldo de ambas exhibiciones y el precio grabado en céntimos.

```powershell
git add -- apps/web/src/pages/CheckoutPage.tsx apps/web/tests/physical-sale.test.mjs
git commit -m "feat(caja): cobrar desde la exhibición seleccionada"
```

## 4. Indicadores del dashboard

El dashboard calcula ventas y movimientos del historial demo, y las existencias del saldo actual de la sucursal.
El umbral de stock bajo y los indicadores visibles se guardan en el navegador. Una venta antigua sin precio deja el ingreso del periodo sin importe.

### Código y explicación

- [apps/web/src/pages/DashboardPage.tsx, línea 38](../apps/web/src/pages/DashboardPage.tsx#L38)  
  ``const locations = listLocations().filter(loc => branch === "all" || String(loc.branchId) === branch);``  
  Selecciona las ubicaciones de la sucursal para calcular el stock visible.

- [apps/web/src/pages/DashboardPage.tsx, líneas 43-44](../apps/web/src/pages/DashboardPage.tsx#L43)  
  ``const operations = history.filter(op => new Date(op.createdAt) >= since && (ids.has(op.fromLocationId ?? -1) || ids.has(op.toLocationId ?? -1)));``  
  Filtra el historial por fecha y por los extremos del movimiento. El periodo afecta la actividad. los saldos corresponden al inventario actual.

- [apps/web/src/pages/DashboardPage.tsx, línea 47](../apps/web/src/pages/DashboardPage.tsx#L47)  
  ``const low = totals.filter(qty => qty > 0 && qty <= threshold).length;``  
  Cuenta como stock bajo únicamente el saldo positivo hasta el umbral. El saldo cero se muestra como agotado.

- [apps/web/src/pages/DashboardPage.tsx, líneas 65-66](../apps/web/src/pages/DashboardPage.tsx#L65)  
  ``const sales = operations.filter(op => op.kind === "out" && (op.receiptId === undefined ? /^CH-\d+$/.test(op.reason) : Boolean(op.receiptId))); const receipts = new Set(sales.map(op => op.reason));``  
  Identifica las salidas por venta y cuenta comprobantes únicos, aunque incluyan varias líneas. Reconoce además el formato histórico de comprobante.

- [apps/web/src/pages/DashboardPage.tsx, línea 67](../apps/web/src/pages/DashboardPage.tsx#L67)  
  ``const revenue = sales.reduce((sum, op) => sum + (op.unitCents ?? 0) * op.quantity, 0);``  
  Calcula ingresos con la cantidad y el precio registrado al vender, para que un cambio de precio posterior no altere el resultado.

- [apps/web/src/pages/DashboardPage.tsx, línea 141](../apps/web/src/pages/DashboardPage.tsx#L141)  
  ``{missingPrice ? "—" : "S/ " + (revenue / 100).toFixed(2)}``  
  Si falta el precio de una venta antigua, muestra una raya en lugar de presentar un ingreso incompleto.

- [apps/web/src/pages/DashboardPage.tsx, líneas 69,72](../apps/web/src/pages/DashboardPage.tsx#L69)  
  ``const ranked = items.map(item => ({ const days = Array.from({ length: Number(range) }, (_, index) => {``  
  Calcula la clasificación de productos y la serie diaria con las ventas del periodo seleccionado.

- [apps/web/src/pages/DashboardPage.tsx, línea 119](../apps/web/src/pages/DashboardPage.tsx#L119)  
  ``writeStorage(thresholdKey, String(n));``  
  Persiste el umbral que usan el dashboard y la pantalla de inventario.

- [apps/web/src/pages/DashboardPage.tsx, línea 130](../apps/web/src/pages/DashboardPage.tsx#L130)  
  ``writeStorage(prefsKey, JSON.stringify(next));``  
  Recuerda qué indicadores eligió mostrar el usuario al volver al dashboard.

```powershell
git add -- apps/web/src/pages/DashboardPage.tsx
git commit -m "feat(dashboard): calcular indicadores por sucursal y periodo"
```

## 5. Documentación y verificación

El README identifica el JDK 25 y explica cuáles pantallas comparten el inventario del navegador.
Este informe recoge las pruebas locales y los archivos de cada commit. La ejecución de CI en GitHub queda pendiente de publicar los commits.

### Código y explicación

- [README.md, línea 79](../README.md#L79)  
  ``- [Java JDK 25](https://adoptium.net/)``  
  Actualiza el requisito de desarrollo a JDK 25 para que coincida con la compilación de la API.

- [README.md, línea 35](../README.md#L35)  
  ``| **Dashboard** | Store KPIs, low-stock alerts, stock movements, loss metrics, and sales charts based on recorded demo exits |``  
  Describe el origen de los gráficos de ventas del dashboard.

- [README.md, línea 46](../README.md#L46)  
  ``> **Demo-data notice:** Not every module currently shares the same backend data source. Some figures and transactions are illustrative. Demo checkout, losses and counts update the browser-local ledger by physical location. The dashboard uses this ledger. In development the inventory screen reads the separate Spring Boot ledger.``  
  Identifica las pantallas que actualizan el inventario local y explica de dónde lee inventario cuando se usa Spring.

```powershell
git add -- README.md docs/cierre-bloques-p1.md
git commit -m "docs(p1): registrar cambios y verificación de los bloques"
```

## Verificación local

- Node 24. Pasaron la instalación desde el lockfile, ESLint, las 10 pruebas web y la compilación de producción con base `/Chops/`.
- JDK 25. Maven completó `clean verify` con 44 pruebas de API aprobadas.
- Edge con Pages local. Se probaron una transferencia entre almacenes, un rechazo por falta de saldo, una venta de S/ 4,50, una merma, un conteo a cero y la persistencia del umbral y de los indicadores. Se recorrieron siete pantallas en inglés/español, en escritorio claro y móvil oscuro.
- Vite en desarrollo con Spring local. Inventario recibió respuestas HTTP 200 de productos, sucursales, ubicaciones y saldos.
