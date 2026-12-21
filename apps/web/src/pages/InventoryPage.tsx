import Workspace from "../components/Workspace";
import ViewTabs from "../components/ViewTabs";
import Metric from "../components/Metric";
import StockBadge from "../components/StockBadge";
import { stockStatus, stockSummary } from "../features/inventory/stockSummary";
import RefreshAction from "../components/RefreshAction";
import { findItems } from "../demo/operationsHelpers";
import { lowStockThreshold } from "../features/inventory/lowStock";
import * as demoLocations from "../demo/locations";
import * as demoProducts from "../demo/products";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardCheck,
  Search,
} from "lucide-react";

import { useLanguage } from "../i18n/languageHook";
import { useOperations } from "../demo/operationsHook";
import { listProducts } from "../api/products";
import { listBranches, listLocations } from "../api/locations";
import {
  inventoryDemoMode,
  listBalances,
} from "../api/inventory";
import ChopsSelect from "../components/ChopsSelect";

import { buildStockRows, type InventorySnapshot, type StockRow } from "../features/inventory/stockRows";

import "../styles/inventory-enhancements.css";

/** Identifica la vista seleccionada de la página. */
type Tab = "total" | "exhibition" | "warehouse";
/** Filtra las variantes según sus existencias. */
type StockStatus = "all" | "low" | "out";

/** Distingue la carga, el error y los datos disponibles. */
type LoadState =
  | {
      status: "loading";
      data: null;
      error: null;
    }
  | {
      status: "ready";
      data: InventorySnapshot;
      error: null;
    }
  | {
      status: "error";
      data: null;
      error: string;
    };

