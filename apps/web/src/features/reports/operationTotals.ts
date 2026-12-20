import type { Item } from "../../demo/catalog";
import type { Operation } from "../../demo/OperationsContext";

/** Una unidad puede entrar y salir varias veces en el mismo período. */
export function sumUnits(operations: readonly Pick<Operation, "quantity">[]) {
  return operations.reduce((sum, op) => sum + BigInt(op.quantity), 0n);
}

/** Las mermas y el resumen exportado usan los mismos costos de referencia en céntimos. */
export function lossAmount(losses: readonly Operation[], items: readonly Item[]) {
  const costs = new Map(items.map(item => [item.sku, BigInt(Math.round(item.cost * 100))]));
  const cents = losses.reduce((sum, op) => sum + BigInt(op.quantity) * (costs.get(op.sku) ?? 0n), 0n);
  return formatCents(cents);
}

export function formatCents(cents: bigint) {
  return `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
}

/** Solo historiales demo antiguos sin receiptId necesitan reconocer el formato del comprobante. */
export function saleTotals(operations: readonly Operation[]) {
  const sales = operations.filter(op => op.kind === "out" &&
    (op.receiptId === undefined ? /^CH-\d+$/.test(op.reason) : Boolean(op.receiptId)));
  const transactions = new Set(sales.map(op => op.receiptId ?? op.reason)).size;
  const revenue = sales.some(op => op.unitCents === undefined) ? null : sales.reduce(
    (total, op) => total + BigInt(op.unitCents ?? 0) * BigInt(op.quantity), 0n,
  );
  return { sales, transactions, revenue };
}
