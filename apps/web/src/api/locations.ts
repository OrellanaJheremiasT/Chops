// Expose the same branch and storage-location operations for the HTTP client and the browser demo.
import { apiGet, apiRequest, demoMode } from "./client";

/** Distingue exhibición y almacén. */
export type LocationType = "exhibition" | "warehouse";

/** Representa una sucursal con su dirección y estado. */
export type Branch = {
  id: number;
  name: string;
  address: string;
  active: boolean;
};

/** Define los campos editables de la sucursal. */
export type BranchInput = Omit<Branch, "id">;

/** Identifica un área física y su relación con la sucursal. */
export type StorageLocation = {
  id: number;
  name: string;
  description: string;
  type: LocationType;
  branchId: number | null;
  active: boolean;
};

/** Describe los datos editables de una ubicación. */
export type LocationInput = Omit<StorageLocation, "id">;

export const locationsDemoMode = demoMode;

/** Obtiene las sucursales registradas. */
export async function listBranches(
  signal?: AbortSignal
): Promise<Branch[]> {
  if (locationsDemoMode) {
    const demo = await import("../demo/locations");
    return demo.listBranches();
  }

  return apiGet<Branch[]>("/api/v1/branches", signal);
}

/** Registra una sucursal con sus áreas iniciales. */
export async function createBranch(
  input: BranchInput
): Promise<Branch> {
  if (locationsDemoMode) {
    const demo = await import("../demo/locations");
    return demo.editCatalog(() => demo.createBranch(input));
  }

  return apiRequest<Branch>("/api/v1/branches", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Aplica los cambios de nombre, dirección o actividad de la sucursal. */
export async function updateBranch(
  id: number,
  input: BranchInput
): Promise<Branch> {
  if (locationsDemoMode) {
    const demo = await import("../demo/locations");
    return demo.editCatalog(() => demo.updateBranch(id, input));
  }

  return apiRequest<Branch>(`/api/v1/branches/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** Elimina la sucursal y sus ubicaciones asociadas. */
export async function deleteBranch(id: number): Promise<void> {
  if (locationsDemoMode) {
    const demo = await import("../demo/locations");
    return demo.editCatalog(() => demo.deleteBranch(id));
  }

  await apiRequest<void>(`/api/v1/branches/${id}`, {
    method: "DELETE",
  });
}

/** Obtiene las ubicaciones registradas. */
export async function listLocations(
  signal?: AbortSignal
): Promise<StorageLocation[]> {
  if (locationsDemoMode) {
    const demo = await import("../demo/locations");
    return demo.listLocations();
  }

  return apiGet<StorageLocation[]>("/api/v1/locations", signal);
}

/** Registra un área de almacenamiento o exhibición. */
export async function createLocation(
  input: LocationInput
): Promise<StorageLocation> {
  if (locationsDemoMode) {
    const demo = await import("../demo/locations");
    return demo.editCatalog(() => demo.createLocation(input));
  }

  return apiRequest<StorageLocation>("/api/v1/locations", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Aplica los cambios de la ubicación indicada. */
export async function updateLocation(
  id: number,
  input: LocationInput
): Promise<StorageLocation> {
  if (locationsDemoMode) {
    const demo = await import("../demo/locations");
    return demo.editCatalog(() => demo.updateLocation(id, input));
  }

  return apiRequest<StorageLocation>(
    `/api/v1/locations/${id}`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    }
  );
}

/** Elimina la ubicación identificada. */
export async function deleteLocation(
  id: number
): Promise<void> {
  if (locationsDemoMode) {
    const demo = await import("../demo/locations");
    return demo.editCatalog(() => demo.deleteLocation(id));
  }

  await apiRequest<void>(`/api/v1/locations/${id}`, {
    method: "DELETE",
  });
}