/** Presenta los saldos y permite filtrarlos por variante y ubicación. */
export default function InventoryPage() {
  const { t, language } = useLanguage();

  const threshold = lowStockThreshold();
  const spanish = language === "es";

  /** Elige el texto correspondiente al idioma activo. */
  const translate = (en: string, es: string) =>
    spanish ? es : en;

  // Demo state is shared with Movements, Losses,
  // Stock Counts and Dashboard.
  // Live API data never comes from here.
  const { physical, locations } = useOperations();

  const [tab, setTab] = useState<Tab>("total");
  const [search, setSearch] = useState("");
  const [status, setStatus] =
    useState<StockStatus>("all");

  const [branchSelection, setBranchId] = useState("all");
  const [locationSelection, setLocationId] = useState("all");

  const [refreshIndex, setRefreshIndex] = useState(0);

  const [loadState, setLoadState] =
    useState<LoadState>({
      status: "loading",
      data: null,
      error: null,
    });

  // Load live data from Spring Boot.
  useEffect(() => {
    if (inventoryDemoMode) return;

    const controller = new AbortController();
    const signal = controller.signal;

    Promise.all([
      listProducts(signal),
      listBranches(signal),
      listLocations(signal),
      listBalances(signal),
    ])
      .then(
        ([products, branches, locations, balances]) => {
          if (!signal.aborted) {
            setLoadState({
              status: "ready",
              data: {
                products,
                branches,
                locations,
                balances,
              },
              error: null,
            });
          }
        },
      )
      .catch((error: unknown) => {
        if (!signal.aborted) {
          setLoadState({
            status: "error",
            data: null,
            error:
              error instanceof Error
                ? error.message
                : String(error),
          });
        }
      });

    return () => controller.abort();
  }, [refreshIndex]);

  const snapshot = useMemo<InventorySnapshot | null>(() => {
    if (!inventoryDemoMode) return loadState.data;
    return {
      products: demoProducts.listProducts(), branches: demoLocations.listBranches(), locations,
      balances: Object.entries(physical).flatMap(([sku, row]) => locations.map(loc => ({
        sku, locationId: loc.id, locationType: loc.type, branchId: loc.branchId, quantity: row[loc.id] ?? 0,
      }))),
    };
  }, [loadState.data, physical, locations]);

  const branchId = snapshot?.branches.some(b => String(b.id) === branchSelection) ? branchSelection : "all";
  // Locations belonging to the selected branch.
  const visibleLocations = useMemo(
    () =>
      (snapshot?.locations ?? []).filter(
        (location) =>
          branchId === "all" ||
          String(location.branchId) === branchId,
      ),
    [snapshot, branchId],
  );

  const locationId = visibleLocations.some(loc => String(loc.id) === locationSelection) ? locationSelection : "all";
  // Build inventory rows from real API data,
  // or from the existing demo when appropriate.
  const rows = useMemo(() => buildStockRows(snapshot, visibleLocations, locationId),
    [snapshot, visibleLocations, locationId]);

  // Quantity depends on the selected tab.
  /** Selecciona las unidades correspondientes a la vista de inventario. */
  function quantity(row: StockRow) {
    if (tab === "total") {
      return row.exhibition + row.warehouse;
    }

    return row[tab];
  }

  // Search and stock-status filters.
  const filtered = findItems(rows, search).filter(row =>
    status === "all" || stockStatus(quantity(row), threshold) === status,
  );

  const { units, low, out } = stockSummary(filtered.map(quantity), threshold);

  const branchOptions = [
    {
      value: "all",
      label: t("All branches"),
    },
    ...(snapshot?.branches ?? []).map((branch) => ({
      value: String(branch.id),
      label: branch.name,
    })),
  ];

  const locationOptions = [
    {
      value: "all",
      label: translate(
        "All locations",
        "Todas las ubicaciones",
      ),
    },
    ...visibleLocations.map((location) => {
      const branch = snapshot?.branches.find(
        (item) => item.id === location.branchId,
      );

      return {
        value: String(location.id),
        label:
          branchId === "all" && branch
            ? `${branch.name} · ${location.name}`
            : location.name,
      };
    }),
  ];

  // Reload API data.
  /** Vuelve a solicitar los datos de la página. */
  function reload() {
    setLoadState({
      status: "loading",
      data: null,
      error: null,
    });

    setRefreshIndex((current) => current + 1);
  }

  const loading =
    !inventoryDemoMode &&
    loadState.status === "loading";

  const error =
    !inventoryDemoMode &&
    loadState.status === "error";

  const colSpan = tab === "total" ? 8 : 6;

  const panel = (
    <>
      <h3>{t("Summary")}</h3>
      {!loading && !error && (
        <>
          <Metric label="Total units" value={units} />
          <Metric label="Low-stock SKUs" value={low} tone={low ? "warning" : undefined} />
          <Metric label="Out-of-stock SKUs" value={out} tone={out ? "danger" : undefined} />
        </>
      )}
    </>
  );

  return (
    <Workspace className="inventory-page" panel={panel}>
      {/* PAGE HEADER */}
      <div className="page-title">
        <div>
          <h2>{t("Inventory")}</h2>

          <p>
            {t(
              "View stock by SKU, branch and storage area.",
            )}
          </p>
        </div>

        <div className="inv-title-actions">
          {!inventoryDemoMode && <RefreshAction refresh={reload} disabled={loading} />}
          <Link to="/inventory/count" className="btn btn-primary">
            <ClipboardCheck size={16} />
            {t("Physical Stock Count")}
          </Link>
        </div>
      </div>

      <ViewTabs<Tab>
        className="inventory-tabs inv-tabs"
        label="Inventory views"
        value={tab}
        options={[
          { value: "total", label: "Total Stock" },
          { value: "exhibition", label: "Exhibition" },
          { value: "warehouse", label: "Warehouse" },
        ]}
        onChange={setTab}
      />

      {/* FILTERS */}
      <div className="inv-toolbar">
        <div className="products-search">
          <Search
            size={16}
            aria-hidden="true"
          />

          <input
            aria-label={t("Search inventory")}
            placeholder={t("Search product / SKU / barcode")}
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <ChopsSelect
          ariaLabel={t("Branch")}
          value={branchId}
          options={branchOptions}
          onChange={value => {
            setBranchId(value);
            setLocationId("all");
          }}
        />
        <ChopsSelect
          ariaLabel={translate("Storage location", "Ubicación de inventario")}
          value={locationId}
          options={locationOptions}
          onChange={setLocationId}
        />
        <ChopsSelect
          ariaLabel={t("Filter by stock status")}
          value={status}
          onChange={value => {
            if (value === "all" || value === "low" || value === "out") setStatus(value);
          }}
          options={[
            { value: "all", label: t("All stock statuses") },
            { value: "low", label: t("Low Stock") },
            { value: "out", label: t("Out of Stock") },
          ]}
        />
      </div>

      {/* LOADING / ERROR / INVENTORY */}
      {loading ? (
        <p
          className="products-note"
          role="status"
        >
          {translate(
            "Loading inventory from the API...",
            "Cargando inventario desde la API...",
          )}
        </p>
      ) : error ? (
        <div
          role="alert"
          className="products-note"
        >
          <p>
            {translate(
              "Could not load inventory. Check that Spring Boot is running.",
              "No se pudo cargar el inventario. Comprueba que Spring Boot esté funcionando.",
            )}
          </p>

          <p>
            {loadState.status === "error"
              ? loadState.error
              : ""}
          </p>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={reload}
          >
            {translate(
              "Try again",
              "Reintentar",
            )}
          </button>
        </div>
      ) : (
        <>
          {/* EMPTY LOCATIONS MESSAGE */}
          {!inventoryDemoMode &&
            snapshot &&
            snapshot.locations.length === 0 && (
              <p
                className="products-note"
                role="status"
              >
                {translate(
                  "Create a branch and its storage locations in Locations to start tracking stock.",
                  "Crea una sucursal y sus ubicaciones en Locations para empezar a controlar las existencias.",
                )}
              </p>
            )}

          {/* INVENTORY TABLE */}
          <div className="table-wrap record-table">
            <table>
              <thead>
                <tr>
                  <th>{t("Product")}</th>
                  <th>{t("Variant")}</th>
                  <th>SKU</th>
                  <th>{t("Category")}</th>

                  {tab === "total" && (
                    <>
                      <th>{t("Exhibition")}</th>
                      <th>{t("Warehouse")}</th>
                    </>
                  )}

                  <th>{t("Stock")}</th>
                  <th>{t("Status")}</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((row) => {
                  const q = quantity(row);

                  return (
                    <tr key={row.sku}>
                      <td><strong>{row.name}</strong></td>

                      <td data-label={t("Variant")}>{row.variant}</td>

                      <td data-label="SKU">
                        <code className="inventory-sku">
                          {row.sku}
                        </code>
                        {row.barcode && <div className="inventory-barcode">{row.barcode}</div>}
                      </td>

                      <td data-label={t("Category")}>{t(row.category)}</td>

                      {tab === "total" && (
                        <>
                          <td data-label={t("Exhibition")}>
                            {row.exhibition}
                          </td>

                          <td data-label={t("Warehouse")}>
                            {row.warehouse}
                          </td>
                        </>
                      )}

                      <td data-label={t("Stock")}>
                        <strong>{q}</strong>
                      </td>

                      <td data-label={t("Status")}>
                        <StockBadge quantity={q} threshold={threshold} />
                      </td>
                    </tr>
                  );
                })}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={colSpan}>
                      {t(
                        "No inventory records found.",
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* INFORMATION NOTE */}
          <p className="products-note">
            {inventoryDemoMode
              ? translate(
                  "Demo inventory is saved in this browser and shared with Movements, Losses, Stock Counts and Dashboard.",
                  "El inventario demo se guarda en este navegador y se comparte con Movimientos, Mermas, Conteos y Dashboard.",
                )
              : translate(
                  "Movements, sales, losses and stock counts update the balances shown in Dashboard and Reports.",
                  "Movimientos, Ventas, Mermas y Conteos actualizan los saldos que se muestran en Dashboard y Reportes.",
                )}
          </p>
        </>
      )}
    </Workspace>
  );
}
