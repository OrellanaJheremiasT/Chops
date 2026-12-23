import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { useLanguage } from "../i18n/languageHook";
import { readStorage, writeStorage } from "../utils/safeStorage";
import "../pages/LoginPage.css";

export default function AccessHeader({ children }: { children?: ReactNode }) {
  const { language, setLanguage, t } = useLanguage();
  const [dark, setDark] = useState(() => readStorage("chops-theme") !== "light");
  useEffect(() => {
    const theme = dark ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    writeStorage("chops-theme", theme);
  }, [dark]);
  return <header className="access-header">
    <Link className="access-brand" to="/">Chops</Link>
    <button type="button" aria-label={language === "es" ? "ES · Cambiar a inglés" : "EN · Switch to Spanish"}
      onClick={() => setLanguage(language === "es" ? "en" : "es")}>
      {language.toUpperCase()}
    </button>
    <button type="button" aria-label={t(dark ? "Switch to light mode" : "Switch to dark mode")}
      onClick={() => setDark(!dark)}>{dark ? <Moon size={16} /> : <Sun size={16} />}</button>
    {children}
  </header>;
}
