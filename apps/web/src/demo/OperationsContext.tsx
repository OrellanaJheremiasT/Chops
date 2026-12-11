import { physicalSale } from "./physicalSale";
import { useSyncExternalStore, type ReactNode } from "react";
import type { CartLine } from "./applySale";
import type { InventoryState, Item } from "./catalog";
import { Context } from "./operationsHook";
import { getItems, watchItems } from "./products";
import { activeLocations, listLocations, watchLocations, locationRevision } from "./locations";
import { move, type StockAction } from "./physicalMovement";
import type { LocatedStock } from "./migrateStock";
import { stock, transact, watchStock } from "./stockLedger";

export type { Item };

/** Áreas entre las que se distribuyen las existencias demo. */
export type Area = "exhibition" | "warehouse";

/** Tipo de operación registrada en el historial. */
export type OperationKind = "in" | "out" | "transfer" | "loss" | "count";

/** Motivos disponibles para registrar una merma. */
export type LossReason =
  | "Expired"
  | "Quality"
  | "Damaged"
  | "Confirmed Theft"
  | "Other";

/** Movimiento registrado con su origen, destino y motivo. */
export type Operation = {
  id: string;
  createdAt: string;
  kind: OperationKind;
  sku: string;
  quantity: number;
  from: Area | null;
  to: Area | null;
  reason: string;
  fromLocationId?: number | null;
  toLocationId?: number | null;
  /** Ausente en historiales anteriores a los comprobantes explícitos. */
  receiptId?: string | null;
  unitCents?: number;
  previous?: number;
  counted?: number;
};

/** Estado y acciones compartidos por las pantallas que usan inventario demo. */
export type OperationApi = {
  balances: InventoryState;
  locations: ReturnType<typeof listLocations>;
  physical: LocatedStock["balances"];
  operations: LocatedStock["operations"];
  items: Item[];
  register: (input: StockAction) => Promise<string | null>;
  sell: (
    lines: readonly CartLine[], locationId: number, quoted: ReadonlyMap<string, number>,
  ) => Promise<{ id: string; createdAt: string } | string>;
  reportLoss: (
    sku: string,
    locationId: number,
    quantity: number,
    reason: LossReason,
    note: string,
  ) => Promise<string | null>;
  countStock: (
    sku: string,
    locationId: number,
    counted: number,
    note: string,
    expected: number,
  ) => Promise<string | null>;
};


export function OperationsProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(watchStock, stock, stock);
  const items = useSyncExternalStore(watchItems, getItems, getItems);
  useSyncExternalStore(watchLocations, locationRevision, locationRevision);
  const locations = listLocations();
  const balances: InventoryState = Object.fromEntries(items.map(item => {
    const total = { exhibition: 0, warehouse: 0 };
    for (const loc of locations) total[loc.type] += state.balances[item.sku]?.[loc.id] ?? 0;
    return [item.sku, total];
  }));

  function nextNumber(current: LocatedStock) {
    return 1 + current.operations.reduce((highest, op) => {
      const match = /^MOV-(\d+)$/.exec(op.id);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
  }

  function prepare(current: LocatedStock, action: StockAction) {
    return move(current, action, activeLocations(), new Set(getItems().map(i => i.sku)),
      new Date().toISOString(), "MOV-" + String(nextNumber(current)).padStart(4, "0"));
  }

  function register(action: StockAction) {
    return transact(current => {
      const next = prepare(current, action);
      return typeof next === "string" ? next : { next, result: null };
    });
  }

  function sell(lines: readonly CartLine[], locationId: number, quoted: ReadonlyMap<string, number>) {
    return transact(current => {
      const catalog = getItems();
      const prices = new Map(catalog.map(item => [item.sku, Math.round(item.price * 100)]));
      if (lines.some(line => !prices.has(line.sku) || prices.get(line.sku) !== quoted.get(line.sku))) {
        return "The catalog changed. Review the cart before paying.";
      }
      const sale = physicalSale(current, lines, locationId, activeLocations(), catalog,
        nextNumber(current), new Date().toISOString());
      if (typeof sale === "string") return sale;
      return { next: sale.draft, result: { id: sale.id, createdAt: sale.createdAt } };
    });
  }

  function reportLoss(sku: string, locationId: number, quantity: number, reason: LossReason, note: string) {
    return transact(current => {
      const next = prepare(current, { kind: "out", sku, from: locationId, quantity,
        reason: [reason, note.trim()].filter(Boolean).join(" — ") });
      if (typeof next === "string") return next;
      const [entry, ...rest] = next.operations;
      return { next: { ...next, operations: [{ ...entry, kind: "loss", receiptId: null }, ...rest] }, result: null };
    });
  }

  function countStock(sku: string, locationId: number, counted: number, note: string, expected: number) {
    return transact(current => {
      if (!Number.isSafeInteger(counted) || counted < 0) return "Enter a valid physical count.";
      const previous = current.balances[sku]?.[locationId] ?? 0;
      if (previous !== expected) return "Stock changed. Review the count before saving.";
      if (previous === counted) return "Physical count matches recorded stock. No adjustment needed.";
      const next = prepare(current, { kind: counted > previous ? "in" : "out", sku, from: locationId,
        to: locationId, quantity: Math.abs(counted - previous),
        reason: ["Unexplained inventory difference", note.trim()].filter(Boolean).join(" — ") });
      if (typeof next === "string") return next;
      const [entry, ...rest] = next.operations;
      return { next: { ...next, operations: [{ ...entry, kind: "count", counted, previous }, ...rest] }, result: null };
    });
  }

  const api: OperationApi = { balances, locations, physical: state.balances, operations: state.operations,
    items, register, sell, reportLoss, countStock };
  return <Context.Provider value={api}>{children}</Context.Provider>;
}
