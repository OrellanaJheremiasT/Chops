import { demoMode } from "../api/client";
import { loadReport } from "../api/reports";
import { useApiSnapshot } from "../components/useApiSnapshot";
import OperationHeader from "../components/OperationHeader";
import { formatCents, sumUnits, saleTotals } from "../features/reports/operationTotals";
import { Link } from "react-router-dom";
import { lowStockThreshold, thresholdKey } from "../features/inventory/lowStock";
import { listBranches, listLocations } from "../demo/locations";
import { readStorage, writeStorage } from "../utils/safeStorage";
import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  SlidersHorizontal,
  Wallet,
  Package,
  TriangleAlert,
  ReceiptText,
  BarChart3,
  TrendingDown,
} from "lucide-react";
import { useLanguage } from "../i18n/languageHook";
import ChopsSelect from "../components/ChopsSelect";
import StackedBars from "../components/StackedBars";
import { useOperations } from "../demo/operationsHook";
import "../styles/dashboard-enhancements.css";

const indicators = [
  "Sales",
  "Transactions",
  "Total units",
  "Low-stock SKUs",
  "Reported loss units",
  "Unexplained shortages",
  "Confirmed theft units",
  "Operations logged",
];
const prefsKey = "chops-dashboard-kpis-v1";

function loadIndicators(): string[] {
  try {
    const saved: unknown = JSON.parse(readStorage(prefsKey) ?? "null");
    if (Array.isArray(saved)) return indicators.filter(k => saved.includes(k));
  } catch { /* Las preferencias inválidas recuperan la vista inicial. */ }
  return indicators;
}

