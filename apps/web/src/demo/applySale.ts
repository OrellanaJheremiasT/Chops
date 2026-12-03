import { applyMovement } from "./applyMovement.ts";
import type { Operation } from "./OperationsContext";
import type { InventoryState } from "./catalog";

/** Una línea del carrito indica cuántas unidades deben salir de exhibición. */
export type CartLine = { sku: string; quantity: number };

/** Prepara las salidas en una copia. Solo entrega el lote si todas las líneas tienen stock. */
export function applySale(balances: InventoryState, lines: readonly CartLine[], firstId: number, createdAt: string) {
  if (!lines.length) return "Add at least one product to the cart.";

  const id = `CH-${String(firstId).padStart(4, "0")}`;
  let updated = balances;
  const exits: Operation[] = [];
  for (const { sku, quantity } of lines) {
    const action = { kind: "out", from: "exhibition", sku, quantity } as const;
    const result = applyMovement(updated, action);
    if (typeof result === "string") return result;
    updated = result.updated;
    exits.push({
      ...action, to: null, reason: id, createdAt,
      id: `MOV-${String(firstId + exits.length).padStart(4, "0")}`,
    });
  }
  return { id, createdAt, updated, exits };
}
