package com.stockflow.inventory.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

public record CountRequest(
        @NotBlank @Size(max = 64) String sku,
        @Positive @JsonDeserialize(using = QuantityReader.class) long locationId,
        @NotNull @PositiveOrZero @Max(9_007_199_254_740_991L)
        @JsonDeserialize(using = QuantityReader.class) Long expected,
        @NotNull @PositiveOrZero @Max(9_007_199_254_740_991L)
        @JsonDeserialize(using = QuantityReader.class) Long counted,
        @Size(max = 250) String note) {}
