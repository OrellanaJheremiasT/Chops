package com.stockflow.sales.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.stockflow.sales.dto.SaleRequest;
import com.stockflow.sales.service.SaleService;
import com.stockflow.sales.service.SaleService.Sale;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/sales")
public class SaleController {
    private final SaleService sales;

    public SaleController(SaleService sales) {
        this.sales = sales;
    }

    @GetMapping
    public List<Sale> list() {
        return sales.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Sale create(@Valid @RequestBody SaleRequest request) {
        return sales.register(request);
    }
}
