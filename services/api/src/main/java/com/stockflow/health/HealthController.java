package com.stockflow.health;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Expose a lightweight endpoint for clients checking whether the CHOPS API is reachable. */
@RestController
@RequestMapping("/api/v1")
public class HealthController {

    private final HealthService service;

    /** Recibe el servicio que informa del estado de la aplicación. */
    public HealthController(HealthService service) {
        this.service = service;
    }

    /** Devuelve el estado y la versión de la aplicación. */
    @GetMapping("/health")
    public HealthResponse health() {
        return service.getHealth();
    }
}
