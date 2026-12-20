
package com.stockflow.inventory.service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.stockflow.catalog.dto.ProductRequest;
import com.stockflow.catalog.dto.ProductResponse;
import com.stockflow.catalog.service.ProductService;
import com.stockflow.inventory.dto.BalanceResponse;
import com.stockflow.inventory.dto.CountRequest;
import com.stockflow.inventory.dto.CountResponse;
import com.stockflow.inventory.dto.MovementRequest;
import com.stockflow.inventory.dto.MovementResponse;
import com.stockflow.inventory.model.StockKey;
import com.stockflow.locations.dto.BranchRequest;
import com.stockflow.locations.dto.BranchResponse;
import com.stockflow.locations.dto.LocationRequest;
import com.stockflow.locations.dto.LocationResponse;
import com.stockflow.locations.service.LocationService;

/** One service monitor coordinates the balance ledger, history, and writes that could invalidate inventory references. */
@Service
public class InventoryService {

    // Todos los saldos y sus sumas deben ser exactos al leer el JSON en JavaScript.
    private static final long MAX_STOCK = 9_007_199_254_740_991L;

    private final ProductService products;
    private final LocationService locations;

    /** Unidades disponibles por par de SKU y ubicación. */
    private final Map<StockKey, Long> balances = new LinkedHashMap<>();

    /** Movimientos del inventario, del más reciente al más antiguo. */
    private final Deque<MovementResponse> history = new ArrayDeque<>();

    /** Siguiente identificador del historial de movimientos. */
    private long nextMovementId = 1;
    private final Deque<CountResponse> counts = new ArrayDeque<>();

    public synchronized List<CountResponse> findCounts() {
        return List.copyOf(counts);
    }

    /** La comparación y el ajuste comparten el bloqueo con las ventas y transferencias. */
    public synchronized CountResponse count(CountRequest request) {
        StockKey key = new StockKey(request.sku(), request.locationId());
        requireSku(key.sku());
        requireActive(key.locationId());
        long previous = balances.getOrDefault(key, 0L);
        long counted = request.counted();
        if (counted < 0 || counted > MAX_STOCK) {
            throw badRequest("Enter a valid physical count.");
        }
        if (previous != request.expected()) {
            throw conflict("Stock changed. Review the count before saving.");
        }
        if (previous == counted) {
            throw conflict("Physical count matches recorded stock. No adjustment needed.");
        }

        boolean increase = counted > previous;
        String reason = "Unexplained inventory difference";
        var movement = register(new MovementRequest(
                increase ? MovementRequest.Kind.IN : MovementRequest.Kind.OUT, key.sku(),
                increase ? null : key.locationId(), increase ? key.locationId() : null,
                Math.abs(counted - previous), reason));
        String note = request.note() == null ? "" : request.note().strip();
        var result = new CountResponse(movement.id(), movement.createdAt(), key.sku(),
                movement.fromLocationId(), movement.toLocationId(), previous, counted,
                note.isEmpty() ? reason : reason + " — " + note);
        counts.addFirst(result);
        return result;
    }

    /** Comparte catálogo y ubicaciones para validar los extremos de cada movimiento. */
    public InventoryService(
            ProductService products,
            LocationService locations) {
        this.products = products;
        this.locations = locations;
    }

    // Include zero balances for catalog SKUs so untouched variants remain visible within the requested location scope.
    /** Incluye variantes sin existencias y aplica los filtros de ubicación y SKU. */
    public synchronized List<BalanceResponse> findBalances(
            Long branchId,
            Long locationId,
            String skuFilter) {
        if (branchId != null) {
            locations.findBranch(branchId);
        }

        if (locationId != null) {
            locations.findLocation(locationId);
        }

        String normalizedSku = skuFilter == null
                ? null
                : skuFilter.trim().toUpperCase(Locale.ROOT);

        if (normalizedSku != null) {
            requireSku(normalizedSku);
        }

        List<String> skus = products.findAll().stream()
                .flatMap(product -> product.variants().stream())
                .map(variant -> variant.sku())
                .filter(sku -> normalizedSku == null
                        || normalizedSku.equals(sku))
                .toList();

        List<BalanceResponse> result = new ArrayList<>();

        for (LocationResponse location : locations.findLocations()) {

            if (branchId != null
                    && !Objects.equals(branchId, location.branchId())) {
                continue;
            }

            if (locationId != null
                    && location.id() != locationId) {
                continue;
            }

            for (String sku : skus) {
                StockKey key = new StockKey(sku, location.id());

                result.add(new BalanceResponse(
                        sku,
                        location.id(),
                        location.branchId(),
                        location.type(),
                        balances.getOrDefault(key, 0L)));
            }
        }

        return result;
    }

