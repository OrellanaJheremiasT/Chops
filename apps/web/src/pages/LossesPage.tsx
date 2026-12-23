import RouteFallback from "../components/RouteFallback";
import Workspace from "../components/Workspace";
import StockTabs from "../components/StockTabs";
import Metric from "../components/Metric";
import LossSummary from "../components/LossSummary";
import { lossAmount } from "../features/reports/operationTotals";
import { useSubmission } from "../components/useSubmission";
import { demoMode } from "../api/client";
import { createLoss, listLosses, operationError } from "../api/operations";
import OperationHeader from "../components/OperationHeader";
import { useStockOperations } from "../features/inventory/useStockOperations";
import { useState } from "react";
import { Search } from "lucide-react";
import { useLanguage } from "../i18n/languageHook";
import ChopsSelect from "../components/ChopsSelect";
import { itemLabel, findItems } from "../demo/operationsHelpers";
import type { LossReason } from "../demo/OperationsContext";
import "../styles/losses.css";
const reasons: LossReason[] = [
  "Expired",
  "Quality",
  "Damaged",
  "Confirmed Theft",
  "Other",
];
/** Gestiona el registro y la consulta de mermas por ubicación. */
export default function LossesPage() {
  const { t, language } = useLanguage();
  const stock = useStockOperations(listLosses);
  const { items, physical, options } = stock;
  const [search, setSearch] = useState("");
  const [sku, setSku] = useState("");
  const [selection, setArea] = useState<string | null>(null);
  const area = selection === null ? options[0]?.value ?? ""
    : options.some(option => option.value === selection) ? selection : "";
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState<LossReason>("Expired");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const demoLosses = demoMode ? stock.demo.operations.filter(op => op.kind === "loss") : [];
  const losses = demoMode ? demoLosses : stock.history;
  const cost = demoMode ? lossAmount(demoLosses, stock.demo.items) : null;

  const { pending, submit } = useSubmission(async () => {
    setError("");
    setMessage("");
    if (stock.failed || stock.loading) return;
    if (!area || !items.some(item => item.sku === sku)) {
      setError("Select a product and location.");
      return;
    }
    const amount = Number(quantity);
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > (physical[sku]?.[Number(area)] ?? 0)) {
      setError("Insufficient stock at the source location.");
      return;
    }
    if (demoMode) {
      const err = await stock.demo.reportLoss(sku, Number(area), amount, reason, note);
      if (err) {
        setError(err);
        return;
      }
    } else {
      try {
        await createLoss({ sku, locationId: Number(area), quantity: amount, reason, note });
      } catch (cause) {
        setError(operationError(cause));
        return;
      } finally {
        stock.refresh();
      }
    }
    setMessage("Loss recorded and stock adjusted.");
    setQuantity("");
    setNote("");
  });
  if (stock.loading) return <RouteFallback />;

  const header = (
    <OperationHeader title="Losses & Shrinkage"
      description="Record expired, damaged or unsellable units. Do not delete catalog products."
      loading={stock.loading} error={stock.loadError} refresh={stock.refresh} pending={pending} />
  );
  const panel = stock.ready && (
    <>
      <LossSummary losses={losses} />
      <Metric label="Estimated cost of losses" value={cost === null ? "—" : `S/ ${cost}`} />
      <p className="ops-footnote">{t(demoMode ? "Based on demo unit costs" : "Unit costs are unavailable in the API.")}</p>
    </>
  );

  return (
    <Workspace className="ops-page" panel={panel}>
      {header}
      <StockTabs />
      {stock.ready && (
        <div className="ops-columns">
          <form className="ops-panel ops-form" onSubmit={submit} inert={pending || stock.loading || stock.failed} aria-busy={pending}>
            <h3>{t("Record a Loss")}</h3>
            <label htmlFor="loss-search">
              {t("Search product / SKU / barcode")}
            </label>
            <div className="ops-search">
              <Search size={16} />
              <input
                id="loss-search"
                onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSku("");
                }}
                placeholder={t("Type to find a product...")}
              />
            </div>
            <div
              className="ops-options"
              role="listbox"
              aria-label={t("Products")}
            >
              {findItems(items, search)
                .map((i) => (
                  <button
                    key={i.sku}
                    type="button"
                    role="option"
                    aria-selected={sku === i.sku}
                    className={sku === i.sku ? "selected" : ""}
                    onClick={() => {
                      // Una actualización no debe redirigir una merma en curso a otra sucursal.
                      if (area) setArea(area);
                      setSku(i.sku);
                      setSearch(`${i.name} ${i.variant}`);
                    }}
                  >
                    {itemLabel(i)}
                  </button>
                ))}
            </div>
            <label htmlFor="loss-area">{t("Location")}</label>
            <ChopsSelect
              id="loss-area"
              ariaLabel={t("Location")}
              value={area}
              onChange={(value) => setArea(value)}
              options={options}
            />
            {!area && !stock.loading && !stock.failed && (
              <p role="status">{t(options.length ? "Select a product and location." : "No active locations.")}</p>
            )}
            {area && sku && (
              <div className="ops-selected">
                {t("Available Stock")}:{" "}
                <strong>{physical[sku]?.[Number(area)] ?? 0}</strong>
              </div>
            )}
            <label htmlFor="loss-qty">{t("Quantity")}</label>
            <input
              id="loss-qty"
              type="number"
              min="1"
              step="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
            <label htmlFor="loss-reason">{t("Loss reason")}</label>
            <ChopsSelect
              id="loss-reason"
              ariaLabel={t("Loss reason")}
              value={reason}
              onChange={(value) => setReason(value as LossReason)}
              options={reasons.map((value) => ({ value, label: t(value) }))}
            />
            <label htmlFor="loss-notes">{t("Reason / Notes")}</label>
            <textarea
              id="loss-notes"
              rows={3}
              maxLength={250}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <p className="ops-footnote">
              {t(
                "An unexplained stock shortage is not automatically classified as theft.",
              )}
            </p>
            {error && (
              <p className="ops-error" role="alert">
                {t(error)}
              </p>
            )}
            {message && (
              <p className="ops-success" role="status">
                {t(message)}
              </p>
            )}
            <button type="submit" className="btn btn-primary ops-primary" disabled={!area || stock.loading || stock.failed}>
              {t("Confirm Loss")}
            </button>
          </form>
          <section className="ops-panel">
            <h3>{t("Loss History")}</h3>
            <div className="ops-history">
              {losses.map((op) => (
                <article className="ops-history-row" key={op.id}>
                  <strong>
                    {op.id} · {items.find((i) => i.sku === op.sku)?.name}
                  </strong>
                  <small>
                    {new Date(op.createdAt).toLocaleString(
                      language === "es" ? "es-PE" : "en-US",
                    )}
                  </small>
                  <p>
                    {op.sku} ·{" "}
                    {stock.locationName(op.fromLocationId ?? 0) ?? op.fromLocationId} ·{" "}
                    {op.quantity} {t("Units")}
                  </p>
                  <p>{"note" in op ? [t(op.reason), op.note].filter(Boolean).join(" — ") : op.reason}</p>
                </article>
              ))}
              {losses.length === 0 && (
                <p className="ops-empty">{t("No loss reports yet.")}</p>
              )}
            </div>
          </section>
        </div>
      )}
    </Workspace>
  );
}
