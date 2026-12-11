import assert from "node:assert/strict";
import test from "node:test";
import { migrateStock } from "../src/demo/migrateStock.ts";

test("migra saldos e historial sin duplicar movimientos ni perder comprobantes", () => {
  const sku = "QA-B";
  const date = "2026-12-09T12:00:00Z";
  const old = {
    balances: {
      [sku]: { exhibition: 5, warehouse: 15 },
      VACIO: { exhibition: 0, warehouse: 0 },
    },
    operations: [
      {
        id: "MOV-0003", createdAt: date, kind: "out", sku,
        quantity: 3, from: "exhibition", to: null, reason: "CH-0003",
      },
      {
        id: "MOV-0002", createdAt: date, kind: "transfer", sku,
        quantity: 8, from: "warehouse", to: "exhibition", reason: "",
      },
      {
        id: "MOV-0001", createdAt: date, kind: "in", sku,
        quantity: 23, from: null, to: "warehouse", reason: "Recepción",
      },
    ],
  };

  const before = structuredClone(old);
  const result = migrateStock(old);

  assert.deepEqual(result.balances[sku], { 1: 5, 2: 15 });
  assert.deepEqual(result.balances.VACIO, { 1: 0, 2: 0 });

  assert.deepEqual(result.operations, old.operations.map((op, i) => ({
    ...op,
    fromLocationId: [1, 2, null][i],
    toLocationId: [null, 1, 2][i],
  })));

  assert.deepEqual(old, before);
  assert.deepEqual(migrateStock(JSON.parse(JSON.stringify(result))), result);
});

test("un estado v2 conserva dos almacenes con saldos distintos", () => {
  const saved = {
    version: 2,
    balances: { "QA-B": { 2: 15, 3: 5 } },
    operations: [],
  };

  assert.deepEqual(migrateStock(saved).balances["QA-B"], { 2: 15, 3: 5 });
});