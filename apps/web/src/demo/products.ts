import { ApiError } from "../api/client";
import { stock, withStockLock } from "./stockLedger";
// Demo catalog writes affect this tab's in-memory copy. They do not change the seed items used by other demos.
import type { Product, ProductInput } from "../api/products";
import { demoItems } from "./catalog";
import type { Item } from "./catalog";
import { readStorage } from "../utils/safeStorage";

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
function loadProducts(raw: string | null): Product[] {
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

let saved = readStorage(catalogKey);
let products = loadProducts(saved);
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
  const raw = readStorage(catalogKey);
  if (raw !== saved) {
    products = loadProducts(raw);
    nextId = Math.max(nextId, 1 + products.reduce((max, p) => Math.max(max, p.id), 0));
    items = toItems(products);
    saved = raw;
  }
  return items;
}

/** Avisa al proveedor de operaciones cuando se crea, edita o elimina un producto. */
export function watchItems(listener: () => void): () => void {
  listeners.add(listener);
  function refresh(event: StorageEvent) {
    if (event.key === catalogKey || event.key === null) listener();
  }
  globalThis.window?.addEventListener("storage", refresh);
  return () => {
    listeners.delete(listener);
    globalThis.window?.removeEventListener("storage", refresh);
  };
}

/** Actualiza el catálogo y su vista por SKU antes de avisar a los consumidores. */
function save(next: Product[]) {
  const raw = JSON.stringify(next);
  localStorage.setItem(catalogKey, raw);
  saved = raw;
  products = next;
  items = toItems(next);
  for (const listener of listeners) listener();
}

/** Entrega copias para que el formulario no modifique el catálogo al editar. */
export function listProducts(): Product[] {
  getItems();
  return structuredClone(products);
}

/** Normaliza SKU y protege las referencias históricas antes de publicar el catálogo. */
function checked(input: ProductInput, id?: number): ProductInput {
  const variants = input.variants.map(v => ({ ...v, sku: v.sku.trim().toUpperCase(), name: v.name.trim(), ...(v.barcode ? { barcode: v.barcode.trim() } : {}) }));
  const category = input.category.trim().replace(/\s+/g, " ");
  const existing = products.find(p => p.category.toLowerCase() === category.toLowerCase());
  const next = { ...input, name: input.name.trim(), category: existing?.category ?? category, variants };
  if (!isProduct({ ...next, id: id ?? nextId }) || !next.name || !next.category ||
      next.name.length > 150 || next.category.length > 100 || variants.length > 100 ||
      !variants.every(v => v.name && v.name.length <= 100 && v.sku.length <= 64) ||
      next.price >= 10 ** 10 || Number(next.price.toFixed(2)) !== next.price) {
    throw new ApiError(400, "Invalid product");
  }
  const others = products.filter(p => p.id !== id).flatMap(p => p.variants);
  const skus = new Set(others.map(v => v.sku));
  const codes = new Set(others.map(v => v.barcode).filter(Boolean));
  for (const v of variants) {
    if (skus.has(v.sku)) throw new ApiError(409, "SKU already exists: " + v.sku);
    if (v.barcode && codes.has(v.barcode)) throw new ApiError(409, "Barcode already exists: " + v.barcode);
    skus.add(v.sku);
    if (v.barcode) codes.add(v.barcode);
  }
  protectVariants(id, variants.map(v => v.sku));
  return next;
}

function protectVariants(id: number | undefined, keep: string[]) {
  const previous = products.find(p => p.id === id);
  for (const { sku } of previous?.variants ?? []) {
    if (keep.includes(sku)) continue;
    const ledger = stock();
    if (Object.values(ledger.balances[sku] ?? {}).some(q => (q ?? 0) > 0) ||
        ledger.operations.some(op => op.sku === sku)) throw new ApiError(409, "SKU has stock or inventory history: " + sku);
  }
}

/** Asigna un identificador al nuevo producto y publica sus variantes. */
export function createProduct(input: ProductInput): Product {
  const product = { ...checked(input), id: nextId++ };
  save([...products, product]);
  return structuredClone(product);
}

/** Sustituye el producto identificado y actualiza los artículos derivados. */
export function updateProduct(id: number, input: ProductInput): Product {
  if (!products.some(p => p.id === id)) throw new Error("Product not found");

  const product = { ...checked(input, id), id };
  save(products.map(p => p.id === id ? product : p));
  return structuredClone(product);
}

/** Retira el producto y sus variantes de los selectores demo. */
export function deleteProduct(id: number): void {
  protectVariants(id, []);
  save(products.filter(p => p.id !== id));
}

export function editCatalog<T>(change: () => T): Promise<T> {
  return withStockLock(() => {
    getItems();
    return change();
  });
}
