import type { LocatedStock } from "./migrateStock";
import type { StorageLocation } from "../api/locations";

export type StockAction = {
  kind: "in" | "out" | "transfer";
  sku: string;
  quantity: number;
  from?: number;
  to?: number;
  reason?: string;
};

/** Prepara ambos extremos sobre una copia, incluso entre dos almacenes del mismo tipo. */
export function move(stock: LocatedStock, action: StockAction, active: StorageLocation[], skus: Set<string>, date: string, id: string) {
  const { sku, quantity, kind } = action;
  if (!skus.has(sku) || !Number.isSafeInteger(quantity) || quantity <= 0) {
    return "Choose a product and a positive whole quantity.";
  }
  const from = kind === "in" ? undefined : active.find(loc => loc.active && loc.id === action.from);
  const to = kind === "out" ? undefined : active.find(loc => loc.active && loc.id === action.to);
  if ((kind !== "in" && !from) || (kind !== "out" && !to)) return "Choose valid locations.";
  if (from && to && from.id === to.id) return "Source and destination must be different.";

  // Una transferencia conserva el total. Solo una entrada puede excederlo.
  if (kind === "in") {
    let capacity = Number.MAX_SAFE_INTEGER - quantity;
    for (const balances of Object.values(stock.balances)) {
      for (const units of Object.values(balances)) {
        capacity -= units ?? 0;
        if (capacity < 0) return "Stock quantity limit exceeded.";
      }
    }
  }
  const row = { ...stock.balances[sku] };
  if (from) {
    const available = row[from.id] ?? 0;
    if (quantity > available) return "Insufficient stock at the source location.";
    row[from.id] = available - quantity;
  }
  if (to) {
    const total = (row[to.id] ?? 0) + quantity;
    if (!Number.isSafeInteger(total)) return "Stock quantity limit exceeded.";
    row[to.id] = total;
  }
  const entry = {
    id, sku, quantity, kind, createdAt: date, reason: action.reason?.trim() ?? "",
    from: from?.type ?? null, to: to?.type ?? null,
    receiptId: null,
    fromLocationId: from?.id ?? null, toLocationId: to?.id ?? null,
  };
  return { ...stock, balances: { ...stock.balances, [sku]: row }, operations: [entry, ...stock.operations] };
}
