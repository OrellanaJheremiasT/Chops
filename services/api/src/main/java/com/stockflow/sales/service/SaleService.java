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
import com.stockflow.sales.dto.SaleRequest;
import com.stockflow.inventory.dto.MovementRequest;
import com.stockflow.inventory.service.InventoryService;

/** Coordina el cobro y la salida de stock bajo el mismo bloqueo. */
@Service
public class SaleService {

    /** Identifica las unidades de un SKU solicitadas por caja. */
    public record RequestedLine(String sku, long quantity) {}

    /** Conserva la cantidad y el precio aplicado en el momento del cobro. */
    public record SaleLine(
            String sku,
            long quantity,
            BigDecimal unitPrice,
            BigDecimal subtotal) {}

    /** Guarda las líneas cobradas, el total y la ubicación de salida. */
    public record Sale(
            long id,
            Instant createdAt,
            long locationId,
            List<SaleLine> lines,
            BigDecimal total,
            String method,
            BigDecimal paid,
            BigDecimal change) {}

    private final ProductService products;
    private final InventoryService inventory;
    /** Ventas registradas en esta instancia, su lectura comparte el bloqueo del inventario. */
    private final List<Sale> sales = new ArrayList<>();
    /** Identificador reservado para la próxima venta aceptada. */
    private long nextSaleId = 1;

    /** Una salida manual puede tener el mismo motivo escrito que un comprobante. */
    public record SaleRef(long saleId, BigDecimal unitPrice) {}
    private final Map<Long, SaleRef> receipts = new LinkedHashMap<>();

    public Map<Long, SaleRef> receiptsByMovement() {
        synchronized (inventory) {
            return Map.copyOf(receipts);
        }
    }

    /** Conecta los precios del catálogo con el libro de inventario que registra las salidas. */
    public SaleService(ProductService products, InventoryService inventory) {
        this.products = products;
        this.inventory = inventory;
    }

    /** Valida todo el carrito antes de registrar la venta y sus salidas. */
    public Sale register(long locationId, List<RequestedLine> requestedLines) {
        return register(locationId, requestedLines, null);
    }

    public Sale register(SaleRequest request) {
        var lines = request.lines().stream()
                .map(line -> new RequestedLine(line.sku(), line.quantity()))
                .toList();
        return register(request.locationId(), lines, request);
    }

    private Sale register(long locationId, List<RequestedLine> requestedLines, SaleRequest checkout) {
        Map<String, Long> quantities = groupLines(requestedLines);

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

                inventory.requireSaleStock(sku, locationId, quantity);

                BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(quantity));
                lines.add(new SaleLine(sku, quantity, unitPrice, subtotal));
                total = total.add(subtotal);
            }

            // Comprobar cada cotización, incluso si varias líneas tienen el mismo SKU.
            if (checkout != null) {
                for (var line : checkout.lines()) {
                    String sku = line.sku().trim().toUpperCase(Locale.ROOT);
                    if (prices.get(sku).compareTo(line.unitPrice()) != 0) {
                        throw new ResponseStatusException(HttpStatus.CONFLICT,
                                "The catalog changed. Review the cart before paying.");
                    }
                }
            }

            String method = checkout == null ? "cash" : checkout.method();
            BigDecimal paid = checkout == null ? total : checkout.paid();
            if (paid.compareTo(total) < 0 || ("card".equals(method) && paid.compareTo(total) != 0)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid payment amount");
            }

            Sale sale = new Sale(nextSaleId, Instant.now(), locationId, List.copyOf(lines),
                    total, method, paid, paid.subtract(total));
            String reason = "Sale #" + sale.id();

            for (SaleLine line : sale.lines()) {
                var movement = inventory.register(new MovementRequest(
                        MovementRequest.Kind.OUT,
                        line.sku(),
                        locationId,
                        null,
                        line.quantity(),
                        reason));
                receipts.put(movement.id(), new SaleRef(sale.id(), line.unitPrice()));
            }

            sales.add(sale);
            nextSaleId++;
            return sale;
        }
    }

    /** Entrega una copia del historial de ventas bajo el bloqueo de inventario. */
    public List<Sale> findAll() {
        synchronized (inventory) {
            return List.copyOf(sales);
        }
    }

    /** Asocia cada variante con el precio vigente de su producto. */
    private Map<String, BigDecimal> pricesBySku() {
        Map<String, BigDecimal> prices = new LinkedHashMap<>();
        for (var product : products.findAll()) {
            for (var variant : product.variants()) {
                prices.put(variant.sku(), product.price());
            }
        }
        return prices;
    }

    /** Suma líneas repetidas por SKU y rechaza cantidades inválidas o desbordadas. */
    private Map<String, Long> groupLines(List<RequestedLine> lines) {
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