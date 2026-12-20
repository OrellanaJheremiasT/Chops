
package com.stockflow.inventory.controller;

import com.stockflow.inventory.dto.BalanceResponse;
import com.stockflow.inventory.dto.CountRequest;
import com.stockflow.inventory.dto.CountResponse;
import com.stockflow.inventory.dto.MovementRequest;
import com.stockflow.inventory.dto.MovementResponse;
import com.stockflow.inventory.service.InventoryService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Expose balances and movement history while delegating stock validation and atomic writes to the service. */
@RestController
@RequestMapping("/api/v1/inventory")
public class InventoryController {

    private final InventoryService service;

    /** Recibe el servicio que coordina saldos y movimientos. */
    public InventoryController(InventoryService service) {
        this.service = service;
    }

    /** Consulta unidades por SKU y ubicación. */
    @GetMapping("/balances")
    public List<BalanceResponse> balances(
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) Long locationId,
            @RequestParam(required = false) String sku
    ) {
        return service.findBalances(branchId, locationId, sku);
    }

    /** Consulta el historial de movimientos con los filtros indicados. */
    @GetMapping("/movements")
    public List<MovementResponse> movements(
            @RequestParam(required = false) String sku,
            @RequestParam(required = false) Long locationId
    ) {
        return service.findMovements(sku, locationId);
    }

    @GetMapping("/counts")
    public List<CountResponse> counts() {
        return service.findCounts();
    }

    @PostMapping("/counts")
    @ResponseStatus(HttpStatus.CREATED)
    public CountResponse count(@Valid @RequestBody CountRequest request) {
        return service.count(request);
    }

    /** Registra una entrada, salida o transferencia. */
    @PostMapping("/movements")
    @ResponseStatus(HttpStatus.CREATED)
    public MovementResponse createMovement(
            @Valid @RequestBody MovementRequest request
    ) {
        return service.register(request);
    }
}