package com.stockflow.inventory.dto;

import java.time.Instant;

/** El identificador del conteo es el del movimiento que ajustó el saldo. */
public record CountResponse(long id, Instant createdAt, String sku, Long fromLocationId,
        Long toLocationId, long previous, long counted, String reason) {}
