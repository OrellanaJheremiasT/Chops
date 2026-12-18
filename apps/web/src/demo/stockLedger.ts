import { initialBalances as initial, type InventoryState } from "./catalog";
import { isStockArea } from "./applyMovement";
import type { Operation } from "./OperationsContext";
import { migrateStock, type LocatedStock } from "./migrateStock";

const key = "chops-operations-demo-v1";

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
export function validOperation(value: unknown): value is Operation {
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
    (!("receiptId" in value) || value.receiptId === null ||
      (typeof value.receiptId === "string" && /^CH-\d+$/.test(value.receiptId))) &&
    (!("unitCents" in value) || (typeof value.unitCents === "number" &&
      Number.isSafeInteger(value.unitCents) && value.unitCents >= 0)) &&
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


function validId(value: unknown): boolean {
  return typeof value === "number" && positive(value);
}

/** El mismo registro conserva los datos v1 hasta confirmar la primera escritura v2. */
function decode(raw: string | null): LocatedStock {
  if (raw === null) return migrateStock({ balances: structuredClone(initial), operations: [] });
  const data: unknown = JSON.parse(raw);
  if (data && typeof data === "object" && "balances" in data && "operations" in data &&
      Array.isArray(data.operations) && data.operations.every(validOperation)) {
    if (!("version" in data) && validStock(data.balances)) {
      return migrateStock({ balances: data.balances, operations: data.operations });
    }
    if ("version" in data && data.version === 2 && data.balances && typeof data.balances === "object" &&
        !Array.isArray(data.balances) && Object.values(data.balances).every(row =>
          row && typeof row === "object" && !Array.isArray(row) && Object.entries(row).every(([id, qty]) =>
            String(Number(id)) === id && validId(Number(id)) && typeof qty === "number" && Number.isSafeInteger(qty) && qty >= 0)) &&
        data.operations.every(op =>
          "fromLocationId" in op && (op.from === null ? op.fromLocationId === null : validId(op.fromLocationId)) &&
          "toLocationId" in op && (op.to === null ? op.toLocationId === null : validId(op.toLocationId)))) {
      return data as LocatedStock;
    }
  }
  throw new Error("El inventario demo guardado tiene un formato inválido.");
}

let current: LocatedStock | undefined;
let lastRaw: string | null | undefined;
const listeners = new Set<() => void>();

function snapshot(raw: string | null): LocatedStock {
  if (!current || lastRaw !== raw) {
    current = decode(raw);
    lastRaw = raw;
  }
  return current;
}

export function stock(): LocatedStock {
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    // Una lectura bloqueada no borra la última vista confirmada de la pestaña.
    return current ?? snapshot(null);
  }
  return snapshot(raw);
}

export function watchStock(listener: () => void) {
  listeners.add(listener);
  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) listener();
  }
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** El bloqueo abarca lectura, validación, asignación de ID y escritura en el mismo origen. */
export function withStockLock<T>(action: () => T): Promise<T> {
  return navigator.locks.request(key, async () => action());
}

export async function transact<T>(
  prepare: (ledger: LocatedStock) => { next: LocatedStock; result: T } | string,
): Promise<T | string> {
  if (!navigator.locks) return "Secure browser storage is required to record operations.";
  try {
    return await withStockLock(() => {
      const before = snapshot(localStorage.getItem(key));
      const prepared = prepare(before);
      if (typeof prepared === "string") return prepared;
      const raw = JSON.stringify(prepared.next);
      localStorage.setItem(key, raw);
      lastRaw = raw;
      current = prepared.next;
      for (const listener of listeners) queueMicrotask(listener);
      return prepared.result;
    });
  } catch {
    return "Unable to save the operation. Check browser storage and try again.";
  }
}

export function hasStockAt(id: number) {
  return Object.values(stock().balances).some(row => (row[id] ?? 0) > 0);
}

export function locationInUse(id: number) {
  const ledger = stock();
  return Object.values(ledger.balances).some(row => (row[id] ?? 0) > 0) ||
    ledger.operations.some(op => op.fromLocationId === id || op.toLocationId === id);
}
