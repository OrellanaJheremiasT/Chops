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
