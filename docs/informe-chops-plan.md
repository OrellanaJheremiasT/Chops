# CHOPS · Seguimiento de P1, P2 y P3

[Informe principal](informe-chops.md) · [Mapa del repositorio](informe-chops-archivos.md)

**Corte:** 23 de diciembre de 2026 · dev 29a144f

La fuente de IDs, títulos y alcance es la [especificación técnica CHOPS del 22 de noviembre](../../CHOPS_Especificacion_Tecnica_P1_P3_para_Codex.pdf), páginas 10 a 30. El [plan inicial StockFlow](../../StockFlow_Codex.md) aporta los criterios de aceptación principales. Este seguimiento valora lo que está integrado en el código del corte. Los trabajos disponibles en ramas separadas requieren integración y evidencia propia para acreditarse aquí.

**Cumplida** indica que el objetivo funcional de la tarea está cubierto en su alcance actual. **Parcial** indica avance con requisitos de aceptación abiertos. **Pendiente** indica que el entregable principal todavía falta. **Por verificar** identifica una comprobación específica sin evidencia suficiente. Una tarea principal puede cumplir el objetivo funcional y conservar subtareas abiertas. Se incluyen las 264 subtareas de la especificación y el desglose operativo de P1-10.8 dentro de ese total. Las tareas oficiales siguen siendo 32.

## Resumen de las 32 tareas

| Fase | Cumplidas | Parciales | Pendientes | Total |
| --- | ---: | ---: | ---: | ---: |
| P1 | 10 | 1 | 0 | 11 |
| P2 | 4 | 5 | 1 | 10 |
| P3 | 0 | 4 | 7 | 11 |

Los apartados resaltan el desarrollo que ya se puede usar. P1 se verifica con la demo y los servicios en memoria. En P2, la aceptación de sesión de desarrollo es distinta de la autorización por empresa y rol. En P3, los antecedentes en memoria cuentan como avance y la aceptación final exige PostgreSQL.

## P1 · Frontend y lógica con simulación

**Ventana del plan original:** 16 de octubre al 22 de noviembre de 2026.