/** Presenta los indicadores de inventario y actividad de la tienda. */
export default function DashboardPage() {
  const { t, language } = useLanguage();
  const demo = useOperations();
  const { snapshot, loading, loadError, refresh } = useApiSnapshot(loadReport);
  const [range, setRange] = useState("7");
  const [branch, setBranch] = useState("all");
  const [threshold, setThreshold] = useState(lowStockThreshold);
  const [visible, setVisible] = useState(loadIndicators);
  function toggleIndicator(key: string, checked: boolean) {
    const next = checked ? [...visible, key] : visible.filter(item => item !== key);
    setVisible(next);
    writeStorage(prefsKey, JSON.stringify(next));
  }

  const header = (
    <OperationHeader title="Dashboard" description="Store performance, sales and inventory exceptions."
      loading={loading} error={loadError} refresh={refresh} pending={false} />
  );
  if (!demoMode && (!snapshot || loadError)) return header;
  const { items, physical, operations: history } = snapshot ?? demo;
  const branches = snapshot?.branches ?? listBranches();
  const activeBranch = branches.some(b => String(b.id) === branch) ? branch : "all";
  const locations = (snapshot?.areas ?? listLocations()).filter(loc =>
    activeBranch === "all" || String(loc.branchId) === activeBranch);
  const ids = new Set(locations.map(loc => loc.id));
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - Number(range) + 1);
  const operations = history.filter(op => new Date(op.createdAt) >= since &&
    (ids.has(op.fromLocationId ?? -1) || ids.has(op.toLocationId ?? -1)));
  const totals = items.map(item => locations.reduce((sum, loc) => sum + (physical[item.sku]?.[loc.id] ?? 0), 0));
  const totalUnits = totals.reduce((sum, qty) => sum + qty, 0);
  const low = totals.filter(qty => qty > 0 && qty <= threshold).length;
  const loss = operations.filter((o) => o.kind === "loss");
  const unexplained = operations.filter(
    (o) => o.kind === "count" && (o.counted ?? 0) < (o.previous ?? 0),
  );
  const lossUnits = sumUnits(loss);
  const shrinkUnits = sumUnits(unexplained);
  const theft = sumUnits(loss.filter(op => op.reason.startsWith("Confirmed Theft")));
  const bySku = [...items]
    .map((i) => ({
      item: i,
      qty: loss
        .filter((o) => o.sku === i.sku)
        .reduce((sum, o) => sum + o.quantity, 0),
    }))
    .sort((a, b) => b.qty - a.qty);
  const { sales, transactions, revenue } = saleTotals(operations);
  const missingPrice = revenue === null;
  const ranked = items.map(item => ({
    item, qty: sales.filter(op => op.sku === item.sku).reduce((sum, op) => sum + op.quantity, 0),
  })).sort((a, b) => b.qty - a.qty);
  const days = Array.from({ length: Number(range) }, (_, index) => {
    const date = new Date(since);
    date.setDate(date.getDate() + index);
    return { date, units: sales.filter(op => new Date(op.createdAt).toDateString() === date.toDateString())
      .reduce((sum, op) => sum + op.quantity, 0) };
  });
  const peak = Math.max(1, ...days.map(day => day.units));
  return (
    <section className="dashboard-page dashboard-v2">
      {header}
      {demoMode && (
        <p className="ops-footnote">
          {language === "es"
            ? "Estos indicadores usan operaciones simuladas guardadas en este navegador."
            : "These indicators use simulated operations saved in this browser."}
        </p>
      )}
      <div className="dash-panel dash-controls">
        <div className="dash-filters">
          <div className="dash-filter">
            <label htmlFor="dash-period">{t("Period")}</label>
            <ChopsSelect
              id="dash-period"
              ariaLabel={t("Period")}
              value={range}
              options={[
                { value: "7", label: t("Last 7 days") },
                { value: "30", label: t("Last 30 days") },
              ]}
              onChange={setRange}
            />
          </div>
          <div className="dash-filter">
            <label htmlFor="dash-branch">{t("Branch")}</label>
            <ChopsSelect
              id="dash-branch"
              ariaLabel={t("Branch")}
              value={activeBranch}
              options={[{ value: "all", label: t("All branches") }, ...branches.map(b => ({ value: String(b.id), label: b.name }))]}
              onChange={setBranch}
            />
          </div>
          <div className="dash-filter">
            <label htmlFor="dash-low">
              {language === "es" ? "Umbral de stock bajo" : "Low-stock threshold"}
            </label>
            <input
              id="dash-low"
              type="number"
              min="1"
              max={Number.MAX_SAFE_INTEGER}
              step="1"
              defaultValue={threshold}
              onChange={event => {
                const value = event.currentTarget.valueAsNumber;
                if (Number.isSafeInteger(value) && value > 0) {
                  setThreshold(value);
                  writeStorage(thresholdKey, String(value));
                }
              }}
              onBlur={event => {
                event.currentTarget.value = String(threshold);
              }}
            />
          </div>
          <Link className="dash-filter dash-inventory" to="/inventory">
            <span>{t("Inventory")}</span>
            <span className="btn btn-secondary">
              {t("Out-of-stock SKUs")}
              <strong>{totals.filter(units => units === 0).length}</strong>
              <ArrowRight size={16} aria-hidden="true" />
            </span>
          </Link>
        </div>
        <details className="dash-indicators">
          <summary>
            <SlidersHorizontal size={16} aria-hidden="true" />
            {language === "es" ? "Elegir indicadores" : "Choose indicators"}
            <span>{visible.length} / {indicators.length}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="dash-options">
            {indicators.map(key => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={visible.includes(key)}
                  onChange={event => toggleIndicator(key, event.currentTarget.checked)}
                />
                {t(key)}
              </label>
            ))}
          </div>
        </details>
      </div>
      <div className="dash-kpis">
        {visible.includes("Sales") && <article className="stat">
          <Wallet className="stat-icon" size={18} />
          <div className="stat-label">
            {t("Sales")}
          </div>
          <div className="stat-value">
            {missingPrice ? "—" : "S/ " + formatCents(revenue)}
          </div>
        </article>}
        {visible.includes("Transactions") && <article className="stat">
          <ReceiptText className="stat-icon" size={18} />
          <div className="stat-label">
            {t("Transactions")}
          </div>
          <div className="stat-value">{transactions}</div>
        </article>}
        {visible.includes("Total units") && <article className="stat">
          <Package className="stat-icon" size={18} />
          <div className="stat-label">{t("Total units")}</div>
          <div className="stat-value">{totalUnits}</div>
        </article>}
        {visible.includes("Low-stock SKUs") && <article className="stat">
          <TriangleAlert className="stat-icon" size={18} />
          <div className="stat-label">{t("Low-stock SKUs")}</div>
          <div className="stat-value">{low}</div>
        </article>}
        {visible.includes("Reported loss units") && <article className="stat">
          <TrendingDown className="stat-icon" size={18} />
          <div className="stat-label">{t("Reported loss units")}</div>
          <div className="stat-value">{lossUnits}</div>
        </article>}
        {visible.includes("Unexplained shortages") && <article className="stat">
          <TriangleAlert className="stat-icon" size={18} />
          <div className="stat-label">{t("Unexplained shortages")}</div>
          <div className="stat-value">{shrinkUnits}</div>
        </article>}
        {visible.includes("Confirmed theft units") && <article className="stat">
          <TriangleAlert className="stat-icon" size={18} />
          <div className="stat-label">{t("Confirmed theft units")}</div>
          <div className="stat-value">{theft}</div>
        </article>}
        {visible.includes("Operations logged") && <article className="stat">
          <BarChart3 className="stat-icon" size={18} />
          <div className="stat-label">{t("Operations logged")}</div>
          <div className="stat-value">{operations.length}</div>
        </article>}
      </div>
      <StackedBars operations={operations} days={Number(range)} />
      <div className="dash-panels">
        <section className="dash-panel">
          <h3>{t("Sales trend")} · {t("Units")}</h3>
          <div className="dash-bars">
            {days.map(({ date, units }) => <div className="dash-bar-col" key={date.getTime()}>
              <span>{units}</span><div style={{ height: Math.round(units / peak * 150) }} />
              <small>{date.toLocaleDateString(language === "es" ? "es-PE" : "en-US", { day: "numeric", month: "numeric" })}</small>
            </div>)}
          </div>
        </section>
        <section className="dash-panel">
          {[{ title: "Best Sellers", rows: ranked.filter(r => r.qty > 0) }, { title: "Least Sold", rows: ranked.toReversed() }].map(group =>
            <div key={group.title}><h3>{t(group.title)}</h3>
              {group.rows.slice(0, 3).map(({ item, qty }) =>
                <div className="dash-ranking" key={item.sku}><span>{item.name} · {item.variant}</span><strong>{qty} {t("Units")}</strong></div>)}
            </div>)}
        </section>
        <section className="dash-panel">
          <h3>{t("Top Loss Products")}</h3>
          {bySku
            .filter((x) => x.qty > 0)
            .slice(0, 5)
            .map((x) => (
              <div className="dash-ranking" key={x.item.sku}>
                <span>
                  {x.item.name} {x.item.variant}
                </span>
                <strong>
                  {x.qty} {t("Units")}
                </strong>
              </div>
            ))}
          {lossUnits === 0n && (
            <p className="ops-empty">{t("No loss reports yet.")}</p>
          )}
        </section>
        <section className="dash-panel">
          <h3>{t("Loss Reasons")}</h3>
          {["Expired", "Quality", "Damaged", "Confirmed Theft", "Other"].map(
            (reason) => (
              <div className="dash-ranking" key={reason}>
                <span>{t(reason)}</span>
                <strong>
                  {sumUnits(loss.filter(op => op.reason.startsWith(reason)))}
                </strong>
              </div>
            ),
          )}
          <div className="dash-ranking">
            <span>{t("Unexplained shortages")}</span>
            <strong>{shrinkUnits}</strong>
          </div>
        </section>
      </div>
      {missingPrice && <p className="ops-footnote">{language === "es" ? "Hay ventas antiguas sin precio registrado en este periodo." : "Some older sales in this period have no recorded price."}</p>}
    </section>
  );
}
