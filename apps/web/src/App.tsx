import { Skeleton } from "./components/Skeleton";
// The application shell owns navigation, theme, and layout. Route-level boundaries keep a failing page from taking down the shell.

import {
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  LayoutDashboard,
  Package,
  MapPin,
  Boxes,
  ShoppingCart,
  ArrowLeftRight,
  Moon,
  Sun,
  Globe,
  Settings,
  UserRound,
  ChevronRight,
  LogOut,
  FileBarChart2,
  Menu,
  X,
} from "lucide-react";

import ApiStatus from "./components/ApiStatus";
import RequireSession from "./components/RequireSession";
import { requestProfile, signOut, type Profile } from "./api/session";
import Avatar from "./components/Avatar";
import { demoMode } from "./api/client";
import { RefreshSlot } from "./components/refreshSlot";
import ErrorBoundary from "./components/ErrorBoundary";
import { readStorage, writeStorage } from "./utils/safeStorage";
import { ToastProvider } from "./components/ToastStack";
import NotFound from "./components/NotFound";
import RouteFallback from "./components/RouteFallback";

import { LanguageProvider } from "./i18n/LanguageContext";
import { useLanguage } from "./i18n/languageHook";

import { OperationsProvider } from "./demo/OperationsContext";

const DashboardPage = lazy(
  () => import("./pages/DashboardPage")
);
const LoginPage = lazy(() => import("./pages/LoginPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));
const WelcomePage = lazy(() => import("./pages/WelcomePage"));
const ProductsPage = lazy(
  () => import("./pages/ProductsPage")
);
const LocationsPage = lazy(
  () => import("./pages/LocationsPage")
);
const InventoryPage = lazy(
  () => import("./pages/InventoryPage")
);
const CheckoutPage = lazy(
  () => import("./pages/CheckoutPage")
);
const MovementsPage = lazy(
  () => import("./pages/MovementsPage")
);
const LossesPage = lazy(
  () => import("./pages/LossesPage")
);
const StockCountPage = lazy(
  () => import("./pages/StockCountPage")
);
const ReportsPage = lazy(
  () => import("./pages/ReportsPage")
);

import "./App.css";
import "./language-switcher.css";

const sections = [
  { path: "/dashboard", label: "Home", icon: LayoutDashboard },
  { path: "/checkout", label: "Sales", icon: ShoppingCart },
  { path: "/products", label: "Products", icon: Package },
  { path: "/inventory", label: "Inventory", icon: Boxes },
  { path: "/stock-movements", label: "Stock", icon: ArrowLeftRight },
  { path: "/locations", label: "Locations", icon: MapPin },
  { path: "/reports", label: "Reports", icon: FileBarChart2 },
];

/** Coordina el menú, el tema y las rutas visibles. */
function AppContent() {
  const { language, setLanguage, t } = useLanguage();

  const [theme, setTheme] = useState<
    "light" | "dark"
  >(() =>
    readStorage("chops-theme") === "light"
      ? "light"
      : "dark"
  );

  useEffect(() => {
    const root = document.documentElement;

    root.setAttribute("data-theme", theme);
    writeStorage("chops-theme", theme);

    root.classList.add("theme-transition");

    const id = window.setTimeout(
      () => root.classList.remove("theme-transition"),
      300
    );

    return () => window.clearTimeout(id);
  }, [theme]);

  const location = useLocation();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  useEffect(() => {
    if (demoMode) return;
    const controller = new AbortController();
    requestProfile(controller.signal).then(data => {
      if (!controller.signal.aborted) setProfile(data);
    }).catch(() => {
      if (!controller.signal.aborted) setProfileError(true);
    });
    return () => controller.abort();
  }, [retry]);

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError(false);
    try {
      await signOut(new AbortController().signal);
      navigate("/login", { replace: true });
    } catch {
      setLogoutError(true);
      setLoggingOut(false);
    }
  }

  const logoutButton = <>
    <button className="account-logout" type="button" disabled={loggingOut} onClick={logout}>
      <LogOut size={16} aria-hidden="true" />{t("Sign out")}
    </button>
    {logoutError && <p role="alert">{t("Could not sign out. Please try again.")}</p>}
  </>;
  const identity = profile ? <div className="account-identity">
    <Avatar profile={profile} />
    <div><strong>{profile.fullName}</strong><small>{profile.email}</small></div>
  </div> : profileError ? <button className="btn btn-secondary" type="button" onClick={() => {
    setProfileError(false);
    setRetry(value => value + 1);
  }}>{t("Could not load profile. Retry")}</button> : <div role="status" aria-label={t("Loading…")}><Skeleton width="70%" /></div>;
  const [refreshSlot, setRefreshSlot] = useState<HTMLDivElement | null>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const route = location.pathname.toLowerCase().replace(/\/+$/, "");
  const activeSection = ["/losses", "/inventory/count"].includes(route)
    ? "/stock-movements"
    : route;

  useEffect(() => {
    settingsRef.current?.hidePopover();
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!menuOpen) {
      // El botón vuelve a admitir foco cuando React retira inert del contenido.
      if (sidebarRef.current?.contains(document.activeElement)) {
        menuButtonRef.current?.focus();
      }
      return;
    }

    const closeMenu = () => setMenuOpen(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !settingsRef.current?.matches(":popover-open")) {
        closeMenu();
      }
    };

    const mq = window.matchMedia(
      "(min-width: 769px)"
    );

    /** Cierra el menú móvil cuando la pantalla pasa al diseño de escritorio. */
    const onChange = () => {
      if (mq.matches) {
        closeMenu();
      }
    };

    document.addEventListener("keydown", onKey);
    window.addEventListener("popstate", closeMenu);
    mq.addEventListener("change", onChange);

    document.body.classList.add("nav-open");

    sidebarRef.current
      ?.querySelector<HTMLElement>(".nav-link")
      ?.focus();

    return () => {
      document.removeEventListener(
        "keydown",
        onKey
      );
      window.removeEventListener("popstate", closeMenu);

      mq.removeEventListener(
        "change",
        onChange
      );

      document.body.classList.remove(
        "nav-open"
      );
    };
  }, [menuOpen]);

  return (
    <div className="app-layout">
      <a
        className="skip-link"
        href="#main-content"
        inert={menuOpen}
      >
        {t("Skip to content")}
      </a>

      <aside
        ref={sidebarRef}
        id="app-sidebar"
        className={
          menuOpen
            ? "sidebar is-open"
            : "sidebar"
        }
      >
        <div className="brand">
          <h1>Chops</h1>

          <button
            type="button"
            className="sidebar-close"
            aria-label={t("Close menu")}
            onClick={() => setMenuOpen(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label={t("Main navigation")}>
          {sections.map(
            ({ path, label, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                aria-current={path === activeSection ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
                className={path === activeSection ? "nav-link active" : "nav-link"}
              >
                <Icon
                  size={19}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>{t(label)}</span>
              </Link>
            )
          )}
        </nav>

        <button type="button" className="nav-link settings-trigger" popoverTarget="settings">
          <Settings size={19} aria-hidden="true" />
          {t("Settings")}
        </button>
        <div ref={settingsRef} popover="auto" id="settings" className="settings-panel"
          role="group" aria-label={t("Settings")}>
          {!demoMode && <>
            {identity}
            <hr />
            <button type="button" onClick={() => {
              settingsRef.current?.hidePopover();
              setMenuOpen(false);
              navigate("/account");
            }}>
              <UserRound size={17} aria-hidden="true" />{t("Account")}
              <ChevronRight size={15} style={{ marginLeft: "auto" }} aria-hidden="true" />
            </button>
          </>}
          <button type="button" onClick={() => setLanguage(language === "en" ? "es" : "en")}>
            <Globe size={17} aria-hidden="true" />
            {t("Language")}
            <span>{language.toUpperCase()}</span>
          </button>
          <button
            type="button"
            aria-label={t(theme === "light" ? "Switch to dark mode" : "Switch to light mode")}
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          >
            {theme === "light" ? <Sun size={17} /> : <Moon size={17} />}
            {t("Theme")}
            <span>{t(theme === "light" ? "Light mode" : "Dark mode")}</span>
          </button>
          <hr />
          <ApiStatus />
          <div ref={setRefreshSlot} />
          {!demoMode && <><hr />{logoutButton}</>}
        </div>
      </aside>

      <div
        className={
          menuOpen
            ? "sidebar-backdrop is-open"
            : "sidebar-backdrop"
        }
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />

      <div className="main-area" inert={menuOpen}>
        <header className="app-header">
          <button
            ref={menuButtonRef}
            type="button"
            className="menu-toggle"
            aria-label={t("Open menu")}
            aria-expanded={menuOpen}
            aria-controls="app-sidebar"
            onClick={() => setMenuOpen(true)}
          >
            <Menu
              size={18}
              aria-hidden="true"
            />
          </button>

          <span className="header-brand">
            Chops
          </span>
        </header>

        <main
          id="main-content"
          className="page-content"
          tabIndex={-1}
        >
          <ErrorBoundary
            key={location.pathname}
          >
            <Suspense
              fallback={<RouteFallback />}
            >
              <RefreshSlot.Provider value={refreshSlot}>
                <Routes>
                  {!demoMode && <Route path="/account" element={profile
                    ? <AccountPage profile={profile} onSave={setProfile} logout={logoutButton} />
                    : profileError ? identity : <RouteFallback />} />}
                  <Route
                    path="/"
                    element={
                      <Navigate
                        to="/dashboard"
                        replace
                      />
                    }
                  />

                  <Route
                    path="/dashboard"
                    element={<DashboardPage />}
                  />

                  <Route
                    path="/products"
                    element={<ProductsPage />}
                  />

                  <Route
                    path="/locations"
                    element={<LocationsPage />}
                  />

                  <>
                    <Route path="/inventory" element={<InventoryPage />} />
                    <Route path="/inventory/count" element={<StockCountPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/stock-movements" element={<MovementsPage />} />
                    <Route path="/losses" element={<LossesPage />} />
                  </>

                  <Route
                    path="/reports"
                    element={<ReportsPage />}
                  />

                  <Route
                    path="*"
                    element={<NotFound />}
                  />
                </Routes>
              </RefreshSlot.Provider>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

/** Reúne los proveedores compartidos y la navegación de la aplicación. */
export default function App() {
  return (
    <LanguageProvider>
      <ToastProvider>
        <ErrorBoundary>
          <OperationsProvider>
            {demoMode ? <Routes>
              <Route path="/" element={<Suspense fallback={<RouteFallback />}><WelcomePage /></Suspense>} />
              <Route path="/*" element={<AppContent />} />
            </Routes> : (
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<WelcomePage />} />
                  <Route path="/login" element={<LoginPage key="login" />} />
                  <Route path="/register" element={<LoginPage key="register" />} />
                  <Route element={<RequireSession />}>
                    <Route path="/*" element={<AppContent />} />
                  </Route>
                </Routes>
              </Suspense>
            )}
          </OperationsProvider>
        </ErrorBoundary>
      </ToastProvider>
    </LanguageProvider>
  );
}
