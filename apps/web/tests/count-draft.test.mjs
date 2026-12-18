import assert from "node:assert/strict";
import test from "node:test";
import { editCount } from "../src/features/inventory/countDraft.ts";

test("una venta entre dos pulsaciones no cambia la referencia del conteo", () => {
  const started = editCount(null, "1", 14);
  const stale = editCount(started, "14", 13);
  assert.deepEqual(stale, { value: "14", expected: 14 });
  const cleared = editCount(stale, "", 13);
  assert.equal(cleared, null);
  assert.deepEqual(editCount(cleared, "0", 13), { value: "0", expected: 13 });
  assert.equal(editCount(editCount(null, "1", 0), "10", 2).expected, 0);
});
