# CHOPS · Mapa del repositorio

[Informe principal](informe-chops.md) · [Seguimiento P1–P3](informe-chops-plan.md)

**Corte:** dev 29a144f · 221 archivos versionados.

CHOPS es un monorepo. La interfaz reside en apps/web, Spring en services/api, las guías en docs y la automatización en .github. En la web, las carpetas activas organizan páginas, controles reutilizables, clientes HTTP, lógica de demo y reglas de funcionalidades. En Java, cada paquete de negocio agrupa controladores HTTP, DTO y servicios. Los DTO definen estructuras de intercambio y los servicios aplican las reglas.

## Raíz del repositorio

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [.editorconfig](../.editorconfig) | Convenciones de sangría, codificación y finales de línea. |
| [.gitignore](../.gitignore) | Exclusiones de archivos locales y generados. |
| [AGENTS.md](../AGENTS.md) | Reglas de desarrollo, contratos, pruebas y autorización de cambios. |
| [COMMITS.md](../COMMITS.md) | Bitácora histórica de cambios y lotes por archivo. |
| [LICENSE](../LICENSE) | Licencia MIT. |
| [README.md](../README.md) | Presentación, instalación, arquitectura, pruebas y alcance. |

## Configuración y automatización de GitHub

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [.github/dependabot.yml](../.github/dependabot.yml) | Actualizaciones programadas de npm, Maven y Actions. |
| [.github/release.yml](../.github/release.yml) | En workflows, publica releases por tag. En .github, el homónimo contiene una configuración histórica con formato de workflow fuera del directorio de ejecución. |
| [.github/workflows/api-tests.yml](../.github/workflows/api-tests.yml) | Ejecuta las pruebas automatizadas de la API. |
| [.github/workflows/chops-ci.yml](../.github/workflows/chops-ci.yml) | Ejecuta verificaciones web y Java para dev y main. |
| [.github/workflows/deploy.yml](../.github/workflows/deploy.yml) | Compila la web, copia el fallback 404 y publica la demo estática en Pages. |
| [.github/workflows/release.yml](../.github/workflows/release.yml) | En workflows, publica releases por tag. En .github, el homónimo contiene una configuración histórica con formato de workflow fuera del directorio de ejecución. |
| [.github/workflows/weekly-report.yml](../.github/workflows/weekly-report.yml) | Resume actividad semanal del repositorio y publica un issue. |

## Documentación histórica y contratos

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [docs/cambios-p1-2026-12-11.pdf](cambios-p1-2026-12-11.pdf) | Resumen de correcciones en caja, guardado, conteos, búsqueda y CSV. |
| [docs/cierre-bloques-p1.md](cierre-bloques-p1.md) | Fichas de cambios y verificación por archivo de P1. |
| [docs/cierre-bloques-p1.pdf](cierre-bloques-p1.pdf) | Versión diagramada del cierre de bloques de P1. |
| [docs/contrato-api-v1.md](contrato-api-v1.md) | Contrato de rutas, DTO, sesión, estados y errores HTTP. |
| [docs/p1-11.md](p1-11.md) | Actas y recorridos de aceptación en navegador, Demo y API. |
| [docs/refactorizacion.md](refactorizacion.md) | Auditoría histórica y decisiones de separación e integridad. |

## Configuración del frontend

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [apps/web/.gitignore](../apps/web/.gitignore) | Exclusiones de Git para archivos locales y generados de este módulo. |
| [apps/web/.nvmrc](../apps/web/.nvmrc) | Versión Node 24 para gestores de Node. |
| [apps/web/eslint.config.js](../apps/web/eslint.config.js) | Reglas de lint para TypeScript, React y pruebas. |
| [apps/web/index.html](../apps/web/index.html) | Documento de entrada, metadatos, iconos y nodo de montaje de React. |
| [apps/web/package-lock.json](../apps/web/package-lock.json) | Versiones resueltas e integridad de dependencias para npm ci. |
| [apps/web/package.json](../apps/web/package.json) | Dependencias y scripts de desarrollo, pruebas, lint y compilación. |
| [apps/web/tsconfig.app.json](../apps/web/tsconfig.app.json) | Opciones estrictas y JSX de la aplicación. |
| [apps/web/tsconfig.json](../apps/web/tsconfig.json) | Referencias a los proyectos TypeScript de aplicación y herramientas. |
| [apps/web/tsconfig.node.json](../apps/web/tsconfig.node.json) | Opciones TypeScript para Vite y herramientas Node. |
| [apps/web/vite.config.ts](../apps/web/vite.config.ts) | Plugin de React, base /Chops/ y proxy de desarrollo. |

