import assert from "node:assert/strict";
import test from "node:test";
import { physicalSale } from "../src/demo/physicalSale.ts";

test("caja descuenta solo la exhibición elegida y rechaza el carrito completo si falla una línea", () => {
  const start = { version: 2, operations: [], balances: { A: {1: 10, 3: 2}, B: {1: 4} } };
  const before = structuredClone(start);
  const locations = [1, 3].map(id => ({id, type: "exhibition", active: true}));
  const items = ["A", "B"].map(sku => ({sku, price: 1.25}));
  const sale = (loc, lines) => physicalSale(start, lines, loc, locations, items, 5, "2026-12-10");
  const line = {sku: "A", quantity: 3};
  assert.equal(typeof sale(3, [line]), "string");
  assert.equal(typeof sale(1, [line, {sku: "B", quantity: 5}]), "string");
  assert.deepEqual(start, before);
  const ok = sale(1, [line]);
  assert.deepEqual(ok.draft.balances, { A: {1: 7, 3: 2}, B: {1: 4} });
  assert.equal(ok.draft.operations.length, 1);
  assert.equal(ok.draft.operations[0].reason, ok.id);
  assert.equal(ok.draft.operations[0].unitCents, 125);
});

test("una venta que excede la precisión en céntimos conserva todo el inventario", () => {
  const qty = Number.MAX_SAFE_INTEGER;
  const start = { version: 2, balances: { A: { 1: qty } }, operations: [] };
  const result = physicalSale(start, [{ sku: "A", quantity: qty }], 1,
    [{ id: 1, type: "exhibition", active: true }], [{ sku: "A", price: 0.02 }], 1, "2026-12-11");
  assert.match(result, /amount exceeds/);
  assert.deepEqual(start, { version: 2, balances: { A: { 1: qty } }, operations: [] });
});
