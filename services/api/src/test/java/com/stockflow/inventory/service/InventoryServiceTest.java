
package com.stockflow.inventory.service;

import com.stockflow.catalog.dto.ProductRequest;
import com.stockflow.catalog.service.ProductService;
import com.stockflow.inventory.dto.MovementRequest;
import com.stockflow.inventory.dto.MovementResponse;
import com.stockflow.locations.dto.BranchRequest;
import com.stockflow.locations.service.LocationService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;

import static org.junit.jupiter.api.Assertions.*;

/** Check ledger invariants including insufficient stock, preserved references, and concurrency with catalog deletion. */
class InventoryServiceTest {

        private InventoryService inventory;
        private ProductService products;
        private LocationService locations;

        private long exhibitionId;
        private long warehouseId;

        private static final String SKU = "TEST-COKE-500";

        /** Prepara datos y servicios independientes para cada prueba. */
        @BeforeEach
        void setUp() {
                products = new ProductService();
                locations = new LocationService();

                products.create(new ProductRequest(
                                "Test Coca-Cola",
                                "Beverages",
                                new BigDecimal("4.50"),
                                List.of(new ProductRequest.VariantRequest(
                                                SKU, "500 ml"))));

                long branchId = locations.createBranch(
                                new BranchRequest(
                                                "Main Store",
                                                "Lima, Peru",
                                                true))
                                .id();

                exhibitionId = locations.findLocations()
                                .stream()
                                .filter(location -> location.branchId() == branchId
                                                && location.type().equals("exhibition"))
                                .findFirst()
                                .orElseThrow()
                                .id();

                warehouseId = locations.findLocations()
                                .stream()
                                .filter(location -> location.branchId() == branchId
                                                && location.type().equals("warehouse"))
                                .findFirst()
                                .orElseThrow()
                                .id();

                inventory = new InventoryService(products, locations);
        }

        /** Prepara los datos de entrada del escenario. */
        private MovementRequest request(
                        MovementRequest.Kind kind,
                        Long from,
                        Long to,
                        long quantity) {
                return new MovementRequest(
                                kind,
                                SKU,
                                from,
                                to,
                                quantity,
                                "Test movement");
        }

        /** Lee las unidades de prueba en la ubicación indicada. */
        private long balance(long locationId) {
                return inventory.findBalances(
                                null,
                                locationId,
                                SKU).get(0).quantity();
        }

        /** Verifica el saldo inicial de una variante nueva. */
        @Test
        void newSkuStartsWithZeroStock() {
                assertEquals(0, balance(exhibitionId));
                assertEquals(0, balance(warehouseId));
        }

        /** Comprueba que la entrada aumente el saldo de destino. */
        @Test
        void entryIncreasesStock() {
                inventory.register(request(
                                MovementRequest.Kind.IN,
                                null,
                                warehouseId,
                                20));

                assertEquals(20, balance(warehouseId));
        }

        /** Comprueba que la salida reduzca el saldo de origen. */
        @Test
        void exitDecreasesStock() {
                inventory.register(request(
                                MovementRequest.Kind.IN,
                                null,
                                warehouseId,
                                20));

                inventory.register(request(
                                MovementRequest.Kind.OUT,
                                warehouseId,
                                null,
                                6));

                assertEquals(14, balance(warehouseId));
        }

        /** Verifica ambos saldos después del traslado. */
        @Test
        void transferMovesStockBetweenLocations() {
                inventory.register(request(
                                MovementRequest.Kind.IN,
                                null,
                                warehouseId,
                                20));

                MovementResponse movement = inventory.register(request(
                                MovementRequest.Kind.TRANSFER,
                                warehouseId,
                                exhibitionId,
                                8));

                assertEquals(12, balance(warehouseId));
                assertEquals(8, balance(exhibitionId));
                assertEquals(
                                MovementRequest.Kind.TRANSFER,
                                movement.kind());
        }

        /** Comprueba el rechazo de una salida superior al saldo. */
        @Test
        void rejectsExcessExit() {
                ResponseStatusException error = assertThrows(
                                ResponseStatusException.class,
                                () -> inventory.register(request(
                                                MovementRequest.Kind.OUT,
                                                warehouseId,
                                                null,
                                                10)));

                assertEquals(
                                HttpStatus.CONFLICT,
                                error.getStatusCode());

                assertEquals(0, balance(warehouseId));
                assertTrue(inventory.findMovements(null, null).isEmpty());
        }

        /** Verifica el rechazo de un código ajeno al catálogo. */
        @Test
        void rejectsUnknownSku() {
                ResponseStatusException error = assertThrows(
                                ResponseStatusException.class,
                                () -> inventory.register(
                                                new MovementRequest(
                                                                MovementRequest.Kind.IN,
                                                                "UNKNOWN-SKU",
                                                                null,
                                                                warehouseId,
                                                                5,
                                                                "")));

                assertEquals(
                                HttpStatus.NOT_FOUND,
                                error.getStatusCode());
        }

