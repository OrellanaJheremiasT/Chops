package com.stockflow.reports.controller;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

import com.stockflow.catalog.dto.ProductRequest;
import com.stockflow.catalog.service.ProductService;
import com.stockflow.inventory.dto.MovementRequest;
import com.stockflow.inventory.service.InventoryService;
import com.stockflow.locations.dto.BranchRequest;
import com.stockflow.locations.service.LocationService;
import com.stockflow.reports.service.ReportService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInfo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@org.springframework.context.annotation.Import(com.stockflow.auth.OperatorHttpTestConfig.class)
@AutoConfigureMockMvc
class ReportHttpTest {
    @Autowired MockMvc http;
    @Autowired InventoryService inventory;
    @Autowired ProductService products;
    @Autowired LocationService locations;
    @Autowired ReportService reports;
    String sku;
    long display;
    long store;

    @BeforeEach
    void seed(TestInfo test) {
        sku = test.getTestMethod().orElseThrow().getName().toUpperCase(java.util.Locale.ROOT);
        products.create(new ProductRequest("Tea", "Drinks", new BigDecimal("1.25"),
                List.of(new ProductRequest.VariantRequest(sku, "Hot"))));
        long branch = locations.createBranch(new BranchRequest(sku, "Test", true)).id();
        var areas = locations.findLocations().stream()
                .filter(loc -> loc.branchId() != null && loc.branchId() == branch).toList();
        display = areas.stream().filter(a -> a.type().equals("exhibition")).findFirst().orElseThrow().id();
        store = areas.stream().filter(a -> a.type().equals("warehouse")).findFirst().orElseThrow().id();
        for (long id : List.of(display, store)) {
            inventory.register(new MovementRequest(MovementRequest.Kind.IN, sku, null, id, 10, "Initial"));
        }
    }

