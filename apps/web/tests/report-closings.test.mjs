import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { browserStorage } from "./browser-storage.mjs";

test("los cierres simultáneos conservan cada período y protegen el historial ante errores", async t => {
  const storage = browserStorage(t);
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const { readClosings, saveClosing } = await vite.ssrLoadModule("/src/features/reports/closings.ts");
  const first = {
    id: "1", name: "Semana", start: "2026-12-07", end: "2026-12-13",
    createdAt: "2026-12-14T00:00:00Z", operations: [], stockSnapshot: {},
  };
  const second = { ...first, id: "2", start: "2026-12-14", end: "2026-12-18" };
  const results = await Promise.all([saveClosing(first), saveClosing(second), saveClosing({ ...first, id: "3" })]);
  assert.deepEqual(results, [true, true, false]);
  assert.deepEqual(readClosings(), [second, first]);

  const key = "chops-report-closings-v1";
  storage.setItem(key, "[{}]");
  assert.equal(readClosings(), null);
  await assert.rejects(saveClosing(second));
  assert.equal(storage.getItem(key), "[{}]");
  storage.setItem(key, JSON.stringify([first]));
  storage.setItem = () => { throw new Error("Quota exceeded"); };
  await assert.rejects(saveClosing(second), /Quota exceeded/);
  assert.deepEqual(readClosings(), [first]);
});
