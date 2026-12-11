import { browserStorage } from "./browser-storage.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("el catálogo normaliza categorías y SKU y rechaza conflictos sin cambiar sus productos", async t => {
  browserStorage(t);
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
    assert.deepEqual(catalog.listProducts(), before);
    assert.throws(() => catalog.deleteProduct(before[0].id), /history/);
    const second = catalog.createProduct({ ...input, category: "BEBIDAS", variants: [{ name: "Otro", sku: "QA-2" }] });
    assert.equal(second.category, product.category);
  } finally {
    await vite.close();
  }
});