    /** Filtra el historial por SKU y por cualquiera de los extremos del movimiento. */
    public synchronized List<MovementResponse> findMovements(
            String skuFilter,
            Long locationId) {
        String normalized = skuFilter == null
                ? null
                : skuFilter.trim().toUpperCase(Locale.ROOT);

        return history.stream()
                .filter(movement -> normalized == null
                        || movement.sku().equals(normalized))
                .filter(movement -> locationId == null
                        || Objects.equals(
                                movement.fromLocationId(),
                                locationId)
                        || Objects.equals(
                                movement.toLocationId(),
                                locationId))
                .toList();
    }

    /** Valida origen, destino y cantidad antes de modificar los saldos y el historial. */
    public synchronized MovementResponse register(
            MovementRequest request) {
        String sku = request.sku()
                .trim()
                .toUpperCase(Locale.ROOT);

        requireSku(sku);

        Long fromId = request.fromLocationId();
        Long toId = request.toLocationId();
        long quantity = request.quantity();

        if (quantity <= 0) {
            throw badRequest("Quantity must be positive");
        }

        switch (request.kind()) {
            case IN -> {
                if (fromId != null || toId == null) {
                    throw badRequest(
                            "IN requires only toLocationId");
                }
            }

            case OUT -> {
                if (fromId == null || toId != null) {
                    throw badRequest(
                            "OUT requires only fromLocationId");
                }
            }

            case TRANSFER -> {
                if (fromId == null
                        || toId == null
                        || fromId.equals(toId)) {
                    throw badRequest(
                            "TRANSFER requires two different locations");
                }
            }
        }

        if (fromId != null) {
            requireActive(fromId);
        }

        if (toId != null) {
            requireActive(toId);
        }

        StockKey fromKey = fromId == null
                ? null
                : new StockKey(sku, fromId);

        StockKey toKey = toId == null
                ? null
                : new StockKey(sku, toId);

        long fromBefore = fromKey == null
                ? 0
                : availableStock(fromKey, quantity);

        long toBefore = toKey == null
                ? 0
                : balances.getOrDefault(toKey, 0L);

        if (request.kind() == MovementRequest.Kind.IN) {
            long total = balances.values().stream().mapToLong(Long::longValue).sum();
            if (quantity > MAX_STOCK - total) {
                throw conflict("Stock quantity limit exceeded");
            }
        }

        // All validations finish before modifying either balance.
        if (fromKey != null) {
            balances.put(fromKey, fromBefore - quantity);
        }

        if (toKey != null) {
            balances.put(toKey, toBefore + quantity);
        }

        MovementResponse movement = new MovementResponse(
                nextMovementId++,
                Instant.now(),
                request.kind(),
                sku,
                fromId,
                toId,
                quantity,
                request.reason() == null
                        ? ""
                        : request.reason().trim());

        history.addFirst(movement);

        return movement;
    }

    /** La caja solo descuenta de exhibición. Los movimientos admiten también almacenes. */
    public synchronized void requireSaleStock(String sku, long locationId, long quantity) {
        if (quantity <= 0) {
            throw badRequest("Quantity must be positive");
        }

        requireSku(sku);
        if (!requireActive(locationId).type().equals("exhibition")) {
            throw conflict("Sale location must be an exhibition");
        }
        availableStock(new StockKey(sku, locationId), quantity);
    }

    /** Devuelve el saldo de origen si cubre la salida. El llamador conserva el bloqueo. */
    private long availableStock(StockKey key, long quantity) {
        long available = balances.getOrDefault(key, 0L);
        if (available < quantity) {
            throw conflict("Insufficient stock");
        }
        return available;
    }

