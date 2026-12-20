import { apiGet, apiRequest, ApiError, demoMode } from "./client";
import type { InventorySnapshot } from "../features/inventory/stockRows";
import { listBalances } from "./inventory";
import { listBranches, listLocations } from "./locations";
import { listProducts } from "./products";
import type { LossReason } from "../demo/OperationsContext";

type SaleInput = {
  locationId: number;
  method: "cash" | "card";
  paid: number;
  lines: { sku: string; quantity: number; unitPrice: number }[];
};

export type Sale = SaleInput & {
  id: number;
  createdAt: string;
  total: number;
  change: number;
};

type LossInput = {
  sku: string;
  locationId: number;
  quantity: number;
  reason: LossReason;
  note: string;
};

type Loss = Omit<LossInput, "locationId"> & {
  id: number;
  createdAt: string;
  fromLocationId: number;
};

function validUnits(value: number) {
  return Number.isSafeInteger(value) && value > 0;
}

function validMoney(value: number) {
  return Number.isFinite(value) && value >= 0 && value < 1e13 &&
    Math.round(value * 100) / 100 === value;
}

function checkSale(sale: Sale) {
  if (!validUnits(sale.id) || !Number.isFinite(Date.parse(sale.createdAt)) ||
      !validUnits(sale.locationId) || !["cash", "card"].includes(sale.method) ||
      ![sale.total, sale.paid, sale.change].every(validMoney) ||
      !Array.isArray(sale.lines) || !sale.lines.length ||
      !sale.lines.every(line => typeof line.sku === "string" &&
        validUnits(line.quantity) && validMoney(line.unitPrice))) {
    throw new Error("Invalid sale response");
  }
  return sale;
}

function checkLoss(loss: Loss) {
  if (!validUnits(loss.id) || !Number.isFinite(Date.parse(loss.createdAt)) ||
      !validUnits(loss.fromLocationId) || !validUnits(loss.quantity) ||
      typeof loss.sku !== "string" || typeof loss.reason !== "string" ||
      typeof loss.note !== "string") {
    throw new Error("Invalid loss response");
  }
  return loss;
}

export async function listSales(signal: AbortSignal) {
  const sales = await apiGet<Sale[]>("/api/v1/sales", signal);
  return sales.map(checkSale).reverse();
}

export async function listLosses(signal: AbortSignal) {
  const losses = await apiGet<Loss[]>("/api/v1/losses", signal);
  return losses.map(checkLoss);
}

export async function createSale(input: SaleInput) {
  if (demoMode) throw new Error("Sales API unavailable in demo mode");
  return checkSale(await apiRequest<Sale>("/api/v1/sales", {
    method: "POST", body: JSON.stringify(input),
  }));
}

export async function createLoss(input: LossInput) {
  if (demoMode) throw new Error("Losses API unavailable in demo mode");
  return checkLoss(await apiRequest<Loss>("/api/v1/losses", {
    method: "POST", body: JSON.stringify(input),
  }));
}

/** Una lectura fallida invalida el conjunto completo, sin mezclarlo con el inventario demo. */
export async function loadOperations<T>(list: (signal: AbortSignal) => Promise<T[]>, signal: AbortSignal) {
  const [products, branches, locations, balances, history] = await Promise.all([
    listProducts(signal), listBranches(signal), listLocations(signal), listBalances(signal), list(signal),
  ]);
  return { ...stockView({ products, branches, locations, balances }), history };
}

export function stockView({ products, branches, locations, balances }: InventorySnapshot) {
  if (!branches.every(branch => validUnits(branch.id) && typeof branch.name === "string" &&
      typeof branch.active === "boolean")) {
    throw new Error("Invalid branch response");
  }
  const items = products.flatMap(product => product.variants.map(variant => {
    if (!validMoney(product.price) || typeof variant.sku !== "string" ||
        typeof product.name !== "string" || typeof variant.name !== "string" ||
        typeof product.category !== "string") {
      throw new Error("Invalid catalog response");
    }
    return {
      sku: variant.sku, variant: variant.name, barcode: variant.barcode ?? "",
      name: product.name, category: product.category, price: product.price,
    };
  }));
  const byId = new Map(branches.map(branch => [branch.id, branch]));
  const areas = locations.map(loc => {
    if (!validUnits(loc.id) || typeof loc.name !== "string" || typeof loc.active !== "boolean" ||
        !["warehouse", "exhibition"].includes(loc.type)) {
      throw new Error("Invalid location response");
    }
    const branch = loc.branchId === null ? null : byId.get(loc.branchId);
    return {
      ...loc,
      active: loc.active && (loc.branchId === null || branch?.active === true),
      label: [branch?.name, loc.name].filter(Boolean).join(" · "),
    };
  });
  const physical: Record<string, Record<number, number>> = Object.create(null);
  for (const { sku, locationId, quantity } of balances) {
    if (typeof sku !== "string" || !validUnits(locationId) || !Number.isSafeInteger(quantity) || quantity < 0) {
      throw new Error("Invalid inventory response");
    }
    (physical[sku] ??= {})[locationId] = quantity;
  }
  return { items, areas, physical };
}

/** Un 404 al leer colecciones indica una ruta ausente, incluso si health responde. */
export function operationLoadError(error: unknown) {
  if (error instanceof ApiError && error.status === 404) {
    return "Required API route not found (404). Check the API version, then refresh.";
  }
  return "Could not load API data. Use Refresh.";
}

export function operationError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 400) return "Check the quantities and payment details.";
    if (error.status === 404) return "The product or location is unavailable.";
    if (error.status === 409) {
      if (error.message === "Stock changed. Review the count before saving." ||
          error.message === "Physical count matches recorded stock. No adjustment needed.") return error.message;
      if (error.message === "Stock quantity limit exceeded") return "Stock quantity limit exceeded.";
      if (error.message === "Insufficient stock") return "Insufficient stock at the source location.";
      if (error.message === "The catalog changed. Review the cart before paying.") return error.message;
      return "The product or location is unavailable.";
    }
  }
  return "Could not confirm the operation. Check the history before retrying.";
}
