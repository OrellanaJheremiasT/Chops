import type { CartLine } from "./applySale";
import type { StorageLocation } from "../api/locations";
import type { Item } from "./catalog";
import type { LocatedStock } from "./migrateStock";
import { move } from "./physicalMovement.ts";

/** La venta entrega el lote completo solo después de validar la última línea. */
export function physicalSale(stock: LocatedStock, lines: readonly CartLine[], locationId: number,
  locations: StorageLocation[], items: Item[], first: number, createdAt: string) {
  if (!lines.length) return "Add at least one product to the cart.";
  if (!locations.some(loc => loc.active && loc.id === locationId && loc.type === "exhibition")) return "Choose valid locations.";
  const id = "CH-" + String(first).padStart(4, "0");
  const prices = new Map(items.map(item => [item.sku, Math.round(item.price * 100)]));
  const skus = new Set(prices.keys());
  let draft = stock;
  let totalCents = 0;
  for (const [index, line] of lines.entries()) {
    const next = move(draft, { ...line, kind: "out", from: locationId, reason: id }, locations, skus,
      createdAt, "MOV-" + String(first + index).padStart(4, "0"));
    if (typeof next === "string") return next;
    const price = prices.get(line.sku);
    if (price === undefined) return "Choose a product and a positive whole quantity.";
    totalCents += price * line.quantity;
    if (!Number.isSafeInteger(totalCents)) return "Sale amount exceeds the supported limit.";
    const [exit, ...rest] = next.operations;
    draft = { ...next, operations: [{ ...exit, receiptId: id, unitCents: price }, ...rest] };
  }
  return { draft, id, createdAt };
}
