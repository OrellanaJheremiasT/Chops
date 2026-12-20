import type { Operation } from "../../demo/OperationsContext";
import { validOperation } from "../../demo/stockLedger";

/** Conserva los datos capturados al cerrar el período. */
export type Closing = {
  id: string;
  name: string;
  start: string;
  end: string;
  createdAt: string;
  operations: Operation[];
  stockSnapshot: Record<string, { exhibition: number; warehouse: number }>;
};

const CLOSINGS_KEY = "chops-report-closings-v1";

export function isClosing(value: unknown): value is Closing {
  if (!value || typeof value !== "object") return false;
  return "id" in value && typeof value.id === "string" &&
    "name" in value && typeof value.name === "string" &&
    "start" in value && typeof value.start === "string" &&
    "end" in value && typeof value.end === "string" && value.start <= value.end &&
    "createdAt" in value && typeof value.createdAt === "string" &&
    "operations" in value && Array.isArray(value.operations) && value.operations.every(validOperation) &&
    "stockSnapshot" in value && value.stockSnapshot !== null &&
    typeof value.stockSnapshot === "object" && !Array.isArray(value.stockSnapshot) &&
    Object.values(value.stockSnapshot).every(row => row && Number.isSafeInteger(row.exhibition) &&
      row.exhibition >= 0 && Number.isSafeInteger(row.warehouse) && row.warehouse >= 0);
}

/** Un historial ilegible debe conservarse hasta recuperarlo. */
export function readClosings(): Closing[] | null {
  try {
    const raw = localStorage.getItem(CLOSINGS_KEY);
    if (raw === null) return [];
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) && data.every(isClosing) ? data : null;
  } catch {
    return null;
  }
}

export function watchClosings(refresh: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === CLOSINGS_KEY || event.key === null) refresh();
  }
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

/** Se comprueba el período y se publica la lista completa bajo el mismo bloqueo. */
export function saveClosing(closing: Closing) {
  return navigator.locks.request(CLOSINGS_KEY, async () => {
    const history = readClosings();
    if (!history || !isClosing(closing)) throw new Error("Invalid closing history");
    if (history.some(item => item.start === closing.start && item.end === closing.end)) {
      return false;
    }
    localStorage.setItem(CLOSINGS_KEY, JSON.stringify([closing, ...history]));
    return true;
  });
}