## Recursos públicos

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [apps/web/public/apple-touch-icon.png](../apps/web/public/apple-touch-icon.png) | Icono de acceso directo en iOS. |
| [apps/web/public/favicon-32.png](../apps/web/public/favicon-32.png) | Icono de pestaña de 32 píxeles. |
| [apps/web/public/favicon.ico](../apps/web/public/favicon.ico) | Icono de pestaña ICO. |
| [apps/web/public/favicon.svg](../apps/web/public/favicon.svg) | Icono vectorial de pestaña. |
| [apps/web/public/icon-192.png](../apps/web/public/icon-192.png) | Icono de manifiesto de 192 píxeles. |
| [apps/web/public/icon-512.png](../apps/web/public/icon-512.png) | Icono de manifiesto de 512 píxeles. |
| [apps/web/public/icon-maskable-512.png](../apps/web/public/icon-maskable-512.png) | Icono preparado para recorte del sistema. |
| [apps/web/public/safari-pinned-tab.svg](../apps/web/public/safari-pinned-tab.svg) | Icono vectorial para pestañas fijadas en Safari. |
| [apps/web/public/site.webmanifest](../apps/web/public/site.webmanifest) | Información e iconos reconocidos por navegadores compatibles. |

## Entrada y carpetas reservadas de React

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [apps/web/src/App.css](../apps/web/src/App.css) | Estilos de aplicación e importaciones de hojas de módulos. |
| [apps/web/src/App.tsx](../apps/web/src/App.tsx) | Shell, rutas, tema, sesión, navegación y proveedores de la aplicación. |
| [apps/web/src/adapters/.gitkeep](../apps/web/src/adapters/.gitkeep) | Marcador de Git para conservar el directorio. La ruta indica la categoría prevista o el módulo preexistente. |
| [apps/web/src/hooks/.gitkeep](../apps/web/src/hooks/.gitkeep) | Marcador de Git para conservar el directorio. La ruta indica la categoría prevista o el módulo preexistente. |
| [apps/web/src/index.css](../apps/web/src/index.css) | Variables de tema, tipografía y reglas comunes. |
| [apps/web/src/language-switcher.css](../apps/web/src/language-switcher.css) | Estilos compartidos del selector de idioma. |
| [apps/web/src/layouts/.gitkeep](../apps/web/src/layouts/.gitkeep) | Marcador de Git para conservar el directorio. La ruta indica la categoría prevista o el módulo preexistente. |
| [apps/web/src/main.tsx](../apps/web/src/main.tsx) | Monta React y BrowserRouter con la base de Vite. |
| [apps/web/src/models/.gitkeep](../apps/web/src/models/.gitkeep) | Marcador de Git para conservar el directorio. La ruta indica la categoría prevista o el módulo preexistente. |
| [apps/web/src/services/.gitkeep](../apps/web/src/services/.gitkeep) | Marcador de Git para conservar el directorio. La ruta indica la categoría prevista o el módulo preexistente. |
| [apps/web/src/vite-env.d.ts](../apps/web/src/vite-env.d.ts) | Tipos de variables del entorno Vite. |

## Clientes HTTP de React

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [apps/web/src/api/client.ts](../apps/web/src/api/client.ts) | Selecciona Demo/API, encapsula fetch, cookies, comprobación de salud y errores. |
| [apps/web/src/api/counts.ts](../apps/web/src/api/counts.ts) | Peticiones tipadas de alta y lectura de conteos. |
| [apps/web/src/api/inventory.ts](../apps/web/src/api/inventory.ts) | Tipos, consultas de saldos e historial y registro de movimientos. |
| [apps/web/src/api/locations.ts](../apps/web/src/api/locations.ts) | En api, CRUD tipado de sucursales y ubicaciones. En demo, catálogos locales, referencias y validación de actividad y saldos. |
| [apps/web/src/api/operations.ts](../apps/web/src/api/operations.ts) | Clientes y tipos HTTP de ventas y mermas. |
| [apps/web/src/api/products.ts](../apps/web/src/api/products.ts) | En api, CRUD tipado de catálogo. En demo, catálogo local, normalización, unicidad, revisiones y protección de SKU históricos. |
| [apps/web/src/api/reports.ts](../apps/web/src/api/reports.ts) | Cliente de instantánea operativa y consulta o guardado de cierres. |
| [apps/web/src/api/session.ts](../apps/web/src/api/session.ts) | Peticiones de registro, acceso, sesión, perfil, contraseña y logout. |

