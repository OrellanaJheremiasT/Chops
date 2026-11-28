// Persist demo balances and history together under a versioned storage key so a reload restores a consistent snapshot.
import {
  useState,
  useEffect,
} from "react";

import type { ReactNode } from "react";

import { initialBalances as initial, demoItems } from "./catalog";
import type { InventoryState, Item } from "./catalog";
import { applyMovement, isStockArea, type DemoMovement } from "./applyMovement";
import { Context } from "./operationsHook";

export type { Item };

/** Distingue exhibición y almacén. */
export type Area = "exhibition" | "warehouse";

/** Clasifica el motivo del cambio en el inventario demo. */
export type OperationKind =
  | "in"
  | "out"
  | "transfer"
  | "loss"
  | "count";

/** Distingue las causas disponibles para registrar una merma. */
export type LossReason =
  | "Expired"
  | "Quality"
  | "Damaged"
  | "Confirmed Theft"
  | "Other";

/** Describe una operación incluida en el historial demo. */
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

const STORAGE_KEY = "chops-operations-demo-v1";

/** Agrupa los saldos y las acciones del proveedor de operaciones. */
export type OperationApi = {
  balances: InventoryState;
  operations: Operation[];
  items: Item[];
  register: (input: DemoMovement) => string | null;
  reportLoss: (
    sku: string,
    area: Area,
    quantity: number,
    reason: LossReason,
    note: string
  ) => string | null;
  countStock: (
    sku: string,
    area: Area,
    counted: number,
    note: string
  ) => string | null;
};

/** Define los datos de operaciones recuperables entre sesiones. */
type SavedState = {
  balances: InventoryState;
  operations: Operation[];
};


/** Comprueba que las unidades sean un entero positivo dentro del rango seguro. */
const positive = (value: number) =>
  Number.isSafeInteger(value) && value > 0;

// Load existing data or use initial demo data.
/** Recupera el inventario y las operaciones guardadas en el navegador. */
function loadSavedState(): SavedState {
  const fallback: SavedState = {
    balances: structuredClone(initial),
    operations: [],
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return fallback;
    }

    const parsed: unknown = JSON.parse(raw);

    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("balances" in parsed) ||
      !("operations" in parsed)
    ) {
      return fallback;
    }

    const data = parsed as Partial<SavedState>;

    if (
      !data.balances ||
      typeof data.balances !== "object" ||
      !Array.isArray(data.operations)
    ) {
      return fallback;
    }

    const validBalances = Object.keys(initial).every(
      (sku) => {
        const balance = data.balances?.[sku];

        return (
          balance &&
          Number.isSafeInteger(balance.exhibition) &&
          balance.exhibition >= 0 &&
          Number.isSafeInteger(balance.warehouse) &&
          balance.warehouse >= 0
        );
      }
    );

    const validOperations = data.operations.every(
      (operation) =>
        operation &&
        typeof operation.id === "string" &&
        typeof operation.createdAt === "string" &&
        ["in", "out", "transfer", "loss", "count"].includes(
          operation.kind
        ) &&
        typeof operation.sku === "string" &&
        Number.isSafeInteger(operation.quantity) &&
        operation.quantity > 0 &&
        (operation.from === null ||
          isStockArea(operation.from)) &&
        (operation.to === null ||
          isStockArea(operation.to)) &&
        typeof operation.reason === "string"
    );

    if (!validBalances || !validOperations) {
      return fallback;
    }

    return {
      balances: data.balances as InventoryState,
      operations: data.operations,
    };
  } catch {
    return fallback;
  }
}

/** Comparte los saldos y las acciones de inventario demo. */
export function OperationsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [savedState] = useState(loadSavedState);

  const [balances, setBalances] = useState<InventoryState>(
    savedState.balances
  );

  const [operations, setOperations] = useState<Operation[]>(
    savedState.operations
  );

  const [nextId, setNextId] = useState(() => {
    return savedState.operations.reduce((highestId, operation) => {
      const match = /^MOV-(\d+)$/.exec(operation.id);
      return match ? Math.max(highestId, Number(match[1])) : highestId;
    }, 0) + 1;
  });

  // Automatically save whenever stock or history changes.
  useEffect(() => {
    try {
      const data: SavedState = {
        balances,
        operations,
      };

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(data)
      );
    } catch (error) {
      console.error(
        "Unable to save Chops demo data:",
        error
      );
    }
  }, [balances, operations]);

  /** Guarda el estado del inventario demo. */
  function save(
    kind: OperationKind,
    sku: string,
    quantity: number,
    from: Area | null,
    to: Area | null,
    reason: string,
    updated: InventoryState,
    previous?: number,
    counted?: number
  ) {
    const operation: Operation = {
      id: `MOV-${String(nextId).padStart(4, "0")}`,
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

    setNextId((current) => current + 1);
    setBalances(updated);
    setOperations((current) => [operation, ...current]);
  }

  /** Registra el movimiento y actualiza los saldos demo. */
  function register(action: DemoMovement): string | null {
    // Validate the proposed balance change before recording it in history.
    const result = applyMovement(balances, action);
    if (typeof result === "string") return result;

    const { kind, sku, quantity } = action;
    const { updated, from, to } = result;
    save(
      kind,
      sku,
      quantity,
      from,
      to,
      action.reason?.trim() || "",
      updated
    );

    return null;
  }

  /** Registra la merma y descuenta las unidades afectadas. */
  function reportLoss(
    sku: string,
    area: Area,
    quantity: number,
    reason: LossReason,
    note: string
  ): string | null {
    if (
      !balances[sku] ||
      !isStockArea(area) ||
      !positive(quantity)
    ) {
      return "Choose a product and a positive whole quantity.";
    }

    if (quantity > balances[sku][area]) {
      return "Insufficient stock at the source location.";
    }

    const updated = structuredClone(balances);

    updated[sku][area] -= quantity;

    save(
      "loss",
      sku,
      quantity,
      area,
      null,
      [reason, note.trim()]
        .filter(Boolean)
        .join(" — "),
      updated
    );

    return null;
  }

  /** Compara el conteo físico con el saldo y registra la diferencia. */
  function countStock(
    sku: string,
    area: Area,
    counted: number,
    note: string
  ): string | null {
    if (
      !balances[sku] ||
      !isStockArea(area) ||
      !Number.isSafeInteger(counted) ||
      counted < 0
    ) {
      return "Enter a valid physical count.";
    }

    const previous = balances[sku][area];

    if (counted === previous) {
      return "Physical count matches recorded stock. No adjustment needed.";
    }

    const updated = structuredClone(balances);

    updated[sku][area] = counted;

    save(
      "count",
      sku,
      Math.abs(counted - previous),
      counted < previous ? area : null,
      counted > previous ? area : null,
      `Unexplained inventory difference${note.trim() ? ` — ${note.trim()}` : ""
      }`,
      updated,
      previous,
      counted
    );

    return null;
  }

  const api: OperationApi = {
    balances, operations, items: demoItems, register, reportLoss, countStock,
  };

  return (
    <Context.Provider value={api}>
      {children}
    </Context.Provider>
  );
}
