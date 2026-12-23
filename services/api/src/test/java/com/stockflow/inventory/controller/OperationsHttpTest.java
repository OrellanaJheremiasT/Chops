package com.stockflow.inventory.controller;

import java.math.BigDecimal;
import java.util.List;

import com.stockflow.catalog.dto.ProductRequest;
import com.stockflow.catalog.service.ProductService;
import com.stockflow.inventory.dto.MovementRequest;
import com.stockflow.inventory.service.InventoryService;
import com.stockflow.locations.dto.BranchRequest;
import com.stockflow.locations.service.LocationService;
import com.stockflow.losses.service.LossService;
import com.stockflow.sales.service.SaleService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@org.springframework.context.annotation.Import(com.stockflow.auth.OperatorHttpTestConfig.class)
@AutoConfigureMockMvc
class OperationsHttpTest {
    @Autowired MockMvc http;
    @Autowired ProductService products;
    @Autowired LocationService locations;
    @Autowired InventoryService inventory;
    @Autowired SaleService sales;
    @Autowired LossService losses;

    private ResultActions send(String module, String body) throws Exception {
        return http.perform(post("/api/v1/" + module).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void salesAndLossesShareStockAndRejectInvalidOperationsAtomically() throws Exception {
        String sku = "HTTP-POS";
        products.create(new ProductRequest("Water", "Drinks", new BigDecimal("2.45"), List.of(
                new ProductRequest.VariantRequest(sku, "Small"),
                new ProductRequest.VariantRequest("HTTP-EMPTY", "Large"))));
        long branch = locations.createBranch(new BranchRequest("Point of sale", "Test", true)).id();
        var areas = locations.findLocations().stream()
                .filter(area -> area.branchId() != null && area.branchId() == branch).toList();
        long display = areas.stream().filter(a -> a.type().equals("exhibition")).findFirst().orElseThrow().id();
        long store = areas.stream().filter(a -> a.type().equals("warehouse")).findFirst().orElseThrow().id();
        for (long id : List.of(display, store)) {
            inventory.register(new MovementRequest(MovementRequest.Kind.IN, sku, null, id, 6, "Initial"));
        }

        String sale = """
                {"locationId":%d,"method":"cash","paid":5,"lines":[
                 {"sku":" http-pos ","quantity":2,"unitPrice":2.45}]}
                """.formatted(display);
        String loss = """
                {"locationId":%d,"sku":"HTTP-POS","quantity":1,"reason":"Expired","note":"Lot A"}
                """.formatted(display);
        var history = inventory.findMovements(sku, null);
        var balances = inventory.findBalances(branch, null, null);
        var receipts = sales.findAll();
        var reports = losses.findAll();
        send("sales", sale.replace("2.45", "2.35")).andExpect(status().isConflict());
        send("sales", sale.replace(":5,", ":4,")).andExpect(status().isBadRequest());
        send("sales", sale.replace(":5,", ":5.001,")).andExpect(status().isBadRequest());
        send("sales", sale.replace("cash", "card")).andExpect(status().isBadRequest());
        send("sales", sale.replace(":2,", ":2.1,")).andExpect(status().isBadRequest());
        send("sales", sale.replace(":" + display + ",", ":" + store + ",")).andExpect(status().isConflict());
        send("sales", sale.replace("}]", """
                },{"sku":"HTTP-EMPTY","quantity":1,"unitPrice":2.45}]
                """)).andExpect(status().isConflict());
        send("losses", loss.replace("Expired", "Unknown")).andExpect(status().isBadRequest());
        send("losses", loss.replace("\"quantity\":1", "\"quantity\":1.1")).andExpect(status().isBadRequest());
        send("losses", loss.replace("\"quantity\":1", "\"quantity\":7")).andExpect(status().isConflict());
        assertEquals(balances, inventory.findBalances(branch, null, null));
        assertEquals(history, inventory.findMovements(sku, null));
        assertEquals(receipts, sales.findAll());
        assertEquals(reports, losses.findAll());

        send("sales", sale).andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(4.90)).andExpect(jsonPath("$.change").value(0.10));
        assertEquals(4, inventory.findBalances(branch, display, sku).getFirst().quantity());
        assertEquals(6, inventory.findBalances(branch, store, sku).getFirst().quantity());
        assertEquals(history.size() + 1, inventory.findMovements(sku, null).size());
        assertEquals(reports, losses.findAll());
        send("losses", loss).andExpect(status().isCreated()).andExpect(jsonPath("$.reason").value("Expired"));
        assertEquals(3, inventory.findBalances(branch, display, sku).getFirst().quantity());
        assertEquals(6, inventory.findBalances(branch, store, sku).getFirst().quantity());
        var movements = inventory.findMovements(sku, null);
        assertEquals(history.size() + 2, movements.size());
        assertEquals(movements.getFirst().id(), losses.findAll().getFirst().id());
        http.perform(get("/api/v1/losses")).andExpect(status().isOk()).andExpect(jsonPath("$[0].note").value("Lot A"));
        http.perform(get("/api/v1/sales")).andExpect(status().isOk())
                .andExpect(jsonPath("$[-1].lines[0].sku").value(sku));
    }
}