## Componentes reutilizables

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [apps/web/src/components/AccessHeader.tsx](../apps/web/src/components/AccessHeader.tsx) | Encabezado de las pantallas públicas con marca, idioma y tema. |
| [apps/web/src/components/ApiStatus.tsx](../apps/web/src/components/ApiStatus.tsx) | Indicador de fuente y salud de la API con reintento. |
| [apps/web/src/components/Avatar.tsx](../apps/web/src/components/Avatar.tsx) | Foto de perfil o iniciales como representación alternativa. |
| [apps/web/src/components/ChopsDatePicker.css](../apps/web/src/components/ChopsDatePicker.css) | Estilos del calendario y sus estados. |
| [apps/web/src/components/ChopsDatePicker.tsx](../apps/web/src/components/ChopsDatePicker.tsx) | Control de fecha y calendario con interacción de teclado. |
| [apps/web/src/components/ChopsSelect.css](../apps/web/src/components/ChopsSelect.css) | Estilos del selector de opciones. |
| [apps/web/src/components/ChopsSelect.tsx](../apps/web/src/components/ChopsSelect.tsx) | Selector reutilizable con opciones, teclado y foco. |
| [apps/web/src/components/ErrorBoundary.tsx](../apps/web/src/components/ErrorBoundary.tsx) | Captura errores de renderizado y presenta recuperación. |
| [apps/web/src/components/LossSummary.tsx](../apps/web/src/components/LossSummary.tsx) | Indicadores resumidos de mermas. |
| [apps/web/src/components/Metric.tsx](../apps/web/src/components/Metric.tsx) | Presentación de un indicador numérico. |
| [apps/web/src/components/MovementRow.tsx](../apps/web/src/components/MovementRow.tsx) | Fila con datos de historia de movimiento. |
| [apps/web/src/components/NotFound.tsx](../apps/web/src/components/NotFound.tsx) | Vista de ruta desconocida. |
| [apps/web/src/components/OperationHeader.tsx](../apps/web/src/components/OperationHeader.tsx) | Encabezado reutilizable de pantallas operativas. |
| [apps/web/src/components/QuickActionsMenu.css](../apps/web/src/components/QuickActionsMenu.css) | Presentación del menú flotante de acciones. |
| [apps/web/src/components/QuickMenu.tsx](../apps/web/src/components/QuickMenu.tsx) | Menú reutilizable de acciones rápidas. |
| [apps/web/src/components/RefreshAction.tsx](../apps/web/src/components/RefreshAction.tsx) | Control de refresco y estado de la actualización. |
| [apps/web/src/components/RequireSession.tsx](../apps/web/src/components/RequireSession.tsx) | Comprueba la sesión antes de renderizar rutas privadas de React. |
| [apps/web/src/components/RouteFallback.tsx](../apps/web/src/components/RouteFallback.tsx) | Vista de espera mientras carga una ruta. |
| [apps/web/src/components/RowActions.tsx](../apps/web/src/components/RowActions.tsx) | Menú de acciones por fila. |
| [apps/web/src/components/Skeleton.css](../apps/web/src/components/Skeleton.css) | Apariencia y animación de marcadores de carga. |
| [apps/web/src/components/Skeleton.tsx](../apps/web/src/components/Skeleton.tsx) | Marcadores de carga reutilizables. |
| [apps/web/src/components/StackedBars.css](../apps/web/src/components/StackedBars.css) | Estilos del gráfico de barras y estados interactivos. |
| [apps/web/src/components/StackedBars.tsx](../apps/web/src/components/StackedBars.tsx) | Agrupación y visualización de datos de operaciones en barras. |
| [apps/web/src/components/StatusPanel.css](../apps/web/src/components/StatusPanel.css) | Estilos compartidos de paneles de estado. |
| [apps/web/src/components/StockBadge.tsx](../apps/web/src/components/StockBadge.tsx) | Etiqueta de disponibilidad según saldo y umbral. |
| [apps/web/src/components/StockTabs.tsx](../apps/web/src/components/StockTabs.tsx) | Pestañas de vistas de inventario. |
| [apps/web/src/components/ToastStack.css](../apps/web/src/components/ToastStack.css) | Presentación de avisos de resultado. |
| [apps/web/src/components/ToastStack.tsx](../apps/web/src/components/ToastStack.tsx) | Proveedor y lista de avisos. |
| [apps/web/src/components/ViewTabs.tsx](../apps/web/src/components/ViewTabs.tsx) | Control compartido para cambiar de vista por pestañas. |
| [apps/web/src/components/Workspace.tsx](../apps/web/src/components/Workspace.tsx) | Contenedor para la estructura de pantallas operativas. |
| [apps/web/src/components/dialog/DialogProvider.css](../apps/web/src/components/dialog/DialogProvider.css) | Presentación del diálogo de confirmación. |
| [apps/web/src/components/dialog/DialogProvider.tsx](../apps/web/src/components/dialog/DialogProvider.tsx) | Proveedor de confirmaciones con gestión de cancelación y foco. |
| [apps/web/src/components/dialog/dialogContext.ts](../apps/web/src/components/dialog/dialogContext.ts) | Contrato y hook para solicitar confirmaciones. |
| [apps/web/src/components/refreshSlot.ts](../apps/web/src/components/refreshSlot.ts) | Contexto que vincula la acción de refresco con la página activa. |
| [apps/web/src/components/toastContext.ts](../apps/web/src/components/toastContext.ts) | Contrato y hook para publicar avisos. |
| [apps/web/src/components/useApiSnapshot.ts](../apps/web/src/components/useApiSnapshot.ts) | Gestiona carga, recarga, errores, cancelación y resultados obsoletos de lecturas. |
| [apps/web/src/components/useSubmission.ts](../apps/web/src/components/useSubmission.ts) | Evita envíos simultáneos y gestiona el estado de guardado. |

