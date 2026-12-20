import { hasStockAt, locationInUse, withStockLock } from "./stockLedger";
import type {
  Branch,
  BranchInput,
  LocationInput,
  LocationType,
  StorageLocation,
} from "../api/locations";
import { ApiError } from "../api/client";
import { readStorage } from "../utils/safeStorage";

let demoBranches: Branch[] = [
  {
    id: 1,
    name: "Main Store",
    address: "Lima, Peru",
    active: true,
  },
];

let demoLocations: StorageLocation[] = [
  {
    id: 1,
    name: "Exhibition",
    description: "Products displayed for customers",
    type: "exhibition",
    branchId: 1,
    active: true,
  },
  {
    id: 2,
    name: "Warehouse",
    description: "Reserve inventory",
    type: "warehouse",
    branchId: 1,
    active: true,
  },
];

let nextBranchId = 2;
let nextLocationId = 3;

const seedBranches = structuredClone(demoBranches);
const seedLocations = structuredClone(demoLocations);
let saved: string | null | undefined;
const listeners = new Set<() => void>();
const storageKey = "chops-locations-demo-v1";

/** Comprueba los identificadores que pueden referenciar sucursales y ubicaciones. */
function validId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

/** Valida una sucursal recuperada del navegador. */
function isBranch(value: unknown): value is Branch {
  if (!value || typeof value !== "object") return false;

  return (
    "id" in value && validId(value.id) &&
    "name" in value && typeof value.name === "string" &&
    "address" in value && typeof value.address === "string" &&
    "active" in value && typeof value.active === "boolean"
  );
}

/** Valida el área física y permite almacenes centrales sin sucursal. */
function isLocation(value: unknown): value is StorageLocation {
  if (!value || typeof value !== "object") return false;

  return (
    "id" in value && validId(value.id) &&
    "name" in value && typeof value.name === "string" &&
    "description" in value && typeof value.description === "string" &&
    "active" in value && typeof value.active === "boolean" &&
    "type" in value &&
    (value.type === "warehouse" || value.type === "exhibition") &&
    "branchId" in value &&
    (validId(value.branchId) ||
      (value.branchId === null && value.type === "warehouse"))
  );
}

/** Guarda el catálogo y sus contadores juntos para evitar reutilizar IDs borrados. */
function saveLocations(): void {
  const raw = JSON.stringify({
    branches: demoBranches,
    locations: demoLocations,
    nextBranchId,
    nextLocationId,
  });
  localStorage.setItem(storageKey, raw);
  saved = raw;
  for (const listener of listeners) listener();
}

/** Recupera el catálogo únicamente si sus referencias e identificadores son coherentes. */
function loadLocations(): void {
  const raw = readStorage(storageKey);
  if (raw === saved) return;
  if (raw === null) {
    demoBranches = structuredClone(seedBranches);
    demoLocations = structuredClone(seedLocations);
    nextBranchId = 2;
    nextLocationId = 3;
    saved = null;
    return;
  }

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("El catálogo demo de ubicaciones contiene datos ilegibles.");
  }

  if (
    !data || typeof data !== "object" ||
    !("branches" in data) || !Array.isArray(data.branches) ||
    !data.branches.every(isBranch) ||
    !("locations" in data) || !Array.isArray(data.locations) ||
    !data.locations.every(isLocation) ||
    !("nextBranchId" in data) || !validId(data.nextBranchId) ||
    !("nextLocationId" in data) || !validId(data.nextLocationId)
  ) {
    throw new Error("El catálogo demo de ubicaciones tiene un formato inválido.");
  }

  const branches: Branch[] = data.branches;
  const locations: StorageLocation[] = data.locations;
  const branchIds = new Set(branches.map(branch => branch.id));
  const locationIds = new Set(locations.map(location => location.id));
  const nextBranch = data.nextBranchId;
  const nextLocation = data.nextLocationId;

  if (
    branchIds.size !== branches.length ||
    locationIds.size !== locations.length ||
    branches.some(branch => branch.id >= nextBranch) ||
    locations.some(location =>
      location.id >= nextLocation ||
      (location.branchId !== null && !branchIds.has(location.branchId))
    )
  ) {
    throw new Error("El catálogo demo contiene IDs duplicados o referencias inválidas.");
  }

  demoBranches = branches;
  demoLocations = locations;
  nextBranchId = nextBranch;
  nextLocationId = nextLocation;
  saved = raw;
}


/** Comprueba la unicidad del nombre de la sucursal. */
function assertBranchName(name: string, exceptId = 0) {
  if (
    demoBranches.some(
      (branch) =>
        branch.id !== exceptId &&
        branch.name.toLowerCase() === name.toLowerCase()
    )
  ) {
    throw new ApiError(409, "A branch with this name already exists");
  }
}

/** Valida el tipo, la sucursal y la unicidad del nombre dentro de esa sucursal. */
function checkLocation(location: StorageLocation, exceptId = 0) {
  if (location.type === "exhibition" && location.branchId === null) {
    throw new ApiError(400, "Exhibition must belong to a branch");
  }

  if (
    location.branchId !== null &&
    !demoBranches.some((branch) => branch.id === location.branchId)
  ) {
    throw new ApiError(404, "Branch not found");
  }

  if (
    demoLocations.some(
      (item) =>
        item.id !== exceptId &&
        item.branchId === location.branchId &&
        item.name.toLowerCase() === location.name.toLowerCase()
    )
  ) {
    throw new ApiError(409, "Location name already exists in this branch");
  }
}

