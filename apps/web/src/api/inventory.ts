// Inventory quantities are scoped to a SKU and physical location. Use the demo operations context for simulated writes.
import { apiGet, apiRequest, demoMode } from "./client";
import type { LocationType } from "./locations";

export const inventoryDemoMode = demoMode;

/** Representa las unidades de una variante en una ubicación. */
export type InventoryBalance = {
  sku: string;
  locationId: number;
  branchId: number | null;
  locationType: LocationType;
  quantity: number;
};

/** Distingue la entrada, salida y transferencia de unidades. */
export type MovementKind = "IN" | "OUT" | "TRANSFER";

/** Describe el SKU, las unidades y las ubicaciones de una operación. */
export type MovementRequest = {
  kind: MovementKind;
  sku: string;
  fromLocationId: number | null;
  toLocationId: number | null;
  quantity: number;
  reason: string;
};

/** Añade identidad y fecha al movimiento registrado. */
export type InventoryMovement = MovementRequest & {
  id: number;
  createdAt: string;
};

/** Limita la consulta de historial por SKU o ubicación. */
type MovementFilters = {
  sku?: string;
  locationId?: number;
};

/** Consulta unidades por SKU y ubicación. */
export async function listBalances(
  signal?: AbortSignal,
): Promise<InventoryBalance[]> {
  if (inventoryDemoMode) return [];

  return apiGet<InventoryBalance[]>("/api/v1/inventory/balances", signal);
}

/** Consulta el historial de movimientos con los filtros indicados. */
export async function listMovements(
  filters: MovementFilters = {},
  signal?: AbortSignal,
): Promise<InventoryMovement[]> {
  if (inventoryDemoMode) return [];

  const params = new URLSearchParams();

  if (filters.sku?.trim()) {
    params.set("sku", filters.sku.trim());
  }

  if (filters.locationId !== undefined) {
    params.set("locationId", String(filters.locationId));
  }

  const query = params.toString();

  return apiGet<InventoryMovement[]>(
    `/api/v1/inventory/movements${query ? `?${query}` : ""}`,
    signal,
  );
}

/** Registra una entrada, salida o transferencia. */
export async function createMovement(
  input: MovementRequest,
  signal?: AbortSignal,
): Promise<InventoryMovement> {
  if (inventoryDemoMode) {
    throw new Error("The inventory API is unavailable in demo mode.");
  }

  return apiRequest<InventoryMovement>("/api/v1/inventory/movements", {
    method: "POST",
    body: JSON.stringify(input),
    signal,
  });
}