## Datos demo y libro local

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [apps/web/src/demo/OperationsContext.tsx](../apps/web/src/demo/OperationsContext.tsx) | Proveedor que expone stock demo, ubicaciones, operaciones y comprobantes. |
| [apps/web/src/demo/applyMovement.ts](../apps/web/src/demo/applyMovement.ts) | Reglas de movimiento en la representación agrupada por tipo de la demo. |
| [apps/web/src/demo/applySale.ts](../apps/web/src/demo/applySale.ts) | Reglas de venta en la representación agrupada de la demo. |
| [apps/web/src/demo/catalog.ts](../apps/web/src/demo/catalog.ts) | Tipos y artículos de muestra del negocio. |
| [apps/web/src/demo/locations.ts](../apps/web/src/demo/locations.ts) | En api, CRUD tipado de sucursales y ubicaciones. En demo, catálogos locales, referencias y validación de actividad y saldos. |
| [apps/web/src/demo/migrateStock.ts](../apps/web/src/demo/migrateStock.ts) | Adapta saldos e historial demo antiguos al esquema por ubicación física. |
| [apps/web/src/demo/operationsHelpers.ts](../apps/web/src/demo/operationsHelpers.ts) | Etiquetas y búsqueda con prioridad a SKU o código exacto. |
| [apps/web/src/demo/operationsHook.ts](../apps/web/src/demo/operationsHook.ts) | Tipos, contexto y hook de operaciones demo. |
| [apps/web/src/demo/physicalMovement.ts](../apps/web/src/demo/physicalMovement.ts) | Valida y aplica movimientos demo por ID de ubicación. |
| [apps/web/src/demo/physicalSale.ts](../apps/web/src/demo/physicalSale.ts) | Prepara las salidas de una venta demo tras validar el carrito completo. |
| [apps/web/src/demo/products.ts](../apps/web/src/demo/products.ts) | En api, CRUD tipado de catálogo. En demo, catálogo local, normalización, unicidad, revisiones y protección de SKU históricos. |
| [apps/web/src/demo/stockLedger.ts](../apps/web/src/demo/stockLedger.ts) | Lee, migra, bloquea y guarda el libro demo en el navegador. |

## Reglas de inventario y reportes

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [apps/web/src/features/inventory/countDraft.ts](../apps/web/src/features/inventory/countDraft.ts) | Gestiona el saldo de referencia de un conteo en edición. |
| [apps/web/src/features/inventory/lowStock.ts](../apps/web/src/features/inventory/lowStock.ts) | Clave y lectura del umbral de stock bajo. |
| [apps/web/src/features/inventory/stockRows.ts](../apps/web/src/features/inventory/stockRows.ts) | Combina catálogo y saldos para elaborar filas de inventario. |
| [apps/web/src/features/inventory/stockSummary.ts](../apps/web/src/features/inventory/stockSummary.ts) | Clasifica y resume unidades disponibles, bajas y agotadas. |
| [apps/web/src/features/inventory/useStockOperations.ts](../apps/web/src/features/inventory/useStockOperations.ts) | Unifica la lectura de existencias y operaciones según la fuente activa. |
| [apps/web/src/features/reports/closings.ts](../apps/web/src/features/reports/closings.ts) | Tipo, lectura y escritura coordinada de cierres demo. |
| [apps/web/src/features/reports/exportFiles.ts](../apps/web/src/features/reports/exportFiles.ts) | Serializa CSV y JSON y prepara su descarga. |
| [apps/web/src/features/reports/operationTotals.ts](../apps/web/src/features/reports/operationTotals.ts) | Agrega existencias, ventas o mermas a partir de operaciones. |

## Idioma y almacenamiento de preferencias

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [apps/web/src/i18n/LanguageContext.tsx](../apps/web/src/i18n/LanguageContext.tsx) | Diccionario ES/EN, proveedor y persistencia de idioma. |
| [apps/web/src/i18n/languageHook.ts](../apps/web/src/i18n/languageHook.ts) | Tipos y hook para consumir traducciones. |
| [apps/web/src/utils/safeStorage.ts](../apps/web/src/utils/safeStorage.ts) | Lecturas y escrituras tolerantes a fallos del almacenamiento local. |

## Páginas y formularios

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [apps/web/src/pages/AccountPage.tsx](../apps/web/src/pages/AccountPage.tsx) | Actualización de perfil, foto y contraseña. |
| [apps/web/src/pages/CheckoutPage.tsx](../apps/web/src/pages/CheckoutPage.tsx) | Búsqueda, exhibición, carrito, cobro y comprobantes. |
| [apps/web/src/pages/DashboardPage.tsx](../apps/web/src/pages/DashboardPage.tsx) | Indicadores operativos, alertas, gráficos y preferencias. |
| [apps/web/src/pages/DemoMovements.tsx](../apps/web/src/pages/DemoMovements.tsx) | Formulario e historial de movimientos en Demo. |
| [apps/web/src/pages/InventoryPage.tsx](../apps/web/src/pages/InventoryPage.tsx) | Existencias por variante y filtros de sucursal y ubicación. |
| [apps/web/src/pages/LocationsPage.tsx](../apps/web/src/pages/LocationsPage.tsx) | Gestión de sucursales y ubicaciones, con formularios y pestañas. |
| [apps/web/src/pages/LoginPage.css](../apps/web/src/pages/LoginPage.css) | Diseño de la bienvenida y pantallas de acceso. |
| [apps/web/src/pages/LoginPage.tsx](../apps/web/src/pages/LoginPage.tsx) | Formulario de acceso y registro, credenciales y errores. |
| [apps/web/src/pages/LossesPage.tsx](../apps/web/src/pages/LossesPage.tsx) | Formulario e historial de mermas y sus resúmenes. |
| [apps/web/src/pages/MovementsPage.tsx](../apps/web/src/pages/MovementsPage.tsx) | Punto de entrada de movimientos con vista API y selección de demo. |
| [apps/web/src/pages/ProductsPage.tsx](../apps/web/src/pages/ProductsPage.tsx) | Catálogo, variantes, búsqueda, stock y edición mediante formulario. |
| [apps/web/src/pages/ReportsPage.tsx](../apps/web/src/pages/ReportsPage.tsx) | Períodos, filtros, tablas, resúmenes, descargas y cierres. |
| [apps/web/src/pages/StockCountPage.tsx](../apps/web/src/pages/StockCountPage.tsx) | Flujo de conteo, diferencia, observaciones y guardado. |
| [apps/web/src/pages/WelcomePage.tsx](../apps/web/src/pages/WelcomePage.tsx) | Portada pública y accesos disponibles por modo. |

