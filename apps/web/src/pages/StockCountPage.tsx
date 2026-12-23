import RouteFallback from "../components/RouteFallback";
import Workspace from "../components/Workspace";
import StockTabs from "../components/StockTabs";
import Metric from "../components/Metric";
import { editCount, type CountDraft } from "../features/inventory/countDraft";
import { useSubmission } from "../components/useSubmission";
import { demoMode } from "../api/client";
import { createCount, listCounts } from "../api/counts";
import { operationError } from "../api/operations";
import { useStockOperations } from "../features/inventory/useStockOperations";
import OperationHeader from "../components/OperationHeader";
// Record the difference from a physical count. Zero is a valid count and can reduce the recorded quantity to zero.
import { useState } from "react";
import { ClipboardCheck, Search } from "lucide-react";
import { useLanguage } from "../i18n/languageHook";
import ChopsSelect from "../components/ChopsSelect";
import { itemLabel, findItems } from "../demo/operationsHelpers";
import "../styles/stock-count.css";
/** Compara las unidades contadas con el saldo teórico. */
export default function StockCountPage() {
  const { t, language } = useLanguage();
  const stock = useStockOperations(listCounts);
  const { items, physical, options } = stock;
  const [search, setSearch] = useState("");
  const [sku, setSku] = useState("");
  const [selection, setArea] = useState<string | null>(null);
  const area = selection === null ? options[0]?.value ?? ""
    : options.some(option => option.value === selection) ? selection : "";
  const [draft, setDraft] = useState<CountDraft | null>(null);
  const count = draft?.value ?? "";
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const current = physical[sku]?.[Number(area)] ?? 0;
  const stale = draft !== null && draft.expected !== current;
  const valid =
    !stale &&
    count.trim() !== "" &&
    Number.isSafeInteger(Number(count)) &&
    Number(count) >= 0;
  const difference = valid ? Number(count) - current : null;
  const counts = demoMode ? stock.demo.operations.filter(o => o.kind === "count") : stock.history;
  const available = Boolean(area) && items.some(item => item.sku === sku);
  /** Registra el conteo físico de la variante seleccionada. */
  const { pending, submit } = useSubmission(async () => {
    setError("");
    setSuccess("");
    if (stock.loading || stock.failed) return;
    if (!available) {
      setError("Select a product and location.");
      return;
    }
    if (stale || !draft || !valid) {
      setError(stale ? "Stock changed. Review the count before saving." : "Enter a valid physical count.");
      return;
    }
    if (demoMode) {
      const err = await stock.demo.countStock(sku, Number(area), Number(count), note, draft.expected);
      if (err) {
        if (err === "Stock changed. Review the count before saving.") setDraft(null);
        setError(err);
        return;
      }
    } else {
      try {
        await createCount({ sku, locationId: Number(area), counted: Number(count), note, expected: draft.expected });
      } catch (cause) {
        const detail = operationError(cause);
        if (detail === "Stock changed. Review the count before saving.") setDraft(null);
        setError(detail);
        return;
      } finally {
        stock.refresh();
      }
    }
    setSuccess("Stock count saved. Difference recorded as unexplained.");
    setDraft(null);
    setNote("");
  });
  if (stock.loading) return <RouteFallback />;

  const header = (
    <OperationHeader title="Physical Stock Count"
      description="Compare physical stock against registered stock and document differences."
      loading={stock.loading} error={stock.loadError} pending={pending} refresh={stock.refresh} />
  );
  const shortages = counts.reduce((sum, entry) =>
    sum + BigInt(Math.max(0, (entry.previous ?? 0) - (entry.counted ?? 0))), 0n);
  const panel = stock.ready && (
    <>
      <h3>{t("Summary")}</h3>
      <Metric label="Stock Counts" value={counts.length} />
      <Metric label="Unexplained shortages" value={shortages} tone={shortages ? "warning" : undefined} />
    </>
  );

  return (
    <Workspace className="ops-page" panel={panel}>
      {header}
      <StockTabs />
      {stock.ready && (
        <div className="ops-columns">
          <form className="ops-panel ops-form" onSubmit={submit} inert={pending || stock.loading || stock.failed} aria-busy={pending}>
            <h3>{t("New Stock Count")}</h3>
            <label htmlFor="count-search">
              {t("Search product / SKU / barcode")}
            </label>
            <div className="ops-search">
              <Search size={16} />
              <input
                id="count-search"
                onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
                value={search}
                placeholder={t("Type to find a product...")}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSku("");
                  setDraft(null);
                }}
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
                    type="button"
                    key={i.sku}
                    role="option"
                    aria-selected={sku === i.sku}
                    className={sku === i.sku ? "selected" : ""}
                    onClick={() => {
                      if (area) setArea(area);
                      setError("");
                      setSuccess("");
                      setSku(i.sku);
                      setSearch(`${i.name} ${i.variant}`);
                      setDraft(null);
                    }}
                  >
                    {itemLabel(i)}
                  </button>
                ))}
            </div>
            <label htmlFor="count-area">{t("Location")}</label>
            <ChopsSelect
              id="count-area"
              ariaLabel={t("Location")}
              value={area}
              onChange={(value) => {
                setArea(value);
                setError("");
                setSuccess("");
                setDraft(null);
              }}
              options={options}
            />
            {!area && <p role="status">{t(options.length ? "Select a product and location." : "No active locations.")}</p>}
            <div className="ops-count-compare">
              <div>
                <small>{t("System stock")}</small>
                <strong>{available ? current : "—"}</strong>
              </div>
              <div>
                <small>{t("Physical count")}</small>
                <strong>{valid ? count : "—"}</strong>
              </div>
              <div>
                <small>{t("Difference")}</small>
                <strong
                  className={
                    difference !== null && difference < 0 ? "ops-negative" : ""
                  }
                >
                  {difference === null || !available
                    ? "—"
                    : difference > 0
                      ? `+${difference}`
                      : difference}
                </strong>
              </div>
            </div>
            <label htmlFor="count-number">{t("Physical count")}</label>
            <input
              id="count-number"
              disabled={!available}
              required
              type="number"
              min="0"
              step="1"
              value={count}
              max={Number.MAX_SAFE_INTEGER}
              onChange={(event) => {
                const value = event.target.value;
                setDraft(previous => editCount(previous, value, current));
                setError("");
                setSuccess("");
              }}
            />
            <label htmlFor="count-note">{t("Reason / Notes")}</label>
            <textarea
              id="count-note"
              value={note}
              maxLength={250}
              rows={2}
              onChange={(e) => setNote(e.target.value)}
            />
            <p className="ops-footnote">
              {t(
                "Shortages are marked as unexplained, not theft, until investigated.",
              )}
            </p>
            {(error || stale) && (
              <p className="ops-error" role="alert">
                {stale ? t("Stock changed. Review the count before saving.") : t(error)}
              </p>
            )}
            {success && (
              <p className="ops-success" role="status">
                {t(success)}
              </p>
            )}
            <button type="submit" className="btn btn-primary ops-primary"
              disabled={!available || stale || pending || stock.loading || stock.failed}>
              <ClipboardCheck size={16} />
              {t("Save Count")}
            </button>
          </form>
          <section className="ops-panel">
            <h3>{t("Count History")}</h3>
            <div className="ops-history">
              {counts.map((o) => (
                <article key={o.id} className="ops-history-row">
                  <strong>
                    {o.id} · {items.find((i) => i.sku === o.sku)?.name}
                  </strong>
                  <small>
                    {new Date(o.createdAt).toLocaleString(
                      language === "es" ? "es-PE" : "en-US",
                    )}
                  </small>
                  <p>
                    {o.sku} ·{" "}
                    {stock.locationName(o.fromLocationId ?? o.toLocationId ?? 0) ?? (o.fromLocationId ?? o.toLocationId)}
                  </p>
                  <p>
                    {t("System stock")}: {o.previous} → {t("Physical count")}:{" "}
                    {o.counted} · {t("Difference")}:{" "}
                    {(o.counted ?? 0) - (o.previous ?? 0)}
                  </p>
                  <small>{o.reason}</small>
                </article>
              ))}
              {!counts.length && (
                <p className="ops-empty">{t("No stock counts yet.")}</p>
              )}
            </div>
          </section>
        </div>
      )}
    </Workspace>
  );
}
