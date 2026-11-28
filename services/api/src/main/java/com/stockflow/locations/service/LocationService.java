
package com.stockflow.locations.service;

import com.stockflow.locations.dto.BranchRequest;
import com.stockflow.locations.dto.BranchResponse;
import com.stockflow.locations.dto.LocationRequest;
import com.stockflow.locations.dto.LocationResponse;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

/** Branches start with an exhibition and a warehouse. Later location changes must preserve both active areas. */
@Service
public class LocationService {

    /** Sucursales en memoria indexadas por su identificador. */
    private final Map<Long, BranchResponse> branches =
            new LinkedHashMap<>();

    /** Ubicaciones en memoria indexadas por su identificador. */
    private final Map<Long, LocationResponse> locations =
            new LinkedHashMap<>();

    private long nextBranchId = 1;
    private long nextLocationId = 1;

    // BRANCHES

    /** Obtiene las sucursales registradas. */
    public synchronized List<BranchResponse> findBranches() {
        return List.copyOf(branches.values());
    }

    /** Busca una sucursal por su identificador. */
    public synchronized BranchResponse findBranch(long id) {
        BranchResponse branch = branches.get(id);

        if (branch == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Branch not found"
            );
        }

        return branch;
    }

    /** Registra una sucursal con sus áreas iniciales. */
    public synchronized BranchResponse createBranch(
            BranchRequest request
    ) {
        String name = request.name().trim();
        String address = request.address().trim();

        checkBranchName(name, -1);

        long branchId = nextBranchId++;

        BranchResponse branch = new BranchResponse(
                branchId,
                name,
                address,
                request.active()
        );

        branches.put(branchId, branch);

        addDefaultArea(
                branchId,
                "Exhibition",
                "Products displayed for customers",
                "exhibition"
        );

        addDefaultArea(
                branchId,
                "Warehouse",
                "Reserve inventory",
                "warehouse"
        );

        return branch;
    }

    /** Aplica los cambios de nombre, dirección o actividad de la sucursal. */
    public synchronized BranchResponse updateBranch(
            long id,
            BranchRequest request
    ) {
        findBranch(id);

        String name = request.name().trim();
        checkBranchName(name, id);

        BranchResponse updated = new BranchResponse(
                id,
                name,
                request.address().trim(),
                request.active()
        );

        branches.put(id, updated);
        return updated;
    }

    // NEW: Delete a branch and all its storage locations.
    /** Elimina la sucursal y sus ubicaciones asociadas. */
    public synchronized void deleteBranch(long id) {
        findBranch(id);

        locations.entrySet().removeIf(
                entry -> Objects.equals(
                        entry.getValue().branchId(),
                        id
                )
        );

        branches.remove(id);
    }

    /** Comprueba la unicidad del nombre de la sucursal. */
    private void checkBranchName(
            String name,
            long exceptId
    ) {
        boolean exists = branches.values().stream()
                .anyMatch(branch ->
                        branch.id() != exceptId &&
                        branch.name().equalsIgnoreCase(name)
                );

        if (exists) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A branch with this name already exists"
            );
        }
    }

    /** Crea una de las áreas iniciales de la sucursal. */
    private void addDefaultArea(
            long branchId,
            String name,
            String description,
            String type
    ) {
        long id = nextLocationId++;

        locations.put(
                id,
                new LocationResponse(
                        id,
                        name,
                        description,
                        type,
                        branchId,
                        true
                )
        );
    }

    // STORAGE LOCATIONS

    public synchronized List<LocationResponse>
    /** Obtiene las ubicaciones registradas. */
    findLocations() {
        return List.copyOf(locations.values());
    }

    /** Busca una ubicación por su identificador. */
    public synchronized LocationResponse findLocation(
            long id
    ) {
        LocationResponse location = locations.get(id);

        if (location == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Storage location not found"
            );
        }

        return location;
    }

    /** Registra un área de almacenamiento o exhibición. */
    public synchronized LocationResponse createLocation(
            LocationRequest request
    ) {
        long id = nextLocationId;

        LocationResponse created =
                buildLocation(id, request);

        checkLocationName(
                created.name(),
                created.branchId(),
                -1
        );

        locations.put(id, created);
        nextLocationId++;

        return created;
    }

    /** Aplica los cambios de la ubicación indicada. */
    public synchronized LocationResponse updateLocation(
            long id,
            LocationRequest request
    ) {
        LocationResponse previous = findLocation(id);

        LocationResponse updated =
                buildLocation(id, request);

        checkLocationName(
                updated.name(),
                updated.branchId(),
                id
        );

        // Validate a proposed location set before it becomes visible to readers.
        Map<Long, LocationResponse> candidate =
                new LinkedHashMap<>(locations);

        candidate.put(id, updated);

        requireBranchAreas(
                previous.branchId(),
                candidate
        );

        if (!Objects.equals(
                previous.branchId(),
                updated.branchId()
        )) {
            requireBranchAreas(
                    updated.branchId(),
                    candidate
            );
        }

        locations.put(id, updated);
        return updated;
    }

    /** Elimina la ubicación identificada. */
    public synchronized void deleteLocation(long id) {
        LocationResponse existing = findLocation(id);

        Map<Long, LocationResponse> candidate =
                new LinkedHashMap<>(locations);

        candidate.remove(id);

        requireBranchAreas(
                existing.branchId(),
                candidate
        );

        locations.remove(id);
    }

    /** Normaliza el tipo y comprueba la relación con la sucursal. */
    private LocationResponse buildLocation(
            long id,
            LocationRequest request
    ) {
        String type = request.type()
                .trim()
                .toLowerCase(Locale.ROOT);

        Long branchId = request.branchId();

        if (!type.equals("exhibition")
                && !type.equals("warehouse")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid location type"
            );
        }

        if (type.equals("exhibition") && branchId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Exhibition must belong to a branch"
            );
        }

        if (branchId != null) {
            findBranch(branchId);
        }

        return new LocationResponse(
                id,
                request.name().trim(),
                request.description() == null
                        ? ""
                        : request.description().trim(),
                type,
                branchId,
                request.active()
        );
    }

    /** Comprueba la unicidad del nombre dentro de la sucursal. */
    private void checkLocationName(
            String name,
            Long branchId,
            long exceptId
    ) {
        boolean exists = locations.values().stream()
                .anyMatch(location ->
                        location.id() != exceptId &&
                        Objects.equals(
                                location.branchId(),
                                branchId
                        ) &&
                        location.name().equalsIgnoreCase(name)
                );

        if (exists) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Location name already exists in this branch"
            );
        }
    }

    /** Verifica que la sucursal conserve exhibición y almacén activos. */
    private void requireBranchAreas(
            Long branchId,
            Map<Long, LocationResponse> candidate
    ) {
        if (branchId == null) {
            return;
        }

        boolean hasExhibition = candidate.values().stream()
                .anyMatch(location ->
                        Objects.equals(location.branchId(), branchId)
                                && location.active()
                                && location.type().equals("exhibition")
                );

        boolean hasWarehouse = candidate.values().stream()
                .anyMatch(location ->
                        Objects.equals(location.branchId(), branchId)
                                && location.active()
                                && location.type().equals("warehouse")
                );

        if (!hasExhibition || !hasWarehouse) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Each branch must retain an active exhibition and warehouse"
            );
        }
    }
}
