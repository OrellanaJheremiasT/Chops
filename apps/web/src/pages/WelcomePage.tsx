import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Boxes, ChartColumn, Package, ShoppingCart, Star } from "lucide-react";
import AccessHeader from "../components/AccessHeader";
import { demoMode } from "../api/client";
import { useLanguage } from "../i18n/languageHook";

const repository = "OrellanaJheremiasT/Chops";
const features = [
  [Package, "Organize products", "Catalog with variants, SKUs and barcodes."],
  [Boxes, "Monitor inventory", "Stock by branch and storage area."],
  [ShoppingCart, "Record sales", "A fast cart with cash or card."],
  [ChartColumn, "Understand performance", "Sales, losses and exceptions at a glance."],
] as const;

function RepositoryStars() {
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`https://api.github.com/repos/${repository}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) return;
        const data: unknown = await response.json();
        if (!controller.signal.aborted && data && typeof data === "object" && "stargazers_count" in data &&
          typeof data.stargazers_count === "number" && Number.isSafeInteger(data.stargazers_count) && data.stargazers_count >= 0) {
          setStars(data.stargazers_count);
        }
      }).catch(() => {
        // The repository link works even when GitHub limits anonymous requests.
      });
    return () => controller.abort();
  }, []);
  return <a href={`https://github.com/${repository}`} target="_blank" rel="noopener noreferrer"
    className="repo-stars" title="Chops · GitHub">
    <Star size={16} aria-hidden="true" /><span>GitHub</span> {stars}
  </a>;
}

export default function WelcomePage() {
  const { t } = useLanguage();
  return <main className="welcome">
    <AccessHeader>
      <RepositoryStars />
      {!demoMode && <><Link to="/login">{t("Sign in")}</Link>
        <Link className="access-solid" to="/register">{t("Create account")}</Link></>}
    </AccessHeader>
    <section className="orbit welcome-hero">
      <div className="orbit-rings" aria-hidden="true"><i /><i /><i /><i /></div>
      <h1>{t("Run your store with clarity.")}</h1>
      <p>{t("Organize products, monitor inventory, record sales and see how your store is performing.")}</p>
      <div className="welcome-actions">
        {demoMode ? <Link className="access-solid" to="/dashboard">{t("Open demo")} <ArrowRight size={16} /></Link> : <>
          <Link className="access-solid" to="/register">{t("Create account")} <ArrowRight size={16} /></Link>
          <Link to="/login">{t("Sign in")} <ArrowRight size={16} /></Link>
        </>}
      </div>
      <small>{["Products", "Inventory", "Sales", "Reports"].map(t).join(" · ")}</small>
    </section>
    <h2>{t("Everything your store needs, in one place")}</h2>
    <div className="welcome-features">
      {features.map(([Icon, title, description]) => <article key={title}>
        <Icon size={22} aria-hidden="true" />
        <h3>{t(title)}</h3><p>{t(description)}</p>
      </article>)}
    </div>
  </main>;
}
