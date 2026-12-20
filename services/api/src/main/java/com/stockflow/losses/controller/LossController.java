package com.stockflow.losses.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.stockflow.losses.dto.LossRequest;
import com.stockflow.losses.service.LossService;
import com.stockflow.losses.service.LossService.Loss;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/losses")
public class LossController {
    private final LossService losses;

    public LossController(LossService losses) {
        this.losses = losses;
    }

    @GetMapping
    public List<Loss> list() {
        return losses.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Loss create(@Valid @RequestBody LossRequest request) {
        return losses.register(request);
    }
}