## Estilos de las vistas

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [apps/web/src/styles/checkout.css](../apps/web/src/styles/checkout.css) | Distribución de catálogo de caja, carrito, cobro y comprobante. |
| [apps/web/src/styles/dashboard-enhancements.css](../apps/web/src/styles/dashboard-enhancements.css) | Ajustes de tarjetas, controles, gráficos y tamaños de pantalla. |
| [apps/web/src/styles/dashboard.css](../apps/web/src/styles/dashboard.css) | Cuadrícula y estilos base del tablero. |
| [apps/web/src/styles/interactions.css](../apps/web/src/styles/interactions.css) | Estados de interacción, botones y efectos de interfaz. |
| [apps/web/src/styles/inventory-enhancements.css](../apps/web/src/styles/inventory-enhancements.css) | Ajustes de filtros, densidad y presentación de inventario. |
| [apps/web/src/styles/inventory.css](../apps/web/src/styles/inventory.css) | Estructura, filtros y tablas de existencias. |
| [apps/web/src/styles/layout.css](../apps/web/src/styles/layout.css) | Navegación, encabezado y estructura responsive. |
| [apps/web/src/styles/locations.css](../apps/web/src/styles/locations.css) | Tablas, formularios, pestañas y acciones de ubicaciones. |
| [apps/web/src/styles/losses.css](../apps/web/src/styles/losses.css) | Formulario, historial e indicadores de merma. |
| [apps/web/src/styles/operations-shared.css](../apps/web/src/styles/operations-shared.css) | Superficies, formularios y encabezados compartidos de operaciones. |
| [apps/web/src/styles/products.css](../apps/web/src/styles/products.css) | Tabla, filtros, modal y variantes de Productos. |
| [apps/web/src/styles/reports.css](../apps/web/src/styles/reports.css) | Fechas, indicadores, tablas, descargas y cierres. |
| [apps/web/src/styles/search-focus.css](../apps/web/src/styles/search-focus.css) | Tratamiento visual de búsqueda y foco. |
| [apps/web/src/styles/shared.css](../apps/web/src/styles/shared.css) | Tarjetas, botones y elementos visuales comunes. |
| [apps/web/src/styles/stock-count.css](../apps/web/src/styles/stock-count.css) | Formulario y resultados de conteo. |
| [apps/web/src/styles/stock-movements.css](../apps/web/src/styles/stock-movements.css) | Estilo del registro y del historial de movimientos. |

## Pruebas web

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [apps/web/tests/browser-storage.mjs](../apps/web/tests/browser-storage.mjs) | Dobles de almacenamiento y bloqueo para pruebas Node. |
| [apps/web/tests/catalog-rules.test.mjs](../apps/web/tests/catalog-rules.test.mjs) | Normalización, validaciones y preservación del catálogo ante rechazos. |
| [apps/web/tests/count-draft.test.mjs](../apps/web/tests/count-draft.test.mjs) | Conservación de la referencia si cambia stock durante un conteo. |
| [apps/web/tests/demo-catalogs.test.mjs](../apps/web/tests/demo-catalogs.test.mjs) | CRUD local y separación con los clientes API. |
| [apps/web/tests/inventory-and-reports.test.mjs](../apps/web/tests/inventory-and-reports.test.mjs) | Agregación, filtros, CSV, movimientos y resúmenes. |
| [apps/web/tests/operations-api.test.mjs](../apps/web/tests/operations-api.test.mjs) | Modo API, saldos, errores y separación de operaciones demo. |
| [apps/web/tests/physical-sale.test.mjs](../apps/web/tests/physical-sale.test.mjs) | Venta por exhibición, rechazo completo y precisión monetaria. |
| [apps/web/tests/physical-stock.test.mjs](../apps/web/tests/physical-stock.test.mjs) | Saldos por almacén, transferencias, límites y rechazo sin efectos. |
| [apps/web/tests/report-api.test.mjs](../apps/web/tests/report-api.test.mjs) | Reportes API, cierres, conteos y vínculo entre venta y salida. |
| [apps/web/tests/report-closings.test.mjs](../apps/web/tests/report-closings.test.mjs) | Cierres concurrentes y conservación ante fallos. |
| [apps/web/tests/stock-commit.test.mjs](../apps/web/tests/stock-commit.test.mjs) | Guardado, concurrencia, almacenes con saldo y búsqueda exacta. |
| [apps/web/tests/stock-migration.test.mjs](../apps/web/tests/stock-migration.test.mjs) | Migración de saldos anteriores y conservación de historial y comprobantes. |

