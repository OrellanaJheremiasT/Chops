package com.stockflow.losses.dto;

import com.stockflow.inventory.dto.QuantityReader;

import jakarta.validation.constraints.*;
import tools.jackson.databind.annotation.JsonDeserialize;

/** La clasificación es explícita. Una salida ordinaria nunca se considera una merma. */
public record LossRequest(
        @NotBlank @Size(max = 64) String sku,
        @Positive @JsonDeserialize(using = QuantityReader.class) long locationId,
        @Positive @JsonDeserialize(using = QuantityReader.class) long quantity,
        @NotNull @Pattern(regexp = "Expired|Quality|Damaged|Confirmed Theft|Other") String reason,
        @Size(max = 250) String note) {}
