// Use the same SKU, barcode, and name matching rules across demo operation forms.
import type { Item } from "./catalog";
export { demoItems } from "./catalog";
/** Forma la etiqueta visible de un artículo demo. */
export function itemLabel(item: Item) {
  return `${item.name} · ${item.variant} · ${item.sku}`;
}
/** Comprueba si el artículo coincide con el texto de búsqueda. */
export function matchesItem(item: Item, search: string) {
  return [item.name, item.variant, item.sku, item.barcode, item.category]
    .join(" ").toLowerCase().includes(search.toLowerCase().trim());
}

/** Un código exacto identifica la presentación aunque otras contengan el mismo texto. */
export function findItems(items: Item[], search: string) {
  const query = search.trim().toUpperCase();
  const exact = query && items.find(i => i.sku === query || i.barcode.toUpperCase() === query);
  return exact ? [exact] : items.filter(i => matchesItem(i, search));
}
