import { lowStockThreshold } from "../features/inventory/lowStock";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { Pencil, Plus, RefreshCcw, Search, Trash2, X } from "lucide-react";

import { ApiError } from "../api/client";
import { inventoryDemoMode, listBalances } from "../api/inventory";
import {
  createProduct,
  deleteProduct,
  listProducts,
  productsDemoMode,
  updateProduct,
} from "../api/products";
import type { Product, ProductInput, ProductVariant } from "../api/products";
import ChopsSelect from "../components/ChopsSelect";
import { useAppDialog } from "../components/dialog/dialogContext";
import { useToast } from "../components/toastContext";
import { matchesCode } from "../demo/operationsHelpers";
import { useOperations } from "../demo/operationsHook";
import { useLanguage } from "../i18n/languageHook";

/** El identificador es nulo mientras el producto todavía es un borrador. */
type ProductDraft = Omit<ProductInput, "price"> & { id: number | null; price: string };

/** Prepara la primera variante del formulario de alta. */
function blankProduct(): ProductDraft {
  return {
    id: null,
    name: "",
    category: "",
    price: "",
    variants: [{ sku: "", name: "" }],
  };
}

/** Traduce los errores del catálogo al idioma de la pantalla. */
function errorMessage(error: unknown, spanish: boolean): string {
  if (error instanceof ApiError) {
    if (error.status === 409 && error.message === "Product has changed") {
      return spanish
        ? "El producto cambió. Cierra el formulario y vuelve a abrirlo para revisar los cambios."
        : "This product changed. Close and reopen the form to review the latest values.";
    }
    if (error.status === 409 && error.message.includes("inventory history")) {
      return spanish
        ? "El historial de inventario requiere conservar este producto y sus SKU registrados."
        : "Inventory history requires keeping this product and its recorded SKUs.";
    }
    if (error.status === 409 && error.message.startsWith("Barcode already exists:")) {
      return spanish
        ? "Otra variante ya usa ese identificador como SKU o código de barras."
        : "Another variant already uses that SKU or barcode.";
    }
    if (error.status === 409) {
      return spanish
        ? "El SKU ya existe en el catálogo."
        : "This SKU already exists in the catalog.";
    }
    if (error.status === 400) {
      return spanish
        ? "Datos inválidos. Revisa el formulario."
        : "Invalid data. Check the form.";
    }
    if (error.status === 404) {
      return spanish
        ? "El producto ya no existe. Actualiza el catálogo."
        : "The product no longer exists. Refresh the catalog.";
    }
  }

  if (productsDemoMode) {
    return spanish
      ? "No se pudo completar la operación en el catálogo demo."
      : "The demo catalog operation could not be completed.";
  }

  return spanish
    ? "No se pudo completar la solicitud. Comprueba que Spring Boot esté encendido."
    : "Request failed. Make sure the Spring Boot API is running.";
}

