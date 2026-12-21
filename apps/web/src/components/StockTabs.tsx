import { NavLink } from "react-router-dom";
import { useLanguage } from "../i18n/languageHook";

export default function StockTabs() {
  const { t } = useLanguage();
  return (
    <nav className="stock-tabs" aria-label={t("Stock control")}>
      <NavLink to="/stock-movements">{t("Movements")}</NavLink>
      <NavLink to="/losses">{t("Losses & Shrinkage")}</NavLink>
      <NavLink to="/inventory/count">{t("Counts")}</NavLink>
    </nav>
  );
}
