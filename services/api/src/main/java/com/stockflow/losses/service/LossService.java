package com.stockflow.losses.service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;

import org.springframework.stereotype.Service;

import com.stockflow.inventory.dto.MovementRequest;
import com.stockflow.inventory.service.InventoryService;
import com.stockflow.losses.dto.LossRequest;

@Service
public class LossService {
    public record Loss(long id, Instant createdAt, String sku, long fromLocationId,
            long quantity, String reason, String note) {}

    private final InventoryService inventory;
    private final Deque<Loss> losses = new ArrayDeque<>();

    public LossService(InventoryService inventory) {
        this.inventory = inventory;
    }

    public List<Loss> findAll() {
        synchronized (inventory) {
            return List.copyOf(losses);
        }
    }

    public Loss register(LossRequest request) {
        String note = request.note() == null ? "" : request.note().strip();
        // La nota completa queda en la merma. El movimiento solo necesita su categoría.
        synchronized (inventory) {
            var movement = inventory.register(new MovementRequest(MovementRequest.Kind.OUT,
                    request.sku(), request.locationId(), null, request.quantity(), "Loss: " + request.reason()));
            var loss = new Loss(movement.id(), movement.createdAt(), movement.sku(),
                    movement.fromLocationId(), movement.quantity(), request.reason(), note);
            losses.addFirst(loss);
            return loss;
        }
    }
}
