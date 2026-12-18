
package com.stockflow.catalog.service;

import com.stockflow.catalog.dto.ProductRequest;
import com.stockflow.catalog.dto.ProductResponse;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Verify catalog rules in isolation, including normalization and SKU uniqueness. */
class ProductServiceTest {

    private ProductService service;

    /** Prepara datos y servicios independientes para cada prueba. */
    @BeforeEach
    void setUp() {
        service = new ProductService();
    }

    /** Prepara los datos de entrada del escenario. */
    private ProductRequest request(String sku) {
        return new ProductRequest(
                "Coca-Cola",
                "Beverages",
                new BigDecimal("4.50"),
                List.of(
                        new ProductRequest.VariantRequest(
                                sku,
                                "500 ml"
                        )
                )
        );
    }

    /** Comprueba el alta de un producto y sus variantes. */
    @Test
    void shouldCreateProduct() {
        ProductResponse product =
                service.create(request("BEV-COKE-500"));

        assertEquals(1L, product.id());
        assertEquals("Coca-Cola", product.name());
        assertEquals(1, service.findAll().size());
    }

    /** Comprueba la normalización del código de variante. */
    @Test
    void shouldNormalizeSku() {
        ProductResponse product =
                service.create(request(" bev-coke-500 "));

        assertEquals(
                "BEV-COKE-500",
                product.variants().get(0).sku()
        );
    }

    /** Comprueba el rechazo de códigos de variante duplicados. */
    @Test
    void shouldRejectDuplicateSku() {
        service.create(request("BEV-COKE-500"));

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.create(
                        request("bev-coke-500")
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                error.getStatusCode()
        );
    }

    @Test
    void staleEditCannotRestoreAnOlderPrice() {
        var input = request("BEV-COKE-500");
        var original = service.create(input);
        var saved = service.update(original.id(), new ProductRequest(
                input.name(), input.category(), new BigDecimal("7.50"), input.variants(), original.revision()));
        var stale = new ProductRequest(
                input.name(), "Drinks", input.price(), input.variants(), original.revision());

        var error = assertThrows(ResponseStatusException.class, () -> service.update(original.id(), stale));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals("Product has changed", error.getReason());
        assertEquals(saved, service.findById(original.id()));
    }

    /** Comprueba la actualización de un producto existente. */
    @Test
    void shouldUpdateProduct() {
        ProductResponse created =
                service.create(request("BEV-COKE-500"));

        ProductRequest updatedRequest =
                new ProductRequest(
                        "Coca-Cola Updated",
                        "Beverages",
                        new BigDecimal("5.00"),
                        List.of(
                                new ProductRequest.VariantRequest(
                                        "BEV-COKE-500",
                                        "500 ml"
                                )
                        )
                );

        ProductResponse updated = service.update(
                created.id(),
                updatedRequest
        );

        assertEquals(
                "Coca-Cola Updated",
                updated.name()
        );

        assertEquals(
                new BigDecimal("5.00"),
                updated.price()
        );
    }

    /** Comprueba la eliminación del producto. */
    @Test
    void shouldDeleteProduct() {
        ProductResponse created =
                service.create(request("BEV-COKE-500"));

        service.delete(created.id());

        assertTrue(service.findAll().isEmpty());
    }

    /** Verifica la respuesta de producto inexistente. */
    @Test
    void shouldReturn404WhenNotFound() {
        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.findById(999)
        );

        assertEquals(
                HttpStatus.NOT_FOUND,
                error.getStatusCode()
        );
    }
}