    private ResultActions send(String path, String body) throws Exception {
        return http.perform(post("/api/v1/" + path).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions count(String previous, String counted) throws Exception {
        return send("inventory/counts", """
                {"sku":" %s ","locationId":%d,"expected":%s,"counted":%s,"note":"Review"}
                """.formatted(sku, store, previous, counted));
    }

    private long units(long id) {
        return inventory.findBalances(null, id, sku).getFirst().quantity();
    }

    @Test
    void countIsAtomic() throws Exception {
        var before = inventory.findMovements(sku, null);
        var counts = inventory.findCounts();
        for (String invalid : List.of("-1", "0.000000000000001", "null", "9007199254740992")) {
            count("10", invalid).andExpect(status().isBadRequest());
        }
        count("10.5", "4").andExpect(status().isBadRequest());
        count("10", "10").andExpect(status().isConflict());
        count("10", "9007199254740991").andExpect(status().isConflict());
        assertEquals(before, inventory.findMovements(sku, null));
        assertEquals(counts, inventory.findCounts());
        assertEquals(10, units(store));
        assertEquals(10, units(display));

        count("10", "0").andExpect(status().isCreated())
                .andExpect(jsonPath("$.previous").value(10)).andExpect(jsonPath("$.counted").value(0));
        var after = inventory.findMovements(sku, null);
        assertEquals(before.size() + 1, after.size());
        assertEquals(0, units(store));
        assertEquals(10, units(display));
        count("10", "7").andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Stock changed. Review the count before saving."));
        assertEquals(after, inventory.findMovements(sku, null));
        assertEquals(0, units(store));
        assertEquals(10, units(display));
        assertEquals(counts.size() + 1, inventory.findCounts().size());
        count("0", "3").andExpect(status().isCreated());
        assertEquals(3, units(store));
        assertEquals(10, units(display));
        assertEquals(before.size() + 2, inventory.findMovements(sku, null).size());
        http.perform(get("/api/v1/inventory/counts")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].toLocationId").value(store));
    }

    @Test
    void reportLinksSalesLossesAndCountsExactlyOnce() throws Exception {
        send("sales", """
                {"locationId":%d,"method":"card","paid":2.5,"lines":[{"sku":"%s","quantity":2,"unitPrice":1.25}]}
                """.formatted(display, sku)).andExpect(status().isCreated());
        inventory.register(new MovementRequest(MovementRequest.Kind.OUT, sku, display, null, 1, "Sale #1"));
        send("losses", """
                {"locationId":%d,"sku":"%s","quantity":1,"reason":"Confirmed Theft","note":"Case"}
                """.formatted(display, sku)).andExpect(status().isCreated());
        count("10", "6").andExpect(status().isCreated());
        http.perform(get("/api/v1/reports")).andExpect(status().isOk())
                .andExpect(jsonPath("$.operations[0].kind").value("count"))
                .andExpect(jsonPath("$.operations[0].previous").value(10))
                .andExpect(jsonPath("$.operations[0].quantity").value(4))
                .andExpect(jsonPath("$.operations[1].kind").value("loss"))
                .andExpect(jsonPath("$.operations[1].reason").value("Confirmed Theft — Case"))
                .andExpect(jsonPath("$.operations[2].receiptId").doesNotExist())
                .andExpect(jsonPath("$.operations[3].unitCents").value(125));
        var rows = reports.snapshot().operations().stream().filter(op -> op.sku().equals(sku)).toList();
        assertEquals(6, rows.size());
        assertEquals(1, rows.stream().filter(op -> op.receiptId() != null).count());
        assertEquals(6, units(store));
        assertEquals(6, units(display));
    }

    @Test
    void serverClosesOnlyTheReviewedPeriod() throws Exception {
        var day = LocalDate.now(ZoneOffset.UTC);
        String path = "reports/closings";
        long id = inventory.findMovements(null, null).getFirst().id();
        String request = """
                {"start":"%s","end":"%s","timeZone":"UTC","name":"QA","lastMovementId":%d}
                """.formatted(day.minusDays(1), day.plusDays(1), id);
        send(path, request.replace("UTC", "Invalid")).andExpect(status().isBadRequest());
        send(path, request.replace(day.plusDays(1).toString(), day.minusDays(2).toString()))
                .andExpect(status().isBadRequest());
        count("10", "8").andExpect(status().isCreated());
        send(path, request).andExpect(status().isConflict());
        var history = inventory.findMovements(null, null);
        String current = request.replace(":" + id + "}", ":" + history.getFirst().id() + "}");
        send(path, current).andExpect(status().isCreated());
        send(path, current).andExpect(status().isConflict());
        assertEquals(history, inventory.findMovements(null, null));
        assertEquals(8, units(store));
        assertEquals(10, units(display));
        count("8", "3").andExpect(status().isCreated());
        http.perform(get("/api/v1/reports/closings")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].stockSnapshot." + sku + ".warehouse").value(8))
                .andExpect(jsonPath("$[0].operations[0].counted").value(8));
        assertEquals(1, reports.findClosings().size());

        long latest = inventory.findMovements(null, null).getFirst().id();
        String oldPeriod = """
                {"start":"2000-01-01","end":"2000-01-02","timeZone":"America/Lima",
                 "name":"Archive","lastMovementId":%d}
                """.formatted(latest);
        send(path, oldPeriod).andExpect(status().isCreated())
                .andExpect(jsonPath("$.operations").isEmpty())
                .andExpect(jsonPath("$.stockSnapshot." + sku + ".warehouse").value(3));
    }

    @Test
    void cannotDeactivateStockedBranch() {
        long branch = locations.findLocation(store).branchId();
        var history = inventory.findMovements(sku, null);
        var previous = locations.findBranch(branch);
        var inactive = new BranchRequest(previous.name(), previous.address(), false);
        var conflict = assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> inventory.updateBranch(branch, inactive));
        assertEquals(409, conflict.getStatusCode().value());
        assertEquals(previous, locations.findBranch(branch));
        assertEquals(10, units(display));
        assertEquals(10, units(store));
        assertEquals(history, inventory.findMovements(sku, null));
        for (long id : List.of(display, store)) {
            inventory.register(new MovementRequest(MovementRequest.Kind.OUT, sku, id, null, 10, "Empty"));
        }
        assertFalse(inventory.updateBranch(branch, inactive).active());
    }
}
