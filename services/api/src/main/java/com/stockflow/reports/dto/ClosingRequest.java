package com.stockflow.reports.dto;

import java.time.LocalDate;

import com.stockflow.inventory.dto.QuantityReader;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

public record ClosingRequest(
        @NotBlank @Size(max = 80) String name,
        @NotNull LocalDate start,
        @NotNull LocalDate end,
        @NotBlank @Size(max = 80) String timeZone,
        @NotNull @PositiveOrZero @JsonDeserialize(using = QuantityReader.class) Long lastMovementId) {}
