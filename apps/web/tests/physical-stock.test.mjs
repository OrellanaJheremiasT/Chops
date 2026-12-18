import assert from "node:assert/strict";
import test from "node:test";
import { move } from "../src/demo/physicalMovement.ts";

test("dos almacenes independientes conservan unidades e historial incluso al rechazar una salida", () => {
  const locations = [2, 3].map(id => ({ id, type: "warehouse", active: true }));
  const stock = { version: 2, balances: { QA: { 2: 20 } }, operations: [] };
  const action = { kind: "transfer", sku: "QA", from: 2, to: 3, quantity: 5 };
  const run = (state, action) => move(state, action, locations, new Set(["QA"]), "2026-12-10", "MOV-1");
  const next = run(stock, action);
  assert.deepEqual(next.balances.QA, { 2: 15, 3: 5 });
  assert.equal(next.operations.length, 1);
  assert.equal(next.operations[0].fromLocationId, 2);
  assert.equal(next.operations[0].toLocationId, 3);
  const before = structuredClone(next);
  assert.equal(typeof run(next, { ...action, from: 3, to: 2, quantity: 6 }), "string");
  assert.deepEqual(next, before);
  locations[0].active = false;
  assert.equal(typeof run(next, action), "string");
  assert.deepEqual(next, before);
});

test("el límite global rechaza entradas imprecisas y permite trasladar el saldo máximo", () => {
  const locations = [1, 2].map(id => ({ id, type: "warehouse", active: true }));
  const run = (state, action) => move(state, action, locations, new Set(["QA", "B"]), "2026-12-18", "MOV-1");
  const empty = { version: 2, balances: {}, operations: [] };
  const max = Number.MAX_SAFE_INTEGER;
  const stock = run(empty, { kind: "in", sku: "QA", quantity: max, to: 1 });
  const before = structuredClone(stock);
  for (const sku of ["QA", "B"]) {
    assert.equal(run(stock, { kind: "in", sku, quantity: 2, to: 2 }), "Stock quantity limit exceeded.");
    assert.deepEqual(stock, before);
  }
  const moved = run(stock, { kind: "transfer", sku: "QA", quantity: 1, from: 1, to: 2 });
  assert.deepEqual(moved.balances.QA, { 1: max - 1, 2: 1 });
  assert.equal(moved.operations.length, 2);
});
