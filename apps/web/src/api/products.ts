// Keep the catalog contract identical for the HTTP client and the demo adapter so pages can switch at build time.
import { apiGet, apiRequest, demoMode } from "./client";

/** Identifica por SKU una presentación vendible. */
export type ProductVariant = {
  sku: string;
  name: string;
  barcode?: string;
};

/** Agrupa datos comerciales y variantes bajo un identificador de catálogo. */
export type Product = {
  id: number;
  revision?: string;
  name: string;
  category: string;
  price: number;
  variants: ProductVariant[];
};

/** Describe los campos editables de un producto. */
export type ProductInput = Omit<Product, "id">;

export const productsDemoMode = demoMode;

/** Devuelve los productos registrados en el catálogo. */
export async function listProducts(
  signal?: AbortSignal
): Promise<Product[]> {
  if (productsDemoMode) {
    const demo = await import("../demo/products");
    return demo.listProducts();
  }

  return apiGet<Product[]>("/api/v1/products", signal);
}

/** Registra un producto con sus variantes. */
export async function createProduct(
  input: ProductInput
): Promise<Product> {
  if (productsDemoMode) {
    const demo = await import("../demo/products");
    return demo.editCatalog(() => demo.createProduct(input));
  }

  return apiRequest<Product>("/api/v1/products", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Guarda los cambios del producto identificado. */
export async function updateProduct(
  id: number,
  input: ProductInput
): Promise<Product> {
  if (productsDemoMode) {
    const demo = await import("../demo/products");
    return demo.editCatalog(() => demo.updateProduct(id, input));
  }

  return apiRequest<Product>(`/api/v1/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** Elimina el producto indicado del catálogo. */
export async function deleteProduct(id: number): Promise<void> {
  if (productsDemoMode) {
    const demo = await import("../demo/products");
    return demo.editCatalog(() => demo.deleteProduct(id));
  }

  await apiRequest<void>(`/api/v1/products/${id}`, {
    method: "DELETE",
  });
}