## Configuración y arranque de Spring

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [services/api/.gitattributes](../services/api/.gitattributes) | Reglas Git de finales de línea y tratamiento del Maven Wrapper. |
| [services/api/.gitignore](../services/api/.gitignore) | Exclusiones de Git para archivos locales y generados de este módulo. |
| [services/api/.mvn/wrapper/maven-wrapper.properties](../services/api/.mvn/wrapper/maven-wrapper.properties) | Distribución y versión de Maven del wrapper. |
| [services/api/mvnw](../services/api/mvnw) | Wrapper Maven de Unix. |
| [services/api/mvnw.cmd](../services/api/mvnw.cmd) | Wrapper Maven de Windows. |
| [services/api/pom.xml](../services/api/pom.xml) | Dependencias y empaquetado de Spring Boot, JDK requerido y pruebas. |
| [services/api/src/main/resources/application-dev.properties](../services/api/src/main/resources/application-dev.properties) | Configuración del perfil dev que reafirma el uso de cookie, HttpOnly, SameSite y expiración a los 30 minutos. |
| [services/api/src/main/resources/application.properties](../services/api/src/main/resources/application.properties) | Configuración principal de Spring, CORS, cookie y duración de sesión. |

## Paquetes del backend Java

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [services/api/src/main/java/com/stockflow/ApiApplication.java](../services/api/src/main/java/com/stockflow/ApiApplication.java) | Punto de arranque de Spring Boot. |
| [services/api/src/main/java/com/stockflow/auth/.gitkeep](../services/api/src/main/java/com/stockflow/auth/.gitkeep) | Marcador de Git para conservar el directorio. La ruta indica la categoría prevista o el módulo preexistente. |
| [services/api/src/main/java/com/stockflow/auth/DevelopmentAuthentication.java](../services/api/src/main/java/com/stockflow/auth/DevelopmentAuthentication.java) | Cuentas temporales, verificación de credenciales, cambios de perfil y contraseña. |
| [services/api/src/main/java/com/stockflow/auth/DevelopmentSessionController.java](../services/api/src/main/java/com/stockflow/auth/DevelopmentSessionController.java) | Rutas dev de acceso, registro, perfil, contraseña y cierre de sesión. |
| [services/api/src/main/java/com/stockflow/auth/StockSessionConfig.java](../services/api/src/main/java/com/stockflow/auth/StockSessionConfig.java) | Registra un interceptor de sesión para inventario, ventas y mermas. |
| [services/api/src/main/java/com/stockflow/catalog/controller/ProductController.java](../services/api/src/main/java/com/stockflow/catalog/controller/ProductController.java) | Operaciones HTTP de productos y sus variantes. |
| [services/api/src/main/java/com/stockflow/catalog/dto/ProductRequest.java](../services/api/src/main/java/com/stockflow/catalog/dto/ProductRequest.java) | DTO de entrada con validaciones de producto, variantes, precio y revisión. |
| [services/api/src/main/java/com/stockflow/catalog/dto/ProductResponse.java](../services/api/src/main/java/com/stockflow/catalog/dto/ProductResponse.java) | DTO de salida de producto, variantes y revisión. |
| [services/api/src/main/java/com/stockflow/catalog/service/ProductService.java](../services/api/src/main/java/com/stockflow/catalog/service/ProductService.java) | Catálogo en memoria con unicidad, revisiones y protección de historial. |
| [services/api/src/main/java/com/stockflow/health/HealthController.java](../services/api/src/main/java/com/stockflow/health/HealthController.java) | Ruta HTTP de salud. |
| [services/api/src/main/java/com/stockflow/health/HealthResponse.java](../services/api/src/main/java/com/stockflow/health/HealthResponse.java) | Campos de salida del estado de la API. |
| [services/api/src/main/java/com/stockflow/health/HealthService.java](../services/api/src/main/java/com/stockflow/health/HealthService.java) | Construye la respuesta de salud. |
| [services/api/src/main/java/com/stockflow/inventory/.gitkeep](../services/api/src/main/java/com/stockflow/inventory/.gitkeep) | Marcador de Git para conservar el directorio. La ruta indica la categoría prevista o el módulo preexistente. |
| [services/api/src/main/java/com/stockflow/inventory/controller/InventoryController.java](../services/api/src/main/java/com/stockflow/inventory/controller/InventoryController.java) | Rutas HTTP para saldos, movimientos y conteos. |
| [services/api/src/main/java/com/stockflow/inventory/dto/BalanceResponse.java](../services/api/src/main/java/com/stockflow/inventory/dto/BalanceResponse.java) | Saldo por variante, ubicación y sucursal. |
| [services/api/src/main/java/com/stockflow/inventory/dto/CountRequest.java](../services/api/src/main/java/com/stockflow/inventory/dto/CountRequest.java) | Entrada de conteo, con cantidad esperada, observada y nota. |
| [services/api/src/main/java/com/stockflow/inventory/dto/CountResponse.java](../services/api/src/main/java/com/stockflow/inventory/dto/CountResponse.java) | Resultado de conteo y vínculo con ajuste de inventario. |
| [services/api/src/main/java/com/stockflow/inventory/dto/MovementRequest.java](../services/api/src/main/java/com/stockflow/inventory/dto/MovementRequest.java) | Entrada validada de movimiento, tipo, cantidad, extremos y motivo. |
| [services/api/src/main/java/com/stockflow/inventory/dto/MovementResponse.java](../services/api/src/main/java/com/stockflow/inventory/dto/MovementResponse.java) | Evento de salida que incluye ID e instante de registro. |
| [services/api/src/main/java/com/stockflow/inventory/dto/QuantityReader.java](../services/api/src/main/java/com/stockflow/inventory/dto/QuantityReader.java) | Lee cantidades de JSON como enteros exactos. |
| [services/api/src/main/java/com/stockflow/inventory/model/StockKey.java](../services/api/src/main/java/com/stockflow/inventory/model/StockKey.java) | Clave compuesta por SKU y ubicación. |
| [services/api/src/main/java/com/stockflow/inventory/service/InventoryService.java](../services/api/src/main/java/com/stockflow/inventory/service/InventoryService.java) | Saldos, historial, conteos y sección crítica compartida del libro. |
| [services/api/src/main/java/com/stockflow/locations/controller/LocationsController.java](../services/api/src/main/java/com/stockflow/locations/controller/LocationsController.java) | CRUD HTTP de sucursales y ubicaciones. |
| [services/api/src/main/java/com/stockflow/locations/dto/BranchRequest.java](../services/api/src/main/java/com/stockflow/locations/dto/BranchRequest.java) | DTO validado para alta o edición de sucursal. |
| [services/api/src/main/java/com/stockflow/locations/dto/BranchResponse.java](../services/api/src/main/java/com/stockflow/locations/dto/BranchResponse.java) | Representación HTTP de sucursal. |
| [services/api/src/main/java/com/stockflow/locations/dto/LocationRequest.java](../services/api/src/main/java/com/stockflow/locations/dto/LocationRequest.java) | DTO validado de ubicación con sucursal opcional. |
| [services/api/src/main/java/com/stockflow/locations/dto/LocationResponse.java](../services/api/src/main/java/com/stockflow/locations/dto/LocationResponse.java) | Representación HTTP de ubicación. |
| [services/api/src/main/java/com/stockflow/locations/service/LocationService.java](../services/api/src/main/java/com/stockflow/locations/service/LocationService.java) | Administra sucursales y ubicaciones, sus áreas iniciales, actividad y referencias. |
| [services/api/src/main/java/com/stockflow/losses/controller/LossController.java](../services/api/src/main/java/com/stockflow/losses/controller/LossController.java) | Rutas HTTP para alta y consulta de mermas. |
| [services/api/src/main/java/com/stockflow/losses/dto/LossRequest.java](../services/api/src/main/java/com/stockflow/losses/dto/LossRequest.java) | Entrada validada de merma, causa y nota. |
| [services/api/src/main/java/com/stockflow/losses/service/LossService.java](../services/api/src/main/java/com/stockflow/losses/service/LossService.java) | Registra mermas y su salida de inventario. |
| [services/api/src/main/java/com/stockflow/reports/controller/ReportController.java](../services/api/src/main/java/com/stockflow/reports/controller/ReportController.java) | Rutas HTTP para instantánea de reportes y cierres. |
| [services/api/src/main/java/com/stockflow/reports/dto/ClosingRequest.java](../services/api/src/main/java/com/stockflow/reports/dto/ClosingRequest.java) | Carga de cierre con nombre, fechas, zona horaria y referencia de revisión. |
| [services/api/src/main/java/com/stockflow/reports/service/ReportService.java](../services/api/src/main/java/com/stockflow/reports/service/ReportService.java) | Reúne saldos, catálogo e historial y guarda cierres en memoria. |
| [services/api/src/main/java/com/stockflow/sales/.gitkeep](../services/api/src/main/java/com/stockflow/sales/.gitkeep) | Marcador de Git para conservar el directorio. La ruta indica la categoría prevista o el módulo preexistente. |
| [services/api/src/main/java/com/stockflow/sales/controller/SaleController.java](../services/api/src/main/java/com/stockflow/sales/controller/SaleController.java) | Rutas HTTP para listar o confirmar ventas. |
| [services/api/src/main/java/com/stockflow/sales/dto/SaleRequest.java](../services/api/src/main/java/com/stockflow/sales/dto/SaleRequest.java) | Datos de cobro, ubicación y líneas con SKU, cantidad y precio. |
| [services/api/src/main/java/com/stockflow/sales/service/SaleService.java](../services/api/src/main/java/com/stockflow/sales/service/SaleService.java) | Valida y calcula importes, coordina el descuento y registra venta y salidas. |
| [services/api/src/main/java/com/stockflow/shared/ApiExceptionHandler.java](../services/api/src/main/java/com/stockflow/shared/ApiExceptionHandler.java) | Mapea excepciones a HTTP Problem Detail. |
| [services/api/src/main/java/com/stockflow/shared/CorsConfig.java](../services/api/src/main/java/com/stockflow/shared/CorsConfig.java) | Define orígenes y métodos CORS permitidos con credenciales. |

