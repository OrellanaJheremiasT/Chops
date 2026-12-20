// Use the same SKU, barcode, and name matching rules across demo operation forms.
import type { Item } from "./catalog";
type SearchItem = Pick<Item, "sku" | "name" | "variant" | "category"> & { barcode?: string };
export { demoItems } from "./catalog";
/** Forma la etiqueta visible de un artículo demo. */
export function itemLabel(item: Pick<Item, "name" | "variant" | "sku">) {
  return `${item.name} · ${item.variant} · ${item.sku}`;
}
/** Comprueba si el artículo coincide con el texto de búsqueda. */
export function matchesItem(item: SearchItem, search: string) {
  return [item.name, item.variant, item.sku, item.barcode, item.category]
    .join(" ").toLowerCase().includes(search.toLowerCase().trim());
}

export function matchesCode(item: Pick<SearchItem, "sku" | "barcode">, query: string) {
  return item.sku.toUpperCase() === query || item.barcode?.trim().toUpperCase() === query;
}

/** Los catálogos antiguos pueden tener un SKU igual al código de otra variante. */
export function findItems<T extends SearchItem>(items: readonly T[], search: string) {
  const query = search.trim().toUpperCase();
  if (!query) return [...items];
  const exact = items.filter(item => matchesCode(item, query));
  return exact.length ? exact : items.filter(item => matchesItem(item, search));
}
