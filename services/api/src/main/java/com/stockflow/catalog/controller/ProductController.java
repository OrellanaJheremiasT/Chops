
package com.stockflow.catalog.controller;

import com.stockflow.catalog.dto.ProductRequest;
import com.stockflow.catalog.dto.ProductResponse;
import com.stockflow.catalog.service.ProductService;
import com.stockflow.inventory.service.InventoryService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

/** Inventory-aware writes go through the inventory service so a SKU cannot disappear between a reference check and a movement. */
@RestController
@RequestMapping("/api/v1/products")
public class ProductController {

    private final ProductService catalog;
    private final InventoryService inventory;

    /** Recibe el catálogo y el servicio que protege los SKU con historial. */
    public ProductController(
            ProductService catalog,
            InventoryService inventory
    ) {
        this.catalog = catalog;
        this.inventory = inventory;
    }

    /** Devuelve los productos registrados en el catálogo. */
    @GetMapping
    public List<ProductResponse> findAll() {
        return catalog.findAll();
    }

    /** Busca el producto por identificador y señala su ausencia. */
    @GetMapping("/{id}")
    public ProductResponse findById(
            @PathVariable long id
    ) {
        return catalog.findById(id);
    }

    /** Registra un producto con sus variantes. */
    @PostMapping
    public ResponseEntity<ProductResponse> create(
            @Valid @RequestBody ProductRequest request
    ) {
        ProductResponse created = catalog.create(request);

        URI location = URI.create(
                "/api/v1/products/" + created.id()
        );

        return ResponseEntity
                .created(location)
                .body(created);
    }

    /** Guarda los cambios del producto identificado. */
    @PutMapping("/{id}")
    public ProductResponse update(
            @PathVariable long id,
            @Valid @RequestBody ProductRequest request
    ) {
        return inventory.updateProduct(id, request);
    }

    /** Elimina el producto indicado del catálogo. */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable long id
    ) {
        inventory.deleteProduct(id);
    }
}
