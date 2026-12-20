# CHOPS · Un commit por archivo

[Ir a los cambios de los desplegables](#desplegables-de-chops)

[Verificación anterior de fase 1](#verificación-de-fase-1)

[Integración previa de operaciones](#integración-de-operaciones-con-spring-boot)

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

## Integración de operaciones con Spring Boot

Estos bloques cubren los cambios pendientes de Ventas, Mermas, Movimientos, Inventario, Dashboard, Conteos y Reportes. Los comandos anteriores son históricos. Usa esta sección desde la raíz de `CHOPS-dev` en la rama `dev`. Los archivos compartidos tienen un único bloque.

```powershell
git status --short --branch
git diff --cached --name-only
```

Comprueba que el índice esté vacío antes del primer bloque. El orden respeta las dependencias entre archivos.

### 1. QuantityReader.java

```powershell
git add -- services/api/src/main/java/com/stockflow/inventory/dto/QuantityReader.java
git commit -m "refactor(inventory): comparte la lectura exacta de cantidades"
```

### 2. SaleRequest.java

```powershell
git add -- services/api/src/main/java/com/stockflow/sales/dto/SaleRequest.java
git commit -m "feat(sales): valida las líneas y el pago recibido en caja"
```

### 3. SaleService.java

```powershell
git add -- services/api/src/main/java/com/stockflow/sales/service/SaleService.java
git commit -m "feat(sales): valida el pago y vincula el precio cobrado con cada salida"
```

### 4. SaleController.java

```powershell
git add -- services/api/src/main/java/com/stockflow/sales/controller/SaleController.java
git commit -m "feat(sales): expone el registro y la consulta de ventas"
```

### 5. LossRequest.java

```powershell
git add -- services/api/src/main/java/com/stockflow/losses/dto/LossRequest.java
git commit -m "feat(losses): valida ubicación, cantidad y motivo de la merma"
```

### 6. LossService.java

```powershell
git add -- services/api/src/main/java/com/stockflow/losses/service/LossService.java
git commit -m "feat(losses): registra la merma y su salida bajo el mismo bloqueo"
```

### 7. LossController.java

```powershell
git add -- services/api/src/main/java/com/stockflow/losses/controller/LossController.java
git commit -m "feat(losses): expone el registro y el historial de mermas"
```

### 8. OperationsHttpTest.java

```powershell
git add -- services/api/src/test/java/com/stockflow/inventory/controller/OperationsHttpTest.java
git commit -m "test(api): verifica saldos e historial ante ventas y mermas aceptadas y rechazadas"
```

### 9. CountRequest.java

```powershell
git add -- services/api/src/main/java/com/stockflow/inventory/dto/CountRequest.java
git commit -m "feat(inventory): valida el saldo de referencia y la cantidad contada"
```

### 10. CountResponse.java

```powershell
git add -- services/api/src/main/java/com/stockflow/inventory/dto/CountResponse.java
git commit -m "feat(inventory): identifica los saldos de cada ajuste físico"
```

### 11. InventoryService.java

```powershell
git add -- services/api/src/main/java/com/stockflow/inventory/service/InventoryService.java
git commit -m "feat(inventory): aplica conteos atómicos y rechaza saldos obsoletos"
```

### 12. InventoryController.java

```powershell
git add -- services/api/src/main/java/com/stockflow/inventory/controller/InventoryController.java
git commit -m "feat(inventory): expone el registro y el historial de conteos"
```

### 13. ClosingRequest.java

```powershell
git add -- services/api/src/main/java/com/stockflow/reports/dto/ClosingRequest.java
git commit -m "feat(reports): valida fechas, zona horaria y último movimiento del cierre"
```

### 14. ReportService.java

```powershell
git add -- services/api/src/main/java/com/stockflow/reports/service/ReportService.java
git commit -m "feat(reports): consolida movimientos y conserva cierres por período en memoria"
```

### 15. ReportController.java

```powershell
git add -- services/api/src/main/java/com/stockflow/reports/controller/ReportController.java
git commit -m "feat(reports): publica la consulta del panel y los cierres de período"
```

### 16. ReportHttpTest.java

```powershell
git add -- services/api/src/test/java/com/stockflow/reports/controller/ReportHttpTest.java
git commit -m "test(api): comprueba conteos, comprobantes y cierres con saldos concurrentes"
```

### 17. operations.ts

```powershell
git add -- apps/web/src/api/operations.ts
git commit -m "feat(web): comparte catálogo, saldos y errores de la API entre operaciones"
```

### 18. useApiSnapshot.ts

```powershell
git add -- apps/web/src/components/useApiSnapshot.ts
git commit -m "refactor(web): comparte las lecturas cancelables y el estado de actualización"
```

### 19. useStockOperations.ts

```powershell
git add -- apps/web/src/features/inventory/useStockOperations.ts
git commit -m "feat(inventory): carga saldos e historiales cancelables según la fuente de datos"
```

### 20. operationsHelpers.ts

```powershell
git add -- apps/web/src/demo/operationsHelpers.ts
git commit -m "refactor(catalog): comparte las etiquetas de variantes con el catálogo de la API"
```

### 21. operationTotals.ts

```powershell
git add -- apps/web/src/features/reports/operationTotals.ts
git commit -m "feat(reports): calcula ventas y transacciones sin duplicar comprobantes"
```

### 22. closings.ts

```powershell
git add -- apps/web/src/features/reports/closings.ts
git commit -m "refactor(reports): reutiliza la validación de cierres en ambas fuentes"
```

### 23. counts.ts

```powershell
git add -- apps/web/src/api/counts.ts
git commit -m "feat(inventory): envía conteos físicos y comprueba el historial de ajustes"
```

### 24. reports.ts

```powershell
git add -- apps/web/src/api/reports.ts
git commit -m "feat(reports): carga el informe de Spring y envía cierres con la revisión mostrada"
```

### 25. LanguageContext.tsx

```powershell
git add -- apps/web/src/i18n/LanguageContext.tsx
git commit -m "feat(i18n): traduce los estados y errores de las operaciones de inventario"
```

### 26. operations-shared.css

```powershell
git add -- apps/web/src/styles/operations-shared.css
git commit -m "fix(ui): coloca la insignia de la API junto a Actualizar en escritorio y móvil"
```

### 27. OperationHeader.tsx

```powershell
git add -- apps/web/src/components/OperationHeader.tsx
git commit -m "feat(ui): agrupa la fuente de datos y el botón de actualización en el encabezado común"
```

### 28. MovementsPage.tsx

```powershell
git add -- apps/web/src/pages/MovementsPage.tsx
git commit -m "fix(movements): alinea el título y la fuente de datos con el botón de actualización"
```

### 29. CheckoutPage.tsx

```powershell
git add -- apps/web/src/pages/CheckoutPage.tsx
git commit -m "feat(checkout): registra ventas de exhibición y consulta comprobantes en Spring"
```

### 30. LossesPage.tsx

```powershell
git add -- apps/web/src/pages/LossesPage.tsx
git commit -m "feat(losses): conecta el formulario y el historial con el inventario de Spring"
```

### 31. StockCountPage.tsx

```powershell
git add -- apps/web/src/pages/StockCountPage.tsx
git commit -m "feat(inventory): conecta el conteo al stock y al historial de cada ubicación"
```

### 32. InventoryPage.tsx

```powershell
git add -- apps/web/src/pages/InventoryPage.tsx
git commit -m "feat(inventory): habilita el acceso al conteo físico con la API"
```

### 33. DashboardPage.tsx

```powershell
git add -- apps/web/src/pages/DashboardPage.tsx
git commit -m "feat(dashboard): muestra indicadores reales por sucursal y período"
```

### 34. ReportsPage.tsx

```powershell
git add -- apps/web/src/pages/ReportsPage.tsx
git commit -m "feat(reports): integra reportes, exportaciones y cierres con la API"
```

### 35. reports.css

```powershell
git add -- apps/web/src/styles/reports.css
git commit -m "refactor(reports): reutiliza el encabezado común y oculta sus controles al imprimir"
```

### 36. operations-api.test.mjs

```powershell
git add -- apps/web/tests/operations-api.test.mjs
git commit -m "test(web): distingue rutas ausentes, fallos de red y la demo de Pages"
```

### 37. report-api.test.mjs

```powershell
git add -- apps/web/tests/report-api.test.mjs
git commit -m "test(web): comprueba saldos, ingresos, conteo cero y aislamiento de cierres"
```

### 38. README.md

```powershell
git add -- README.md
git commit -m "docs: documenta los conteos, el reporte común y los cierres en memoria"
```

### 39. COMMITS.md

```powershell
git add -- COMMITS.md
git commit -m "docs: organiza los commits de la integración de inventario y reportes"
```

### Verificación local

- Maven con JDK 25 completó `clean verify` con 50 pruebas correctas. Node 24 completó el lint, 25 pruebas y la compilación. Se ejecutó `npm ci` en una copia temporal de los manifiestos para conservar la sesión de Vite.
- En una instancia aislada de Spring, el panel distinguió dos ventas por S/ 9,00 de una salida manual, una merma y un ajuste de conteo. Se comprobaron filtros por sucursal, conteo obsoleto, descargas CSV y JSON, cierres duplicados y recuperación tras errores.
- Un cierre conservó 16 unidades después de que el inventario bajara a 15. Los cierres de la API se guardan en memoria y se pierden al reiniciar Spring. Los de la demo siguen en el navegador.
- Se verificaron ES/EN, ambos temas y anchos de 320, 375, 768 y 1440 píxeles. La versión de Pages bajo `/Chops/` funciona sin llamadas al servidor. En el servidor local se comprobó la carga y actualización de las seis pantallas de operaciones.
- Los pagos con tarjeta siguen siendo simulados. No se estiman costos de merma sin costos unitarios en el catálogo. Queda pendiente la ejecución de CI tras subir la rama.

## Verificación de fase 1

Estos comandos corresponden únicamente a los cambios posteriores al [PR 74](https://github.com/OrellanaJheremiasT/Chops/pull/74). Ejecutarlos desde la raíz de `CHOPS-dev` en la rama `dev`, con el índice inicialmente vacío. Los bloques anteriores son históricos.

### 1. locations.ts

```powershell
git add -- apps/web/src/demo/locations.ts
git commit -m "fix(demo): conserva las etiquetas de ubicaciones inactivas en el historial"
```

### 2. DemoMovements.tsx

```powershell
git add -- apps/web/src/pages/DemoMovements.tsx
git commit -m "fix(movements): identifica sucursales y variantes en las transferencias demo"
```

### 3. demo-catalogs.test.mjs

```powershell
git add -- apps/web/tests/demo-catalogs.test.mjs
git commit -m "test(demo): distingue almacenes homónimos y descarta destinos inactivos"
```

### 4. p1-11.md

```powershell
git add -- docs/p1-11.md
git commit -m "docs(qa): registra el cierre funcional de los cinco casos de fase 1"
```

### 5. COMMITS.md

```powershell
git add -- COMMITS.md
git commit -m "docs: organiza los commits de trazabilidad y verificación de fase 1"
```

Los resultados y el recorrido reproducible se encuentran en [P1-11](docs/p1-11.md).

## Desplegables de CHOPS

Ejecuta estos bloques en orden desde la raíz de `CHOPS-dev` en la rama `dev`, con el índice vacío. Los bloques anteriores corresponden a cambios ya integrados hasta `d99db0c`.

### 1. index.css

```powershell
git add -- apps/web/src/index.css
git commit -m "style(theme): define el tono de los menús al pasar el puntero"
```

### 2. shared.css

```powershell
git add -- apps/web/src/styles/shared.css
git commit -m "style(ui): resalta en azul las opciones seleccionadas y distingue el foco"
```

### 3. ChopsSelect.css

```powershell
git add -- apps/web/src/components/ChopsSelect.css
git commit -m "style(select): conserva la marca de selección y evita el hover al deshabilitar"
```

### 4. ChopsSelect.tsx

```powershell
git add -- apps/web/src/components/ChopsSelect.tsx
git commit -m "feat(select): admite desplegables deshabilitados"
```

### 5. products.css

```powershell
git add -- apps/web/src/styles/products.css
git commit -m "style(products): ajusta el ancho del filtro de categoría en móvil y escritorio"
```

### 6. ProductsPage.tsx

```powershell
git add -- apps/web/src/pages/ProductsPage.tsx
git commit -m "fix(products): usa el selector de CHOPS para filtrar por categoría"
```

### 7. checkout.css

```powershell
git add -- apps/web/src/styles/checkout.css
git commit -m "style(checkout): alinea el desplegable de exhibición con el buscador"
```

### 8. CheckoutPage.tsx

```powershell
git add -- apps/web/src/pages/CheckoutPage.tsx
git commit -m "fix(checkout): unifica el selector de exhibición y mantiene el bloqueo del carrito"
```

### 9. operations-shared.css

```powershell
git add -- apps/web/src/styles/operations-shared.css
git commit -m "style(inventory): mantiene legibles los saldos de la opción seleccionada"
```

### 10. dashboard-enhancements.css

```powershell
git add -- apps/web/src/styles/dashboard-enhancements.css
git commit -m "style(dashboard): distingue los indicadores elegidos en el desplegable"
```

### 11. ChopsDatePicker.css

```powershell
git add -- apps/web/src/components/ChopsDatePicker.css
git commit -m "style(reports): aplica el color de interacción al calendario"
```

### 12. QuickActionsMenu.css

```powershell
git add -- apps/web/src/components/QuickActionsMenu.css
git commit -m "style(menu): distingue el foco y el puntero en acciones rápidas"
```

### 13. COMMITS.md

```powershell
git add -- COMMITS.md
git commit -m "docs: registra los cambios y las pruebas de los desplegables"
```

### Pruebas locales

- Con Node 24 se completaron `npm ci`, `npm run lint`, `npm test` (26 pruebas) y `npm run build`. Con JDK 25 se completó `.\mvnw.cmd clean verify` (52 pruebas). Se usó una copia temporal para mantener disponibles los servidores locales.
- En Edge se revisaron las nueve pantallas con API y Demo bajo `/Chops/`, en español e inglés, temas claro y oscuro y anchos de 320, 375, 1024 y 1440 px. Se comprobaron selección, puntero, teclado y retorno de foco. El menú de acciones rápidas no está montado en las rutas actuales.
- Se verificaron la selección de categoría y el restablecimiento del catálogo. En Ventas se comprobó el cambio de exhibición, el bloqueo con el carrito ocupado y la reactivación al vaciarlo. Se simularon una categoría de 99 caracteres y la falta de exhibiciones activas. Las solicitudes a la API fueron de solo lectura.