    /** Exige que el código corresponda a una variante del catálogo. */
    private void requireSku(String sku) {
        boolean exists = products.findAll().stream()
                .flatMap(product -> product.variants().stream())
                .anyMatch(variant -> variant.sku().equals(sku));

        if (!exists) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "SKU not found: " + sku);
        }
    }

    /** Comprueba la actividad de la ubicación y de la sucursal asociada. */
    private LocationResponse requireActive(long locationId) {
        LocationResponse location = locations.findLocation(locationId);

        if (!location.active()) {
            throw conflict("Location is inactive");
        }

        if (location.branchId() != null
                && !locations.findBranch(
                        location.branchId()).active()) {
            throw conflict("Branch is inactive");
        }
        return location;
    }

    // History keeps protecting a SKU after its remaining stock reaches zero.
    /** Detecta referencias en saldos o movimientos que impiden eliminar el registro. */
    private boolean referencesSku(String sku) {
        return balances.keySet().stream()
                .anyMatch(key -> key.sku().equals(sku))
                || history.stream()
                        .anyMatch(movement -> movement.sku().equals(sku));
    }

    /** Detecta referencias en saldos o movimientos que impiden eliminar el registro. */
    private boolean referencesLocation(long id) {
        return balances.keySet().stream()
                .anyMatch(key -> key.locationId() == id)
                || history.stream()
                        .anyMatch(movement -> Objects.equals(movement.fromLocationId(), id)
                                || Objects.equals(
                                        movement.toLocationId(), id));
    }

    // Keep active-state and reference checks atomic with register() across services.
    /** Aplica los cambios de nombre, dirección o actividad de la sucursal. */
    public synchronized BranchResponse updateBranch(long id, BranchRequest request) {
        if (Boolean.FALSE.equals(request.active())) {
            var areas = locations.findLocations().stream()
                    .filter(area -> Objects.equals(area.branchId(), id))
                    .map(LocationResponse::id).collect(Collectors.toSet());
            if (balances.entrySet().stream().anyMatch(entry ->
                    areas.contains(entry.getKey().locationId()) && entry.getValue() > 0)) {
                throw conflict("Cannot deactivate a branch with stock");
            }
        }
        return locations.updateBranch(id, request);
    }

    /** Comprueba las referencias de todas las variantes antes de borrar el producto. */
    public synchronized void deleteProduct(long productId) {
        var product = products.findById(productId);

        for (var variant : product.variants()) {
            if (referencesSku(variant.sku())) {
                throw conflict(
                        "Cannot delete a product with inventory history");
            }
        }
        products.delete(productId);
    }

    /** Impide retirar una variante con referencias de inventario. */
    public synchronized ProductResponse updateProduct(
            long productId,
            ProductRequest request) {
        var current = products.findById(productId);

        Set<String> nextSkus = request.variants().stream()
                .map(variant -> variant.sku().trim().toUpperCase(Locale.ROOT))
                .collect(Collectors.toSet());

        for (var variant : current.variants()) {
            if (!nextSkus.contains(variant.sku())
                    && referencesSku(variant.sku())) {
                throw conflict(
                        "Cannot remove a SKU with inventory history");
            }
        }
        return products.update(productId, request);
    }

    /** Comprueba las referencias de inventario antes de eliminar la ubicación. */
    public synchronized void deleteLocation(long id) {
        locations.findLocation(id);

        if (referencesLocation(id)) {
            throw conflict(
                    "Cannot delete a location with inventory history");
        }
        locations.deleteLocation(id);
    }

    /** Protege las ubicaciones con historial antes de borrar la sucursal. */
    public synchronized void deleteBranch(long id) {
        locations.findBranch(id);

        for (var location : locations.findLocations()) {
            if (Objects.equals(location.branchId(), id)
                    && referencesLocation(location.id())) {
                throw conflict(
                        "Cannot delete a branch with inventory history");
            }
        }
        locations.deleteBranch(id);
    }

    /** Protege la identidad y el estado de las ubicaciones utilizadas por inventario. */
    public synchronized LocationResponse updateLocation(
            long id,
            LocationRequest request) {
        var current = locations.findLocation(id);

        boolean changedIdentity = !Objects.equals(current.branchId(), request.branchId())
                || !current.type().equalsIgnoreCase(
                        request.type());

        if (changedIdentity && referencesLocation(id)) {
            throw conflict(
                    "Cannot change location type or branch after stock movements");
        }

        boolean hasPositiveStock = balances.entrySet().stream()
                .anyMatch(entry -> entry.getKey().locationId() == id
                        && entry.getValue() > 0);

        if (Boolean.FALSE.equals(request.active())
                && hasPositiveStock) {
            throw conflict(
                    "Cannot deactivate a location with stock");
        }
        return locations.updateLocation(id, request);
    }

    /** Construye un error HTTP 400 con el detalle de la operación inválida. */
    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message);
    }

    /** Construye un error HTTP 409 para un conflicto con el estado actual. */
    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(
                HttpStatus.CONFLICT,
                message);
    }
}
