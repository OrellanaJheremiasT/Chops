import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { saleTotals } from "../src/features/reports/operationTotals.ts";

async function clients(t, demo = false) {
  const vite = await createServer({
    configFile: false,
    logLevel: "error",
    server: { middlewareMode: true, hmr: false, ws: false },
    define: {
      "import.meta.env.PROD": "true", "import.meta.env.DEV": "false",
      "import.meta.env.VITE_API_URL": JSON.stringify(demo ? "" : "https://api.example.test"),
    },
  });
  t.after(() => vite.close());
  const counts = await vite.ssrLoadModule("/src/api/counts.ts");
  const reports = await vite.ssrLoadModule("/src/api/reports.ts");
  return { ...counts, ...reports };
}

test("el panel y el reporte cuentan comprobantes, no líneas ni motivos de salida manual", () => {
  const first = { kind: "out", receiptId: "CH-2", unitCents: 105, quantity: 2, reason: "Sale #2" };
  const { sales, transactions, revenue } = saleTotals([
    first, { ...first, unitCents: 33, quantity: 3, reason: "Line 2" },
    { ...first, receiptId: null, reason: "CH-1234" },
    { ...first, kind: "loss" }, { ...first, kind: "count" },
  ]);
  assert.equal(sales.length, 2);
  assert.equal(transactions, 1);
  assert.equal(revenue, 309n);
  const old = saleTotals([{ kind: "out", reason: "CH-0001", quantity: 1 }]);
  assert.equal(old.transactions, 1);
  assert.equal(old.revenue, null);
});

test("los reportes consolidan ubicaciones y no convierten una respuesta incompleta en ventas", async t => {
  const api = await clients(t);
  const signal = new AbortController().signal;
  const report = {
    products: [{ name: "Tea", category: "Drinks", price: 10, variants: [{ sku: "T", name: "Hot" }] }],
    branches: [{ id: 1, name: "Shop", active: true }],
    locations: [
      { id: 1, branchId: 1, name: "One", type: "exhibition", active: true },
      { id: 2, branchId: null, name: "Two", type: "warehouse", active: true },
    ],
    balances: [{ sku: "T", locationId: 1, quantity: 4 }, { sku: "T", locationId: 2, quantity: 5 }],
    operations: [{
      id: "1", sku: "T", createdAt: "2026-12-20T00:00:00Z", quantity: 2, reason: "Sale #1",
      kind: "out", from: "exhibition", to: null, fromLocationId: 1, toLocationId: null,
      receiptId: "CH-1", unitCents: 135,
    }],
  };
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.signal, signal);
    assert.equal(url, "https://api.example.test/api/v1/reports");
    return Response.json(report);
  });
  const result = await api.loadReport(signal);
  assert.deepEqual(result.balances.T, { exhibition: 4, warehouse: 5 });
  assert.equal(saleTotals(result.operations).revenue, 270n);
  delete report.operations[0].unitCents;
  await assert.rejects(api.loadReport(signal), /Invalid report/);
});

test("un conteo de cero conserva el saldo de referencia y los cierres solo envían el período y la revisión", async t => {
  const api = await clients(t);
  const input = { sku: "T", locationId: 3, expected: 4, counted: 0, note: "test" };
  const now = new Date().toISOString();
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(options.method, "POST");
    if (url.endsWith("/inventory/counts")) {
      assert.deepEqual(body, input);
      return Response.json({ id: 2, sku: "T", fromLocationId: 3, toLocationId: null,
        previous: 4, counted: 0, reason: "test", createdAt: now });
    }
    assert.ok(url.endsWith("/reports/closings"));
    assert.deepEqual(body, { name: "Dec", start: "2026-12-01", end: "2026-12-31",
      lastMovementId: 2, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    return Response.json({ ...body, id: "test", operations: [], stockSnapshot: {}, createdAt: now });
  });
  assert.equal((await api.createCount(input)).counted, 0);
  await api.closePeriod("Dec", "2026-12-01", "2026-12-31", 2);
});

test("Pages sin URL protege conteos y cierres de escrituras remotas", async t => {
  const api = await clients(t, true);
  const fetch = t.mock.method(globalThis, "fetch", () => assert.fail("Unexpected request"));
  await assert.rejects(api.createCount({}), /demo mode/);
  await assert.rejects(api.closePeriod("Demo", "2026-12-01", "2026-12-31", 0), /demo mode/);
  assert.equal(fetch.mock.callCount(), 0);
});
