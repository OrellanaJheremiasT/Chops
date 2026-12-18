package com.stockflow.sales.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.stockflow.catalog.dto.ProductRequest;
import com.stockflow.catalog.service.ProductService;
import com.stockflow.inventory.dto.MovementRequest;
import com.stockflow.inventory.service.InventoryService;
import com.stockflow.locations.dto.BranchRequest;
import com.stockflow.locations.dto.LocationRequest;
import com.stockflow.locations.service.LocationService;

/** Verifica las reglas y los resultados observables de SaleService. */
class SaleServiceTest {

    private final ProductService products = new ProductService();
    private final LocationService locations = new LocationService();
    private final InventoryService inventory = new InventoryService(products, locations);
    private final SaleService sales = new SaleService(products, inventory);

    private long locationId;

    /** Prepara datos y servicios independientes para cada prueba. */
    @BeforeEach
    @SuppressWarnings("unused")
    void setUp() {
        products.create(new ProductRequest(
                "Agua", "Bebidas", new BigDecimal("2.45"),
                List.of(
                        new ProductRequest.VariantRequest("AGUA-A", "Natural"),
                        new ProductRequest.VariantRequest("AGUA-B", "Con gas"))));

        var branch = locations.createBranch(
                new BranchRequest("Centro", "Av. Central 123", true));
        locationId = locations.findLocations().stream()
                .filter(location -> Long.valueOf(branch.id()).equals(location.branchId()))
                .filter(location -> location.type().equals("exhibition"))
                .findFirst()
                .orElseThrow()
                .id();

        receive("AGUA-A", 10);
        receive("AGUA-B", 2);
    }

    /** Comprueba el precio de catálogo y el descuento de unidades al vender. */
    @Test
    void salePricesAndDebitsStock() {
        var sale = sales.register(locationId, List.of(
                new SaleService.RequestedLine(" agua-a ", 1),
                new SaleService.RequestedLine("AGUA-A", 2)));

        assertEquals(new BigDecimal("7.35"), sale.total());
        assertEquals(List.of(new SaleService.SaleLine(
                "AGUA-A", 3, new BigDecimal("2.45"), new BigDecimal("7.35"))),
                sale.lines());
        assertEquals(List.of(sale), sales.findAll());
        assertEquals(7L, balance("AGUA-A"));
        assertEquals(2L, balance("AGUA-B"));

        var movements = inventory.findMovements("AGUA-A", locationId);
        assertEquals(2, movements.size()); // The initial IN and the sale OUT.
        var out = movements.getFirst();
        assertEquals(MovementRequest.Kind.OUT, out.kind());
        assertEquals(Long.valueOf(locationId), out.fromLocationId());
        assertNull(out.toLocationId());
        assertEquals(3L, out.quantity());
        assertEquals("Sale #" + sale.id(), out.reason());
    }

    /** Comprueba que la falta de stock en la última línea conserve saldos e historial. */
    @Test
    void lastShortageRejectsSale() {
        var balancesBefore = inventory.findBalances(null, locationId, null);
        var movementsBefore = inventory.findMovements(null, locationId);
        var salesBefore = sales.findAll();

        var error = assertThrows(ResponseStatusException.class, () ->
                sales.register(locationId, List.of(
                        new SaleService.RequestedLine("AGUA-A", 3),
                        new SaleService.RequestedLine("AGUA-B", 3))));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals("Insufficient stock", error.getReason());
        assertEquals(balancesBefore, inventory.findBalances(null, locationId, null));
        assertEquals(movementsBefore, inventory.findMovements(null, locationId));
        assertEquals(salesBefore, sales.findAll());
    }

    @Test
    void warehouseCannotSupplyCheckout() {
        long warehouse = locations.findLocations().stream()
                .filter(location -> location.type().equals("warehouse"))
                .findFirst().orElseThrow().id();
        inventory.register(new MovementRequest(
                MovementRequest.Kind.IN, "AGUA-A", null, warehouse, 5, "Setup"));
        var balances = inventory.findBalances(null, null, null);
        var history = inventory.findMovements(null, null);
        var lines = List.of(new SaleService.RequestedLine("AGUA-A", 1));

        var error = assertThrows(ResponseStatusException.class, () -> sales.register(warehouse, lines));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals("Sale location must be an exhibition", error.getReason());
        assertEquals(balances, inventory.findBalances(null, null, null));
        assertEquals(history, inventory.findMovements(null, null));
        assertTrue(sales.findAll().isEmpty());
        assertEquals(1, sales.register(locationId, lines).id());
    }

    /** Comprueba el saldo contra el total de las líneas repetidas. */
    @Test
    void duplicateSkuCannotOversell() {
        var balancesBefore = inventory.findBalances(null, locationId, null);
        var movementsBefore = inventory.findMovements(null, locationId);

        var error = assertThrows(ResponseStatusException.class, () ->
                sales.register(locationId, List.of(
                        new SaleService.RequestedLine("AGUA-A", 6),
                        new SaleService.RequestedLine(" agua-a ", 5))));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals(balancesBefore, inventory.findBalances(null, locationId, null));
        assertEquals(movementsBefore, inventory.findMovements(null, locationId));
        assertTrue(sales.findAll().isEmpty());
    }

