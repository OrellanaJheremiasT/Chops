// Demo catalog writes affect this tab's in-memory copy. They do not change the seed items used by other demos.
import type { Product, ProductInput } from "../api/products";
import { demoItems } from "./catalog";

// Demo catalog derived from the shared demo items (variants grouped by product).
/** Agrupa las variantes de muestra por producto. */
function buildDemoProducts(): Product[] {
  const byName = new Map<string, Product>();

  for (const item of demoItems) {
    const variant = { sku: item.sku, name: item.variant };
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
let demoProducts: Product[] = buildDemoProducts();

let nextDemoId = demoProducts.length + 1;

/** Devuelve los productos registrados en el catálogo. */
export function listProducts(): Product[] {
  return structuredClone(demoProducts);
}

/** Registra un producto con sus variantes. */
export function createProduct(
  input: ProductInput
): Product {
  const created = { ...structuredClone(input), id: nextDemoId++ };
  demoProducts.push(created);
  return structuredClone(created);
}

/** Guarda los cambios del producto identificado. */
export function updateProduct(
  id: number,
  input: ProductInput
): Product {
  const index = demoProducts.findIndex((item) => item.id === id);
  if (index < 0) throw new Error("Product not found");

  const updated = { ...structuredClone(input), id };
  demoProducts[index] = updated;
  return structuredClone(updated);
}

/** Elimina el producto indicado del catálogo. */
export function deleteProduct(id: number): void {
  demoProducts = demoProducts.filter((item) => item.id !== id);
}