        /** Comprueba que la transferencia exija dos ubicaciones distintas. */
        @Test
        void rejectsTransferToSameLocation() {
                ResponseStatusException error = assertThrows(
                                ResponseStatusException.class,
                                () -> inventory.register(request(
                                                MovementRequest.Kind.TRANSFER,
                                                warehouseId,
                                                warehouseId,
                                                5)));

                assertEquals(
                                HttpStatus.BAD_REQUEST,
                                error.getStatusCode());
        }

        /** Comprueba que las referencias históricas impidan el borrado. */
        @Test
        void historyProtectsProducts() {
                inventory.register(request(
                                MovementRequest.Kind.IN,
                                null,
                                warehouseId,
                                5));

                ResponseStatusException error = assertThrows(
                                ResponseStatusException.class,
                                () -> inventory.deleteProduct(1L));

                assertEquals(
                                HttpStatus.CONFLICT,
                                error.getStatusCode());
        }

        /** Comprueba que las referencias históricas impidan el borrado. */
        @Test
        void historyProtectsLocations() {
                inventory.register(request(
                                MovementRequest.Kind.IN,
                                null,
                                warehouseId,
                                5));

                ResponseStatusException error = assertThrows(
                                ResponseStatusException.class,
                                () -> inventory.deleteLocation(
                                                warehouseId));

                assertEquals(
                                HttpStatus.CONFLICT,
                                error.getStatusCode());
        }

        /** Verifica que llegar a saldo cero conserve la protección del historial. */
        @Test
        void zeroStockProtectsHistory() {
                inventory.register(request(MovementRequest.Kind.IN, null, warehouseId, 1));
                inventory.register(request(MovementRequest.Kind.OUT, warehouseId, null, 1));
                long branch = locations.findLocation(warehouseId).branchId();
                long product = products.findAll().getFirst().id();
                var changedSku = new ProductRequest("New name", "Drinks", BigDecimal.ONE,
                                List.of(new ProductRequest.VariantRequest("NEW-SKU", "Small")));
                var history = inventory.findMovements(SKU, null);

                assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                                () -> inventory.updateProduct(product, changedSku)).getStatusCode());
                assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                                () -> inventory.deleteBranch(branch)).getStatusCode());
                assertEquals(warehouseId, locations.findLocation(warehouseId).id());
                assertEquals(SKU, products.findById(product).variants().getFirst().sku());
                assertEquals(0, balance(warehouseId));
                assertEquals(history, inventory.findMovements(SKU, null));
        }

        /** Comprueba que una entrada concurrente con el borrado conserve la integridad del catálogo. */
        @Test
        void receiptAndDeletionAreAtomic() throws Exception {
                var start = new CyclicBarrier(2);
                try (var workers = Executors.newVirtualThreadPerTaskExecutor()) {
                        var receipt = workers.submit(() -> {
                                start.await();
                                try {
                                        inventory.register(request(MovementRequest.Kind.IN, null, warehouseId, 1));
                                        return true;
                                } catch (ResponseStatusException error) {
                                        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
                                        return false;
                                }
                        });
                        var deletion = workers.submit(() -> {
                                start.await();
                                try {
                                        inventory.deleteProduct(1L);
                                        return true;
                                } catch (ResponseStatusException error) {
                                        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
                                        return false;
                                }
                        });
                        boolean registered = receipt.get();
                        assertNotEquals(registered, deletion.get());
                        assertEquals(registered, !inventory.findMovements(SKU, null).isEmpty());
                        assertEquals(registered, !products.findAll().isEmpty());
                }
        }

        @Test
        void stockLimitProtectsCombinedBalancesAndAllowsTransfers() {
                long limit = 9_007_199_254_740_991L;
                inventory.register(request(MovementRequest.Kind.IN, null, warehouseId, limit));
                var before = inventory.findMovements(null, null);

                for (long destination : new long[] { warehouseId, exhibitionId }) {
                        var error = assertThrows(ResponseStatusException.class, () ->
                                inventory.register(request(MovementRequest.Kind.IN, null, destination, 2)));

                        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
                        assertEquals("Stock quantity limit exceeded", error.getReason());
                        assertEquals(0, balance(exhibitionId));
                        assertEquals(limit, balance(warehouseId));
                        assertEquals(before, inventory.findMovements(null, null));
                }

                inventory.register(request(MovementRequest.Kind.TRANSFER, warehouseId, exhibitionId, 1));
                assertEquals(1, balance(exhibitionId));
                assertEquals(limit - 1, balance(warehouseId));
                assertEquals(2, inventory.findMovements(null, null).size());
        }
}
