# CHOPS · Un commit por archivo

### package-lock.json

```powershell
git add -- apps/web/package-lock.json
git commit -m "fix(deps): actualiza las dependencias vulnerables de la web"
```

### InventoryService.java

```powershell
git add -- services/api/src/main/java/com/stockflow/inventory/service/InventoryService.java
git commit -m "fix(inventory): limita el stock total y valida la exhibición de venta"
```

### SaleService.java

```powershell
git add -- services/api/src/main/java/com/stockflow/sales/service/SaleService.java
git commit -m "fix(sales): exige stock de exhibición antes del cobro"
```

### InventoryServiceTest.java

```powershell
git add -- services/api/src/test/java/com/stockflow/inventory/service/InventoryServiceTest.java
git commit -m "test(inventory): cubre el límite de existencias y las transferencias"
```

### SaleServiceTest.java

```powershell
git add -- services/api/src/test/java/com/stockflow/sales/service/SaleServiceTest.java
git commit -m "test(sales): comprueba el rechazo de ventas desde almacén"
```

### physicalMovement.ts

```powershell
git add -- apps/web/src/demo/physicalMovement.ts
git commit -m "fix(demo): limita las entradas al máximo de stock representable"
```

### physical-stock.test.mjs

```powershell
git add -- apps/web/tests/physical-stock.test.mjs
git commit -m "test(demo): cubre las transferencias con stock al límite"
```

### ProductRequest.java

```powershell
git add -- services/api/src/main/java/com/stockflow/catalog/dto/ProductRequest.java
git commit -m "feat(catalog): acepta la revisión del producto al editar"
```

### ProductResponse.java

```powershell
git add -- services/api/src/main/java/com/stockflow/catalog/dto/ProductResponse.java
git commit -m "feat(catalog): devuelve la revisión del producto en la API"
```

### ProductService.java

```powershell
git add -- services/api/src/main/java/com/stockflow/catalog/service/ProductService.java
git commit -m "fix(catalog): rechaza ediciones antiguas del producto"
```

### ProductServiceTest.java

```powershell
git add -- services/api/src/test/java/com/stockflow/catalog/service/ProductServiceTest.java
git commit -m "test(catalog): comprueba que una edición antigua conserve el último precio"
```

### products.ts

```powershell
git add -- apps/web/src/api/products.ts
git commit -m "feat(products): incluye la revisión en el tipo de producto"
```

### operationsHelpers.ts

```powershell
git add -- apps/web/src/demo/operationsHelpers.ts
git commit -m "fix(search): muestra todas las coincidencias exactas de SKU y código de barras"
```

### products.ts

```powershell
git add -- apps/web/src/demo/products.ts
git commit -m "fix(demo): protege el catálogo ante conflictos de edición y códigos duplicados"
```

### catalog-rules.test.mjs

```powershell
git add -- apps/web/tests/catalog-rules.test.mjs
git commit -m "test(catalog): cubre códigos ambiguos y datos locales dañados"
```

### demo-catalogs.test.mjs

```powershell
git add -- apps/web/tests/demo-catalogs.test.mjs
git commit -m "test(demo): comprueba las ediciones simultáneas del catálogo"
```

### ProductsPage.tsx

```powershell
git add -- apps/web/src/pages/ProductsPage.tsx
git commit -m "fix(products): valida precios y avisa de cambios al editar"
```

### products.css

```powershell
git add -- apps/web/src/styles/products.css
git commit -m "fix(products): separa el selector de categoría y adapta el editor al móvil"
```

### LanguageContext.tsx

```powershell
git add -- apps/web/src/i18n/LanguageContext.tsx
git commit -m "fix(i18n): completa las traducciones de caja y operaciones"
```

### LocationsPage.tsx

```powershell
git add -- apps/web/src/pages/LocationsPage.tsx
git commit -m "fix(locations): corrige los diálogos y la recarga de ubicaciones"
```

### locations.css

```powershell
git add -- apps/web/src/styles/locations.css
git commit -m "fix(locations): alinea Actualizar y Agregar a la derecha"
```

### CheckoutPage.tsx

```powershell
git add -- apps/web/src/pages/CheckoutPage.tsx
git commit -m "fix(checkout): mantiene la exhibición seleccionada durante la venta"
```

