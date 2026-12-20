import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

async function client(t, demo) {
  const vite = await createServer({
    configFile: false,
    logLevel: "error",
    server: { middlewareMode: true, hmr: false, ws: false },
    define: {
      "import.meta.env.PROD": "true",
      "import.meta.env.DEV": "false",
      "import.meta.env.VITE_API_URL": JSON.stringify(demo ? "" : "https://api.example.test/"),
    },
  });
  t.after(() => vite.close());
  return vite.ssrLoadModule("/src/api/operations.ts");
}

test("la API separa ubicaciones, conserva los saldos por SKU y propaga errores sin usar la demo", async t => {
  const api = await client(t, false);
  const signal = new AbortController().signal;
  const data = {
    products: [{ name: "Agua", category: "Bebidas", price: 2.45, variants: [{ sku: "A", name: "Normal" }] }],
    branches: [{ id: 1, name: "Tienda", active: false }],
    locations: [
      { id: 1, branchId: 1, type: "exhibition", name: "Sala", active: true },
      { id: 2, branchId: null, type: "warehouse", name: "Central", active: true },
    ],
    "inventory/balances": [{ sku: "A", locationId: 1, quantity: 2 }, { sku: "A", locationId: 2, quantity: 7 }],
    sales: [],
    losses: [],
  };
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.signal, signal);
    const path = url.split("https://api.example.test/api/v1/")[1];
    assert.ok(Object.hasOwn(data, path));
    return Response.json(data[path]);
  });
  const stock = await api.loadOperations(api.listSales, signal);
  assert.deepEqual(stock.areas.map(area => area.active), [false, true]);
  assert.equal(stock.physical.A[1], 2);
  assert.equal(stock.physical.A[2], 7);
  data.losses.push({ quantity: 1.5 });
  await assert.rejects(api.loadOperations(api.listLosses, signal), /Invalid loss/);
  data["inventory/balances"][0].quantity = -1;
  await assert.rejects(api.loadOperations(api.listSales, signal), /Invalid inventory/);
});

test("Pages sin URL no envía cobros ni mermas a un servidor", async t => {
  const api = await client(t, true);
  const fetch = t.mock.method(globalThis, "fetch", async () => assert.fail("Unexpected network request"));
  await assert.rejects(api.createSale({}), /demo mode/);
  await assert.rejects(api.createLoss({}), /demo mode/);
  assert.equal(fetch.mock.callCount(), 0);
});

test("una ruta de historial ausente se distingue de un fallo de red", async t => {
  const api = await client(t, false);
  const signal = new AbortController().signal;
  t.mock.method(globalThis, "fetch", async () => Response.json({ detail: "Not found" }, { status: 404 }));
  for (const list of [api.listSales, api.listLosses]) {
    await assert.rejects(list(signal), error => api.operationLoadError(error).includes("404"));
  }
  assert.equal(api.operationLoadError(new TypeError("Failed to fetch")), "Could not load API data. Use Refresh.");
});
