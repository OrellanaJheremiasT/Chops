// Demo catalog writes affect this tab's in-memory copy. They do not change the seed items used by other demos.
import type { Product, ProductInput } from "../api/products";
import { demoItems } from "./catalog";
import type { Item } from "./catalog";
import { readStorage, writeStorage } from "../utils/safeStorage";

// Demo catalog derived from the shared demo items (variants grouped by product).
/** Agrupa las variantes de muestra por producto. */
function buildDemoProducts(): Product[] {
  const byName = new Map<string, Product>();

  for (const item of demoItems) {
    const variant = {
      sku: item.sku,
      name: item.variant,
      barcode: item.barcode,
    };
    const existing = byName.get(item.name);

    if (existing) {
      existing.variants.push(variant);
    } else {
      byName.set(item.name, {
        id: byName.size + 1,
        name: item.name,
        category: item.category,
        price: item.price,
        variants: [variant],
      });
    }
  }

  return [...byName.values()];
}

/** Copia editable del catálogo demo de esta pestaña. */
const catalogKey = "chops-products-demo-v1";
const listeners = new Set<() => void>();
const seedCosts = new Map(demoItems.map(item => [item.sku, item.cost]));

/** Comprueba los campos del catálogo antes de recuperar datos del navegador. */
function isProduct(value: unknown): value is Product {
  if (!value || typeof value !== "object") return false;

  return (
    "id" in value && typeof value.id === "number" &&
    Number.isSafeInteger(value.id) && value.id > 0 &&
    "name" in value && typeof value.name === "string" &&
    "category" in value && typeof value.category === "string" &&
    "price" in value && typeof value.price === "number" &&
    Number.isFinite(value.price) && value.price >= 0 &&
    "variants" in value && Array.isArray(value.variants) &&
    value.variants.length > 0 &&
    value.variants.every((v: unknown) =>
      v !== null && typeof v === "object" &&
      "sku" in v && typeof v.sku === "string" &&
      v.sku.length > 0 && v.sku === v.sku.trim().toUpperCase() &&
      "name" in v && typeof v.name === "string" &&
      (!("barcode" in v) || typeof v.barcode === "string")
    )
  );
}

/** Recupera el catálogo demo junto con las variantes creadas en visitas anteriores. */
function loadProducts(): Product[] {
  const raw = readStorage(catalogKey);
  if (raw !== null) {
    try {
      const data: unknown = JSON.parse(raw);
      if (Array.isArray(data) && data.every(isProduct)) {
        const ids = data.map(p => p.id);
        const skus = data.flatMap(p => p.variants.map(v => v.sku));
        if (
          new Set(ids).size === ids.length &&
          new Set(skus).size === skus.length
        ) {
          return data;
        }
      }
    } catch {
      // Un catálogo ilegible se recupera con los productos de muestra.
    }
  }
  return buildDemoProducts();
}

let products = loadProducts();
let nextId = products.reduce((max, p) => Math.max(max, p.id), 0) + 1;

/** Convierte cada variante editable en un artículo de inventario y caja. */
function toItems(catalog: Product[]): Item[] {
  return catalog.flatMap(product =>
    product.variants.map(variant => ({
      sku: variant.sku,
      name: product.name,
      variant: variant.name,
      barcode: variant.barcode ?? "",
      category: product.category,
      price: product.price,
      cost: seedCosts.get(variant.sku) ?? 0,
    }))
  );
}

let items = toItems(products);

/** Devuelve la misma referencia hasta que cambie el catálogo. */
export function getItems(): Item[] {
  return items;
}

/** Avisa al proveedor de operaciones cuando se crea, edita o elimina un producto. */
export function watchItems(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Actualiza el catálogo y su vista por SKU antes de avisar a los consumidores. */
function save(next: Product[]) {
  products = next;
  items = toItems(next);
  writeStorage(catalogKey, JSON.stringify(next));
  for (const listener of listeners) listener();
}

/** Entrega copias para que el formulario no modifique el catálogo al editar. */
export function listProducts(): Product[] {
  return structuredClone(products);
}

/** Asigna un identificador al nuevo producto y publica sus variantes. */
export function createProduct(input: ProductInput): Product {
  const product = { ...structuredClone(input), id: nextId++ };
  save([...products, product]);
  return structuredClone(product);
}

/** Sustituye el producto identificado y actualiza los artículos derivados. */
export function updateProduct(id: number, input: ProductInput): Product {
  if (!products.some(p => p.id === id)) throw new Error("Product not found");

  const product = { ...structuredClone(input), id };
  save(products.map(p => p.id === id ? product : p));
  return structuredClone(product);
}

/** Retira el producto y sus variantes de los selectores demo. */
export function deleteProduct(id: number): void {
  save(products.filter(p => p.id !== id));
}