## Pruebas Java

| Ruta desde la raíz | Responsabilidad |
| --- | --- |
| [services/api/src/test/java/com/stockflow/ApiApplicationTests.java](../services/api/src/test/java/com/stockflow/ApiApplicationTests.java) | Prueba que el contexto Spring arranca. |
| [services/api/src/test/java/com/stockflow/auth/DevelopmentSessionHttpTest.java](../services/api/src/test/java/com/stockflow/auth/DevelopmentSessionHttpTest.java) | Pruebas HTTP de acceso, sesión, registro, perfil y contraseña. |
| [services/api/src/test/java/com/stockflow/auth/OperatorHttpTestConfig.java](../services/api/src/test/java/com/stockflow/auth/OperatorHttpTestConfig.java) | Prepara contexto de operador para tests de recursos protegidos. |
| [services/api/src/test/java/com/stockflow/catalog/controller/ProductControllerTest.java](../services/api/src/test/java/com/stockflow/catalog/controller/ProductControllerTest.java) | Valida contrato HTTP de catálogo y conflictos. |
| [services/api/src/test/java/com/stockflow/catalog/service/ProductServiceTest.java](../services/api/src/test/java/com/stockflow/catalog/service/ProductServiceTest.java) | Verifica SKU, códigos, precios, revisiones y reglas de catálogo. |
| [services/api/src/test/java/com/stockflow/health/HealthControllerTest.java](../services/api/src/test/java/com/stockflow/health/HealthControllerTest.java) | Verifica contrato de la ruta de salud. |
| [services/api/src/test/java/com/stockflow/inventory/controller/InventoryControllerTest.java](../services/api/src/test/java/com/stockflow/inventory/controller/InventoryControllerTest.java) | Comprueba respuestas del controlador de saldos y movimientos. |
| [services/api/src/test/java/com/stockflow/inventory/controller/InventoryQuantityHttpTest.java](../services/api/src/test/java/com/stockflow/inventory/controller/InventoryQuantityHttpTest.java) | Rechazo por fracciones y conservación de saldos e historial. |
| [services/api/src/test/java/com/stockflow/inventory/controller/OperationsHttpTest.java](../services/api/src/test/java/com/stockflow/inventory/controller/OperationsHttpTest.java) | Prueba HTTP de venta y merma integradas con inventario. |
| [services/api/src/test/java/com/stockflow/inventory/service/InventoryServiceTest.java](../services/api/src/test/java/com/stockflow/inventory/service/InventoryServiceTest.java) | Reglas de saldo e historial, referencias, traslados y concurrencia. |
| [services/api/src/test/java/com/stockflow/locations/controller/LocationsControllerTest.java](../services/api/src/test/java/com/stockflow/locations/controller/LocationsControllerTest.java) | Verifica rutas y respuestas de sucursales y ubicaciones. |
| [services/api/src/test/java/com/stockflow/locations/service/LocationServiceTest.java](../services/api/src/test/java/com/stockflow/locations/service/LocationServiceTest.java) | Verifica ubicaciones obligatorias, actividad, referencias y almacén central. |
| [services/api/src/test/java/com/stockflow/reports/controller/ReportHttpTest.java](../services/api/src/test/java/com/stockflow/reports/controller/ReportHttpTest.java) | Verifica conteos, instantáneas y cierres por HTTP. |
| [services/api/src/test/java/com/stockflow/sales/service/SaleServiceTest.java](../services/api/src/test/java/com/stockflow/sales/service/SaleServiceTest.java) | Verifica cálculo, validación completa y ventas concurrentes. |

