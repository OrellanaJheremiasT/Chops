import { editCount, type CountDraft } from "../features/inventory/countDraft";
import { useSubmission } from "../components/useSubmission";
import { locationOptions, listLocations } from "../demo/locations";
// Record the difference from a physical count. Zero is a valid count and can reduce the recorded quantity to zero.
import { useState } from "react";
import { ClipboardCheck, Search } from "lucide-react";
import { useLanguage } from "../i18n/languageHook";
import ChopsSelect from "../components/ChopsSelect";
import { useOperations } from "../demo/operationsHook";
import { itemLabel, findItems } from "../demo/operationsHelpers";
import "../styles/stock-count.css";
/** Compara las unidades contadas con el saldo teórico. */
export default function StockCountPage() {
  const { t, language } = useLanguage();
  const { items, physical, operations, countStock } = useOperations();
  const [search, setSearch] = useState("");
  const [sku, setSku] = useState("");
  const [area, setArea] = useState(() => locationOptions()[0]?.value ?? "");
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
  const counts = operations.filter((o) => o.kind === "count");
  /** Registra el conteo físico de la variante seleccionada. */
  const { pending, submit } = useSubmission(async () => {
    setError("");
    setSuccess("");
    const err = await countStock(
      sku,
      Number(area),
      count.trim() === "" ? NaN : Number(count),
      note,
      draft?.expected ?? current,
    );
    if (err) {
      if (err === "Stock changed. Review the count before saving.") setDraft(null);
      setError(t(err));
      return;
    }
    setSuccess(t("Stock count saved. Difference recorded as unexplained."));
    setDraft(null);
    setNote("");
  });
  return (
    <section className="ops-page">
      <header className="ops-heading">
        <div>
          <h2>{t("Physical Stock Count")}</h2>
          <p>
            {t(
              "Compare physical stock against registered stock and document differences.",
            )}
          </p>
        </div>
        <span className="badge badge-info">{t("Demo Data")}</span>
      </header>
      <div className="ops-columns">
        <form className="ops-panel ops-form" onSubmit={submit} inert={pending} aria-busy={pending}>
          <h3>{t("New Stock Count")}</h3>
          <label htmlFor="count-search">
            {t("Search product / SKU / barcode")}
          </label>
          <div className="ops-search">
            <Search size={16} />
            <input
              id="count-search"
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
              setDraft(null);
            }}
            options={locationOptions()}
          />
          <div className="ops-count-compare">
            <div>
              <small>{t("System stock")}</small>
              <strong>{sku ? current : "—"}</strong>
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
                {difference === null || !sku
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
              {stale ? t("Stock changed. Review the count before saving.") : error}
            </p>
          )}
          {success && (
            <p className="ops-success" role="status">
              {success}
            </p>
          )}
          <button type="submit" className="btn btn-primary ops-primary">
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
                  {listLocations().find(loc => loc.id === (o.fromLocationId ?? o.toLocationId))?.name ?? (o.fromLocationId ?? o.toLocationId)}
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
    </section>
  );
}
