import { apiGet, apiRequest, demoMode } from "./client";

type CountRequest = {
  sku: string;
  locationId: number;
  expected: number;
  counted: number;
  note: string;
};

type StockCount = {
  id: number;
  sku: string;
  createdAt: string;
  fromLocationId: number | null;
  toLocationId: number | null;
  previous: number;
  counted: number;
  reason: string;
};

function checkCount(row: StockCount) {
  const increase = row.counted > row.previous;
  const location = increase ? row.toLocationId : row.fromLocationId;
  if (!Number.isSafeInteger(row.id) || row.id <= 0 || typeof row.sku !== "string" ||
      !Number.isFinite(Date.parse(row.createdAt)) || typeof row.reason !== "string" ||
      !Number.isSafeInteger(row.previous) || row.previous < 0 ||
      !Number.isSafeInteger(row.counted) || row.counted < 0 || row.counted === row.previous ||
      !location || !Number.isSafeInteger(location) || location < 1 ||
      (increase ? row.fromLocationId : row.toLocationId) !== null) {
    throw new Error("Invalid count response");
  }
  return row;
}

export async function listCounts(signal: AbortSignal) {
  const counts = await apiGet<StockCount[]>("/api/v1/inventory/counts", signal);
  return counts.map(checkCount);
}

export async function createCount(input: CountRequest) {
  if (demoMode) throw new Error("Counts API unavailable in demo mode");
  return checkCount(await apiRequest<StockCount>("/api/v1/inventory/counts", {
    method: "POST", body: JSON.stringify(input),
  }));
}
