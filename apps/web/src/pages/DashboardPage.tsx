import { demoMode } from "../api/client";
import { loadReport } from "../api/reports";
import { useApiSnapshot } from "../components/useApiSnapshot";
import OperationHeader from "../components/OperationHeader";
import RouteFallback from "../components/RouteFallback";
import { formatCents, sumUnits, saleTotals } from "../features/reports/operationTotals";
import { Link } from "react-router-dom";
import { lowStockThreshold, thresholdKey } from "../features/inventory/lowStock";
import { listBranches, listLocations } from "../demo/locations";
import { readStorage, writeStorage } from "../utils/safeStorage";
import { useState } from "react";
import Workspace from "../components/Workspace";
import Metric from "../components/Metric";
import { stockSummary } from "../features/inventory/stockSummary";
import { Plus, ChevronDown, SlidersHorizontal } from "lucide-react";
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
  return ["Sales", "Transactions", "Total units", "Low-stock SKUs", "Unexplained shortages"];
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

  if (loading) return <RouteFallback />;
  if (!demoMode && (!snapshot || loadError)) {
    return <OperationHeader title="Dashboard" loading={loading} error={loadError} refresh={refresh} pending={false} />;
  }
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
  const { units: totalUnits, low, out } = stockSummary(totals, threshold);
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
  const metrics = [
    { label: "Sales", value: missingPrice ? "—" : "S/ " + formatCents(revenue) },
    { label: "Transactions", value: transactions },
    { label: "Total units", value: totalUnits },
    { label: "Reported loss units", value: lossUnits },
    { label: "Confirmed theft units", value: theft },
    { label: "Operations logged", value: operations.length },
  ].filter(metric => visible.includes(metric.label));

  const newSale = (
    <Link className="btn btn-primary dash-sale" to="/checkout">
      <Plus size={16} aria-hidden="true" />{t("New sale")}
    </Link>
  );
  const panel = (
    <>
      {newSale}
      <h3>{t("Alerts")}</h3>
      {visible.includes("Low-stock SKUs") && (
        <Metric label="Low-stock SKUs" value={low} tone={low ? "warning" : undefined} />
      )}
      <Link to="/inventory">
        <Metric label="Out-of-stock SKUs" value={out} tone={out ? "danger" : undefined} />
      </Link>
      {visible.includes("Unexplained shortages") && (
        <Metric label="Unexplained shortages" value={shrinkUnits} tone={shrinkUnits ? "warning" : undefined} />
      )}
      <details className="dash-indicators">
        <summary>
          <SlidersHorizontal size={16} aria-hidden="true" />
          {t("Choose indicators")}
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <label className="dash-threshold" htmlFor="dash-low">
          {t("Low-stock threshold")}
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
        </label>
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
      {demoMode && <p className="ops-footnote">{t("Demo operations are saved in this browser.")}</p>}
    </>
  );

  return (
    <Workspace className="dashboard-page" panel={panel}>
      <OperationHeader title="Dashboard" description="Store performance, sales and inventory exceptions."
        loading={loading} refresh={refresh} pending={false}>
        {newSale}
        <div className="dash-filters">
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
          <ChopsSelect
            id="dash-branch"
            ariaLabel={t("Branch")}
            value={activeBranch}
            options={[{ value: "all", label: t("All branches") }, ...branches.map(b => ({ value: String(b.id), label: b.name }))]}
            onChange={setBranch}
          />
        </div>
      </OperationHeader>
      {metrics.length > 0 && (
        <div className="dash-kpis">
          {metrics.map(metric => <Metric key={metric.label} {...metric} />)}
        </div>
      )}
      <StackedBars operations={operations} days={Number(range)} />
      <div className="dash-panels">
        <section className="dash-panel">
          <h3>{t("Best Sellers")}</h3>
          {ranked.filter(row => row.qty > 0).slice(0, 3).map(({ item, qty }) =>
            <div className="dash-ranking" key={item.sku}>
              <span>{item.name} · {item.variant}</span><strong>{qty}</strong>
            </div>)}
          {!sales.length && <p className="ops-empty">{t("No sales in this period.")}</p>}
        </section>
        <section className="dash-panel">
          <h3>{t("Loss Reasons")}</h3>
          {["Expired", "Quality", "Damaged", "Confirmed Theft", "Other"].map(reason => {
            const quantity = sumUnits(loss.filter(op => op.reason.startsWith(reason)));
            return quantity > 0n && (
              <div className="dash-ranking" key={reason}>
                <span>{t(reason)}</span><strong>{quantity}</strong>
              </div>
            );
          })}
          {shrinkUnits > 0n && (
            <div className="dash-ranking">
              <span>{t("Unexplained shortages")}</span><strong>{shrinkUnits}</strong>
            </div>
          )}
          {!lossUnits && !shrinkUnits && <p className="ops-empty">{t("No loss reports in this period.")}</p>}
        </section>
      </div>
      <details className="dash-more">
        <summary>
          {t("More indicators")}
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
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
            <h3>{t("Least Sold")}</h3>
            {ranked.toReversed().slice(0, 3).map(({ item, qty }) =>
              <div className="dash-ranking" key={item.sku}>
                <span>{item.name} · {item.variant}</span><strong>{qty}</strong>
              </div>)}
            {!ranked.length && <p className="ops-empty">{t("No products found.")}</p>}
          </section>
        </div>
      </details>
      {missingPrice && <p className="ops-footnote">{language === "es" ? "Hay ventas antiguas sin precio registrado en este periodo." : "Some older sales in this period have no recorded price."}</p>}
    </Workspace>
  );
}
