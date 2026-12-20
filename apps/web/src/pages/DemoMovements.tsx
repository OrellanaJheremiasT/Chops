import { sumUnits } from "../features/reports/operationTotals";
import { useSubmission } from "../components/useSubmission";
import { locationOptions } from "../demo/locations";
// Route demo movements through the shared operations ledger so balances and history update together.
import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  ArrowDownToLine,
  ArrowUpFromLine,
  Search,
  PackageCheck,
} from "lucide-react";
import { useLanguage } from "../i18n/languageHook";
import ChopsSelect from "../components/ChopsSelect";
import { useOperations } from "../demo/operationsHook";
import { itemLabel, findItems } from "../demo/operationsHelpers";
import "../styles/stock-movements.css";

/** Distingue la entrada, salida y transferencia de unidades. */
type Kind = "in" | "out" | "transfer";
/** Presenta el formulario y el historial de movimientos demo. */
export default function DemoMovements() {
  const { t, language } = useLanguage();
  const { balances, physical, operations, items, register } = useOperations();
  const [kind, setKind] = useState<Kind>("in");
  const [search, setSearch] = useState("");
  const [sku, setSku] = useState("");
  const options = locationOptions();
  const [from, setFrom] = useState(() => options.at(-1)?.value ?? "");
  const [to, setTo] = useState(() => options[0]?.value ?? "");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const candidates = useMemo(
    () => findItems(items, search).slice(0, 40),
    [items, search],
  );
  const selected = items.find((i) => i.sku === sku);
  const today = new Date().toDateString();
  const daily = operations.filter(
    (op) => new Date(op.createdAt).toDateString() === today,
  );
  /** Suma las unidades de las operaciones del tipo indicado. */
  const total = (kind: Kind) => sumUnits(daily.filter(op => op.kind === kind));
  const products = new Map(items.map(item => [item.sku, itemLabel(item)]));
  const locations = new Map(locationOptions({ includeInactive: true }).map(
    option => [Number(option.value), option.label],
  ));

  function locationLabel(id: number | null) {
    return id === null ? t("External") : locations.get(id) ?? `#${id}`;
  }

  const history = operations.filter((op) => {
    if (!["in", "out", "transfer"].includes(op.kind)) return false;
    const text = [
      op.id,
      products.get(op.sku) ?? op.sku,
      op.reason,
      locationLabel(op.fromLocationId),
      locationLabel(op.toLocationId),
    ]
      .join(" ")
      .toLowerCase();
    return text.includes(historySearch.toLowerCase());
  });
  /** Valida y registra el movimiento en el inventario demo. */
  const { pending, submit } = useSubmission(async () => {
    setError("");
    setSuccess("");
    const err = await register({
      kind,
      sku,
      quantity: Number(quantity),
      from: Number(from),
      to: Number(to),
      reason: note,
    });
    if (err) {
      setError(t(err));
      return;
    }
    setSuccess(t("Movement registered successfully."));
    setQuantity("");
    setNote("");
  });
  return (
    <section className="ops-page">
      <header className="ops-heading">
        <div>
          <h2>{t("Stock Movements")}</h2>
          <p>
            {t(
              "Receive goods, record internal exits and transfer items between storage areas.",
            )}
          </p>
        </div>
        <span className="badge badge-info">{t("Demo Data")}</span>
      </header>
      <div className="ops-metrics">
        <article className="ops-metric">
          <ArrowDownToLine size={18} />
          <span>{t("Received today")}</span>
          <strong>{total("in")}</strong>
          <small>{t("Units")}</small>
        </article>
        <article className="ops-metric">
          <ArrowUpFromLine size={18} />
          <span>{t("Out today")}</span>
          <strong>{total("out")}</strong>
          <small>{t("Units")}</small>
        </article>
        <article className="ops-metric">
          <ArrowLeftRight size={18} />
          <span>{t("Transferred today")}</span>
          <strong>{total("transfer")}</strong>
          <small>{t("Units")}</small>
        </article>
        <article className="ops-metric">
          <PackageCheck size={18} />
          <span>{t("Latest movement")}</span>
          <strong className="ops-metric-text">
            {operations[0]?.id ?? "—"}
          </strong>
          <small>
            {operations.length} {t("records")}
          </small>
        </article>
      </div>
      <div className="ops-columns">
        <form className="ops-panel ops-form" onSubmit={submit} inert={pending} aria-busy={pending}>
          <h3>{t("Register Movement")}</h3>
          <label>{t("Movement Type")}</label>
          <div className="ops-segment">
            {(
              [
                ["in", "Stock In"],
                ["out", "Stock Out"],
                ["transfer", "Transfer"],
              ] as const
            ).map(([value, label]) => (
              <button
                type="button"
                key={value}
                onClick={() => {
                  setKind(value);
                  setError("");
                }}
                className={kind === value ? "active" : ""}
              >
                {t(label)}
              </button>
            ))}
          </div>
          <label htmlFor="sm-find">{t("Search product / SKU / barcode")}</label>
          <div className="ops-search">
            <Search size={17} />
            <input
              id="sm-find"
              onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSku("");
              }}
              placeholder={t("Type to find a product...")}
              autoComplete="off"
            />
          </div>
          <div
            className="ops-options"
            role="listbox"
            aria-label={t("Products")}
          >
            {candidates.map((item) => (
              <button
                type="button"
                role="option"
                aria-selected={sku === item.sku}
                key={item.sku}
                className={sku === item.sku ? "selected" : ""}
                onClick={() => {
                  setSku(item.sku);
                  setSearch(`${item.name} ${item.variant}`);
                }}
              >
                <span>{itemLabel(item)}</span>
                <small>
                  {t("Exhibition")}: {balances[item.sku]?.exhibition ?? 0} ·{" "}
                  {t("Warehouse")}: {balances[item.sku]?.warehouse ?? 0}
                </small>
              </button>
            ))}
            {!candidates.length && <p>{t("No products found.")}</p>}
          </div>
          {selected && (
            <div className="ops-selected">
              <strong>{itemLabel(selected)}</strong>
              <span>
                {t("Current stock")}:{" "}
                {balances[sku].exhibition + balances[sku].warehouse}
              </span>
            </div>
          )}
          {kind !== "in" && (
            <>
              <label htmlFor="sm-source">{t("Source Location")}</label>
              <ChopsSelect
                id="sm-source"
                ariaLabel={t("Source Location")}
                value={from}
                onChange={(value) => setFrom(value)}
                options={options}
              />
              {selected && from && (
                <small>{t("Available Stock")}: {physical[sku]?.[Number(from)] ?? 0}</small>
              )}
            </>
          )}
          {kind !== "out" && (
            <>
              <label htmlFor="sm-destination">
                {t("Destination Location")}
              </label>
              <ChopsSelect
                id="sm-destination"
                ariaLabel={t("Destination Location")}
                value={to}
                onChange={(value) => setTo(value)}
                options={options}
              />
            </>
          )}
          <label htmlFor="sm-qty">{t("Quantity")}</label>
          <input
            id="sm-qty"
            required
            type="number"
            min="1"
            max={Number.MAX_SAFE_INTEGER}
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
          <label htmlFor="sm-note">{t("Reason / Notes")}</label>
          <textarea
            id="sm-note"
            rows={2}
            maxLength={250}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("Optional movement description...")}
          />
          {error && (
            <p className="ops-error" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="ops-success" role="status">
              {success}
            </p>
          )}
          <button className="btn btn-primary ops-primary" type="submit">
            {t(kind === "in" ? "Receive Goods" : "Register Movement")}
          </button>
        </form>
        <section className="ops-panel">
          <h3>{t("Movement History")}</h3>
          <div className="ops-search">
            <Search size={17} />
            <input
              aria-label={t("Search movements")}
              placeholder={t("Search movements...")}
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
            />
          </div>
          <div className="ops-history">
            {history.map((op) => (
              <article className="ops-history-row" key={op.id}>
                <div>
                  <strong>
                    {t(
                      op.kind === "in"
                        ? "Stock In"
                        : op.kind === "out"
                          ? "Stock Out"
                          : "Transfer",
                    )}{" "}
                    · {op.id}
                  </strong>
                  <small>
                    {new Date(op.createdAt).toLocaleString(
                      language === "es" ? "es-PE" : "en-US",
                    )}
                  </small>
                </div>
                <p>{products.get(op.sku) ?? op.sku}</p>
                <p>{locationLabel(op.fromLocationId)} → {locationLabel(op.toLocationId)}</p>
                <strong>
                  {op.quantity} {t("Units")}
                </strong>
                {op.reason && <small>{op.reason}</small>}
              </article>
            ))}
            {!history.length && (
              <p className="ops-empty">{t("No movements found.")}</p>
            )}
          </div>
        </section>
      </div>
      <p className="ops-footnote">
        {t(
          "Demo operations are saved in this browser.",
        )}
      </p>
    </section>
  );
}
