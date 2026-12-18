import { useSubmission } from "../components/useSubmission";
import { findItems } from "../demo/operationsHelpers";
import { activeLocations, locationOptions } from "../demo/locations";
// La caja demo cobra en céntimos y consulta el inventario compartido de exhibición.
import { useState } from "react";
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ReceiptText,
  Search,
  ShoppingCart,
  Trash2,
} from "lucide-react";

import { useLanguage } from "../i18n/languageHook";
import { useOperations } from "../demo/operationsHook";
import type { CartLine } from "../demo/applySale";

/** Distingue los medios de pago de la caja. */
type PaymentMethod = "cash" | "card";

/** Reúne los datos que caja necesita para vender una variante. */
type CatalogItem = {
  sku: string;
  barcode: string;
  name: string;
  variant: string;
  priceCents: number;
  exhibitionStock: number;
};

/** Combina los datos del catálogo con las cantidades del carrito. */
type CartRow = CatalogItem & {
  quantity: number;
};

/** Conserva el detalle cobrado por una línea de venta. */
type ReceiptItem = {
  sku: string;
  name: string;
  variant: string;
  priceCents: number;
  quantity: number;
};

/** Reúne las líneas, importes y forma de pago del comprobante. */
type SaleReceipt = {
  id: string;
  createdAt: string;
  method: PaymentMethod;
  items: ReceiptItem[];
  totalCents: number;
  paidCents: number;
  changeCents: number;
};

/** Formatea el importe para su presentación en caja. */
function formatMoney(cents: number) {
  return `S/ ${(cents / 100).toFixed(2)}`;
}