/** Gestiona el catálogo, sus variantes y las existencias visibles por producto. */
export default function ProductsPage() {
  const { t, language } = useLanguage();
  const spanish = language === "es";
  const dialog = useAppDialog();
  const { notify } = useToast();
  const { balances, operations } = useOperations();

  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<ProductDraft | null>(null);
  const [formError, setFormError] = useState("");
  const [loadError, setLoadError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const modalRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const formOpen = editing !== null;

  useLayoutEffect(() => {
    if (formOpen) {
      const modal = modalRef.current;
      if (!modal) return;

      if (!modal.open) modal.showModal();
      modal.querySelector<HTMLInputElement>("#product-name")?.focus();
      return;
    }

    const opener = openerRef.current;
    if (!opener) return;

    // Una edición puede hacer que la fila desaparezca del filtro actual.
    if (opener.isConnected && !opener.disabled) {
      opener.focus();
    } else {
      addRef.current?.focus();
    }

    openerRef.current = null;
  }, [formOpen]);

  /** Mantiene el recorrido de Tab dentro de los controles habilitados del formulario. */
  function handleModalKey(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;

    const controls = event.currentTarget.querySelectorAll<HTMLElement>(
      "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)",
    );

    const first = controls[0];
    const last = controls[controls.length - 1];

    if (!first || !last) {
      event.preventDefault();
      return;
    }

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const [stockBySku, setStockBySku] = useState<Record<string, number>>({});
  const [stockLoading, setStockLoading] = useState(!inventoryDemoMode);
  const [stockError, setStockError] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    listProducts(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setProducts(items);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoadError(error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [version]);

  useEffect(() => {
    if (inventoryDemoMode) return;

    const controller = new AbortController();

    listBalances(controller.signal)
      .then((rows) => {
        if (controller.signal.aborted) return;

        const totals: Record<string, number> = {};
        for (const row of rows) {
          totals[row.sku] = (totals[row.sku] ?? 0) + row.quantity;
        }
        setStockBySku(totals);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setStockBySku({});
        setStockError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setStockLoading(false);
      });

    return () => controller.abort();
  }, [version]);

  const threshold = lowStockThreshold();
  const query = search.trim().toLowerCase();
  const categories = [...new Set(products.map(p => p.category))].sort();
  const selectedCategory = categories.includes(category) ? category : "";
  const scoped = products.filter(p => !selectedCategory || p.category === selectedCategory);
  const code = search.trim().toUpperCase();
  const exact = code ? scoped.filter(p => p.variants.some(v => matchesCode(v, code))) : [];
  const filteredProducts = exact.length ? exact : scoped.filter(
    (product) =>
      product.name.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query) ||
      product.variants.some(
        (variant) =>
          variant.sku.toLowerCase().includes(query) ||
          Boolean(variant.barcode?.toLowerCase().includes(query)),
      ),
  );

  /** Suma las unidades de las variantes usando la fuente activa de inventario. */
  function totalStock(variants: ProductVariant[]): number {
    const skus = new Set(variants.map((variant) => variant.sku));
    let total = 0;

    for (const sku of skus) {
      if (inventoryDemoMode) {
        const stock = balances[sku];
        total += (stock?.exhibition ?? 0) + (stock?.warehouse ?? 0);
      } else {
        total += stockBySku[sku] ?? 0;
      }
    }

    return total;
  }

  /** Mantiene la identidad del SKU mientras tenga existencias o historial. */
  function hasStockRef(sku: string): boolean {
    const stock = Object.hasOwn(balances, sku) ? balances[sku] : undefined;
    return (
      Boolean(stock && (stock.exhibition > 0 || stock.warehouse > 0)) ||
      operations.some((op) => op.sku === sku)
    );
  }

  /** Reinicia las consultas. Los efectos cancelan las lecturas anteriores. */
  function reloadProducts() {
    setLoading(true);
    setLoadError(null);
    if (!inventoryDemoMode) {
      setStockLoading(true);
      setStockError(false);
    }
    setVersion((current) => current + 1);
  }

  /** Abre un formulario vacío para crear un producto. */
  function openCreate() {
    setFormError("");
    setEditing(blankProduct());
  }

  /** Copia las variantes para que cancelar el formulario conserve el producto. */
  function openEdit(product: Product) {
    setFormError("");
    setEditing({
      ...product,
      price: String(product.price),
      revision: product.revision ?? (productsDemoMode ? "initial" : undefined),
      variants: product.variants.map((variant) => ({ ...variant })),
    });
  }

  /** Cambia un campo de una sola variante del borrador. */
  function updateVariant(
    index: number,
    field: keyof ProductVariant,
    value: string,
  ) {
    setEditing((current) => {
      if (!current) return null;

      return {
        ...current,
        variants: current.variants.map((variant, position) =>
          position === index ? { ...variant, [field]: value } : variant,
        ),
      };
    });
  }

  /** Valida los datos y guarda el producto en el catálogo activo. */
  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || working) return;

    const payload: ProductInput = {
      ...(editing.revision ? { revision: editing.revision } : {}),
      name: editing.name.trim(),
      category: editing.category.trim(),
      price: Number(editing.price),
      variants: editing.variants.map((variant) => ({
        sku: variant.sku.trim().toUpperCase(),
        name: variant.name.trim(),
        barcode: variant.barcode?.trim() ?? "",
      })),
    };

    if (
      !payload.name ||
      !payload.category ||
      !editing.price.trim() ||
      payload.variants.length === 0 ||
      payload.variants.some((variant) => !variant.sku || !variant.name)
    ) {
      setFormError(t("Complete all required fields."));
      return;
    }

    if (
      !Number.isFinite(payload.price) ||
      payload.price < 0 ||
      payload.price >= 10 ** 10 ||
      Number(payload.price.toFixed(2)) !== payload.price
    ) {
      setFormError(
        spanish
          ? "El precio debe ser válido, no negativo y tener máximo 2 decimales."
          : "Price must be non-negative with up to 2 decimal places.",
      );
      return;
    }

    const others = products.filter((product) => product.id !== editing.id);
    const skus = payload.variants.map((variant) => variant.sku);
    const usedSkus = new Set(
      others.flatMap((product) =>
        product.variants.map((variant) => variant.sku),
      ),
    );

    if (
      new Set(skus).size !== skus.length ||
      skus.some((sku) => usedSkus.has(sku))
    ) {
      setFormError(t("Each SKU must be unique."));
      return;
    }

    // Las versiones anteriores de la API omiten barcode incluso al guardar.
    if (!productsDemoMode && products.length && products.every(p => p.variants.every(v => v.barcode === undefined))
        && payload.variants.some(v => v.barcode)) {
      setFormError(spanish
        ? "La API activa aún no admite códigos de barras. Actualiza el servidor antes de guardar."
        : "The running API does not support barcodes yet. Update the server before saving.");
      return;
    }

    if (productsDemoMode) {
      const original = products.find((product) => product.id === editing.id);
      const removesUsedSku = original?.variants.some(
        (variant) => !skus.includes(variant.sku) && hasStockRef(variant.sku),
      );

      if (removesUsedSku) {
        setFormError(
          spanish
            ? "Conserva los SKU que tienen existencias o historial."
            : "Keep SKUs that have stock or inventory history.",
        );
        return;
      }
    }

    setWorking(true);
    setFormError("");

    try {
      if (editing.id === null) {
        const created = await createProduct(payload);
        setProducts((current) => [...current, created]);
      } else {
        const updated = await updateProduct(editing.id, payload);
        setProducts((current) =>
          current.map((product) =>
            product.id === updated.id ? updated : product,
          ),
        );
      }

      setEditing(null);
      notify(
        spanish
          ? "Producto guardado correctamente."
          : "Product saved successfully.",
        "success",
      );
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.message === "Product has changed")) {
        reloadProducts();
      }
      setFormError(errorMessage(error, spanish));
    } finally {
      setWorking(false);
    }
  }

  /** Protege las referencias demo y pide confirmación antes del borrado. */
  async function removeProduct(product: Product) {
    if (working) return;

    if (
      productsDemoMode &&
      product.variants.some((variant) => hasStockRef(variant.sku))
    ) {
      notify(
        spanish
          ? "Este producto tiene existencias o historial de inventario."
          : "This product has stock or inventory history.",
        "warning",
      );
      return;
    }

    const confirmed = await dialog.confirm({
      title: spanish ? "¿Eliminar producto?" : "Delete product?",
      message: spanish
        ? `¿Eliminar "${product.name}"? Esta acción no se puede deshacer.`
        : `Delete "${product.name}"? This action cannot be undone.`,
      confirmLabel: spanish ? "Eliminar" : "Delete",
      cancelLabel: t("Cancel"),
      closeLabel: spanish ? "Cerrar" : "Close",
      tone: "danger",
    });

    if (!confirmed) return;

    setWorking(true);
    setLoadError(null);

    try {
      await deleteProduct(product.id);
      setProducts((current) =>
        current.filter((item) => item.id !== product.id),
      );
      notify(spanish ? "Producto eliminado." : "Product deleted.", "success");
    } catch (error) {
      setLoadError(error);
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="products-page">
      <div className="page-title">
        <div>
          <h2>{t("Products")}</h2>
          <p>{t("Manage your product catalog and SKU variants.")}</p>
        </div>
        <span className="badge badge-info">
          {productsDemoMode
            ? t("Demo Data")
            : spanish
              ? "API conectada"
              : "API data"}
        </span>
      </div>

      <div className="products-toolbar">
        <div className="products-category">
          <label htmlFor="category-filter">{t("Category")}</label>
          <ChopsSelect
            id="category-filter"
            ariaLabel={t("Category")}
            value={selectedCategory}
            options={[
              { value: "", label: spanish ? "Todas" : "All" },
              ...categories.map(value => ({ value, label: t(value) })),
            ]}
            onChange={setCategory}
          />
        </div>
        <div className="products-search">
          <Search size={17} aria-hidden="true" />
          <input
            aria-label={t("Search products")}
            placeholder={spanish
              ? "Buscar por nombre, categoría, SKU o código de barras..."
              : "Search by name, category, SKU or barcode..."}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={reloadProducts}
          disabled={loading || working}
        >
          <RefreshCcw size={16} />
          {spanish ? "Actualizar" : "Refresh"}
        </button>

        <button
          type="button"
          className="btn btn-primary"
          ref={addRef}
          onClick={(event) => {
            openerRef.current = event.currentTarget;
            openCreate();
          }}
          disabled={loading || loadError !== null || working}
        >
          <Plus size={17} />
          {t("Add Product")}
        </button>
      </div>

      {loadError !== null && (
        <p className="product-form-error" role="alert">
          {errorMessage(loadError, spanish)}
        </p>
      )}

      {!inventoryDemoMode && stockError && (
        <p className="product-form-error" role="alert">
          {spanish
            ? "No se pudieron cargar las existencias. Pulsa Actualizar para reintentar."
            : "Could not load inventory balances. Use Refresh to try again."}
        </p>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t("Product")}</th>
              <th>{t("Category")}</th>
              <th>{t("Variants / SKU")}</th>
              <th>{t("Price")}</th>
              <th>{t("Stock")}</th>
              <th>{t("Actions")}</th>
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="products-empty">
                  {t("Loading…")}
                </td>
              </tr>
            )}

            {!loading &&
              loadError === null &&
              filteredProducts.map((product) => {
                const variants = product.variants.filter(v => !exact.length || matchesCode(v, code));
                const units = totalStock(variants);
                const availability = units === 0 ? "Out of Stock" : units <= threshold ? "Low Stock" : "In Stock";
                return (
                <tr key={product.id}>
                  <td>
                    <strong>{product.name}</strong>
                  </td>
                  <td>{product.category}</td>
                  <td>
                    <div className="product-variants">
                      {variants.map((variant) => (
                        <span key={variant.sku}>
                          {variant.name}: <code>{variant.sku}</code>
                          {variant.barcode && (
                            <>
                              {" "}
                              · <code>{variant.barcode}</code>
                            </>
                          )}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>S/ {product.price.toFixed(2)}</td>
                  <td>
                    <span
                      className="badge badge-info"
                      title={
                        stockError
                          ? spanish
                            ? "No se pudieron consultar las existencias"
                            : "Could not retrieve stock balances"
                          : stockLoading
                            ? t("Loading…")
                            : spanish
                              ? "Existencias totales en todas las ubicaciones"
                              : "Total stock across all locations"
                      }
                    >
                      {stockError
                        ? "—"
                        : stockLoading
                          ? "…"
                          : units}
                    </span>
                    {!stockLoading && !stockError && (
                      <small> · {t(availability)}</small>
                    )}
                  </td>
                  <td>
                    <div className="product-actions">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={working}
                        onClick={(event) => {
                          openerRef.current = event.currentTarget;
                          openEdit(product);
                        }}
                        aria-label={`${t("Edit")} ${product.name}`}
                      >
                        <Pencil size={15} />
                        {t("Edit")}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={working}
                        onClick={() => removeProduct(product)}
                        aria-label={`${t("Delete")} ${product.name}`}
                      >
                        <Trash2 size={15} />
                        {t("Delete")}
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}

            {!loading &&
              loadError === null &&
              filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={6} className="products-empty">
                    {t("No products found.")}
                  </td>
                </tr>
              )}

            {!loading && loadError !== null && (
              <tr>
                <td colSpan={6} className="products-empty">
                  {spanish
                    ? "No se pudo cargar el catálogo. Usa Actualizar para reintentar."
                    : "Could not load catalog. Use Refresh to retry."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="products-note">
        {productsDemoMode
          ? spanish
            ? "El catálogo demo se guarda en este navegador."
            : "The demo catalog is saved in this browser."
          : spanish
            ? "El catálogo de Spring Boot se reinicia al apagar la API. El stock mostrado suma todas las ubicaciones."
            : "The Spring Boot catalog resets when the API restarts. Displayed stock includes all locations."}
      </p>

      {editing && (
        <dialog
          ref={modalRef}
          className="product-modal"
          aria-labelledby="product-form-title"
          onKeyDown={handleModalKey}
          onCancel={(event) => {
            event.preventDefault();
            if (!working) setEditing(null);
          }}
        >
          <div className="product-modal-header">
            <h3 id="product-form-title">
              {editing.id === null ? t("Add Product") : t("Edit Product")}
            </h3>
            <button
              type="button"
              className="product-icon-button"
              disabled={working}
              onClick={() => setEditing(null)}
              aria-label={t("Close form")}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={saveProduct}>
            <div className="field">
              <label htmlFor="product-name">{t("Product Name")}</label>
              <input
                id="product-name"
                maxLength={150}
                value={editing.name}
                onChange={(event) =>
                  setEditing({ ...editing, name: event.target.value })
                }
                disabled={working}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="product-category">{t("Category")}</label>
              <input
                id="product-category"
                maxLength={100}
                value={editing.category}
                onChange={(event) =>
                  setEditing({ ...editing, category: event.target.value })
                }
                disabled={working}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="product-price">{t("Base Price (S/)")}</label>
              <input
                id="product-price"
                type="number"
                min="0"
                max="9999999999.99"
                step="0.01"
                value={editing.price}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    price: event.target.value,
                  })
                }
                disabled={working}
                required
              />
            </div>

            <div className="product-variant-heading">
              <h4>{t("Variants")}</h4>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={working || editing.variants.length >= 100}
                onClick={() =>
                  setEditing({
                    ...editing,
                    variants: [...editing.variants, { sku: "", name: "" }],
                  })
                }
              >
                <Plus size={15} />
                {t("Add Variant")}
              </button>
            </div>

            {editing.variants.map((variant, index) => (
              <div className="product-variant-editor" key={index}>
                <div className="field">
                  <label htmlFor={`variant-name-${index}`}>
                    {t("Variant")}
                  </label>
                  <input
                    id={`variant-name-${index}`}
                    placeholder={t("e.g. 500 ml")}
                    maxLength={100}
                    value={variant.name}
                    onChange={(event) =>
                      updateVariant(index, "name", event.target.value)
                    }
                    disabled={working}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor={`variant-sku-${index}`}>SKU</label>
                  <input
                    id={`variant-sku-${index}`}
                    placeholder={t("e.g. BEV-COKE-500")}
                    maxLength={64}
                    value={variant.sku}
                    onChange={(event) =>
                      updateVariant(index, "sku", event.target.value)
                    }
                    disabled={working}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor={`variant-barcode-${index}`}>
                    {spanish ? "Código de barras" : "Barcode"}
                  </label>
                  <input
                    id={`variant-barcode-${index}`}
                    type="text"
                    maxLength={64}
                    value={variant.barcode ?? ""}
                    onKeyDown={event => {
                      if (event.key === "Enter") event.preventDefault();
                    }}
                    onChange={(event) =>
                      updateVariant(index, "barcode", event.target.value)
                    }
                    disabled={working}
                  />
                </div>

                {editing.variants.length > 1 && (
                  <button
                    type="button"
                    className="product-remove-variant"
                    disabled={working}
                    onClick={() =>
                      setEditing({
                        ...editing,
                        variants: editing.variants.filter(
                          (_, position) => position !== index,
                        ),
                      })
                    }
                  >
                    {t("Remove variant")}
                  </button>
                )}
              </div>
            ))}

            {formError && (
              <p className="product-form-error" role="alert">
                {formError}
              </p>
            )}

            <div className="product-form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={working}
                onClick={() => setEditing(null)}
              >
                {t("Cancel")}
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={working}
              >
                {working
                  ? spanish
                    ? "Guardando…"
                    : "Saving…"
                  : t("Save Product")}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </section>
  );
}
