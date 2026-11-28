package com.stockflow.sales.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.stockflow.catalog.service.ProductService;
import com.stockflow.inventory.dto.InventoryMovementRequest;
import com.stockflow.inventory.service.InventoryService;

@Service
public class SaleService {

    public record RequestedLine(String sku, long quantity) {}

    public record SaleLine(
            String sku,
            long quantity,
            BigDecimal unitPrice,
            BigDecimal subtotal) {}

    public record Sale(
            long id,
            Instant createdAt,
            long locationId,
            List<SaleLine> lines,
            BigDecimal total) {}

    private final ProductService products;
    private final InventoryService inventory;
    private final List<Sale> sales = new ArrayList<>();
    private long nextSaleId = 1;

    public SaleService(ProductService products, InventoryService inventory) {
        this.products = products;
        this.inventory = inventory;
    }

    public Sale register(long locationId, List<RequestedLine> requestedLines) {
        Map<String, Long> quantities = groupQuantities(requestedLines);

        // Inventory movements and catalog/location updates use this same monitor.
        synchronized (inventory) {
            Map<String, BigDecimal> prices = pricesBySku();
            List<SaleLine> lines = new ArrayList<>();
            BigDecimal total = BigDecimal.ZERO;

            for (var entry : quantities.entrySet()) {
                String sku = entry.getKey();
                long quantity = entry.getValue();
                BigDecimal unitPrice = prices.get(sku);

                if (unitPrice == null) {
                    throw new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "SKU not found: " + sku);
                }

                inventory.requireAvailableForOut(sku, locationId, quantity);

                BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(quantity));
                lines.add(new SaleLine(sku, quantity, unitPrice, subtotal));
                total = total.add(subtotal);
            }

            Sale sale = new Sale(
                    nextSaleId, Instant.now(), locationId, List.copyOf(lines), total);
            String reason = "Sale #" + sale.id();

            for (SaleLine line : sale.lines()) {
                inventory.register(new InventoryMovementRequest(
                        InventoryMovementRequest.Kind.OUT,
                        line.sku(),
                        locationId,
                        null,
                        line.quantity(),
                        reason));
            }

            sales.add(sale);
            nextSaleId++;
            return sale;
        }
    }

    public List<Sale> findAll() {
        synchronized (inventory) {
            return List.copyOf(sales);
        }
    }

    private Map<String, BigDecimal> pricesBySku() {
        Map<String, BigDecimal> prices = new LinkedHashMap<>();
        for (var product : products.findAll()) {
            for (var variant : product.variants()) {
                prices.put(variant.sku(), product.price());
            }
        }
        return prices;
    }

    private Map<String, Long> groupQuantities(List<RequestedLine> lines) {
        if (lines == null || lines.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Sale requires at least one line");
        }

        Map<String, Long> quantities = new LinkedHashMap<>();
        for (RequestedLine line : lines) {
            if (line == null || line.sku() == null || line.sku().isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "SKU is required");
            }
            if (line.quantity() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Quantity must be positive");
            }

            String sku = line.sku().trim().toUpperCase(Locale.ROOT);
            try {
                quantities.merge(sku, line.quantity(), Math::addExact);
            } catch (ArithmeticException overflow) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Sale quantity limit exceeded");
            }
        }
        return quantities;
    }
}