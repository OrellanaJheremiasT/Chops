import { ApiError, demoMode } from "../api/client";
import { closePeriod, loadReportWithClosings } from "../api/reports";
import { useApiSnapshot } from "../components/useApiSnapshot";
import OperationHeader from "../components/OperationHeader";
import { useEffect, useMemo, useState } from "react";
import {
  Download,
  Printer,
  CalendarCheck,
  Database,
  Package,
  ArrowLeftRight,
  AlertTriangle,
} from "lucide-react";

import { useLanguage } from "../i18n/languageHook";
import ChopsSelect from "../components/ChopsSelect";
import ChopsDatePicker from "../components/ChopsDatePicker";
import { useOperations } from "../demo/operationsHook";

import type { Operation } from "../demo/OperationsContext";

import { useSubmission } from "../components/useSubmission";
import { readClosings, saveClosing, watchClosings, type Closing } from "../features/reports/closings";
import { formatCents, lossAmount, saleTotals, sumUnits } from "../features/reports/operationTotals";
import { downloadCSV, downloadJSON, type CsvValue } from "../features/reports/exportFiles";

import "../styles/reports.css";

/** Identifica el intervalo temporal seleccionado para el reporte. */
type Period = "week" | "month" | "custom" | "all";
const emptyHistory: Operation[] = [];

// Build a local calendar key so report boundaries match the dates selected in the browser.
/** Convierte la fecha local en una clave de calendario. */
function dateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Calcula la fecha inicial de la semana. */
function weekStart() {
  const date = new Date();
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return dateKey(date);
}

/** Obtiene el primer día del mes seleccionado. */
function monthStart() {
  const now = new Date();
  return dateKey(new Date(now.getFullYear(), now.getMonth(), 1));
}

