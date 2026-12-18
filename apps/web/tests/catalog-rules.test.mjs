import { browserStorage } from "./browser-storage.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("el catálogo normaliza categorías y SKU y rechaza conflictos sin cambiar sus productos", async t => {
  const storage = browserStorage(t);
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const catalog = await vite.ssrLoadModule("/src/demo/products.ts");
    const input = { name: "Agua", category: " bebidas ", price: 1.25,
      variants: [{ name: "Normal", sku: " qa-agua ", barcode: "000123" }] };
    const product = catalog.createProduct(input);
    assert.equal(product.variants[0].sku, "QA-AGUA");
    const before = catalog.listProducts();
    assert.throws(() => catalog.createProduct(input), /SKU/);
    assert.throws(() => catalog.updateProduct(product.id, { ...input, price: 1.235 }), /Invalid/);
    assert.throws(() => catalog.createProduct({ ...input, variants: [{ ...input.variants[0], sku: "QA-2" }] }), /Barcode/);
    for (const variants of [
      [{ name: "Otro", sku: "000123" }],
      [{ name: "Otro", sku: "QA-C", barcode: " qa-Agua " }],
      [{ name: "Uno", sku: "A", barcode: "B" }, { name: "Dos", sku: "b" }],
      [{ name: "Uno", sku: "A", barcode: "ABC" }, { name: "Dos", sku: "B", barcode: "abc" }],
    ]) {
      assert.throws(() => catalog.createProduct({ ...input, variants }), /Barcode/);
    }
    assert.deepEqual(catalog.listProducts(), before);
    const { findItems } = await vite.ssrLoadModule("/src/demo/operationsHelpers.ts");
    const ambiguous = [{ sku: "000123" }, { sku: "B", barcode: "000123" }, { sku: "0001234" }];
    assert.deepEqual(findItems(ambiguous, " 000123 "), ambiguous.slice(0, 2));
    assert.throws(() => catalog.deleteProduct(before[0].id), /history/);
    const second = catalog.createProduct({ ...input, category: "BEBIDAS", variants: [{ name: "Otro", sku: "QA-2" }] });
    assert.equal(second.category, product.category);

    const key = "chops-products-demo-v1";
    storage.setItem(key, "[{}]");
    await assert.rejects(catalog.editCatalog(() => catalog.createProduct(input)), /Invalid demo catalog/);
    assert.equal(storage.getItem(key), "[{}]");
  } finally {
    await vite.close();
  }
});