/** Verifica que la sucursal conserve exhibición y almacén activos tras el cambio. */
function requireBranchAreas(
  branchId: number | null,
  candidate: StorageLocation[]
) {
  if (branchId === null) return;

  const hasType = (type: LocationType) =>
    candidate.some(
      (location) =>
        location.branchId === branchId &&
        location.type === type &&
        location.active
    );

  if (!hasType("exhibition") || !hasType("warehouse")) {
    throw new ApiError(
      409,
      "Each branch must retain an active exhibition and warehouse"
    );
  }
}

/** Devuelve una copia de las sucursales registradas. */
export function listBranches(): Branch[] {
  loadLocations();
  return structuredClone(demoBranches);
}

/** Registra una sucursal junto con sus dos áreas iniciales. */
export function createBranch(input: BranchInput): Branch {
  const name = input.name.trim();
  assertBranchName(name);

  const branch: Branch = {
    ...input,
    id: nextBranchId++,
    name,
  };

  demoBranches.push(branch);
  demoLocations.push(
    {
      id: nextLocationId++,
      name: "Exhibition",
      description: "Products displayed for customers",
      type: "exhibition",
      branchId: branch.id,
      active: true,
    },
    {
      id: nextLocationId++,
      name: "Warehouse",
      description: "Reserve inventory",
      type: "warehouse",
      branchId: branch.id,
      active: true,
    }
  );

  saveLocations();
  return structuredClone(branch);
}

/** Aplica los cambios de nombre, dirección o actividad de la sucursal. */
export function updateBranch(id: number, input: BranchInput): Branch {
  const index = demoBranches.findIndex((branch) => branch.id === id);

  if (index === -1) {
    throw new ApiError(404, "Branch not found");
  }

  const name = input.name.trim();
  assertBranchName(name, id);
  if (!input.active && demoLocations.some(loc => loc.branchId === id && hasStockAt(loc.id))) {
    throw new ApiError(409, "Cannot deactivate a branch with stock");
  }

  const updated: Branch = {
    ...input,
    id,
    name,
  };

  demoBranches[index] = updated;
  saveLocations();
  return structuredClone(updated);
}

/** Elimina la sucursal y sus ubicaciones asociadas. */
export function deleteBranch(id: number): void {
  const index = demoBranches.findIndex((branch) => branch.id === id);

  if (index === -1) {
    throw new ApiError(404, "Branch not found");
  }

  if (demoLocations.some(loc => loc.branchId === id && locationInUse(loc.id))) {
    throw new ApiError(409, "Location has stock or movement history");
  }
  demoBranches.splice(index, 1);
  demoLocations = demoLocations.filter((location) => location.branchId !== id);
  saveLocations();
}

/** Devuelve una copia de las ubicaciones registradas. */
export function listLocations(): StorageLocation[] {
  loadLocations();
  return structuredClone(demoLocations);
}

/** Registra un área de almacenamiento o exhibición. */
export function createLocation(input: LocationInput): StorageLocation {
  const created: StorageLocation = {
    ...input,
    id: nextLocationId,
    name: input.name.trim(),
  };

  checkLocation(created);

  demoLocations.push(created);
  nextLocationId++;
  saveLocations();
  return structuredClone(created);
}

/** Comprueba las áreas de ambas sucursales cuando una ubicación cambia de sede. */
export function updateLocation(
  id: number,
  input: LocationInput
): StorageLocation {
  const previous = demoLocations.find((item) => item.id === id);

  if (!previous) {
    throw new ApiError(404, "Location not found");
  }

  const updated: StorageLocation = {
    ...input,
    id,
    name: input.name.trim(),
  };

  if ((updated.type !== previous.type || updated.branchId !== previous.branchId) && locationInUse(id)) {
    throw new ApiError(409, "Location has stock or movement history");
  }
  if (!updated.active && hasStockAt(id)) throw new ApiError(409, "Cannot deactivate a location with stock");
  checkLocation(updated, id);

  const candidate = demoLocations.map((item) =>
    item.id === id ? updated : item
  );

  requireBranchAreas(previous.branchId, candidate);
  requireBranchAreas(updated.branchId, candidate);

  demoLocations = candidate;
  saveLocations();
  return structuredClone(updated);
}

/** Elimina la ubicación si su sucursal conserva las áreas activas requeridas. */
export function deleteLocation(id: number): void {
  const previous = demoLocations.find((location) => location.id === id);

  if (!previous) {
    throw new ApiError(404, "Location not found");
  }

  if (locationInUse(id)) throw new ApiError(409, "Location has stock or movement history");
  const candidate = demoLocations.filter((location) => location.id !== id);
  requireBranchAreas(previous.branchId, candidate);

  demoLocations = candidate;
  saveLocations();
}
export function activeLocations() {
  return listLocations().filter(loc => loc.active && (loc.branchId === null ||
    demoBranches.some(branch => branch.id === loc.branchId && branch.active)));
}

/** El historial conserva el nombre de las ubicaciones que ya no admiten movimientos. */
export function locationOptions({ includeInactive = false } = {}) {
  const locations = includeInactive ? listLocations() : activeLocations();
  return locations.map(loc => ({
    value: String(loc.id),
    label: [demoBranches.find(b => b.id === loc.branchId)?.name, loc.name].filter(Boolean).join(" · "),
  }));
}


export function editCatalog<T>(change: () => T): Promise<T> {
  return withStockLock(() => {
    loadLocations();
    try {
      return change();
    } catch (error) {
      // Un fallo de escritura puede ocurrir después de modificar los arreglos en memoria.
      saved = undefined;
      loadLocations();
      throw error;
    }
  });
}

export function locationRevision() {
  return readStorage(storageKey);
}

export function watchLocations(listener: () => void) {
  listeners.add(listener);
  function refresh(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) listener();
  }
  window.addEventListener("storage", refresh);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", refresh);
  };
}