## Archivos generados y configuración local

| Ruta | Papel en una copia de trabajo |
| --- | --- |
| `.git/` | Base de datos y metadatos de Git. Mantiene el historial, ramas y objetos. |
| `.vscode/` | Configuración local del editor, ignorada en la copia revisada. |
| `apps/web/.env.development.local` | Variables locales de Vite, como el destino del proxy. Está ignorado por Git. |
| `apps/web/node_modules/` | Dependencias instaladas mediante el lockfile. |
| `apps/web/dist/` | HTML y recursos compilados que se publican en Pages o se prueban con Vite Preview. |
| `services/api/target/` | Clases compiladas, informes de pruebas y JAR de Spring Boot. |
| `career-ops/` | Repositorio Git independiente presente dentro de la copia local, fuera del inventario versionado de CHOPS. |
| `docs/informe-chops*.md` | Informe y dos anexos de esta entrega, posteriores al corte de 221 archivos. |

## Claves del almacenamiento del navegador

| Clave | Contenido |
| --- | --- |
| `chops-products-demo-v1` | Catálogo demo, variantes y revisión. |
| `chops-locations-demo-v1` | Sucursales y ubicaciones demo. |
| `chops-operations-demo-v1` | Saldos, movimientos, ventas y estado operativo versionado. |
| `chops-report-closings-v1` | Cierres guardados por la demo. |
| `chops-language` | Idioma de interfaz. |
| `chops-theme` | Tema claro u oscuro. |
| `chops-low-stock-threshold` | Umbral de stock bajo. |
| `chops-dashboard-kpis-v1` | Preferencias de indicadores del tablero. |

La sesión de la API usa la cookie `JSESSIONID`. El catálogo y el historial demo permanecen asociados al origen del sitio y al perfil de navegador. [Cliente de sesión](../apps/web/src/api/session.ts) · [Libro demo](../apps/web/src/demo/stockLedger.ts)