/** Resume y exporta la actividad del período seleccionado. */
export default function ReportsPage() {
  const { t, language } = useLanguage();
  const demo = useOperations();
  const { snapshot, loading, loadError, refresh } = useApiSnapshot(loadReportWithClosings);
  const source = demoMode ? demo : snapshot;
  const operations = source?.operations ?? emptyHistory;
  const items = source?.items ?? [];
  const balances = source?.balances ?? {};

  const [period, setPeriod] = useState<Period>("month");
  const [start, setStart] = useState(monthStart);
  const [end, setEnd] = useState(() => dateKey(new Date()));
  const [closingName, setClosingName] = useState("");

  const [localClosings, setLocalClosings] = useState(() => demoMode ? readClosings() : null);
  useEffect(() => {
    if (demoMode) return watchClosings(() => setLocalClosings(readClosings()));
  }, []);
  const closings = demoMode ? localClosings : snapshot?.closings;

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const locale = language === "es" ? "es-PE" : "en-US";

  const validPeriod = period === "all" || (!!start && !!end && start <= end);

  const periodOps = useMemo(() => {
    if (!validPeriod) return [];

    if (period === "all") return operations;

    return operations.filter((operation) => {
      const day = dateKey(new Date(operation.createdAt));
      return day >= start && day <= end;
    });
  }, [operations, period, start, end, validPeriod]);

  const stats = useMemo(() => {
    /** Filtra las operaciones del período por su tipo. */
    const byType = (kind: Operation["kind"]) =>
      periodOps.filter((op) => op.kind === kind);

    const received = sumUnits(byType("in"));
    const dispatched = sumUnits(byType("out"));
    const transfers = byType("transfer").length;
    const losses = byType("loss");
    const lossUnits = sumUnits(losses);
    const lossCost = demoMode ? lossAmount(losses, demo.items) : null;
    const { transactions, revenue } = saleTotals(periodOps);
    const shortages = sumUnits(byType("count").filter(op => (op.counted ?? 0) < (op.previous ?? 0)));

    return {
      transactions,
      revenue: revenue === null ? null : formatCents(revenue),
      received,
      dispatched,
      transfers,
      lossUnits,
      lossCost,
      shortages,
    };
  }, [periodOps, demo.items]);

  const currentStock = Object.values(balances).reduce(
    (sum, balance) => sum + balance.exhibition + balance.warehouse,
    0,
  );

  const inventoryRows: CsvValue[][] = items.map((item) => {
    const stock = balances[item.sku] ?? {
      exhibition: 0,
      warehouse: 0,
    };

    return [
      item.sku,
      item.name,
      item.variant,
      item.category,
      item.barcode,
      stock.exhibition,
      stock.warehouse,
      stock.exhibition + stock.warehouse,
      "cost" in item && typeof item.cost === "number" ? item.cost : undefined,
      item.price,
    ];
  });

  const operationHeaders = [
    "ID",
    "Date",
    "Type",
    "SKU",
    "Product",
    "Variant",
    "Quantity",
    "Source",
    "Destination",
    "Reason",
    "Previous Count",
    "Physical Count",
    "Source Location ID",
    "Destination Location ID",
    "Receipt ID",
    "Unit Price (PEN)",
  ];

  /** Convierte el historial seleccionado en filas de exportación. */
  function operationRows(list: Operation[]): CsvValue[][] {
    return list.map((op) => {
      const product = items.find((item) => item.sku === op.sku);

      return [
        op.id,
        op.createdAt,
        op.kind,
        op.sku,
        product?.name,
        product?.variant,
        op.quantity,
        op.from,
        op.to,
        op.reason,
        op.previous,
        op.counted,
        op.fromLocationId,
        op.toLocationId,
        op.receiptId,
        op.unitCents === undefined ? undefined : formatCents(BigInt(op.unitCents)),
      ];
    });
  }

  const periodFilename = period === "all" ? "all-time" : `${start}_${end}`;

  /** Actualiza el intervalo que delimita el reporte. */
  function changePeriod(value: Period) {
    setPeriod(value);
    setMessage("");
    setError("");

    if (value === "week") {
      setStart(weekStart());
      setEnd(dateKey(new Date()));
    }

    if (value === "month") {
      setStart(monthStart());
      setEnd(dateKey(new Date()));
    }

    if (value === "all") {
      setStart("");
      setEnd("");
    }
  }

  /** Descarga los indicadores del período. */
  function exportSummary() {
    downloadCSV(
      `chops-summary-${periodFilename}.csv`,
      ["Metric", "Value", "Unit"],
      [
        ["Operations", periodOps.length, "records"],
        ["Sales", stats.revenue, "PEN"],
        ["Transactions", stats.transactions, "receipts"],
        ["Stock received", String(stats.received), "units"],
        ["Stock dispatched", String(stats.dispatched), "units"],
        ["Transfers", stats.transfers, "operations"],
        ["Loss units", String(stats.lossUnits), "units"],
        ["Estimated loss cost", stats.lossCost, "PEN"],
        ["Unexplained shortages", String(stats.shortages), "units"],
        ["Current stock", currentStock, "units"],
      ],
    );
  }

  /** Descarga el detalle de operaciones seleccionado. */
  function exportOperations(filename: string, list: Operation[]) {
    downloadCSV(filename, operationHeaders, operationRows(list));
  }

  /** Guarda una copia del resumen del período. */
  const { pending, submit: createClosing } = useSubmission(async () => {
    setMessage("");
    setError("");

    if (period === "all" || !validPeriod) {
      setError(t("Choose a valid period."));
      return;
    }

    if (loading || loadError) return;
    const name = closingName.trim() || `${start} — ${end}`;
    try {
      if (demoMode) {
        const closing: Closing = {
          id: crypto.randomUUID(), name, start, end,
          createdAt: new Date().toISOString(), operations: periodOps, stockSnapshot: balances,
        };
        const saved = await saveClosing(closing);
        setLocalClosings(readClosings());
        if (!saved) {
          setError(t("This period has already been closed."));
          return;
        }
      } else {
        // El cierre requiere la revisión del último movimiento de todo el inventario.
        await closePeriod(name, start, end, Number(operations[0]?.id ?? 0));
      }
      setClosingName("");
      setMessage(t("Close saved."));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) {
        setError(t(cause.message));
      } else {
        setError(t(demoMode ? "Unable to save the closing."
          : "Could not confirm the operation. Check the history before retrying."));
      }
    } finally {
      if (!demoMode) refresh();
    }
  });

  const header = (
    <OperationHeader title="Reports & Analytics"
      description="Download reports, review performance and archive period closings."
      loading={loading} error={loadError} pending={pending} refresh={refresh} />
  );
  if (!source || loadError) return header;

  const cards = [
    {
      label: "Period operations",
      value: periodOps.length,
      icon: Database,
    },
    {
      label: "Current stock",
      value: currentStock,
      icon: Package,
    },
    {
      label: "Recorded transfers",
      value: stats.transfers,
      icon: ArrowLeftRight,
    },
    {
      label: "Loss units in period",
      value: stats.lossUnits,
      icon: AlertTriangle,
    },
    {
      label: "Estimated loss cost",
      value: stats.lossCost === null ? "—" : `S/ ${stats.lossCost}`,
      icon: AlertTriangle,
    },
    {
      label: "Unexplained shortage units",
      value: stats.shortages,
      icon: AlertTriangle,
    },
  ];

  return (
    <section className="reports-page">
      {header}

      <section className="reports-panel reports-filters" inert={pending || loading}>
        <h3>{t("Report period")}</h3>

        <div className="reports-filter-grid">
          <div className="reports-filter-field">
            <label htmlFor="reports-period">{t("Period")}</label>
            <ChopsSelect
              id="reports-period"
              ariaLabel={t("Period")}
              value={period}
              onChange={(value) => changePeriod(value as Period)}
              options={[
                { value: "week", label: t("This week") },
                { value: "month", label: t("This month") },
                { value: "custom", label: t("Custom") },
                { value: "all", label: t("All time") },
              ]}
            />
          </div>

          <label>
            {t("Start date")}
            <ChopsDatePicker
              label={t("Start date")}
              value={start}
              locale={locale}
              disabled={period === "all"}
              onChange={(date) => {
                setStart(date);
                setPeriod("custom");
              }}
            />
          </label>

          <label>
            {t("End date")}
            <ChopsDatePicker
              label={t("End date")}
              value={end}
              locale={locale}
              disabled={period === "all"}
              onChange={(date) => {
                setEnd(date);
                setPeriod("custom");
              }}
            />
          </label>
        </div>

        {!validPeriod && (
          <p className="reports-error">{t("Choose a valid period.")}</p>
        )}
      </section>

      <div className="reports-metrics">
        {cards.map(({ label, value, icon: Icon }) => (
          <article key={label}>
            <Icon size={18} />
            <span>{t(label)}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>

      <section className="reports-panel">
        <h3>{t("Period summary")}</h3>

        <div className="reports-line">
          <span>{t("Stock received")}</span>
          <strong>{stats.received}</strong>
        </div>

        <div className="reports-line">
          <span>{t("Stock dispatched")}</span>
          <strong>{stats.dispatched}</strong>
        </div>

        <div className="reports-line">
          <span>{t("Sales")}</span>
          <strong>{stats.revenue === null ? "—" : `S/ ${stats.revenue}`}</strong>
        </div>
        <div className="reports-line">
          <span>{t("Transactions")}</span>
          <strong>{stats.transactions}</strong>
        </div>
        {!demoMode && <p className="reports-caveat">{t("Unit costs are unavailable in the API.")}</p>}
      </section>

      <section className="reports-panel">
        <h3>{t("Download reports")}</h3>

        <div className="reports-download-grid" inert={loading || pending}>
          <button type="button" onClick={exportSummary}>
            <Download size={16} />
            {t("Download summary CSV")}
          </button>

          <button
            type="button"
            onClick={() =>
              exportOperations(
                `chops-operations-${periodFilename}.csv`,
                periodOps,
              )
            }
          >
            <Download size={16} />
            {t("Export operations CSV")}
          </button>

          <button
            type="button"
            onClick={() =>
              exportOperations("chops-all-operations.csv", operations)
            }
          >
            <Download size={16} />
            {t("Export full history CSV")}
          </button>

          <button
            type="button"
            onClick={() =>
              downloadCSV(
                "chops-inventory-current.csv",
                [
                  "SKU",
                  "Product",
                  "Variant",
                  "Category",
                  "Barcode",
                  "Exhibition",
                  "Warehouse",
                  "Total",
                  "Cost",
                  "Price",
                ],
                inventoryRows,
              )
            }
          >
            <Download size={16} />
            {t("Export inventory CSV")}
          </button>

          <button
            type="button"
            onClick={() =>
              exportOperations(
                `chops-losses-${periodFilename}.csv`,
                periodOps.filter((op) => op.kind === "loss"),
              )
            }
          >
            <Download size={16} />
            {t("Export losses CSV")}
          </button>

          <button
            type="button"
            onClick={() =>
              exportOperations(
                `chops-counts-${periodFilename}.csv`,
                periodOps.filter((op) => op.kind === "count"),
              )
            }
          >
            <Download size={16} />
            {t("Export counts CSV")}
          </button>

          <button
            type="button"
            disabled={!closings}
            onClick={() =>
              downloadJSON(demoMode ? "chops-demo-backup.json" : "chops-api-backup.json", {
                app: "Chops",
                ...(snapshot && {
                  branches: snapshot.branches,
                  locations: snapshot.areas,
                  physical: snapshot.physical,
                }),
                exportedAt: new Date().toISOString(),
                items,
                balances,
                operations,
                closings,
              })
            }
          >
            <Download size={16} />
            {t("Export JSON backup")}
          </button>

          <button type="button" onClick={() => window.print()}>
            <Printer size={16} />
            {t("Print report / Save PDF")}
          </button>
        </div>
      </section>

      <section className="reports-panel">
        <h3>
          <CalendarCheck size={18} />
          {t("Period closing")}
        </h3>

        <p className="reports-footnote">
          {t(
            "Closing stores a snapshot; it does not clear operations or reset inventory.",
          )}
        </p>

        <div className="reports-close-row">
          <label>
            {t("Closing name")}
            <input
              value={closingName}
              maxLength={80}
              disabled={pending}
              placeholder={new Date().toLocaleDateString(locale, { month: "long", year: "numeric" })}
              onChange={(e) => setClosingName(e.target.value)}
            />
          </label>

          <button
            type="button"
            className="btn btn-primary"
            disabled={pending || loading || !closings || period === "all" || !validPeriod}
            onClick={createClosing}
          >
            {t("Close selected period")}
          </button>
        </div>

        {message && (
          <p className="reports-success" role="status">
            {message}
          </p>
        )}

        {error && (
          <p className="reports-error" role="alert">
            {error}
          </p>
        )}

        <div className="reports-history">
          <h4>{t("Closing history")}</h4>

          {!closings ? (
            <p className="reports-error" role="alert">
              {language === "es"
                ? "No se pudo leer el historial de cierres. Revisa el almacenamiento del navegador."
                : "Could not read closing history. Check browser storage."}
            </p>
          ) : closings.length === 0 ? (
            <p className="reports-footnote">{t("No closings yet.")}</p>
          ) : (
            closings.map((closing) => (
              <div className="reports-close" key={closing.id}>
                <div>
                  <strong>{closing.name}</strong>
                  <small>
                    {closing.start} — {closing.end}
                    {" · "}
                    {new Date(closing.createdAt).toLocaleString(locale)}
                  </small>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadJSON(
                      `chops-closing-${closing.start}_${closing.end}.json`,
                      closing,
                    )
                  }
                >
                  <Download size={15} />
                  {t("Download closing")}
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="reports-panel">
        <h3>{t("Movement History")}</h3>

        {periodOps.length === 0 ? (
          <p className="reports-footnote">{t("No entries in this period.")}</p>
        ) : (
          <div className="reports-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>{t("Date")}</th>
                  <th>{t("Movement")}</th>
                  <th>{t("Product")}</th>
                  <th>{t("Quantity")}</th>
                  <th>{t("Reason")}</th>
                </tr>
              </thead>

              <tbody>
                {periodOps.map((op) => {
                  const product = items.find((item) => item.sku === op.sku);

                  return (
                    <tr key={op.id}>
                      <td>{new Date(op.createdAt).toLocaleString(locale)}</td>
                      <td>{t(op.kind)}</td>
                      <td>
                        {product?.name ?? op.sku} {product?.variant}
                      </td>
                      <td>{op.quantity}</td>
                      <td>{op.reason || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="reports-caveat">
        {t(
          demoMode ? "Closings are local snapshots, not accounting or tax-certified books."
            : "Closings are stored in server memory and are cleared when the API restarts.",
        )}
      </p>
    </section>
  );
}