    /** Las dos cajas parten con una unidad disponible y compiten por el mismo SKU. */
    @Test
    void lastUnitIsSoldOnce() throws Exception {
        inventory.register(new MovementRequest(
                MovementRequest.Kind.OUT, "AGUA-A", locationId, null, 9, "Setup"));
        var before = inventory.findMovements(null, locationId);
        var start = new CyclicBarrier(2);
        Callable<Boolean> checkout = () -> {
            start.await(5, TimeUnit.SECONDS);
            try {
                sales.register(locationId, List.of(new SaleService.RequestedLine("AGUA-A", 1)));
                return true;
            } catch (ResponseStatusException error) {
                assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
                assertEquals("Insufficient stock", error.getReason());
                return false;
            }
        };

        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(checkout);
            var second = pool.submit(checkout);
            var outcomes = List.of(first.get(10, TimeUnit.SECONDS), second.get(10, TimeUnit.SECONDS));
            assertEquals(1L, outcomes.stream().filter(Boolean::booleanValue).count());
        }

        var receipts = sales.findAll();
        assertEquals(1, receipts.size());
        assertEquals(0L, balance("AGUA-A"));
        assertEquals(2L, balance("AGUA-B"));
        var after = inventory.findMovements(null, locationId);
        assertEquals(before, after.subList(1, after.size()));
        var out = after.getFirst();
        assertEquals(MovementRequest.Kind.OUT, out.kind());
        assertEquals("AGUA-A", out.sku());
        assertEquals(1L, out.quantity());
        assertEquals(Long.valueOf(locationId), out.fromLocationId());
        assertEquals("Sale #" + receipts.getFirst().id(), out.reason());
    }

    /** El cambio de precio se aplica a ventas futuras y respeta el importe ya cobrado. */
    @Test
    void priceChangeKeepsReceipt() {
        var cart = List.of(new SaleService.RequestedLine("AGUA-A", 1));
        var first = sales.register(locationId, cart);
        var product = products.findAll().getFirst();
        inventory.updateProduct(product.id(), new ProductRequest(
                product.name(), product.category(), new BigDecimal("3.10"),
                product.variants().stream()
                        .map(v -> new ProductRequest.VariantRequest(v.sku(), v.name())).toList()));
        var second = sales.register(locationId, cart);

        assertEquals(List.of(first, second), sales.findAll());
        assertEquals(new BigDecimal("2.45"), first.total());
        assertEquals(new BigDecimal("2.45"), first.lines().getFirst().unitPrice());
        assertEquals(new BigDecimal("3.10"), second.total());
        assertEquals(8L, balance("AGUA-A"));
        assertEquals(2L, balance("AGUA-B"));
        var history = inventory.findMovements("AGUA-A", locationId);
        assertEquals(3, history.size());
        assertEquals("Sale #" + second.id(), history.get(0).reason());
        assertEquals("Sale #" + first.id(), history.get(1).reason());
    }

    /** Una venta agotada conserva tanto la variante como la identidad de la ubicación. */
    @Test
    void soldOutKeepsReferences() {
        var sale = sales.register(locationId, List.of(new SaleService.RequestedLine("AGUA-A", 10),
                new SaleService.RequestedLine("AGUA-B", 2)));
        var location = locations.findLocation(locationId);
        var other = locations.createBranch(new BranchRequest("Norte", "Av. Norte", true));
        var product = products.findAll().getFirst();
        var history = inventory.findMovements(null, locationId);

        var fewerVariants = new ProductRequest(product.name(), product.category(), product.price(),
                List.of(new ProductRequest.VariantRequest("AGUA-B", "Con gas")));
        var moved = new LocationRequest(location.name(), location.description(), location.type(),
                other.id(), location.active());
        assertConflict("Cannot remove a SKU with inventory history",
                () -> inventory.updateProduct(product.id(), fewerVariants));
        assertConflict("Cannot delete a product with inventory history",
                () -> inventory.deleteProduct(product.id()));
        assertConflict("Cannot change location type or branch after stock movements",
                () -> inventory.updateLocation(locationId, moved));
        assertConflict("Cannot delete a location with inventory history",
                () -> inventory.deleteLocation(locationId));

        assertEquals(product, products.findById(product.id()));
        assertEquals(location, locations.findLocation(locationId));
        assertEquals(0L, balance("AGUA-A"));
        assertEquals(0L, balance("AGUA-B"));
        assertEquals(history, inventory.findMovements(null, locationId));
        assertEquals(List.of(sale), sales.findAll());
    }

    /** Verifica el código y el detalle de conflicto que reciben los consumidores. */
    private void assertConflict(String detail, Runnable action) {
        var error = assertThrows(ResponseStatusException.class, action::run);
        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals(detail, error.getReason());
    }

    /** Registra una entrada para preparar existencias. */
    private void receive(String sku, long quantity) {
        inventory.register(new MovementRequest(
                MovementRequest.Kind.IN,
                sku, null, locationId, quantity, "Initial stock"));
    }

    /** Lee las unidades de prueba en la ubicación indicada. */
    private long balance(String sku) {
        return inventory.findBalances(null, locationId, sku).getFirst().quantity();
    }
}