### checkout.css

```powershell
git add -- apps/web/src/styles/checkout.css
git commit -m "fix(checkout): adapta el selector y las tarjetas a pantallas pequeñas"
```

### operationTotals.ts

```powershell
git add -- apps/web/src/features/reports/operationTotals.ts
git commit -m "fix(reports): calcula unidades y costos con precisión entera"
```

### LossesPage.tsx

```powershell
git add -- apps/web/src/pages/LossesPage.tsx
git commit -m "fix(losses): calcula el costo de las mermas en céntimos"
```

### inventory-and-reports.test.mjs

```powershell
git add -- apps/web/tests/inventory-and-reports.test.mjs
git commit -m "test(reports): cubre la precisión de importes y cantidades grandes"
```

### MovementsPage.tsx

```powershell
git add -- apps/web/src/pages/MovementsPage.tsx
git commit -m "fix(movements): coloca el título del registro dentro de la tarjeta"
```

### DemoMovements.tsx

```powershell
git add -- apps/web/src/pages/DemoMovements.tsx
git commit -m "fix(demo): muestra el saldo de origen y suma movimientos con precisión"
```

### operations-shared.css

```powershell
git add -- apps/web/src/styles/operations-shared.css
git commit -m "fix(ui): evita que textos y cifras desborden las tarjetas de operaciones"
```

### countDraft.ts

```powershell
git add -- apps/web/src/features/inventory/countDraft.ts
git commit -m "fix(inventory): conserva el saldo inicial del conteo físico"
```

### StockCountPage.tsx

```powershell
git add -- apps/web/src/pages/StockCountPage.tsx
git commit -m "fix(inventory): avisa si cambia el stock durante el conteo"
```

### count-draft.test.mjs

```powershell
git add -- apps/web/tests/count-draft.test.mjs
git commit -m "test(inventory): simula una venta durante el conteo físico"
```

### stockLedger.ts

```powershell
git add -- apps/web/src/demo/stockLedger.ts
git commit -m "refactor(demo): comparte la validación de operaciones con los cierres"
```

### closings.ts

```powershell
git add -- apps/web/src/features/reports/closings.ts
git commit -m "fix(reports): evita cierres duplicados y protege el historial local"
```

### ReportsPage.tsx

```powershell
git add -- apps/web/src/pages/ReportsPage.tsx
git commit -m "fix(reports): sincroniza los cierres entre pestañas y ajusta los totales"
```

### reports.css

```powershell
git add -- apps/web/src/styles/reports.css
git commit -m "fix(reports): ajusta nombres largos en el historial de cierres"
```

### report-closings.test.mjs

```powershell
git add -- apps/web/tests/report-closings.test.mjs
git commit -m "test(reports): cubre cierres simultáneos y fallos de almacenamiento"
```

### DashboardPage.tsx

```powershell
git add -- apps/web/src/pages/DashboardPage.tsx
git commit -m "fix(dashboard): calcula ventas y mermas con precisión entera"
```

### dashboard-enhancements.css

```powershell
git add -- apps/web/src/styles/dashboard-enhancements.css
git commit -m "fix(dashboard): adapta los filtros y el gráfico a pantallas pequeñas"
```

### README.md

```powershell
git add -- README.md
git commit -m "docs(api): describe los límites de stock y las revisiones de productos"
```

### COMMITS.md

```powershell
git add -- COMMITS.md
git commit -m "docs: organiza los comandos de commit por archivo"
```

## Ajuste visual del Dashboard

Para la corrección de los filtros y los indicadores, ejecuta solo estos bloques desde la raíz de `CHOPS-dev`.

### DashboardPage.tsx

```powershell
git add -- apps/web/src/pages/DashboardPage.tsx
git commit -m "fix(dashboard): agrupa los filtros y mejora la selección de indicadores"
```

### dashboard-enhancements.css

```powershell
git add -- apps/web/src/styles/dashboard-enhancements.css
git commit -m "fix(dashboard): adapta el panel y las casillas a ambos temas y pantallas móviles"
```

### COMMITS.md

```powershell
git add -- COMMITS.md
git commit -m "docs: agrega los comandos del ajuste visual del dashboard"
```