| Tarea | Estado |
| --- | --- |
| [P1-1 · Preparar proyecto y repositorio](#p1-1--preparar-proyecto-y-repositorio) | Cumplida |
| [P1-2 · Definir la estructura del programa](#p1-2--definir-la-estructura-del-programa) | Cumplida |
| [P1-3 · Crear diseño base y navegación](#p1-3--crear-diseño-base-y-navegación) | Cumplida |
| [P1-4 · Construir pantalla de inicio](#p1-4--construir-pantalla-de-inicio) | Cumplida |
| [P1-5 · Construir gestión de productos](#p1-5--construir-gestión-de-productos) | Cumplida |
| [P1-6 · Construir sucursales y almacenes](#p1-6--construir-sucursales-y-almacenes) | Cumplida |
| [P1-7 · Construir inventario](#p1-7--construir-inventario) | Cumplida |
| [P1-8 · Construir pantalla de caja](#p1-8--construir-pantalla-de-caja) | Cumplida |
| [P1-9 · Construir movimientos de stock](#p1-9--construir-movimientos-de-stock) | Cumplida |
| [P1-10 · Programar lógica de negocio](#p1-10--programar-lógica-de-negocio) | Parcial |
| [P1-11 · Probar navegación y flujos simulados](#p1-11--probar-navegación-y-flujos-simulados) | Cumplida |

### P1-1 · Preparar proyecto y repositorio

**Cumplida.** Monorepo, configuración, licencia y arranque documentado. El stack vigente usa JDK 25. [README](../README.md)

**Aceptación prevista.** Desde un clon limpio, build y test terminan correctamente. Vite y Spring Boot arrancan en sus puertos esperados.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P1-1.1 | Crear o revisar Git: establecer rama principal, estrategia dev/PR, .gitignore y archivos de licencia. Mantener secretos y directorios de compilación fuera de Git. | Cumplida | Git, .gitignore y licencia están versionados. README y AGENTS.md documentan dev y el flujo de PR. |
| P1-1.2 | Organizar monorepo: apps/web para UI, services/api para Java, docs para contratos, database para futuras migraciones. Documentar los límites entre paquetes. | Parcial | El monorepo y sus límites existen. Las migraciones y su ruta se concretan en P3. |
| P1-1.3 | Inicializar React + TypeScript + Vite: instalar dependencias con lockfile, scripts dev/build/lint y entrada SPA. Comprobar URL de base para GitHub Pages. | Cumplida |  |
| P1-1.4 | Inicializar Java 21 + Spring Boot + Maven Wrapper: crear aplicación principal, dependencias mínimas y script de pruebas. Verificar permiso ejecutable de mvnw en Linux. | Cumplida | Se adoptó JDK 25. Git registra mvnw con permiso ejecutable. |
| P1-1.5 | Documentar README de instalación: prerequisitos, puertos, variables y comandos PowerShell/Linux. Separar modo demo de modo API. | Cumplida |  |
| P1-1.6 | Arrancar web y API y ejecutar npm build y Maven test. Registrar resultado reproducible, no solo captura de pantalla. | Cumplida |  |

### P1-2 · Definir la estructura del programa

**Cumplida.** Capas de UI, reglas, HTTP y demo separadas. Los servicios Java todavía administran sus colecciones en memoria directamente. [Auditoría](refactorizacion.md) · [Mapa](informe-chops-archivos.md)

**Aceptación prevista.** No existe lógica de inventario duplicada en componentes. Las referencias entre módulos son coherentes y build/test pasan.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P1-2.1 | Agrupar páginas por función: Dashboard, Products, Locations, Inventory, Checkout, Movements, Losses y Reports. Cada ruta debe tener un punto de entrada. | Cumplida |  |
| P1-2.2 | Crear tipos TS reutilizables para Product, Variant, Branch, Location, Balance, Movement y Sale. Prohibir propiedades implícitas any y tipos contradictorios. | Cumplida |  |
| P1-2.3 | Separar paquetes Java por dominio: los servicios aplican reglas, los controladores exponen HTTP y los DTO no deben contener lógica compleja. | Cumplida |  |
| P1-2.4 | Definir mapeo request/response y manejo unificado de excepciones. Validar entrada en límites y reglas invariantes en servicios. | Cumplida |  |
| P1-2.5 | Aislar datos demo y repositorios InMemory detrás de contratos. Cada fuente debe tener identidad clara y no compartir saldos con otra fuente. | Parcial | Demo y Spring separan fuentes. Los servicios Java poseen el estado en memoria y falta el contrato de repositorios sustituibles previsto. |
| P1-2.6 | Eliminar cálculos de stock persistente de componentes React: las pantallas consultan estado derivado y llaman servicios en lugar de alterar balances directamente. | Cumplida |  |

### P1-3 · Crear diseño base y navegación

**Cumplida.** Shell, rutas, móvil, controles compartidos, temas e idiomas. El acta cubre navegación y recarga directa. [Aplicación](../apps/web/src/App.tsx) · [Acta](p1-11.md)

**Aceptación prevista.** Todas las rutas abren, tienen navegación activa, pasan teclado y mantienen legibilidad en móvil.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P1-3.1 | Crear shell de aplicación con zonas para barra lateral, encabezado y contenido. Cada pantalla mantiene el mismo margen y jerarquía. | Cumplida |  |
| P1-3.2 | Construir navegación lateral con estado activo, iconos y nombres de sección. Los enlaces son semánticos y permiten teclado. | Cumplida |  |
| P1-3.3 | Implementar cabecera y estados globales: título contextual, idioma, tema y señalización explícita Demo/API cuando aplique. | Cumplida |  |
| P1-3.4 | Configurar rutas de React Router y fallback de página desconocida. Verificar navegación directa a URL en local y GitHub Pages. | Cumplida |  |
| P1-3.5 | Hacer responsive a 320 px, tablet y desktop: menús accesibles, modales y tablas sin elementos recortados. | Cumplida |  |
| P1-3.6 | Consolidar tokens de color/espaciado, botones, select, diálogos y toasts. Usar un solo proveedor de confirmaciones. | Cumplida |  |
| P1-3.7 | Verificar que todas las rutas visibles tienen contenido útil y no rompen el historial Atrás/Adelante del navegador. | Por verificar | Las rutas y recargas constan en el acta. No hay resultado específico de Atrás/Adelante. |

### P1-4 · Construir pantalla de inicio

**Cumplida.** Indicadores y alertas en ambas fuentes, con umbral configurable y un aviso en la demo. [Dashboard](../apps/web/src/pages/DashboardPage.tsx)

**Aceptación prevista.** Los KPI corresponden al dataset demo y reaccionan a operaciones simuladas del mismo estado.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P1-4.1 | Diseñar tarjetas KPI y jerarquía de pantalla: unidades, ventas, incidencias y productos más relevantes. | Cumplida |  |
| P1-4.2 | Calcular cifras demo de ventas con un dataset conocido. Definir qué es ingreso bruto y qué operaciones se incluyen. | Cumplida |  |
| P1-4.3 | Mostrar stock total y por estado a partir de balances, sin sumar registros duplicados de SKU/ubicación. | Cumplida |  |
| P1-4.4 | Definir umbral configurable para stock bajo. No confundir cero (agotado) con bajo positivo. | Cumplida |  |
| P1-4.5 | Mostrar agotados y alertas con enlace a Inventory. No presentarlos como errores de backend. | Cumplida | Dashboard muestra alertas separadas y el indicador de agotados enlaza a Inventario. |
| P1-4.6 | Mostrar indicador visible “Datos demo” y explicar que las cifras no representan operaciones de producción. | Cumplida |  |

### P1-5 · Construir gestión de productos

**Cumplida.** Catálogo con búsqueda, variantes, precio, revisión y protección de historial. El navegador recibió secuencias de teclado y conservó ceros. [Productos](../apps/web/src/pages/ProductsPage.tsx) · [Acta](p1-11.md)

**Aceptación prevista.** El operador puede crear, buscar, editar y validar productos. Se rechazan SKU duplicados.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P1-5.1 | Listar productos con nombre, categoría y estado. Manejar lista vacía, carga y errores sin ocultar contexto. | Cumplida |  |
| P1-5.2 | Añadir búsqueda por nombre/SKU y filtro por categoría. La búsqueda no debe modificar la fuente original. | Cumplida |  |
| P1-5.3 | Crear formulario con nombres obligatorios, precio no negativo y al menos una variante. Validar antes de enviar. | Cumplida |  |
| P1-5.4 | Editar sin perder ID ni SKU históricos: mostrar error del servidor cuando un SKU ya registra movimientos. | Cumplida |  |
| P1-5.5 | Gestionar categorías con identificadores o valores consistentes. No crear etiquetas semánticamente duplicadas. | Cumplida |  |
| P1-5.6 | Permitir variantes (tamaño, presentación) con IDs estables. Cada variante es una unidad vendible. | Parcial | El SKU identifica la variante. El DTO actual carece de ID separado de variante. |
| P1-5.7 | Normalizar SKU (trim, mayúsculas según contrato) y validar unicidad en el dominio, no solo en formulario. | Cumplida |  |
| P1-5.8 | Asociar código de barras opcional a variante y permitir capturarlo desde lector USB como texto. | Parcial | El campo textual y los ceros se verificaron. Falta evidencia con lector USB físico. |
| P1-5.9 | Probar campos vacíos, SKU duplicado, precio inválido, edición y conservación de los datos demo durante sesión. | Cumplida |  |

### P1-6 · Construir sucursales y almacenes

**Cumplida.** CRUD, sucursales con almacén/exhibición iniciales, almacén central y protección de saldos e historial. [Ubicaciones](../apps/web/src/pages/LocationsPage.tsx) · [Contrato](contrato-api-v1.md)

**Aceptación prevista.** Sucursales y ubicaciones se representan correctamente, incluido almacén central. No quedan referencias huérfanas.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P1-6.1 | Crear pantalla Locations con pestañas de sucursales y ubicaciones, búsqueda, tabla y formularios. | Cumplida |  |
| P1-6.2 | Listar sucursales con ID, nombre, dirección, estado y cantidad de ubicaciones. No calcular por nombre textual. | Cumplida |  |
| P1-6.3 | Listar ubicaciones con tipo, sucursal asociada u origen central y estado activo. | Cumplida |  |
| P1-6.4 | Registrar/editar sucursal con nombre único dentro del ámbito requerido y campos validados. | Cumplida |  |
| P1-6.5 | Registrar/editar ubicación indicando tipo y branchId. Verificar que la sucursal exista. | Cumplida |  |
| P1-6.6 | Permitir una o varias ubicaciones en cada sucursal y crear Exhibition/Warehouse iniciales cuando esa sea la regla vigente. | Cumplida |  |
| P1-6.7 | Permitir ubicación tipo Warehouse con branchId nulo para almacén independiente. Exhibition exige sucursal. | Cumplida |  |
| P1-6.8 | Introducir estados activos/inactivos y bloquear el borrado físico cuando existan saldos o movimientos históricos. | Cumplida |  |

### P1-7 · Construir inventario

**Cumplida.** Saldos por variante y ubicación, filtros y búsqueda por código. El lector como hardware queda por acreditar. [Inventario](../apps/web/src/pages/InventoryPage.tsx) · [Pruebas](../apps/web/tests/stock-commit.test.mjs)

**Aceptación prevista.** Se muestran saldos por SKU/localización, con búsquedas correctas y totales que cierran matemáticamente.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P1-7.1 | Crear vista Inventory y estados de carga, error, vacío y actualización. | Cumplida |  |
| P1-7.2 | Mostrar una fila por variante SKU y nombre del producto padre. Evitar unir SKU por coincidencia parcial. | Cumplida |  |
| P1-7.3 | Calcular stock total sumando ubicaciones permitidas. Conservar 0 como valor válido. | Cumplida |  |
| P1-7.4 | Filtrar por sucursal, ubicación y tipo Exhibition/Warehouse. El total debe coincidir con la suma filtrada. | Cumplida |  |
| P1-7.5 | Buscar coincidencia exacta por SKU además de búsqueda flexible de nombre/variante. | Cumplida |  |
| P1-7.6 | Aceptar código de barras como cadena, preservar ceros iniciales y probar entrada rápida desde escáner. | Parcial | Entrada de texto y coincidencia exacta acreditadas. Falta comprobar el dispositivo físico. |
| P1-7.7 | Definir disponible/bajo/agotado: agotado igual a 0, bajo positivo bajo umbral, disponible por encima. | Cumplida |  |
| P1-7.8 | Conservar filtros cuando cambia la pestaña y resetear ubicación si deja de pertenecer a la sucursal seleccionada. | Cumplida |  |

### P1-8 · Construir pantalla de caja

**Cumplida.** Caja confirma ventas, conserva el carrito ante fallo y registra una salida en el libro elegido. [Caja](../apps/web/src/pages/CheckoutPage.tsx) · [Pruebas](../apps/web/tests/physical-sale.test.mjs)

**Aceptación prevista.** Con 10 unidades, vender 3 deja 7 en demo. Con 2, intentar vender 3 no altera saldo.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P1-8.1 | Diseñar POS/Checkout con búsqueda, carrito, resumen y confirmación accesible. | Cumplida |  |
| P1-8.2 | Buscar variante por SKU/código y mostrar precio vigente y stock de la ubicación de venta. | Cumplida |  |
| P1-8.3 | Añadir al carrito una línea única por variante. Consolidar la misma SKU sin duplicar productos visuales. | Cumplida |  |
| P1-8.4 | Modificar cantidad con límites positivos. Al poner cero, pedir eliminación explícita de línea. | Parcial | La cantidad tiene límites y hay acción para quitar la línea. Falta acreditar el flujo específico de introducir cero y pedir confirmación. |
| P1-8.5 | Calcular subtotal por línea y total con redondeo monetario correcto. Nunca confiar en total enviado por cliente. | Cumplida |  |
| P1-8.6 | Verificar disponibilidad de cada línea antes de confirmar, evitando cantidades superiores al saldo. | Cumplida |  |
| P1-8.7 | Crear comprobante/venta demo y vaciar carrito únicamente tras confirmación exitosa. | Cumplida |  |
| P1-8.8 | Comunicar stock insuficiente sin descontar unidades ni crear ventas parciales. | Cumplida |  |

### P1-9 · Construir movimientos de stock

**Cumplida.** Entradas, salidas y transferencias con historial, reglas de ubicación, cantidades y pruebas de invariantes. [Movimientos demo](../apps/web/src/pages/DemoMovements.tsx) · [Pruebas](../apps/web/tests/physical-stock.test.mjs)

**Aceptación prevista.** Entradas, salidas y transferencias afectan los saldos demo y generan historial consistente.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P1-9.1 | Crear pantalla Stock Movements con formulario y tabla de historial, diferenciando acciones por tipo. | Cumplida |  |
| P1-9.2 | Registrar IN: SKU, cantidad positiva y ubicación destino activa. Aumentar saldo demo. | Cumplida |  |
| P1-9.3 | Registrar OUT: SKU, cantidad positiva y ubicación origen. Rechazar salida sin unidades. | Cumplida |  |
| P1-9.4 | Registrar TRANSFER: origen y destino distintos, ambos válidos. Descontar y sumar en una sola operación lógica. | Cumplida |  |
| P1-9.5 | Capturar motivo opcional, limitado en longitud, y valores de auditoría conocidos. | Cumplida |  |
| P1-9.6 | Mostrar historial ordenado por fecha y ID, sin permitir editar silenciosamente operaciones confirmadas. | Cumplida |  |
| P1-9.7 | Validar enteros, cero, negativos, SKU desconocidos, ubicación desactivada y saldo insuficiente. | Cumplida |  |
| P1-9.8 | Probar que transferir N unidades conserva el total del negocio en el modo demo. | Cumplida |  |

### P1-10 · Programar lógica de negocio

**Parcial.** Reglas comerciales y servicios operativos en memoria. El criterio original también pedía pertenencia a empresa y ese requisito sigue abierto. [Auditoría](refactorizacion.md) · [Servicio Java](../services/api/src/main/java/com/stockflow/inventory/service/InventoryService.java)

**Aceptación prevista.** Pueden demostrarse invariantes de catálogo/ubicaciones/inventario y, cuando se implemente, venta con descuento. Test unitarios y HTTP superados.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P1-10.1 | Modelos del dominio: definir Product/Variant, Branch/Location, StockBalance/Movement y Sale/SaleItem. Expresar IDs, cantidades y estado con tipos inequívocos. | Cumplida |  |
| P1-10.2 | Validaciones generales: SKU obligatorio y único, cantidad mayor que cero, saldo nunca negativo, permisos de referencia y restricciones de edición/borrado histórico. | Parcial | Las cantidades, SKU, saldos y referencias se validan. Pertenencia a empresa pendiente. |
| P1-10.3 | Servicios de productos: crear, listar, consultar, actualizar y eliminar de modo controlado. Proteger SKU que tenga movimientos de inventario. | Cumplida |  |
| P1-10.4 | Servicios de ubicaciones: crear y modificar sucursales/localizaciones, validar tipo y asociación, proteger eliminación o desactivación con stock. | Cumplida |  |
| P1-10.5 | Comunicación HTTP: cliente TS tipado con base URL, métodos REST, manejo de errores, cancelación de peticiones y modo demo separado. | Cumplida |  |
| P1-10.6 | API de productos: exponer ProductController con DTO validados, respuestas 201/204, 400/404/409 y pruebas MockMvc. | Cumplida |  |
| P1-10.7 | API de ubicaciones: exponer branches/locations, crear Exhibition/Warehouse iniciales cuando aplique, conectar UI, bloquear referencias usadas. | Cumplida |  |
| P1-10.8 | Inventario como subprograma: crear modelos y servicio, exponer endpoints, conectar Inventory y Stock Movements y validar operaciones. | Cumplida |  |
| P1-10.8.1 | Crear StockKey (SKU, locationId), InventoryBalanceResponse, InventoryMovementRequest/Response y convenciones de cantidad entera/fecha UTC. | Cumplida | El código usa StockKey, BalanceResponse, MovementRequest y MovementResponse. |
| P1-10.8.2 | Implementar InventoryService y InventoryController: GET balances, GET movements, POST movements. Validar IN/OUT/TRANSFER, stock y existencia. | Cumplida |  |
| P1-10.8.3 | Integrar InventoryPage con listProducts, listLocations y listInventoryBalances. Confirmar visualmente indicador API y saldos filtrados. | Cumplida |  |
| P1-10.8.4 | Integrar StockMovementsPage con GET/POST /inventory/movements: selectores de SKU y ubicaciones reales, historial, errores de API y refresco. | Cumplida | MovementsPage.tsx consulta y registra por el cliente inventory.ts y refresca su lectura. En Demo se monta DemoMovements.tsx. |
| P1-10.8.5 | Añadir pruebas de reglas de transferencia y saldos: origen y destino distintos, conservación del total, rechazo por falta de existencias. | Cumplida |  |
| P1-10.8.6 | Sincronizar historial y balances desde el mismo servicio después de cada movimiento. Evitar localStorage como fuente de verdad en modo API. | Cumplida |  |
| P1-10.8.7 | Ejecutar pruebas API y manuales end-to-end: IN 20 a Warehouse, TRANSFER 5 a Exhibition, comprobar 15/5 y un evento histórico. | Cumplida | El acta P1 y la prueba aislada de este informe acreditan el traslado de 5 tras recibir 20, con saldos 15/5 antes de vender. |
| P1-10.9 | Programar ventas: precio autorizado, cálculo del total, validación de stock, salida de inventario y registro de venta sin parcialidades. | Cumplida |  |
| P1-10.10 | Consolidar servicios: revisar conflictos de edición y borrado, control de errores, consistencia entre módulos y pruebas de regresión. | Cumplida |  |

### P1-11 · Probar navegación y flujos simulados

**Cumplida.** Aceptación funcional registrada en Demo y API. Los resultados históricos del 2 de diciembre se conservaron en el acta. [Acta](p1-11.md)

**Aceptación prevista.** Las pruebas T-01..T-04 y T-07 del plan funcionan en demo y el prototipo es navegable.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P1-11.1 | Navegar entre todas las rutas incluyendo refresh profundo. No debe existir pantalla rota. | Cumplida |  |
| P1-11.2 | Crear producto de prueba con varias variantes y comprobar su listado y edición. | Cumplida |  |
| P1-11.3 | Buscar por SKU exacto y barcode con ceros iniciales. Cada búsqueda devuelve la variante correcta. | Cumplida |  |
| P1-11.4 | Registrar IN desde almacén y comprobar saldo en la vista de inventario correspondiente. | Cumplida |  |
| P1-11.5 | Transferir entre dos ubicaciones. Confirmar que origen disminuye y destino aumenta igual cantidad. | Cumplida |  |
| P1-11.6 | Vender en demo desde la ubicación configurada y verificar monto y salida de stock. | Cumplida |  |
| P1-11.7 | Rechazar salida/venta por stock insuficiente. Verificar que no se registró ninguna operación parcial. | Cumplida |  |
| P1-11.8 | Ejecutar Maven test, build y lint. Guardar comandos y resultados de CI. | Cumplida | La última sección del informe distingue las ejecuciones de este corte de los registros de P1. |
| P1-11.9 | Probar dispositivos pequeños, teclado, foco en modal, mensajes de error e idioma ES/EN. | Cumplida |  |

## P2 · API REST con almacenamiento temporal

**Ventana del plan original:** 23 de noviembre al 27 de diciembre de 2026.

| Tarea | Estado |
| --- | --- |
| [P2-1 · Definir contratos de la API](#p2-1--definir-contratos-de-la-api) | Cumplida |
| [P2-2 · Implementar autenticación](#p2-2--implementar-autenticación) | Cumplida |
| [P2-3 · Implementar permisos por empresa y rol](#p2-3--implementar-permisos-por-empresa-y-rol) | Pendiente |
| [P2-4 · Crear endpoints de productos y variantes](#p2-4--crear-endpoints-de-productos-y-variantes) | Parcial |
| [P2-5 · Crear endpoints de sucursales y almacenes](#p2-5--crear-endpoints-de-sucursales-y-almacenes) | Parcial |
| [P2-6 · Crear endpoints de inventario](#p2-6--crear-endpoints-de-inventario) | Cumplida |
| [P2-7 · Crear endpoints de ventas](#p2-7--crear-endpoints-de-ventas) | Parcial |
| [P2-8 · Crear endpoints de transferencias](#p2-8--crear-endpoints-de-transferencias) | Parcial |
| [P2-9 · Integrar el frontend con la API](#p2-9--integrar-el-frontend-con-la-api) | Cumplida |
| [P2-10 · Documentar y probar la API](#p2-10--documentar-y-probar-la-api) | Parcial |

### P2-1 · Definir contratos de la API

**Cumplida.** Contrato v1 versionado con ejemplos y errores. La autorización por roles queda abierta y los listados actuales se documentan sin paginación. [Contrato](contrato-api-v1.md)

**Aceptación prevista.** Una persona puede usar la API desde documentación sin leer código fuente. Los errores son predecibles.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P2-1.1 | Inventariar rutas /api/v1 actuales y nuevas, verbos y parámetros. No introducir rutas duplicadas para la misma operación. | Cumplida |  |
| P2-1.2 | Definir GET/POST/PUT/DELETE y semántica: GET sin efectos, POST 201 con Location, PUT idempotente cuando corresponda y DELETE 204. | Cumplida | Contrato aplicado en colecciones de CRUD. Las creaciones de operaciones y autenticación tienen su propia tabla. |
| P2-1.3 | Definir DTO: campos obligatorios, tipos, rangos, claves de referencia, paginación y formato de fecha. Nunca exponer entidades JPA directamente. | Cumplida | Los listados actuales son arrays sin paginación. Se documenta ese contrato y el formato de fechas. |
| P2-1.4 | Establecer respuestas 200, 201, 204, 400, 401, 403, 404, 409 y 422 si se justifica. Cada código responde a un fallo preciso. | Parcial | Los códigos actuales están documentados. Falta 403 por permisos. El plan condiciona 422 a una necesidad justificada. |
| P2-1.5 | Unificar ProblemDetail: tipo de error, mensaje apto para UI, ruta y posibles detalles de validación. No filtrar stack trace ni secretos. | Cumplida |  |
| P2-1.6 | Documentar ejemplos JSON de éxito/fallo y mapa de dependencias. Versionar los cambios y agregar test de contratos. | Cumplida |  |

### P2-2 · Implementar autenticación

**Cumplida.** Se cumple el criterio de sesión de desarrollo y rechazo de operaciones protegidas. El mecanismo actual usa proveedor de Spring Security e interceptor MVC, con cuentas en memoria. [Código](../services/api/src/main/java/com/stockflow/auth) · [Test HTTP](../services/api/src/test/java/com/stockflow/auth/DevelopmentSessionHttpTest.java)

**Aceptación prevista.** Las rutas protegidas no son accesibles anónimamente y un login válido identifica a un sujeto estable.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P2-2.1 | Integrar Spring Security con cadena de filtros. Permitir solo rutas públicas explícitas (login, health cuando aplique). | Parcial | Proveedor de Spring Security e interceptor MVC implementados. Falta la cadena de filtros prevista. |
| P2-2.2 | Definir usuario, hash de contraseña, roles y estado activo. Nunca almacenar contraseña en texto ni mostrarla en DTO de respuesta. | Parcial | Cuenta y hash implementados. Falta administración de estado activo y roles de negocio. |
| P2-2.3 | Implementar POST /auth/login con verificación del hash. Devolver credencial/sesión según diseño aprobado sin revelar si el usuario existe. | Cumplida |  |
| P2-2.4 | Gestionar credenciales mediante variables/secretos y hashing robusto. Limitar intentos si el entorno lo permite. | Cumplida |  |
| P2-2.5 | Rechazar peticiones a productos, inventario o ventas sin autenticación (excepto endpoints declarados públicos). | Parcial | Inventario, ventas y mermas protegidos. Catálogo y ubicaciones siguen públicos. |
| P2-2.6 | Implementar logout o expiración efectiva. Limpiar estado del frontend y cerrar el acceso a operaciones protegidas. | Cumplida |  |
| P2-2.7 | Probar login válido, contraseña errónea, usuario inactivo y recurso sin credencial con respuesta 401 apropiada. | Parcial | Credenciales válidas, inválidas y sesión ausente o cerrada están cubiertas. Falta usuario inactivo. |

### P2-3 · Implementar permisos por empresa y rol

**Pendiente.** Faltan el modelo de empresas y membresías, los permisos por recurso y la comprobación de ámbito en los servicios. La sesión actual comprueba identidad, mientras que catálogo, ubicaciones y reportes conservan acceso público. [Interceptor vigente](../services/api/src/main/java/com/stockflow/auth/StockSessionConfig.java)

**Aceptación prevista.** Un usuario de empresa A no puede leer ni mutar datos de B. Las pruebas negativas están automatizadas.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P2-3.1 | Definir matriz de roles (ADMIN, MANAGER, CASHIER o decisión formal) y permisos por recurso. Documentar restricciones por acción. | Pendiente |  |
| P2-3.2 | Representar membresía usuario-empresa-rol y ámbito de sucursales autorizado. Impedir cuentas huérfanas sin membresía. | Pendiente |  |
| P2-3.3 | Restringir creación/eliminación de productos, sucursales y usuarios a roles autorizados. Devolver 403 cuando identidad válida carece de permiso. | Pendiente |  |
| P2-3.4 | Permitir a cajeros consultas y ventas de sus sucursales, no acciones administrativas ni manipulación de otros almacenes. | Pendiente |  |
| P2-3.5 | Validar branchId permitido en cada venta/movimiento y también en filtros de consulta, no solo en botones ocultos. | Pendiente |  |
| P2-3.6 | Asegurar que consultas, ediciones y borrados siempre filtren por tenant. Ocultar diferencias entre IDs ajenos cuando resulte apropiado. | Pendiente |  |
| P2-3.7 | Probar usuario A intentando acceder al tenant B, cajero modificando catálogo y rol no autenticado. Verificar 401/403/404 según contrato. | Pendiente |  |

### P2-4 · Crear endpoints de productos y variantes

**Parcial.** CRUD y variantes dentro del producto, con validación e historial. La unicidad es global en el catálogo actual y el criterio por empresa sigue pendiente. [Contrato](contrato-api-v1.md#salud-catálogo-y-ubicaciones) · [Pruebas](../services/api/src/test/java/com/stockflow/catalog/controller/ProductControllerTest.java)

**Aceptación prevista.** CRUD de productos/variantes validado por tests HTTP y aislado por empresa.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P2-4.1 | GET /products lista catálogo filtrado por tenant, con manejo de listas vacías y parámetros de consulta conocidos. | Parcial | Listado global. Falta delimitarlo por empresa. |
| P2-4.2 | GET /products/{id} responde 200 con variantes o 404 si no existe/está fuera de alcance. | Cumplida |  |
| P2-4.3 | POST /products valida nombre, precio y al menos una variante. Responde 201 con recurso creado. | Cumplida |  |
| P2-4.4 | PUT /products/{id} conserva identidad y rechaza remoción de variante con movimientos que la referencien. | Cumplida |  |
| P2-4.5 | Definir operaciones de variantes: SKU estable, atributos, barcode y eventualmente precio específico según decisión de dominio. | Cumplida | Variantes anidadas con SKU, presentación y código de barras. Precio de producto. La variante con precio propio es eventual en el plan. |
| P2-4.6 | Normalizar y verificar SKU único en empresa y barcode único cuando exista, con mensaje 409 al duplicado. | Parcial | Normalización y unicidad implementadas en catálogo global. Falta unicidad por empresa. |
| P2-4.7 | Derivar tenant del sujeto autenticado y validar que variantes pertenezcan al producto y empresa solicitados. | Pendiente |  |
| P2-4.8 | Tests HTTP para 201, 400, 404, 409, permisos y SKU repetido. Comprobar compatibilidad del cliente React. | Parcial | Pruebas HTTP de catálogo y conflictos. Falta cobertura de rol y acceso por empresa. |

### P2-5 · Crear endpoints de sucursales y almacenes

**Parcial.** CRUD con branchId opcional para almacén, ubicaciones iniciales y guardas de stock. Falta pertenencia a empresa y su cobertura HTTP. [Servicio](../services/api/src/main/java/com/stockflow/locations/service/LocationService.java)

**Aceptación prevista.** CRUD administrado por permisos, con ubicación central válida y sin referencias rotas.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P2-5.1 | GET /branches devuelve únicamente sucursales del tenant. Puede filtrar activas sin mezclar otras empresas. | Parcial | Listado global, con estado por sucursal. Falta filtrar por empresa. |
| P2-5.2 | POST /branches valida nombre/dirección, crea ID y ubicaciones mínimas cuando aplique. | Cumplida |  |
| P2-5.3 | PUT /branches actualiza atributos permitidos. Al desactivar una sucursal con stock, seguir política de bloqueo o migración explícita. | Cumplida |  |
| P2-5.4 | Exponer alta, consulta, actualización y eliminación controlada de ubicaciones con locationId y type explícitos. | Cumplida |  |
| P2-5.5 | Permitir un Warehouse con branchId nulo y comprobar que Exhibition exija sucursal, conforme decisión inicial. | Cumplida |  |
| P2-5.6 | Aplicar pertenencia a tenant tanto a branchId como a locationId y a referencias cruzadas. | Pendiente |  |
| P2-5.7 | No eliminar físicamente ubicaciones con saldo o movimientos. Preferir desactivación para mantener histórico. | Cumplida |  |
| P2-5.8 | Tests HTTP con ubicación de otra empresa, sucursal inexistente, duplicados y bloqueo de eliminación. | Parcial | Hay tests de CRUD y referencias. Falta el caso de otra empresa y cerrar la matriz HTTP de conflictos. |

### P2-6 · Crear endpoints de inventario

**Cumplida.** Balances y movimientos operativos detrás de sesión. Consistencia probada a nivel de servicio en memoria y cobertura HTTP de validaciones. [Controlador](../services/api/src/main/java/com/stockflow/inventory/controller/InventoryController.java) · [Pruebas](../services/api/src/test/java/com/stockflow/inventory)

**Aceptación prevista.** Operaciones IN/OUT conservan consistencia durante la vida del proceso. Reinicio borra datos, de manera documentada.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P2-6.1 | GET /inventory/balances permite filtro SKU y devuelve cero cuando combinación SKU/localización es válida y aún no tiene stock. | Cumplida |  |
| P2-6.2 | Filtrar por branchId y locationId siempre del tenant autenticado. No usar nombre de almacén como clave. | Parcial | Filtros implementados por ID. Falta restringirlos al ámbito del usuario. |
| P2-6.3 | Registrar IN con cantidad entera positiva, SKU existente y destino activo. Aumentar saldo y registrar evento. | Cumplida |  |
| P2-6.4 | Registrar OUT con origen activo y cantidad disponible. No actualizar saldo si falla la validación. | Cumplida |  |
| P2-6.5 | GET /inventory/movements devuelve eventos ordenados y filtrados. Almacenar fecha Instant UTC, razón, actor y referencias. | Cumplida |  |
| P2-6.6 | Validar tipo enum, combinación de origen/destino, quantity > 0 y límites superiores para evitar overflow. | Cumplida |  |
| P2-6.7 | Rechazar stock insuficiente con 409 y confirmar que no aparece movimiento parcial ni saldo negativo. | Cumplida |  |
| P2-6.8 | Probar consistencia ante dos peticiones simultáneas en memoria y documentar la limitación hasta transacciones P3. | Parcial | Concurrencia cubierta en servicios, incluida la carrera con el borrado de catálogo. Falta acreditar solicitudes HTTP simultáneas de inventario. |

### P2-7 · Crear endpoints de ventas

**Parcial.** Venta vinculada al inventario y al comprobante, con precio autorizado y rechazo atómico en memoria. Quedan el ámbito por empresa y la idempotencia de reintentos. [Servicio](../services/api/src/main/java/com/stockflow/sales/service/SaleService.java)

**Aceptación prevista.** Con 10 unidades, vender 3 deja 7 y genera venta+movimiento. Con 2, vender 3 falla sin modificar nada.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P2-7.1 | DTO SaleRequest con sucursal/ubicación y líneas de variantId/SKU y cantidad. Agregar identificador de idempotencia. | Parcial | DTO por ubicación y SKU. Falta el identificador de reintento. |
| P2-7.2 | DTO SaleItem solicitado con cantidad positiva. No aceptar precio final arbitrario del navegador. | Cumplida |  |
| P2-7.3 | SaleService recibe identidad/tenant, resuelve productos, valida líneas y coordina reserva/descuento temporal. | Parcial | Servicio valida catálogo, precio y stock. La identidad de sesión no se incorpora a la operación de dominio. |
| P2-7.4 | Comprobar que cada SKU pertenece a la empresa y dispone de cantidad en la ubicación de venta autorizada. | Parcial | SKU, ubicación y saldo comprobados. Falta pertenencia a empresa. |
| P2-7.5 | Calcular subtotal y total en BigDecimal con escala/regla de redondeo definidas. Guardar precio capturado por línea. | Cumplida |  |
| P2-7.6 | Crear Sale confirmada con ID/fecha y detalle. Devolver respuesta coherente sin duplicación de venta. | Parcial | Venta con ID, fecha y líneas implementada. Falta deduplicar reintentos de la misma solicitud. |
| P2-7.7 | Registrar un movimiento OUT por SKU de la venta desde el mismo servicio de inventario (no desde controller). | Cumplida |  |
| P2-7.8 | Si alguna línea falla, rechazar la venta completa, manteniendo todos los balances originales. | Cumplida |  |
| P2-7.9 | Registrar una Idempotency-Key por operación para que reintentar el mismo comando no duplique descuento. Diseñar política para clave reutilizada con payload diferente. | Pendiente |  |

### P2-8 · Crear endpoints de transferencias

**Parcial.** TRANSFER funciona como tipo de movimiento. Conserva el total y aplica las reglas de actividad y capacidad en ambos extremos. Faltan empresa, actor de auditoría y clave de reintento. [Contrato](contrato-api-v1.md#ejemplo-de-transferencia)

**Aceptación prevista.** Transferencia conserva el total de unidades y no deja estado parcial cuando falla una validación.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P2-8.1 | Definir solicitud con SKU, quantity, fromLocationId, toLocationId, reason e idempotency key según contrato. | Parcial | DTO de movimiento admite los datos del traslado. Falta clave de idempotencia. |
| P2-8.2 | Verificar origen existente/activo y que permita descontar la cantidad solicitada. | Cumplida |  |
| P2-8.3 | Verificar destino existente/activo y diferente del origen. | Cumplida |  |
| P2-8.4 | Validar que ambas ubicaciones pertenezcan a empresa autenticada, incluidos almacenes centrales. | Pendiente |  |
| P2-8.5 | Comprobar saldo suficiente y prevenir desbordes en destino antes de cualquier cambio. | Cumplida |  |
| P2-8.6 | Descontar exactamente N unidades del saldo de origen. | Cumplida |  |
| P2-8.7 | Aumentar exactamente N unidades del saldo de destino en la misma operación. | Cumplida |  |
| P2-8.8 | Registrar transferencia con ID/fecha/actor. Probar origen=20, destino=0 y N=5 => 15/5, total invariable. | Parcial | ID, fecha y saldos 15/5 acreditados. Falta registrar el actor del movimiento. |

### P2-9 · Integrar el frontend con la API

**Cumplida.** La web consume la API tipada para todos los flujos operativos previstos y mantiene la demo separada. [Clientes](../apps/web/src/api) · [Acta](p1-11.md)

**Aceptación prevista.** Todas las pantallas críticas muestran datos de la misma API. Venta y movimiento se reflejan en Inventory tras actualizar.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P2-9.1 | Implementar flujo login/logout en React con estado de sesión, redirecciones y carga inicial segura. | Cumplida |  |
| P2-9.2 | Conectar Products a CRUD real, controlando validación, errores y refresh posterior a crear/editar. | Cumplida |  |
| P2-9.3 | Conectar Locations a branches/locations reales, con confirmaciones integradas y alertas 409. | Cumplida |  |
| P2-9.4 | Conectar Inventory a balances reales con filtros SKU, branchId y locationId. Verificar indicador API. | Cumplida | La API ofrece los tres filtros. La página carga el conjunto de balances y aplica en la web los filtros seleccionados. |
| P2-9.5 | Conectar Stock Movements a GET/POST API. Tras confirmar, revalidar historial y saldos en pantalla. | Cumplida |  |
| P2-9.6 | Conectar Sales/Checkout a POST /sales, descontando stock backend. Desactivar los descuentos locales en modo API. | Cumplida |  |
| P2-9.7 | Recalcular Dashboard desde operaciones reales o un endpoint de resumen. Etiquetar indicadores todavía demo. | Cumplida |  |
| P2-9.8 | Recalcular Reports desde hechos reales, fechas y filtros. No mezclar filas históricas fake con reales. | Cumplida |  |
| P2-9.9 | Manejar loading, empty, error y success. Cancelar peticiones al desmontar, evitar reenvíos dobles y mostrar errores recuperables. | Cumplida |  |
| P2-9.10 | Mantener demo como adaptador separado y deshabilitar acciones no conectadas en modo API, sin alterar la demostración pública. | Cumplida |  |

### P2-10 · Documentar y probar la API

**Parcial.** Hay contrato Markdown, CI y pruebas de HTTP y dominio. Quedan OpenAPI, matriz de permisos y aceptación completa de reintentos, concurrencia y despliegue conectado. [Contrato](contrato-api-v1.md) · [CI](../.github/workflows/chops-ci.yml)

**Aceptación prevista.** Documentación OpenAPI disponible. Integración y permisos tienen evidencia automatizada. Se reconoce la persistencia temporal.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P2-10.1 | Activar OpenAPI/Swagger UI protegido de forma adecuada al entorno. Generar especificación navegable. | Pendiente |  |
| P2-10.2 | Documentar endpoints, request/response, IDs, ejemplos JSON y parámetros de búsqueda/paginación. | Cumplida | Markdown describe los contratos y los listados actuales sin paginación. |
| P2-10.3 | Documentar 400/401/403/404/409, validaciones de DTO y errores típicos de stock. | Parcial | Documentados 400, 401, 404 y 409. Falta el contrato de 403 por rol. |
| P2-10.4 | Probar credenciales correctas, inválidas, expiradas y ausentes. | Parcial | Hay cobertura de ausencia, credenciales inválidas y cierre. Sin caso de caducidad por inactividad comprobado. |
| P2-10.5 | Probar matriz de roles y aislamiento de datos entre tenants. | Pendiente |  |
| P2-10.6 | Probar IN/OUT/TRANSFER por ubicación y bloqueo de stock insuficiente. | Cumplida |  |
| P2-10.7 | Probar venta normal, sin stock, reintento y rechazo de datos de cliente manipulados. | Parcial | Hay pruebas de venta, rechazo y precio manipulado u obsoleto. Falta reintento idempotente. |
| P2-10.8 | Crear prueba básica de peticiones concurrentes. Explicar que P3 validará bloqueo transaccional real. | Parcial | Pruebas paralelas de servicio. Falta un caso verificable de dos solicitudes HTTP concurrentes. |
| P2-10.9 | Ejecutar Maven test, frontend build/lint y tests de contrato en CI. Tratar fallos de lint como bloqueantes cuando sea estable. | Cumplida |  |
| P2-10.10 | Probar desde navegador CORS, variables API_URL, acceso a rutas y mensajes de error con backend apagado. | Parcial | Demo y API por proxy probadas en navegador. Falta acreditar el flujo completo con URL de API desplegada y cookies entre orígenes. |

## P3 · Persistencia en PostgreSQL y aceptación integral

**Ventana del plan original:** 28 de diciembre de 2026 al 8 de febrero de 2027.

| Tarea | Estado |
| --- | --- |
| [P3-1 · Preparar PostgreSQL y Docker](#p3-1--preparar-postgresql-y-docker) | Pendiente |
| [P3-2 · Crear migraciones Flyway](#p3-2--crear-migraciones-flyway) | Pendiente |
| [P3-3 · Diseñar tablas de empresas y usuarios](#p3-3--diseñar-tablas-de-empresas-y-usuarios) | Pendiente |
| [P3-4 · Diseñar tablas del catálogo y ubicaciones](#p3-4--diseñar-tablas-del-catálogo-y-ubicaciones) | Pendiente |
| [P3-5 · Diseñar tablas de inventario y ventas](#p3-5--diseñar-tablas-de-inventario-y-ventas) | Pendiente |
| [P3-6 · Aplicar restricciones de integridad](#p3-6--aplicar-restricciones-de-integridad) | Pendiente |
| [P3-7 · Implementar persistencia en el backend](#p3-7--implementar-persistencia-en-el-backend) | Pendiente |
| [P3-8 · Asegurar operaciones transaccionales](#p3-8--asegurar-operaciones-transaccionales) | Parcial |
| [P3-9 · Crear datos de ejemplo](#p3-9--crear-datos-de-ejemplo) | Parcial |
| [P3-10 · Probar el sistema completo](#p3-10--probar-el-sistema-completo) | Parcial |
| [P3-11 · Preparar versión demostrable](#p3-11--preparar-versión-demostrable) | Parcial |

### P3-1 · Preparar PostgreSQL y Docker

**Pendiente.** El repositorio carece de Compose, datasource y perfil de base de datos. [Configuración actual](../services/api/src/main/resources)

**Aceptación prevista.** Un clon limpio levanta PostgreSQL reproduciblemente con Compose y backend se conecta sin secretos versionados.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P3-1.1 | Verificar Docker Engine/Compose y publicar comandos de arranque, parada y logs en README. | Pendiente |  |
| P3-1.2 | Crear compose.yaml con servicio postgres, volumen persistente y healthcheck. Puerto local configurable. | Pendiente |  |
| P3-1.3 | Fijar versión soportada de PostgreSQL y charset/locale apropiados. No depender de imagen latest inestable. | Pendiente |  |
| P3-1.4 | Crear DB y usuario local con privilegios mínimos. No usar superusuario de aplicación. | Pendiente |  |
| P3-1.5 | Leer DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD desde entorno, con .env ignorado en Git. | Pendiente |  |
| P3-1.6 | Configurar datasource Spring Boot, pool de conexiones y perfiles local/test. No imprimir contraseñas. | Pendiente |  |
| P3-1.7 | Arrancar contenedor, esperar healthcheck y ejecutar SELECT 1 desde app o cliente para confirmar conectividad. | Pendiente |  |

### P3-2 · Crear migraciones Flyway

**Pendiente.** El esquema futuro está descrito en el plan. Falta implementar y ejecutar Flyway sobre PostgreSQL. [Dependencias actuales](../services/api/pom.xml)

**Aceptación prevista.** Base vacía alcanza el esquema esperado automáticamente y una segunda ejecución no altera datos.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P3-2.1 | Añadir dependencia Flyway y soporte de la versión PostgreSQL utilizada. Verificar orden de arranque. | Pendiente |  |
| P3-2.2 | Establecer nombres V1__..., V2__... y convención de constraints/indexes. Documentar política de cambios. | Pendiente |  |
| P3-2.3 | Crear migración inicial con esquema base mínimo y extensiones justificadas. No mezclar seeds productivos. | Pendiente |  |
| P3-2.4 | Añadir nuevas migraciones para cada evolución de tablas, sin comandos destructivos sobre producción. | Pendiente |  |
| P3-2.5 | Ejecutar Flyway en arranque y fallar de forma visible si checksum/esquema no coincide. | Pendiente |  |
| P3-2.6 | Probar migrar DB vacía y reiniciar app dos veces. Segunda ejecución no reescribe tablas ni falla. | Pendiente |  |

### P3-3 · Diseñar tablas de empresas y usuarios

**Pendiente.** La cuenta de desarrollo es temporal. Falta persistir empresa, usuario, membresía y rol, además de aplicar el ámbito en cada operación. [Cuenta temporal](../services/api/src/main/java/com/stockflow/auth/DevelopmentAuthentication.java)

**Aceptación prevista.** Tenants, usuarios y roles sobreviven reinicio y no permiten lecturas ni referencias cruzadas.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P3-3.1 | Crear tenants(id UUID, name, status, timestamps) con índices apropiados a consultas administrativas. | Pendiente |  |
| P3-3.2 | Crear users(id UUID, identifier/email, password_hash, active, timestamps). Nunca almacenar credenciales reversibles. | Pendiente |  |
| P3-3.3 | Crear memberships(user_id, tenant_id, role, allowed_branch scope) y unicidad coherente por afiliación. | Pendiente |  |
| P3-3.4 | Definir roles y permisos estables para auth. Elegir tabla de roles o enum persistido con estrategia de evolución. | Pendiente |  |
| P3-3.5 | Crear FKs y restricciones NOT NULL/UNIQUE para relaciones. Documentar cascadas de borrado prohibidas o permitidas. | Pendiente |  |
| P3-3.6 | Asociar acciones a tenant de sesión y comprobar membresía válida durante cada consulta/mutación. | Pendiente |  |
| P3-3.7 | Test de empresa A vs B: la misma ruta con ID de B no retorna datos a usuario A. | Pendiente |  |

### P3-4 · Diseñar tablas del catálogo y ubicaciones

**Pendiente.** Productos, variantes y ubicaciones tienen modelos y reglas en servicios en memoria. Las tablas, claves y restricciones SQL pertenecen a esta tarea. [Catálogo](../services/api/src/main/java/com/stockflow/catalog) · [Ubicaciones](../services/api/src/main/java/com/stockflow/locations)

**Aceptación prevista.** Los datos del catálogo y ubicaciones persisten y el modelo admite almacenes centrales y múltiples por sucursal.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P3-4.1 | products: id, tenant_id, nombre, categoría, estado, timestamps y atributos de ficha. | Pendiente |  |
| P3-4.2 | product_variants: id, product_id, tenant_id, sku, barcode opcional, presentación y reglas de precio aprobadas. | Pendiente |  |
| P3-4.3 | branches: id, tenant_id, nombre, dirección, activo y control de soft-delete cuando hay historial. | Pendiente |  |
| P3-4.4 | warehouses/locations: id, tenant_id, branch_id opcional, type y estado. Exhibition asociada a sucursal. | Pendiente |  |
| P3-4.5 | Crear FK variantes -> producto y asegurar que ambos pertenezcan al mismo tenant. | Pendiente |  |
| P3-4.6 | Crear FK ubicación -> sucursal y permitir múltiples almacenes por sucursal. | Pendiente |  |
| P3-4.7 | Permitir branch_id NULL para almacén central. Validar en servicio regla especial Exhibition. | Pendiente |  |
| P3-4.8 | Añadir tenant_id e índices compuestos para consultas eficientes y aislamiento de relaciones. | Pendiente |  |

### P3-5 · Diseñar tablas de inventario y ventas

**Pendiente.** El código registra saldos, movimientos, ventas y vínculos durante la ejecución. Faltan tablas, auditoría persistente e idempotencia. [Inventario](../services/api/src/main/java/com/stockflow/inventory) · [Ventas](../services/api/src/main/java/com/stockflow/sales)

**Aceptación prevista.** Se pueden consultar venta -> detalle -> movimiento y un balance único por SKU/ubicación, sin pérdida de trazabilidad.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P3-5.1 | stock_balances: tenant_id, variant_id, location_id, quantity y versión para concurrencia. UNIQUE por tenant-variante-ubicación. | Pendiente |  |
| P3-5.2 | stock_movements: ID, tenant/variante, origen/destino, tipo, cantidad positiva, reason, actor y created_at UTC. No borrar eventos confirmados. | Pendiente |  |
| P3-5.3 | sales: ID, tenant, sucursal, usuario, total, moneda PEN, estado y timestamp. Estado final definido. | Pendiente |  |
| P3-5.4 | sale_items: sale_id, variant_id, quantity, unit_price y subtotal capturados para preservar historia ante cambios de precio. | Pendiente |  |
| P3-5.5 | stock_transfers: ID, origen, destino, responsable y estado. Vínculo a movimientos de la misma transferencia. | Pendiente |  |
| P3-5.6 | Registrar referencia sale_id/transfer_id en movimientos. Permitir reconstruir origen de cada descuento. | Pendiente |  |
| P3-5.7 | Usar timestamptz/Instant para tiempos y usuario autenticado como actor. Documentar zona de visualización. | Pendiente |  |
| P3-5.8 | idempotency_records: tenant, key, operación, hash de request y respuesta/estado. Impedir doble efecto al reintentar. | Pendiente |  |

### P3-6 · Aplicar restricciones de integridad

**Pendiente.** Existen validaciones de aplicación. Las restricciones e índices de la base deben implementarse y probarse en PostgreSQL. [Pruebas de dominio](../services/api/src/test/java/com/stockflow/inventory/service/InventoryServiceTest.java)

**Aceptación prevista.** La base rechaza directamente invariantes inválidas y mejora rendimiento de consultas principales.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P3-6.1 | Establecer PK UUID o ID definido para todas las tablas. Documentar por qué no usar nombres como claves. | Pendiente |  |
| P3-6.2 | Añadir FK y política ON DELETE según trazabilidad: bloquear cascadas de ventas/movimientos históricos. | Pendiente |  |
| P3-6.3 | Crear UNIQUE(tenant_id, sku) y, si aplica, UNIQUE(tenant_id, barcode) con NULL permitido para barcode ausente. | Pendiente |  |
| P3-6.4 | Crear UNIQUE(tenant_id, variant_id, location_id) sobre stock_balances. | Pendiente |  |
| P3-6.5 | Usar FK compuestas e invariantes para impedir ubicación/variante de tenants distintos en una misma operación. | Pendiente |  |
| P3-6.6 | Indexar búsquedas por tenant+SKU, movimientos por tenant+created_at, venta por sucursal+fecha. | Pendiente |  |
| P3-6.7 | CHECK quantity >= 0 para saldos, movement.quantity > 0, precios no negativos y estados válidos. | Pendiente |  |
| P3-6.8 | Escribir tests que intentan insertar SKU duplicado, saldo negativo o FK intertenant y exigen fallo DB. | Pendiente |  |

### P3-7 · Implementar persistencia en el backend

**Pendiente.** Los servicios usan colecciones en memoria. Quedan repositorios JPA y verificación de compatibilidad HTTP y de persistencia. [Dependencias actuales](../services/api/pom.xml)

**Aceptación prevista.** Todas las APIs mantienen su contrato y los datos sobreviven a reinicio de Spring Boot y PostgreSQL.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P3-7.1 | Agregar Spring Data JPA y perfiles de conexión. Desactivar ddl-auto create/update en favor de Flyway. | Pendiente |  |
| P3-7.2 | Modelar entidades JPA consistentes con migraciones: relaciones LAZY, IDs, timestamps y versionado de balances. | Pendiente |  |
| P3-7.3 | Crear repositorios para productos, sucursales, saldos, movimientos y ventas con filtros obligatorios por tenant. | Pendiente |  |
| P3-7.4 | Sustituir InMemory por adaptadores JPA detrás de contratos. Conservar InMemory para tests unitarios si facilita rapidez. | Pendiente |  |
| P3-7.5 | Migrar ProductService sin alterar códigos HTTP ni reglas de unicidad. Probar CRUD tras reinicio. | Pendiente |  |
| P3-7.6 | Migrar LocationService y reglas de borrado/desactivación. Comprobar almacenes centrales y asociados. | Pendiente |  |
| P3-7.7 | Migrar InventoryService para saldos/movimientos únicos, con pruebas de concurrencia y referencia. | Pendiente |  |
| P3-7.8 | Migrar SaleService para persistir venta y eventos. No hacer writes por separado sin transacción. | Pendiente |  |
| P3-7.9 | Ejecutar tests de integración contra PostgreSQL y comparar respuestas HTTP de F2 y F3. | Pendiente |  |

### P3-8 · Asegurar operaciones transaccionales

**Parcial.** Hay prevalidación, bloqueos de proceso y concurrencia de venta probada en memoria. Quedan transacciones SQL, rollback, idempotencia y pruebas concurrentes sobre PostgreSQL. [Prueba de venta](../services/api/src/test/java/com/stockflow/sales/service/SaleServiceTest.java)

**Aceptación prevista.** Ningún flujo crítico deja saldo parcial, sobreventa ni venta duplicada ante concurrencia y reintentos.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P3-8.1 | Delimitar transacciones en métodos de servicio de negocio, no en controllers. Errores deben disparar rollback. | Parcial | Sección crítica de servicio en memoria. Falta transacción de PostgreSQL. |
| P3-8.2 | Hacer UPDATE de stock y INSERT de movimiento en una única transacción para IN/OUT/TRANSFER. | Parcial | Saldos e historial se actualizan juntos dentro del proceso. Falta garantizarlo en SQL. |
| P3-8.3 | Hacer INSERT sale, items, OUT movements y actualización balances en la misma transacción atómica. | Parcial | Venta y salidas coordinadas en memoria. Falta atomicidad en PostgreSQL. |
| P3-8.4 | Simular excepción tras descontar y comprobar rollback completo de saldo, venta y movimiento. | Pendiente |  |
| P3-8.5 | Probar dos ventas concurrentes de 4 con saldo inicial 5: como máximo una confirma y saldo final nunca negativo. | Parcial | SaleServiceTest cubre un caso de dos ventas concurrentes en memoria. Falta la repetición sobre PostgreSQL. |
| P3-8.6 | Probar transferencias concurrentes y error en destino. El origen debe recuperarse íntegro. | Parcial | Se prueban traslados y rechazos en memoria. Falta concurrencia con rollback sobre PostgreSQL. |
| P3-8.7 | Validar Idempotency-Key con hash de solicitud. Clave igual+payload igual devuelve resultado anterior, diferente payload falla. | Pendiente |  |
| P3-8.8 | Ejecutar pruebas repetidas y paralelas en PostgreSQL real. Observar locks, timeouts y política de reintentos. | Pendiente |  |

### P3-9 · Crear datos de ejemplo

**Parcial.** La demo tiene ubicaciones y catálogo reproducibles en el navegador, y el perfil dev tiene un operador. El conjunto de datos de PostgreSQL con roles y carga repetible sigue pendiente. [Demo](../apps/web/src/demo)

**Aceptación prevista.** Entorno demo genera el mismo conjunto de datos tras despliegue limpio y no afecta producción.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P3-9.1 | Crear tenant DEMO con ID estable solo para perfil demo y documentar su propósito. | Pendiente |  |
| P3-9.2 | Crear usuarios de prueba con roles distintos y contraseñas definidas por entorno, no embebidas en artefactos públicos. | Parcial | Hay operador de desarrollo configurado por entorno. Faltan roles distintos y usuarios persistentes. |
| P3-9.3 | Crear sucursales de ejemplo con direcciones no sensibles y estados válidos. | Parcial | Hay sucursales en la demo local. Falta cargarlas como datos de ejemplo de PostgreSQL. |
| P3-9.4 | Crear Warehouse/Exhibition por sucursal y almacén central opcional. | Parcial | La demo y el servicio modelan ambos tipos y el almacén central. Falta su carga persistente. |
| P3-9.5 | Crear catálogo representativo de tienda con categorías y precios decimales. | Parcial | La demo trae catálogo de tienda. Falta el conjunto persistente. |
| P3-9.6 | Generar variantes con SKU únicos y barcode preservando ceros iniciales. | Parcial | El catálogo vigente valida SKU y códigos textuales. Falta llevar las variantes del seed a PostgreSQL. |
| P3-9.7 | Crear saldos iniciales mediante movimientos IN auditables, no insertando balance sin trazabilidad salvo fixture justificado. | Parcial | La demo trae un estado inicial y registra nuevas entradas. Falta el seed SQL con stock trazable. |
| P3-9.8 | Hacer los seeds repetibles: ejecutar dos veces no crea duplicados y permite reset solo bajo perfil explícito. | Pendiente |  |

### P3-10 · Probar el sistema completo

**Parcial.** El recorrido y los tests en memoria preparan parte de la aceptación final. Falta ejecutarla con datos persistentes, roles, reinicio, Testcontainers e idempotencia. [Acta](p1-11.md)

**Aceptación prevista.** Escenarios T-01..T-10 superados con evidencia automatizada y una ejecución E2E demostrable.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P3-10.1 | Crear/buscar/editar producto y variante, incluida unicidad de SKU y código de barras. | Parcial | El acta P1 cubre catálogo y búsqueda. Queda repetir con persistencia y su unicidad por empresa. |
| P3-10.2 | Crear dos almacenes con saldos independientes del mismo SKU y verificar sumatoria total. | Parcial | El acta P1 cubre saldos independientes. Falta comprobar la misma invariante en la base de datos. |
| P3-10.3 | Registrar IN/OUT y consultar historial ordenado, auditoría y saldos posteriores. | Parcial | Historial y saldos operativos en memoria. Faltan persistencia y actor de auditoría. |
| P3-10.4 | Transferir unidades entre almacenes y comprobar conservación de cantidad total. | Parcial | El acta y las pruebas cubren transferencia en la demo y en Spring. Falta la verificación persistente. |
| P3-10.5 | Vender 3 con stock 10 y confirmar saldo 7, venta persistida y movimiento de salida asociado. | Parcial | T-03 acreditado en el prototipo. Falta preservar venta, línea y movimiento tras reiniciar. |
| P3-10.6 | Intentar vender 3 con saldo 2 y verificar 409 sin ventas ni movimientos nuevos. | Parcial | El rechazo y la conservación están probados en memoria. Falta la prueba con estado persistente. |
| P3-10.7 | Probar login, sesión expirada, roles restringidos y 401/403. | Parcial | Sesión y 401 probados. Faltan roles, 403 y caducidad por inactividad verificada. |
| P3-10.8 | Acceder desde tenant A a productos, balances y ventas de tenant B: toda operación debe rechazarse. | Pendiente |  |
| P3-10.9 | Reiniciar app y contenedor manteniendo volumen de datos. Verificar mismos balances e historial. | Pendiente |  |
| P3-10.10 | Ejecutar Testcontainers con PostgreSQL real y migraciones Flyway de inicio a fin. | Pendiente |  |
| P3-10.11 | Ejecutar dos ventas/transferencias simultáneas y reintentos idempotentes. No debe existir saldo negativo. | Parcial | Hay concurrencia de venta sobre memoria. Faltan traslados paralelos y reintentos sobre PostgreSQL. |
| P3-10.12 | Probar flujo E2E navegador: login -> producto -> stock -> caja -> venta -> reporte, incluyendo fallos de red. | Parcial | Los recorridos previos cubren los módulos y un fallo de red. Falta acreditar el recorrido completo con sesión y PostgreSQL. |

### P3-11 · Preparar versión demostrable

**Parcial.** Existe una versión demostrable en Pages, README y guías de operación. Quedan la validación final sobre PostgreSQL, los requisitos documentales de ese entorno y el corte final del MVP persistente. [README](../README.md) · [Informe](informe-chops.md)

**Aceptación prevista.** README reproduce instalación. Demo end-to-end funciona con PostgreSQL y sin pérdida de datos tras reinicio.

| Subtarea | Alcance según el plan | Estado | Evidencia o brecha específica |
| --- | --- | --- | --- |
| P3-11.1 | Revisar issues y errores críticos de catálogo, inventario y caja, priorizando pérdida de datos y fallos de seguridad. | Parcial | Existen auditorías y correcciones de P1. Falta el cierre de hallazgos del MVP persistente. |
| P3-11.2 | Revisar formularios, modales, estados de éxito/error, teclado e idioma. Evitar alertas nativas no deseadas. | Parcial | El acta P1 registra teclado, foco y ES/EN. Falta el recorrido de aceptación de la versión final. |
| P3-11.3 | Revisar diseño responsive en desktop, tablet y móvil. Asegurar tablas y formularios utilizables. | Parcial | Se probaron tamaños móvil, tableta y escritorio en P1. Falta repetir para el corte persistente. |
| P3-11.4 | Documentar arquitectura, responsabilidades de módulos, decisiones de diseño y modelo de datos actualizado. | Parcial | Hay auditoría, contrato, mapa de archivos e informe. Falta documentar el modelo implementado en PostgreSQL. |
| P3-11.5 | Actualizar README con la identidad real de CHOPS, capturas vigentes y alcance de MVP. | Parcial | El README usa la identidad CHOPS y describe el alcance vigente. Faltan capturas y el alcance efectivo del MVP persistente. |
| P3-11.6 | Documentar instalación desde clon limpio, npm, Java 21, Docker Compose y migraciones. | Parcial | Clon, Node y JDK 25 documentados. Faltan Docker Compose y migraciones. |
| P3-11.7 | Documentar variables de entorno obligatorias y configuración de perfiles sin exponer credenciales. | Parcial | Las variables de sesión, proxy, CORS y URL de API están documentadas. Faltan las de PostgreSQL y sus perfiles. |
| P3-11.8 | Documentar comandos de tests, CI, carga demo, reset de entorno y problemas conocidos. | Parcial | Están documentados los tests, la CI y la demo. Falta el procedimiento para cargar y restablecer la base de desarrollo. |
| P3-11.9 | Preparar guion de demo: usuario autorizado -> crear producto -> entrada -> transferencia -> venta -> reporte. | Parcial | El informe incluye el recorrido de demostración actual. Falta acreditar su ejecución con cuenta autorizada y datos duraderos. |
| P3-11.10 | Reproducir demo tras reinicio y ejecutar checklist final con resultados verificables y commit etiquetado. | Pendiente | Hay releases previas y una demo publicada. Falta verificar el corte del MVP sobre PostgreSQL y su reinicio. |
