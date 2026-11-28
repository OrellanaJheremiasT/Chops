
package com.stockflow.locations.service;

import com.stockflow.locations.dto.BranchRequest;
import com.stockflow.locations.dto.BranchResponse;
import com.stockflow.locations.dto.LocationRequest;
import com.stockflow.locations.dto.LocationResponse;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Verify default areas and the rules that protect required storage locations. */
class LocationServiceTest {

    private LocationService service;

    /** Prepara datos y servicios independientes para cada prueba. */
    @BeforeEach
    void setUp() {
        service = new LocationService();
    }

    /** Registra una sucursal con sus áreas iniciales. */
    private BranchResponse createBranch(String name) {
        return service.createBranch(
                new BranchRequest(
                        name,
                        "Lima, Peru",
                        true
                )
        );
    }

    /** Comprueba el alta de la sucursal con sus áreas iniciales. */
    @Test
    void createsDefaultLocations() {
        BranchResponse branch = createBranch("Main Store");

        List<LocationResponse> locations =
                service.findLocations();

        assertEquals(1L, branch.id());
        assertEquals(2, locations.size());

        assertTrue(locations.stream().anyMatch(location ->
                location.branchId().equals(branch.id())
                        && location.type().equals("exhibition")
                        && location.active()
        ));

        assertTrue(locations.stream().anyMatch(location ->
                location.branchId().equals(branch.id())
                        && location.type().equals("warehouse")
                        && location.active()
        ));
    }

    /** Verifica el rechazo de una sucursal con nombre duplicado. */
    @Test
    void rejectsDuplicateBranch() {
        createBranch("Main Store");

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> createBranch("main store")
        );

        assertEquals(
                HttpStatus.CONFLICT,
                error.getStatusCode()
        );
    }

    /** Comprueba que se protejan las áreas obligatorias al borrar. */
    @Test
    void keepsRequiredLocation() {
        createBranch("Main Store");

        long exhibitionId = service.findLocations()
                .stream()
                .filter(location ->
                        location.type().equals("exhibition")
                )
                .findFirst()
                .orElseThrow()
                .id();

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteLocation(exhibitionId)
        );

        assertEquals(
                HttpStatus.CONFLICT,
                error.getStatusCode()
        );

        assertEquals(2, service.findLocations().size());
    }

    /** Verifica el ciclo de alta y baja de una ubicación adicional. */
    @Test
    void addsAndRemovesLocation() {
        BranchResponse branch = createBranch("Main Store");

        LocationResponse extra = service.createLocation(
                new LocationRequest(
                        "Back Storage",
                        "Additional reserve storage",
                        "warehouse",
                        branch.id(),
                        true
                )
        );

        assertEquals(3, service.findLocations().size());

        service.deleteLocation(extra.id());

        assertEquals(2, service.findLocations().size());
    }

    /** Comprueba la unicidad del nombre de ubicación dentro de la sucursal. */
    @Test
    void rejectsDuplicateLocation() {
        BranchResponse branch = createBranch("Main Store");

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.createLocation(
                        new LocationRequest(
                                "warehouse",
                                "Duplicate",
                                "warehouse",
                                branch.id(),
                                true
                        )
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                error.getStatusCode()
        );
    }

    /** Comprueba que la sucursal conserve un almacén activo. */
    @Test
    void keepsWarehouseActive() {
        createBranch("Main Store");

        LocationResponse warehouse =
                service.findLocations()
                        .stream()
                        .filter(location ->
                                location.type().equals("warehouse")
                        )
                        .findFirst()
                        .orElseThrow();

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.updateLocation(
                        warehouse.id(),
                        new LocationRequest(
                                warehouse.name(),
                                warehouse.description(),
                                warehouse.type(),
                                warehouse.branchId(),
                                false
                        )
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                error.getStatusCode()
        );
    }

    /** Comprueba que el área de exhibición pertenezca a una sucursal. */
    @Test
    void exhibitionNeedsBranch() {
        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.createLocation(
                        new LocationRequest(
                                "Exhibition",
                                "",
                                "exhibition",
                                null,
                                true
                        )
                )
        );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                error.getStatusCode()
        );
    }
}
