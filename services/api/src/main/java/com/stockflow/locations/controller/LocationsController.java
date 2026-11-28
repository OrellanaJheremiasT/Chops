
package com.stockflow.locations.controller;

import com.stockflow.locations.dto.BranchRequest;
import com.stockflow.locations.dto.BranchResponse;
import com.stockflow.locations.dto.LocationRequest;
import com.stockflow.locations.dto.LocationResponse;
import com.stockflow.locations.service.LocationService;
import com.stockflow.inventory.service.InventoryService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

/** Branch and location writes that affect stock references are coordinated with inventory mutations. */
@RestController
public class LocationsController {

        private final LocationService service;
        private final InventoryService inventory;

        /** Recibe los servicios de ubicaciones y de protección de referencias de inventario. */
        public LocationsController(
                        LocationService service,
                        InventoryService inventory) {
                this.service = service;
                this.inventory = inventory;
        }

        // BRANCHES

        /** Obtiene las sucursales registradas. */
        @GetMapping("/api/v1/branches")
        public List<BranchResponse> findBranches() {
                return service.findBranches();
        }

        /** Busca una sucursal por su identificador. */
        @GetMapping("/api/v1/branches/{id}")
        public BranchResponse findBranch(
                        @PathVariable long id) {
                return service.findBranch(id);
        }

        /** Registra una sucursal con sus áreas iniciales. */
        @PostMapping("/api/v1/branches")
        public ResponseEntity<BranchResponse> createBranch(
                        @Valid @RequestBody BranchRequest request) {
                BranchResponse created = service.createBranch(request);

                return ResponseEntity
                                .created(URI.create(
                                                "/api/v1/branches/" + created.id()))
                                .body(created);
        }

        /** Aplica los cambios de nombre, dirección o actividad de la sucursal. */
        @PutMapping("/api/v1/branches/{id}")
        public BranchResponse updateBranch(
                        @PathVariable long id,
                        @Valid @RequestBody BranchRequest request) {
                return inventory.updateBranch(id, request);
        }

        /** Elimina la sucursal y sus ubicaciones asociadas. */
        @DeleteMapping("/api/v1/branches/{id}")
        @ResponseStatus(HttpStatus.NO_CONTENT)
        public void deleteBranch(
                        @PathVariable long id) {
                inventory.deleteBranch(id);
        }

        // STORAGE LOCATIONS

        /** Obtiene las ubicaciones registradas. */
        @GetMapping("/api/v1/locations")
        public List<LocationResponse> findLocations() {
                return service.findLocations();
        }

        /** Busca una ubicación por su identificador. */
        @GetMapping("/api/v1/locations/{id}")
        public LocationResponse findLocation(
                        @PathVariable long id) {
                return service.findLocation(id);
        }

        /** Registra un área de almacenamiento o exhibición. */
        @PostMapping("/api/v1/locations")
        public ResponseEntity<LocationResponse> createLocation(
                        @Valid @RequestBody LocationRequest request) {
                LocationResponse created = service.createLocation(request);

                return ResponseEntity
                                .created(URI.create(
                                                "/api/v1/locations/" + created.id()))
                                .body(created);
        }

        /** Aplica los cambios de la ubicación indicada. */
        @PutMapping("/api/v1/locations/{id}")
        public LocationResponse updateLocation(
                        @PathVariable long id,
                        @Valid @RequestBody LocationRequest request) {
                return inventory.updateLocation(id, request);
        }

        /** Elimina la ubicación identificada. */
        @DeleteMapping("/api/v1/locations/{id}")
        @ResponseStatus(HttpStatus.NO_CONTENT)
        public void deleteLocation(
                        @PathVariable long id) {
                inventory.deleteLocation(id);
        }
}
