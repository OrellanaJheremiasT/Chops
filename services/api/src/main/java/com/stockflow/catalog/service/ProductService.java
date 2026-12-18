
package com.stockflow.catalog.service;

import com.stockflow.catalog.dto.ProductRequest;
import com.stockflow.catalog.dto.ProductResponse;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** The in-memory catalog enforces SKU uniqueness across products after normalizing input. */
@Service
public class ProductService {

        /** Productos en memoria indexados por su identificador. */
        private final Map<Long, ProductResponse> products =
                new LinkedHashMap<>();

        private long nextId = 1;

    /** Devuelve los productos registrados en el catálogo. */
    public synchronized List<ProductResponse> findAll() {
        return List.copyOf(products.values());
    }

    /** Busca el producto por identificador y señala su ausencia. */
    public synchronized ProductResponse findById(long id) {
        ProductResponse product = products.get(id);

        if (product == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Product not found"
            );
        }

        return product;
    }

    /** Registra un producto con sus variantes. */
    public synchronized ProductResponse create(
            ProductRequest request
    ) {
        ProductResponse product = toResponse(
                nextId,
                request
        );

        products.put(nextId, product);
        nextId++;

        return product;
    }

    /** Guarda los cambios del producto identificado. */
    public synchronized ProductResponse update(
            long id,
            ProductRequest request
    ) {
        ProductResponse current = findById(id);
        // Los clientes anteriores pueden omitir la revisión. La web la conserva al editar.
        if (request.revision() != null && !request.revision().equals(current.revision())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Product has changed");
        }

        ProductResponse updated = toResponse(id, request);

        products.put(id, updated);

        return updated;
    }

    /** Elimina el producto indicado del catálogo. */
    public synchronized void delete(long id) {
        if (products.remove(id) == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Product not found"
            );
        }
    }

    /** Comprueba la unicidad del SKU normalizado dentro y fuera del producto. */
    private ProductResponse toResponse(
            long id,
            ProductRequest request
    ) {
        // Exclude the product being edited so it can keep its own SKUs.
        Set<String> occupiedSkus = new HashSet<>();

        for (ProductResponse product : products.values()) {
            if (product.id() == id) {
                continue;
            }

            for (ProductResponse.VariantResponse variant
                    : product.variants()) {
                occupiedSkus.add(variant.sku());
            }
        }

        Set<String> newSkus = new HashSet<>();

        List<ProductResponse.VariantResponse> variants =
                new ArrayList<>();

        for (ProductRequest.VariantRequest variant
                : request.variants()) {

            String sku = variant.sku()
                    .trim()
                    .toUpperCase(Locale.ROOT);

            if (!newSkus.add(sku)
                    || occupiedSkus.contains(sku)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "SKU already exists: " + sku
                );
            }

            variants.add(
                    new ProductResponse.VariantResponse(
                            sku,
                            variant.name().trim()
                    )
            );
        }

        return new ProductResponse(
                id,
                request.name().trim(),
                request.category().trim(),
                request.price(),
                List.copyOf(variants),
                UUID.randomUUID().toString()
        );
    }
}
