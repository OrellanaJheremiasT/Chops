package com.stockflow.reports.service;

import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.stockflow.catalog.dto.ProductResponse;
import com.stockflow.catalog.service.ProductService;
import com.stockflow.inventory.dto.BalanceResponse;
import com.stockflow.inventory.dto.CountResponse;
import com.stockflow.inventory.service.InventoryService;
import com.stockflow.locations.dto.BranchResponse;
import com.stockflow.locations.dto.LocationResponse;
import com.stockflow.locations.service.LocationService;
import com.stockflow.losses.service.LossService;
import com.stockflow.reports.dto.ClosingRequest;
import com.stockflow.sales.service.SaleService;

@Service
public class ReportService {
    public record Entry(String id, Instant createdAt, String kind, String sku, long quantity,
            String from, String to, String reason, Long fromLocationId, Long toLocationId, String receiptId,
            @JsonInclude(JsonInclude.Include.NON_NULL) Long unitCents,
            @JsonInclude(JsonInclude.Include.NON_NULL) Long previous,
            @JsonInclude(JsonInclude.Include.NON_NULL) Long counted) {}

    public record Report(List<ProductResponse> products, List<BranchResponse> branches,
            List<LocationResponse> locations, List<BalanceResponse> balances, List<Entry> operations) {}

    public record Stock(long exhibition, long warehouse) {}

    public record Closing(String id, String name, LocalDate start, LocalDate end, String timeZone,
            Instant createdAt, List<Entry> operations, Map<String, Stock> stockSnapshot,
            List<BalanceResponse> locationBalances) {}

    private final InventoryService inventory;
    private final ProductService products;
    private final LocationService locations;
    private final SaleService sales;
    private final LossService losses;
    private final Deque<Closing> closings = new ArrayDeque<>();

    public ReportService(InventoryService inventory, ProductService products, LocationService locations,
            SaleService sales, LossService losses) {
        this.inventory = inventory;
        this.products = products;
        this.locations = locations;
        this.sales = sales;
        this.losses = losses;
    }

    public Report snapshot() {
        synchronized (inventory) {
            // Las altas de catálogo pueden añadir variantes sin historial. Leer primero los
            // saldos garantiza que todos sus SKU y ubicaciones estén en las listas posteriores.
            var balances = inventory.findBalances(null, null, null);
            var areas = locations.findLocations();
            return new Report(products.findAll(), locations.findBranches(), areas, balances, entries(areas));
        }
    }

    /** Cada movimiento aparece una vez y conserva la clasificación y el precio originales. */
    private List<Entry> entries(List<LocationResponse> areas) {
        Map<Long, String> types = new HashMap<>();
        areas.forEach(area -> types.put(area.id(), area.type()));
        Map<Long, CountResponse> counts = new HashMap<>();
        inventory.findCounts().forEach(count -> counts.put(count.id(), count));
        Map<Long, LossService.Loss> reports = new HashMap<>();
        losses.findAll().forEach(loss -> reports.put(loss.id(), loss));
        var receipts = sales.receiptsByMovement();

        return inventory.findMovements(null, null).stream().map(movement -> {
            long id = movement.id();
            var loss = reports.get(id);
            var count = counts.get(id);
            var receipt = receipts.get(id);
            String kind = movement.kind().name().toLowerCase(Locale.ROOT);
            String reason = movement.reason();
            if (loss != null) {
                kind = "loss";
                reason = loss.reason() + (loss.note().isEmpty() ? "" : " — " + loss.note());
            } else if (count != null) {
                kind = "count";
                reason = count.reason();
            }
            return new Entry(Long.toString(id), movement.createdAt(), kind, movement.sku(),
                    movement.quantity(), types.get(movement.fromLocationId()), types.get(movement.toLocationId()),
                    reason, movement.fromLocationId(), movement.toLocationId(),
                    receipt == null ? null : "CH-" + receipt.saleId(),
                    receipt == null ? null : receipt.unitPrice().movePointRight(2).longValueExact(),
                    count == null ? null : count.previous(), count == null ? null : count.counted());
        }).toList();
    }

    public List<Closing> findClosings() {
        synchronized (inventory) {
            return List.copyOf(closings);
        }
    }

    /** El cliente solo elige el período. El servidor captura el historial y el saldo al cerrar. */
    public Closing close(ClosingRequest request) {
        if (request.start().isAfter(request.end())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a valid period.");
        }
        ZoneId zone;
        try {
            zone = ZoneId.of(request.timeZone());
        } catch (DateTimeException invalid) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid time zone");
        }

        synchronized (inventory) {
            if (closings.stream().anyMatch(c -> c.start().equals(request.start()) && c.end().equals(request.end()))) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This period has already been closed.");
            }
            var report = snapshot();
            String latest = report.operations().isEmpty() ? "0" : report.operations().getFirst().id();
            if (!latest.equals(request.lastMovementId().toString())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Stock changed. Review the report before closing.");
            }
            var period = report.operations().stream().filter(entry -> {
                var day = LocalDate.ofInstant(entry.createdAt(), zone);
                return !day.isBefore(request.start()) && !day.isAfter(request.end());
            }).toList();

            Map<String, Stock> totals = new LinkedHashMap<>();
            for (var product : report.products()) {
                for (var variant : product.variants()) {
                    totals.put(variant.sku(), new Stock(0, 0));
                }
            }
            for (var balance : report.balances()) {
                var row = totals.get(balance.sku());
                long quantity = balance.quantity();
                totals.put(balance.sku(), balance.locationType().equals("warehouse")
                        ? new Stock(row.exhibition(), row.warehouse() + quantity)
                        : new Stock(row.exhibition() + quantity, row.warehouse()));
            }
            var closing = new Closing(UUID.randomUUID().toString(), request.name().strip(),
                    request.start(), request.end(), zone.getId(), Instant.now(), period, Map.copyOf(totals),
                    List.copyOf(report.balances()));
            closings.addFirst(closing);
            return closing;
        }
    }
}
