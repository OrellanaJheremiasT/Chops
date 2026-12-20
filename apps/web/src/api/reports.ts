import { apiGet, apiRequest, demoMode } from "./client";
import { stockView } from "./operations";
import { validOperation } from "../demo/stockLedger";
import type { Operation } from "../demo/OperationsContext";
import { buildStockRows, type InventorySnapshot } from "../features/inventory/stockRows";
import { isClosing, type Closing } from "../features/reports/closings";

type Report = InventorySnapshot & { operations: Operation[] };

function checkEntry(entry: Operation) {
  if (!validOperation(entry) || !Number.isFinite(Date.parse(entry.createdAt)) ||
      !Number.isSafeInteger(Number(entry.id)) || Number(entry.id) < 1 ||
      entry.receiptId === undefined ||
      (entry.receiptId !== null && (entry.kind !== "out" || entry.unitCents === undefined)) ||
      (entry.kind === "count" && (entry.previous === undefined || entry.counted === undefined ||
        Math.abs(entry.counted - entry.previous) !== entry.quantity))) {
    throw new Error("Invalid report entry");
  }
  return entry;
}

export async function loadReport(signal: AbortSignal) {
  const report = await apiGet<Report>("/api/v1/reports", signal);
  const stock = stockView(report);
  const rows = buildStockRows(report, report.locations, "all");
  const balances = Object.fromEntries(rows.map(({ sku, exhibition, warehouse }) =>
    [sku, { exhibition, warehouse }]));
  return {
    ...stock, balances, branches: report.branches,
    operations: report.operations.map(checkEntry),
  };
}

function checkClosing(value: unknown): Closing {
  if (!isClosing(value)) throw new Error("Invalid closing response");
  return value;
}

export async function loadReportWithClosings(signal: AbortSignal) {
  const [report, closings] = await Promise.all([
    loadReport(signal), apiGet<unknown[]>("/api/v1/reports/closings", signal),
  ]);
  return { ...report, closings: closings.map(checkClosing) };
}

export async function closePeriod(name: string, start: string, end: string, lastMovementId: number) {
  if (demoMode) throw new Error("Reports API unavailable in demo mode");
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return checkClosing(await apiRequest<unknown>("/api/v1/reports/closings", {
    method: "POST", body: JSON.stringify({ name, start, end, timeZone, lastMovementId }),
  }));
}