/** Gestiona el carrito, el cobro y el comprobante de la caja demo. */
export default function CheckoutPage() {
  const { t, language } = useLanguage();

  const { items, physical, sell } = useOperations();
  const exhibitions = activeLocations().filter(loc => loc.type === "exhibition");
  const [selection, setSelection] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const selected = exhibitions.find(loc => String(loc.id) === selection);
  // Si se desactiva la exhibición, un carrito abierto nunca pasa a otra sucursal.
  const locationId = String(selected?.id ?? (cart.length ? "" : exhibitions[0]?.id ?? ""));
  const catalog: CatalogItem[] = items.map(item => ({
    ...item,
    priceCents: Math.round(item.price * 100),
    exhibitionStock: physical[item.sku]?.[Number(locationId)] ?? 0,
  }));
  const [search, setSearch] = useState("");

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");

  const [cashReceived, setCashReceived] = useState("");
  const [error, setError] = useState("");

  const [sales, setSales] = useState<SaleReceipt[]>([]);
  const [lastReceipt, setLastReceipt] = useState<SaleReceipt | null>(null);

  const matches = new Set(findItems(items, search).map(item => item.sku));
  const filteredCatalog = catalog.filter(product => matches.has(product.sku));

  const cartProducts: CartRow[] = cart.flatMap((entry) => {
    const product = catalog.find((item) => item.sku === entry.sku);

    if (!product) return [];

    return [{ ...product, quantity: entry.quantity }];
  });

  const totalCents = cartProducts.reduce(
    (total, item) => total + item.priceCents * item.quantity,
    0,
  );

  const totalQuantity = cartProducts.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  // Convert cash input to cents before comparing it with the cart total.
  const receivedCents =
    cashReceived.trim() !== "" && Number.isFinite(Number(cashReceived))
      ? Math.round(Number(cashReceived) * 100)
      : 0;

  const changeCents =
    paymentMethod === "cash" ? Math.max(0, receivedCents - totalCents) : 0;

  /** Busca las unidades de un SKU presentes en el carrito. */
  function cartQuantity(sku: string) {
    return cart.find((item) => item.sku === sku)?.quantity ?? 0;
  }

  /** Incorpora una unidad al carrito según el stock disponible. */
  function addToCart(product: CatalogItem) {
    const currentQuantity = cartQuantity(product.sku);

    if (currentQuantity >= product.exhibitionStock) {
      setError("Not enough exhibition stock.");
      return;
    }

    setSelection(locationId);
    setCart((current) => {
      const existing = current.find((item) => item.sku === product.sku);

      if (existing) {
        return current.map((item) =>
          item.sku === product.sku
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      return [...current, { sku: product.sku, quantity: 1 }];
    });

    setError("");
  }

  /** Ajusta las unidades de la línea seleccionada. */
  function changeQuantity(sku: string, difference: number) {
    const product = catalog.find((item) => item.sku === sku);

    if (!product) return;

    const nextQuantity = cartQuantity(sku) + difference;

    if (nextQuantity > product.exhibitionStock) {
      setError("Not enough exhibition stock.");
      return;
    }

    if (nextQuantity <= 0) {
      setError("Use Remove to delete this line.");
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.sku === sku ? { ...item, quantity: nextQuantity } : item,
      ),
    );

    setError("");
  }

  /** Quita la variante seleccionada del carrito. */
  function removeFromCart(sku: string) {
    setCart((current) => current.filter((item) => item.sku !== sku));

    setError("");
  }

  /** Vacía las líneas de la compra actual. */
  function clearCart() {
    setCart([]);
    setCashReceived("");
    setError("");
  }

  /** Valida el cobro y genera el comprobante de la venta demo. */
  const { pending, submit } = useSubmission(async () => {

    if (cart.length === 0) {
      setError("Add at least one product to the cart.");
      return;
    }

    const paidCents =
      paymentMethod === "cash"
        ? Math.round(Number(cashReceived) * 100)
        : totalCents;

    if (
      paymentMethod === "cash" &&
      (cashReceived.trim() === "" ||
        !Number.isSafeInteger(paidCents) ||
        paidCents < totalCents)
    ) {
      setError("Received amount must cover the total.");
      return;
    }

    const receiptItems: ReceiptItem[] = cartProducts.map((item) => ({
      sku: item.sku,
      name: item.name,
      variant: item.variant,
      priceCents: item.priceCents,
      quantity: item.quantity,
    }));

    const sale = await sell(cart, Number(locationId), new Map(receiptItems.map(item => [item.sku, item.priceCents])));
    if (typeof sale === "string") {
      setError(sale);
      return;
    }

    const receipt: SaleReceipt = {
      ...sale,
      method: paymentMethod,
      items: receiptItems,
      totalCents,
      paidCents,
      changeCents: Math.max(0, paidCents - totalCents),
    };

    setSales((current) => [receipt, ...current]);
    setLastReceipt(receipt);

    setCart([]);
    setCashReceived("");
    setPaymentMethod("cash");
    setError("");
  });

  return (
    <section className="checkout-page" inert={pending} aria-busy={pending}>
      <div className="page-title">
        <div>
          <h2>{t("Sales")}</h2>
          <p>{t("Create a sale using exhibition stock.")}</p>
        </div>

        <span className="badge badge-info">{t("Demo Data")}</span>
      </div>

      <div className="checkout-workspace">
        <section className="checkout-panel">
          <div className="checkout-panel-heading">
            <div>
              <h3>{t("Product Catalog")}</h3>
            </div>
          </div>

          <label htmlFor="sale-location">{t("Exhibition")}</label>
          <select id="sale-location" value={locationId} disabled={cart.length > 0 || !exhibitions.length}
            onChange={event => setSelection(event.target.value)}>
            {!locationId && <option value="">{t("Exhibition unavailable")}</option>}
            {locationOptions().filter(opt => exhibitions.some(loc => String(loc.id) === opt.value))
              .map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
          <div className="products-search checkout-search">
            <Search size={17} aria-hidden="true" />

            <input
              type="search"
              aria-label={t("Search products")}
              placeholder={t("Search by product, SKU or barcode...")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="checkout-catalog">
            {filteredCatalog.map((product) => {
              const selected = cartQuantity(product.sku);

              const available = product.exhibitionStock - selected;

              return (
                <article className="checkout-product" key={product.sku}>
                  <div className="checkout-product-info">
                    <strong>{product.name}</strong>

                    <span>{product.variant}</span>

                    <code>{product.sku}</code>

                    <span
                      className={
                        product.exhibitionStock === 0
                          ? "checkout-stock checkout-stock-out"
                          : "checkout-stock"
                      }
                    >
                      {t("Exhibition Stock")}: {product.exhibitionStock}
                    </span>
                  </div>

                  <div className="checkout-product-action">
                    <strong>{formatMoney(product.priceCents)}</strong>

                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={available <= 0}
                      onClick={() => addToCart(product)}
                      aria-label={`${t("Add to Cart")}: ${product.name} ${product.variant}`}
                    >
                      <Plus size={15} />
                      {t("Add")}
                    </button>
                  </div>
                </article>
              );
            })}

            {filteredCatalog.length === 0 && (
              <p className="checkout-empty">{t("No products found.")}</p>
            )}
          </div>
        </section>

        <section className="checkout-panel checkout-cart-panel">
          <div className="checkout-panel-heading">
            <div>
              <h3>
                <ShoppingCart size={18} />
                {t("Current Sale")}
              </h3>

              <p>
                {totalQuantity} {t("Units")}
              </p>
            </div>

            <button
              type="button"
              className="checkout-clear"
              onClick={clearCart}
              disabled={cart.length === 0}
            >
              <Trash2 size={14} />
              {t("Clear Cart")}
            </button>
          </div>

          <div className="checkout-cart-items">
            {cartProducts.length === 0 ? (
              <div className="checkout-empty">
                <ShoppingCart size={30} />
                <p>{t("Your cart is empty.")}</p>
                <span>{t("Select products to start a sale.")}</span>
              </div>
            ) : (
              cartProducts.map((item) => (
                <article className="checkout-cart-item" key={item.sku}>
                  <div className="checkout-cart-item-main">
                    <div>
                      <strong>{item.name}</strong>
                      <span>{item.variant}</span>
                      <code>{item.sku}</code>
                    </div>

                    <button
                      type="button"
                      className="checkout-icon-button"
                      aria-label={`${t("Remove")} ${item.name}`}
                      onClick={() => removeFromCart(item.sku)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="checkout-cart-item-bottom">
                    <div className="checkout-quantity">
                      <button
                        type="button"
                        aria-label={t("Decrease quantity")}
                        onClick={() => changeQuantity(item.sku, -1)}
                      >
                        <Minus size={14} />
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        aria-label={t("Increase quantity")}
                        disabled={item.quantity >= item.exhibitionStock}
                        onClick={() => changeQuantity(item.sku, 1)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <strong>
                      {formatMoney(item.priceCents * item.quantity)}
                    </strong>
                  </div>
                </article>
              ))
            )}
          </div>

          <form className="checkout-payment" onSubmit={submit}>
            <div className="checkout-total">
              <span>{t("Total")}</span>
              <strong>{formatMoney(totalCents)}</strong>
            </div>

            <label className="checkout-label">{t("Payment Method")}</label>

            <div className="checkout-payment-methods">
              <button
                type="button"
                aria-pressed={paymentMethod === "cash"}
                className={
                  paymentMethod === "cash"
                    ? "checkout-method active"
                    : "checkout-method"
                }
                onClick={() => {
                  setPaymentMethod("cash");
                  setError("");
                }}
              >
                <Banknote size={17} />
                {t("Cash")}
              </button>

              <button
                type="button"
                aria-pressed={paymentMethod === "card"}
                className={
                  paymentMethod === "card"
                    ? "checkout-method active"
                    : "checkout-method"
                }
                onClick={() => {
                  setPaymentMethod("card");
                  setError("");
                }}
              >
                <CreditCard size={17} />
                {t("Card")}
              </button>
            </div>

            {paymentMethod === "cash" && (
              <div className="checkout-cash-field">
                <label htmlFor="checkout-cash">
                  {t("Amount Received (S/)")}
                </label>

                <input
                  id="checkout-cash"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={cashReceived}
                  onChange={(event) => setCashReceived(event.target.value)}
                />

                <div className="checkout-change">
                  <span>{t("Change")}</span>
                  <strong>{formatMoney(changeCents)}</strong>
                </div>
              </div>
            )}

            {paymentMethod === "card" && (
              <p className="checkout-demo-warning">
                {t("Card payments are simulated. No charge will be made.")}
              </p>
            )}

            {error && (
              <p className="product-form-error" role="alert">
                {t(error)}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary checkout-confirm"
              disabled={!locationId || cart.length === 0}
            >
              <CheckCircle2 size={18} />
              {t("Complete Sale")}
            </button>
          </form>
        </section>
      </div>

      {lastReceipt && (
        <section
          className="checkout-panel checkout-receipt"
          aria-labelledby="checkout-receipt-title"
        >
          <div className="checkout-panel-heading">
            <div>
              <h3 id="checkout-receipt-title">
                <ReceiptText size={18} />
                {t("Sale Receipt")}
              </h3>

              <p>
                {lastReceipt.id} ·{" "}
                {new Date(lastReceipt.createdAt).toLocaleString(
                  language === "es" ? "es-PE" : "en-US",
                )}
              </p>
            </div>

            <span className="badge badge-success">{t("Completed")}</span>
          </div>

          <div className="checkout-receipt-items">
            {lastReceipt.items.map((item) => (
              <div className="checkout-receipt-line" key={item.sku}>
                <span>
                  {item.name} ({item.variant}) × {item.quantity}
                </span>

                <strong>{formatMoney(item.priceCents * item.quantity)}</strong>
              </div>
            ))}
          </div>

          <div className="checkout-receipt-line checkout-receipt-total">
            <span>{t("Total")}</span>
            <strong>{formatMoney(lastReceipt.totalCents)}</strong>
          </div>

          <div className="checkout-receipt-line">
            <span>{t("Payment Method")}</span>
            <span>{t(lastReceipt.method === "cash" ? "Cash" : "Card")}</span>
          </div>

          {lastReceipt.method === "cash" && (
            <>
              <div className="checkout-receipt-line">
                <span>{t("Amount Received")}</span>
                <span>{formatMoney(lastReceipt.paidCents)}</span>
              </div>

              <div className="checkout-receipt-line">
                <span>{t("Change")}</span>
                <span>{formatMoney(lastReceipt.changeCents)}</span>
              </div>
            </>
          )}
        </section>
      )}

      {sales.length > 0 && (
        <section className="checkout-panel">
          <div className="checkout-panel-heading">
            <h3>{t("Recent Sales")}</h3>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("Sale")}</th>
                  <th>{t("Payment Method")}</th>
                  <th>{t("Units")}</th>
                  <th>{t("Total")}</th>
                </tr>
              </thead>

              <tbody>
                {sales.slice(0, 5).map((sale) => (
                  <tr key={sale.id}>
                    <td>{sale.id}</td>
                    <td>{t(sale.method === "cash" ? "Cash" : "Card")}</td>
                    <td>
                      {sale.items.reduce((sum, item) => sum + item.quantity, 0)}
                    </td>
                    <td>{formatMoney(sale.totalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="products-note">
        {t("Demo sales update stock in this browser. Recent receipts are shown during this visit.")}
      </p>
    </section>
  );
}
