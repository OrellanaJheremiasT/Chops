import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

import { applyMovement, isStockArea, type DemoMovement } from "./applyMovement";
import { applySale, type CartLine } from "./applySale";
import { initialBalances as initial } from "./catalog";
import type { InventoryState, Item } from "./catalog";
import { Context } from "./operationsHook";
import { getItems, watchItems } from "./products";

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
  previous?: number;
  counted?: number;
};

/** Estado y acciones compartidos por las pantallas que usan inventario demo. */
export type OperationApi = {
  balances: InventoryState;
  operations: Operation[];
  items: Item[];
  register: (input: DemoMovement) => string | null;
  sell: (
    lines: readonly CartLine[],
  ) => { id: string; createdAt: string } | string;
  reportLoss: (
    sku: string,
    area: Area,
    quantity: number,
    reason: LossReason,
    note: string,
  ) => string | null;
  countStock: (
    sku: string,
    area: Area,
    counted: number,
    note: string,
  ) => string | null;
};

/** Saldos e historial que se guardan juntos en el navegador. */
type SavedState = {
  balances: InventoryState;
  operations: Operation[];
};

const STORAGE_KEY = "chops-operations-demo-v1";

/** Comprueba que una cantidad sea un entero positivo representable con precisión. */
function positive(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

/** Valida tanto los SKU iniciales como las variantes añadidas al catálogo. */
function validStock(value: unknown): value is InventoryState {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  if (!Object.keys(initial).every(sku => Object.hasOwn(value, sku))) {
    return false;
  }

  return Object.values(value).every((balance: unknown) => {
    if (!balance || typeof balance !== "object") return false;

    return (
      "exhibition" in balance &&
      typeof balance.exhibition === "number" &&
      Number.isSafeInteger(balance.exhibition) &&
      balance.exhibition >= 0 &&
      "warehouse" in balance &&
      typeof balance.warehouse === "number" &&
      Number.isSafeInteger(balance.warehouse) &&
      balance.warehouse >= 0
    );
  });
}

/** Valida una operación recuperada del almacenamiento del navegador. */
function validOperation(value: unknown): value is Operation {
  if (!value || typeof value !== "object") return false;

  return (
    "id" in value &&
    typeof value.id === "string" &&
    "createdAt" in value &&
    typeof value.createdAt === "string" &&
    "kind" in value &&
    typeof value.kind === "string" &&
    ["in", "out", "transfer", "loss", "count"].includes(value.kind) &&
    "sku" in value &&
    typeof value.sku === "string" &&
    "quantity" in value &&
    typeof value.quantity === "number" &&
    positive(value.quantity) &&
    "from" in value &&
    (value.from === null || isStockArea(value.from)) &&
    "to" in value &&
    (value.to === null || isStockArea(value.to)) &&
    "reason" in value &&
    typeof value.reason === "string" &&
    (!("previous" in value) ||
      (typeof value.previous === "number" &&
        Number.isSafeInteger(value.previous) &&
        value.previous >= 0)) &&
    (!("counted" in value) ||
      (typeof value.counted === "number" &&
        Number.isSafeInteger(value.counted) &&
        value.counted >= 0))
  );
}

/** Recupera la última operación confirmada junto con sus saldos. */
function loadSavedState(): SavedState {
  const fallback: SavedState = {
    balances: structuredClone(initial),
    operations: [],
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const data: unknown = JSON.parse(raw);
    if (
      !data ||
      typeof data !== "object" ||
      !("balances" in data) ||
      !validStock(data.balances) ||
      !("operations" in data) ||
      !Array.isArray(data.operations) ||
      !data.operations.every(validOperation)
    ) {
      return fallback;
    }

    return {
      balances: data.balances,
      operations: data.operations,
    };
  } catch {
    return fallback;
  }
}

/** Añade saldo cero a las variantes nuevas y conserva las existencias anteriores. */
function withNewSkus(stock: InventoryState, items: Item[]): InventoryState {
  const missing = items.filter(item => !Object.hasOwn(stock, item.sku));
  if (missing.length === 0) return stock;

  const zeros = Object.fromEntries(
    missing.map(item => [item.sku, { exhibition: 0, warehouse: 0 }]),
  );

  return { ...stock, ...zeros };
}

/** Comparte el catálogo editable, las existencias y el historial de la demo. */
export function OperationsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(loadSavedState);
  const ledger = useRef(state);

  const items = useSyncExternalStore(watchItems, getItems, getItems);
  const balances = withNewSkus(state.balances, items);
  const { operations } = state;

  const [firstId] = useState(() => {
    const highest = state.operations.reduce((max, op) => {
      const match = /^MOV-(\d+)$/.exec(op.id);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);

    return highest + 1;
  });

  const nextId = useRef(firstId);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Unable to save Chops demo data:", error);
    }
  }, [state]);

  /** Incluye los SKU recién creados antes de validar una escritura. */
  function currentStock(): InventoryState {
    return withNewSkus(ledger.current.balances, getItems());
  }

  /** Publica los saldos y sus movimientos como una sola actualización. */
  function commit(updated: InventoryState, entries: Operation[]) {
    const next: SavedState = {
      balances: updated,
      operations: [...entries.toReversed(), ...ledger.current.operations],
    };

    nextId.current += entries.length;
    ledger.current = next;
    setState(next);
  }

  /** Asigna un identificador al movimiento y confirma sus saldos. */
  function save(
    kind: OperationKind,
    sku: string,
    quantity: number,
    from: Area | null,
    to: Area | null,
    reason: string,
    updated: InventoryState,
    previous?: number,
    counted?: number,
  ) {
    const operation: Operation = {
      id: `MOV-${String(nextId.current).padStart(4, "0")}`,
      createdAt: new Date().toISOString(),
      kind,
      sku,
      quantity,
      from,
      to,
      reason,
      previous,
      counted,
    };

    commit(updated, [operation]);
  }

  /** Registra una entrada, salida o transferencia después de validar sus saldos. */
  function register(action: DemoMovement): string | null {
    const result = applyMovement(currentStock(), action);
    if (typeof result === "string") return result;

    save(
      action.kind,
      action.sku,
      action.quantity,
      result.from,
      result.to,
      action.reason?.trim() || "",
      result.updated,
    );

    return null;
  }

  /** Confirma todas las salidas de la venta antes de entregar su comprobante. */
  function sell(lines: readonly CartLine[]) {
    const sale = applySale(
      currentStock(),
      lines,
      nextId.current,
      new Date().toISOString(),
    );

    if (typeof sale === "string") return sale;

    commit(sale.updated, sale.exits);
    return { id: sale.id, createdAt: sale.createdAt };
  }

  /** Descuenta una merma del área elegida y deja constancia de su motivo. */
  function reportLoss(
    sku: string,
    area: Area,
    quantity: number,
    reason: LossReason,
    note: string,
  ): string | null {
    const stock = currentStock();

    if (!Object.hasOwn(stock, sku) || !isStockArea(area) || !positive(quantity)) {
      return "Choose a product and a positive whole quantity.";
    }

    if (quantity > stock[sku][area]) {
      return "Insufficient stock at the source location.";
    }

    const updated = structuredClone(stock);
    updated[sku][area] -= quantity;

    save(
      "loss",
      sku,
      quantity,
      area,
      null,
      [reason, note.trim()].filter(Boolean).join(" — "),
      updated,
    );

    return null;
  }

  /** Ajusta el saldo al conteo físico y registra la diferencia encontrada. */
  function countStock(
    sku: string,
    area: Area,
    counted: number,
    note: string,
  ): string | null {
    const stock = currentStock();

    if (
      !Object.hasOwn(stock, sku) ||
      !isStockArea(area) ||
      !Number.isSafeInteger(counted) ||
      counted < 0
    ) {
      return "Enter a valid physical count.";
    }

    const previous = stock[sku][area];
    if (counted === previous) {
      return "Physical count matches recorded stock. No adjustment needed.";
    }

    const updated = structuredClone(stock);
    updated[sku][area] = counted;

    save(
      "count",
      sku,
      Math.abs(counted - previous),
      counted < previous ? area : null,
      counted > previous ? area : null,
      `Unexplained inventory difference${note.trim() ? ` — ${note.trim()}` : ""}`,
      updated,
      previous,
      counted,
    );

    return null;
  }

  const api: OperationApi = {
    balances,
    operations,
    items,
    register,
    sell,
    reportLoss,
    countStock,
  };

  return <Context.Provider value={api}>{children}</Context.Provider>;
}