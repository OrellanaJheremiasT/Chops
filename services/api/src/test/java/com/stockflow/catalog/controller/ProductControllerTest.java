package com.stockflow.catalog.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.stockflow.catalog.service.ProductService;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Cover the product HTTP contract, including conflict and not-found details consumed by clients. */
@SpringBootTest
@AutoConfigureMockMvc
class ProductControllerTest {

    @Autowired
    private MockMvc mockMvc;

    /** Construye el cuerpo JSON de la petición de prueba. */
    private static String product(String sku) {
        return """
                {"name":"Test","category":"Cat","price":1.50,
                 "variants":[{"sku":"%s","name":"Unit"}]}
                """.formatted(sku);
    }

    /** Comprueba el alta de un producto y sus variantes. */
    @Test
    void createsProduct() throws Exception {
        mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(product("CTRL-CREATE-1")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.variants[0].sku").value("CTRL-CREATE-1"));
    }

    /** Comprueba el rechazo de códigos de variante duplicados. */
    @Test
    void duplicateSkuConflict() throws Exception {
        mockMvc.perform(post("/api/v1/products")
                .contentType(MediaType.APPLICATION_JSON)
                .content(product("CTRL-DUP-1")));

        mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(product("ctrl-dup-1")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("SKU already exists: CTRL-DUP-1"));
    }

    /** Comprueba el rechazo HTTP de un cuerpo inválido. */
    @Test
    void invalidBodyIs400() throws Exception {
        mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"category\":\"\",\"price\":-1,\"variants\":[]}"))
                .andExpect(status().isBadRequest());
    }

    /** Verifica la respuesta de producto inexistente. */
    @Test
    void unknownProductDetail() throws Exception {
        mockMvc.perform(get("/api/v1/products/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Product not found"));
    }

    @Test
    void barcodeKeepsZerosAndCannotCollideWithAnotherIdentifier(
            @Autowired ProductService products) throws Exception {
        String path = "/api/v1/products";
        String body = """
                {"name":"Water","category":"  Mineral   waters  ","price":2.50,
                 "variants":[{"sku":"bar-http","name":"Glass","barcode":" 000124 "}]}
                """;
        mockMvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.variants[0].barcode").value("000124"))
                .andExpect(jsonPath("$.category").value("Mineral waters"));
        var product = products.findAll().stream().filter(p -> p.variants().getFirst().sku().equals("BAR-HTTP"))
                .findFirst().orElseThrow();
        String other = body.replace("bar-http", "bar-other");
        for (String invalid : new String[] {other, other.replace("000124", "bar-http"), product("000124")}) {
            mockMvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(invalid))
                    .andExpect(status().isConflict());
        }
        mockMvc.perform(post(path).contentType(MediaType.APPLICATION_JSON)
                .content(other.replace("\" 000124 \"", "124"))).andExpect(status().isBadRequest());
        mockMvc.perform(put(path + "/" + product.id()).contentType(MediaType.APPLICATION_JSON)
                .content(product("BAR-HTTP").replace("Cat", "mineral WATERS")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.category").value("Mineral waters"))
                .andExpect(jsonPath("$.variants[0].barcode").value("000124"));
        mockMvc.perform(put(path + "/" + product.id()).contentType(MediaType.APPLICATION_JSON)
                .content(body.replace(" 000124 ", "")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.variants[0].barcode").value(""));
    }
}
