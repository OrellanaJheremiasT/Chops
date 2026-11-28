package com.stockflow.sales.service;

import java.math.BigDecimal;
import java.util.List;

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