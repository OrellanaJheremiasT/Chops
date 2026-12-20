import { browserStorage } from "./browser-storage.mjs";
// Run the catalog clients with Pages settings to check demo CRUD through the same entry points the pages call.
import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("Pages product and location clients keep demo writes within the local catalogs", async t => {
  browserStorage(t);
  const vite = await createServer({
    configFile: false,
    logLevel: "error",
    server: { middlewareMode: true, hmr: false, ws: false },
    define: {
      "import.meta.env.PROD": "true",
      "import.meta.env.VITE_API_URL": '""',
    },
  });
  try {
    const products = await vite.ssrLoadModule("/src/api/products.ts");
    const catalog = await vite.ssrLoadModule("/src/demo/products.ts");
    const { matchesItem } = await vite.ssrLoadModule(
      "/src/demo/operationsHelpers.ts",
    );
    const received = [];

    const stop = catalog.watchItems(() => {
      received.push(catalog.getItems().map((item) => item.sku));
    });

    try {
      const created = await products.createProduct({
        revision: undefined,
        name: "Agua QA",
        category: "Bebidas",
        price: 4.5,
        variants: [{ sku: "QA-B", name: "Con gas", barcode: "000123" }],
      });

      const variant = catalog.getItems().find((item) => item.sku === "QA-B");
      assert.ok(variant);
      assert.equal(variant.barcode, "000123");
      assert.ok(matchesItem(variant, "QA-B"));
      assert.ok(matchesItem(variant, "000123"));
      assert.ok(received.at(-1).includes("QA-B"));

      await products.deleteProduct(created.id);
      assert.ok(!received.at(-1).includes("QA-B"));
    } finally {
      stop();
    }
    const locations = await vite.ssrLoadModule("/src/api/locations.ts");
    const item = {
      name: "Tea",
      category: "Drinks",
      price: 2,
      variants: [{ sku: "QA-TEA", name: "Cup" }],
    };
    const created = await products.createProduct(item);
    created.variants[0].name = "Modified copy";
    assert.equal(
      (await products.listProducts()).find((p) => p.id === created.id)
        .variants[0].name,
      "Cup",
    );
    assert.equal(
      (await products.updateProduct(created.id, { ...item, price: 3 })).price,
      3,
    );
    const original = (await products.listProducts()).find(p => p.id === created.id);
    const edits = await Promise.allSettled([4, 5].map(price =>
      products.updateProduct(created.id, { ...item, price, revision: original.revision }),
    ));
    const saved = edits.find(edit => edit.status === "fulfilled");
    assert.equal(edits.filter(edit => edit.status === "fulfilled").length, 1);
    assert.equal(edits.find(edit => edit.status === "rejected").reason.message, "Product has changed");
    assert.deepEqual((await products.listProducts()).find(p => p.id === created.id), saved.value);
    await products.deleteProduct(created.id);
    assert.ok(
      !(await products.listProducts()).some((p) => p.id === created.id),
    );

    const [stocked] = await locations.listBranches();
    await assert.rejects(locations.updateBranch(stocked.id, { ...stocked, active: false }), {
      status: 409, message: "Cannot deactivate a branch with stock",
    });
    assert.deepEqual((await locations.listBranches())[0], stocked);

    const branch = await locations.createBranch({
      name: "Test branch",
      address: "Test",
      active: true,
    });
    const defaults = (await locations.listLocations()).filter(
      (location) => location.branchId === branch.id,
    );
    assert.deepEqual(defaults.map((location) => location.type).sort(), [
      "exhibition",
      "warehouse",
    ]);
    await assert.rejects(locations.deleteLocation(defaults[0].id), {
      status: 409,
    });
    const extra = await locations.createLocation({
      name: "Annex",
      type: "warehouse",
      branchId: branch.id,
      active: true,
      description: "",
    });
    await locations.updateLocation(extra.id, { ...extra, name: "Annex 2" });
    await locations.deleteLocation(extra.id);
    const demo = await vite.ssrLoadModule("/src/demo/locations.ts");
    const warehouse = defaults.find(loc => loc.type === "warehouse");
    const byId = option => option.value === String(warehouse.id);
    assert.equal(demo.locationOptions().find(byId).label, "Test branch · Warehouse");
    await locations.updateBranch(branch.id, { ...branch, active: false });
    assert.equal(demo.locationOptions().some(byId), false);
    const history = demo.locationOptions({ includeInactive: true });
    assert.equal(history.find(byId).label, "Test branch · Warehouse");
    assert.ok(history.some(option => option.label === "Main Store · Warehouse"));

    await locations.updateBranch(branch.id, { ...branch, name: "Renamed" });
    await locations.deleteBranch(branch.id);
    assert.ok(
      !(await locations.listBranches()).some((b) => b.id === branch.id),
    );
    assert.ok(
      !(await locations.listLocations()).some((l) => l.branchId === branch.id),
    );
  } finally {
    await vite.close();
  }
});
