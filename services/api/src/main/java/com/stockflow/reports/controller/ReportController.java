package com.stockflow.reports.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.stockflow.reports.dto.ClosingRequest;
import com.stockflow.reports.service.ReportService;
import com.stockflow.reports.service.ReportService.Closing;
import com.stockflow.reports.service.ReportService.Report;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {
    private final ReportService reports;

    public ReportController(ReportService reports) {
        this.reports = reports;
    }

    @GetMapping
    public Report snapshot() {
        return reports.snapshot();
    }

    @GetMapping("/closings")
    public List<Closing> closings() {
        return reports.findClosings();
    }

    @PostMapping("/closings")
    @ResponseStatus(HttpStatus.CREATED)
    public Closing close(@Valid @RequestBody ClosingRequest request) {
        return reports.close(request);
    }
}
