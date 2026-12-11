import { physicalSale } from "./physicalSale";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import type { CartLine } from "./applySale";
import type { InventoryState, Item } from "./catalog";
import { Context } from "./operationsHook";
import { getItems, watchItems } from "./products";
import { activeLocations, listLocations } from "./locations";
import { move, type StockAction } from "./physicalMovement";
import type { LocatedStock } from "./migrateStock";
import { stock, persist } from "./stockLedger";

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
  /** Ausente en historiales anteriores a los comprobantes explícitos. */
  receiptId?: string | null;
  unitCents?: number;
  previous?: number;
  counted?: number;
};

/** Estado y acciones compartidos por las pantallas que usan inventario demo. */
export type OperationApi = {
  balances: InventoryState;
  physical: LocatedStock["balances"];
  operations: LocatedStock["operations"];
  items: Item[];
  register: (input: StockAction) => string | null;
  sell: (
    lines: readonly CartLine[], locationId?: number,
  ) => { id: string; createdAt: string } | string;
  reportLoss: (
    sku: string,
    locationId: number,
    quantity: number,
    reason: LossReason,
    note: string,
  ) => string | null;
  countStock: (
    sku: string,
    locationId: number,
    counted: number,
    note: string,
  ) => string | null;
};


export function OperationsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(stock);
  const items = useSyncExternalStore(watchItems, getItems, getItems);
  const locations = listLocations();
  const balances: InventoryState = Object.fromEntries(items.map(item => {
    const total = { exhibition: 0, warehouse: 0 };
    for (const loc of locations) total[loc.type] += state.balances[item.sku]?.[loc.id] ?? 0;
    return [item.sku, total];
  }));

  function commit(next: LocatedStock) {
    persist(next);
    setState(next);
  }

  function nextNumber() {
    return 1 + stock().operations.reduce((highest, op) => {
      const match = /^MOV-(\d+)$/.exec(op.id);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
  }

  function prepare(current: LocatedStock, action: StockAction, number: number, date: string) {
    return move(current, action, activeLocations(), new Set(getItems().map(i => i.sku)), date,
      "MOV-" + String(number).padStart(4, "0"));
  }

  function register(action: StockAction) {
    const next = prepare(stock(), action, nextNumber(), new Date().toISOString());
    if (typeof next === "string") return next;
    commit(next);
    return null;
  }

  function sell(lines: readonly CartLine[], locationId = 1) {
    const sale = physicalSale(stock(), lines, locationId, activeLocations(), getItems(), nextNumber(), new Date().toISOString());
    if (typeof sale === "string") return sale;
    commit(sale.draft);
    return { id: sale.id, createdAt: sale.createdAt };
  }

  function reportLoss(sku: string, locationId: number, quantity: number, reason: LossReason, note: string) {
    const next = prepare(stock(), { kind: "out", sku, from: locationId, quantity,
      reason: [reason, note.trim()].filter(Boolean).join(" — ") }, nextNumber(), new Date().toISOString());
    if (typeof next === "string") return next;
    const [entry, ...rest] = next.operations;
    commit({ ...next, operations: [{ ...entry, kind: "loss" }, ...rest] });
    return null;
  }

  function countStock(sku: string, locationId: number, counted: number, note: string) {
    if (!Number.isSafeInteger(counted) || counted < 0) return "Enter a valid physical count.";
    const previous = stock().balances[sku]?.[locationId] ?? 0;
    if (previous === counted) return "Physical count matches recorded stock. No adjustment needed.";
    const next = prepare(stock(), { kind: counted > previous ? "in" : "out", sku, from: locationId,
      to: locationId, quantity: Math.abs(counted - previous),
      reason: ["Unexplained inventory difference", note.trim()].filter(Boolean).join(" — ") }, nextNumber(), new Date().toISOString());
    if (typeof next === "string") return next;
    const [entry, ...rest] = next.operations;
    commit({ ...next, operations: [{ ...entry, kind: "count", counted, previous }, ...rest] });
    return null;
  }

  const api: OperationApi = { balances, physical: state.balances, operations: state.operations,
    items, register, sell, reportLoss, countStock };
  return <Context.Provider value={api}>{children}</Context.Provider>;
}
