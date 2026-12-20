package com.stockflow.sales.dto;

import java.math.BigDecimal;
import java.util.List;

import com.stockflow.inventory.dto.QuantityReader;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import tools.jackson.databind.annotation.JsonDeserialize;

/** La caja indica el precio mostrado al cliente para detectar cambios antes del cobro. */
public record SaleRequest(
        @Positive @JsonDeserialize(using = QuantityReader.class) long locationId,
        @NotEmpty List<@NotNull @Valid Line> lines,
        @NotNull @Pattern(regexp = "cash|card") String method,
        @NotNull @PositiveOrZero @Digits(integer = 13, fraction = 2) BigDecimal paid) {

    public record Line(
            @NotBlank @Size(max = 64) String sku,
            @Positive @JsonDeserialize(using = QuantityReader.class) long quantity,
            @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal unitPrice) {}
}
