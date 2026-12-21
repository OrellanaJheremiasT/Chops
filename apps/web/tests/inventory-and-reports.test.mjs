import { stockStatus, stockSummary } from "../src/features/inventory/stockSummary.ts";
import { formatCents, lossAmount, sumUnits } from "../src/features/reports/operationTotals.ts";
// Exercise stock aggregation, demo movement invariants, and CSV handling without mounting the interface.
import assert from "node:assert/strict";
import test from "node:test";
import { buildStockRows } from "../src/features/inventory/stockRows.ts";
import { applySale } from "../src/demo/applySale.ts";
import { applyMovement } from "../src/demo/applyMovement.ts";
import { csvCell } from "../src/features/reports/exportFiles.ts";

const shop = { id: 1, type: "exhibition" };
const depot = { id: 2, type: "warehouse" };
const snapshot = {
  products: [{
    name: "Juice", category: "Drinks",
    variants: [{ sku: "ABC", name: "Small" }, { sku: "XYZ", name: "Large" }],
  }],
  locations: [shop, depot],
  balances: [
    { sku: "abc", locationId: 1, quantity: 8 },
    { sku: "ABC", locationId: 2, quantity: 13 },
  ],
};

test("balances follow branch and location filters, including empty variants", () => {
  /** Extrae las cantidades visibles del inventario para comparar los filtros. */
  const quantities = (visible, id) => buildStockRows(snapshot, visible, id)
    .map(({ exhibition, warehouse }) => [exhibition, warehouse]);
  assert.deepEqual(quantities([shop, depot], "all"), [[8, 13], [0, 0]]);
  assert.deepEqual(quantities([shop], "all"), [[8, 0], [0, 0]]);
  assert.deepEqual(quantities([shop, depot], "2"), [[0, 13], [0, 0]]);
  assert.deepEqual(buildStockRows(null, [], "all"), []);
});

test("antes de crear ubicaciones el catálogo muestra cada SKU con cero unidades", () => {
  const rows = buildStockRows({ ...snapshot, locations: [], balances: [] }, [], "all");
  assert.deepEqual(rows.map(row => [row.sku, row.exhibition, row.warehouse]), [
    ["ABC", 0, 0], ["XYZ", 0, 0],
  ]);
});

test("CSV preserves amounts, escapes quotes and protects formula-like cells", () => {
  assert.equal(csvCell(-1.25), '"-1.25"');
  assert.equal(csvCell('one,"two"'), '"one,""two"""');
  for (const cell of ["=total", "+total", "-total", "@total", "\tvalue", "\rvalue"]) {
    assert.equal(csvCell(cell), `"'${cell}"`);
  }
  assert.equal(csvCell(null), '""');
});

test("demo transfers conserve stock and reject invalid amounts before either balance changes", () => {
  const balances = { ABC: { exhibition: 6, warehouse: 3 } };
  const transfer = { kind: "transfer", sku: "ABC", from: "exhibition", to: "warehouse", quantity: 2 };
  assert.deepEqual(applyMovement(balances, transfer).updated.ABC, { exhibition: 4, warehouse: 5 });
  for (const quantity of [0, -1, 1.5, 7]) {
    assert.equal(typeof applyMovement(balances, { ...transfer, quantity }), "string");
  }
  assert.deepEqual(balances.ABC, { exhibition: 6, warehouse: 3 });
  const full = { ABC: { exhibition: 6, warehouse: Number.MAX_SAFE_INTEGER } };
  assert.equal(applyMovement(full, transfer), "Stock quantity limit exceeded.");
  assert.equal(full.ABC.exhibition, 6);
});

test("checkout commits exhibition exits only for a fully stocked cart", () => {
  const stock = { A: { exhibition: 5, warehouse: 15 }, B: { exhibition: 1, warehouse: 7 } };
  const before = structuredClone(stock);
  const time = "2026-12-02T12:00:00Z";
  for (const lines of [
    [{ sku: "A", quantity: 6 }],
    [{ sku: "A", quantity: 3 }, { sku: "B", quantity: 2 }],
    [{ sku: "A", quantity: 3 }, { sku: "A", quantity: 3 }],
  ]) {
    assert.equal(applySale(stock, lines, 5, time), "Insufficient stock at the source location.");
    assert.deepEqual(stock, before);
  }
  const sale = applySale(stock, [{ sku: "A", quantity: 3 }, { sku: "B", quantity: 1 }], 5, time);
  assert.deepEqual(sale.updated, { A: { exhibition: 2, warehouse: 15 }, B: { exhibition: 0, warehouse: 7 } });
  assert.deepEqual(sale.exits, [
    { id: "MOV-0005", sku: "A", quantity: 3, kind: "out", from: "exhibition", to: null, reason: sale.id, createdAt: time },
    { id: "MOV-0006", sku: "B", quantity: 1, kind: "out", from: "exhibition", to: null, reason: sale.id, createdAt: time },
  ]);
  assert.deepEqual(stock, before);
});

test("las sumas de movimientos repetidos y costos de merma mantienen la precisión", () => {
  const operations = [{ sku: "A", quantity: Number.MAX_SAFE_INTEGER }, { sku: "B", quantity: 2 }];
  assert.equal(sumUnits(operations), 9007199254740993n);
  assert.equal(lossAmount(operations, [{ sku: "A", cost: 0.01 }, { sku: "B", cost: 0.01 }]), "90071992547409.93");
  assert.equal(formatCents(5n), "0.05");
});

test("stock alerts count each SKU independently and include the threshold", () => {
  assert.deepEqual([0, 1, 5, 6].map(units => stockStatus(units, 5)), ["out", "low", "low", "available"]);
  assert.deepEqual(stockSummary([0, 1, 5, 6, 40], 5), { units: 52, low: 2, out: 1 });
  assert.deepEqual(stockSummary([], 5), { units: 0, low: 0, out: 0 });
});

test("the summary applies the stock status to each SKU after combining the selected locations", () => {
  const rows = buildStockRows(snapshot, [shop, depot], "all");
  assert.deepEqual(stockSummary(rows.map(row => row.exhibition), 8), { units: 8, low: 1, out: 1 });
  assert.deepEqual(stockSummary(rows.map(row => row.exhibition + row.warehouse), 8), {
    units: 21, low: 0, out: 1,
  });
});
