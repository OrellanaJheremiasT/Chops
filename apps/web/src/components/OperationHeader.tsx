import { demoMode } from "../api/client";
import { useLanguage } from "../i18n/languageHook";
import "../styles/operations-shared.css";

type Props = {
  title: string;
  description?: string;
  loading: boolean;
  error?: string;
  pending: boolean;
  refresh: () => void;
};

export default function OperationHeader({ title, description, loading, error, pending, refresh }: Props) {
  const { t } = useLanguage();
  return (
    <>
      <header className={demoMode ? "ops-heading" : "ops-heading ops-heading-live"}>
        <div>
          <h2>{t(title)}</h2>
          {description && <p>{t(description)}</p>}
        </div>
        <div className="ops-heading-actions">
          <span className="badge badge-info">{t(demoMode ? "Demo Data" : "API Data")}</span>
          {!demoMode && (
            <button type="button" className="btn btn-secondary" onClick={refresh} disabled={loading || pending}>
              {t("Refresh")}
            </button>
          )}
        </div>
      </header>
      {loading && <p role="status">{t("Loading…")}</p>}
      {error && <p className="ops-error" role="alert">{t(error)}</p>}
    </>
  );
}
