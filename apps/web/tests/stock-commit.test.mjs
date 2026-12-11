import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { browserStorage } from "./browser-storage.mjs";

async function modules(t) {
  const storage = browserStorage(t);
  const vite = await createServer({ configFile: false, logLevel: "silent",
    server: { middlewareMode: true, hmr: false, ws: false } });
  t.after(() => vite.close());
  const load = name => vite.ssrLoadModule("/src/demo/" + name + ".ts");
  return { storage, load };
}

test("dos escrituras recalculan el saldo y un fallo de guardado conserva saldos e historial", async t => {
  const { load, storage } = await modules(t);
  const ledger = await load("stockLedger");
  const { physicalSale } = await load("physicalSale");
  const { getItems } = await load("products");
  const { activeLocations } = await load("locations");
  const sku = "BEV-COKE-500";
  const sell = () => ledger.transact(before => {
    const sale = physicalSale(before, [{ sku, quantity: 1 }], 1, activeLocations(),
      getItems(), before.operations.length + 1, new Date().toISOString());
    return typeof sale === "string" ? sale : { next: sale.draft, result: sale.id };
  });
  const initial = ledger.stock().balances[sku][1];
  const ids = await Promise.all([sell(), sell()]);
  assert.deepEqual(ids.sort(), ["CH-0001", "CH-0002"]);
  const saved = structuredClone(ledger.stock());
  assert.equal(saved.balances[sku][1], initial - 2);
  assert.equal(saved.operations.length, 2);
  const raw = storage.getItem("chops-operations-demo-v1");
  storage.setItem = () => { throw new Error("quota"); };
  assert.match(await sell(), /Unable to save/);
  assert.deepEqual(ledger.stock(), saved);
  assert.equal(storage.getItem("chops-operations-demo-v1"), raw);
});

test("un almacén con saldo conserva su actividad incluso si existe otro almacén", async t => {
  const { load } = await modules(t);
  const loc = await load("locations");
  const ledger = await load("stockLedger");
  const before = structuredClone(ledger.stock());
  const warehouse = loc.listLocations().find(item => item.id === 2);
  const empty = await loc.editCatalog(() => loc.createLocation({ ...warehouse, name: "Anexo" }));
  await assert.rejects(loc.editCatalog(() => loc.updateLocation(2, { ...warehouse, active: false })), { status: 409 });
  assert.equal(loc.listLocations().find(item => item.id === 2).active, true);
  assert.deepEqual(ledger.stock(), before);
  const updated = await loc.editCatalog(() => loc.updateLocation(empty.id, { ...empty, active: false }));
  assert.equal(updated.active, false);
});

test("un SKU o código exacto tiene prioridad antes de limitar los resultados", async t => {
  const { load } = await modules(t);
  const { findItems } = await load("operationsHelpers");
  const list = Array.from({ length: 45 }, (_, i) => ({ name: "Agua", variant: "Normal", category: "Bebidas",
    sku: "QA-B" + i, barcode: "000123" + i }));
  const exact = { ...list[0], sku: "QA-B", barcode: "000123" };
  list.push(exact);
  assert.deepEqual(findItems(list, " qa-b "), [exact]);
  assert.deepEqual(findItems(list, "000123"), [exact]);
  assert.equal(findItems(list, "agua").length, 46);
});
