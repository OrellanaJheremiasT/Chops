import type { ReactNode } from "react";
import { demoMode } from "../api/client";
import { useLanguage } from "../i18n/languageHook";
import RefreshAction from "./RefreshAction";
import "../styles/operations-shared.css";

type Props = {
  title: string;
  description?: string;
  loading: boolean;
  error?: string;
  pending: boolean;
  refresh: () => void;
  children?: ReactNode;
};

export default function OperationHeader({ title, description, loading, error, pending, refresh, children }: Props) {
  const { t } = useLanguage();
  return (
    <>
      <header className="page-title">
        <div>
          <h2>{t(title)}</h2>
          {description && <p>{t(description)}</p>}
        </div>
        {children}
        {!demoMode && <RefreshAction refresh={refresh} disabled={loading || pending} retry={!!error} />}
      </header>
      {loading && <p role="status">{t("Loading…")}</p>}
      {error && <p className="ops-error" role="alert">{t(error)}</p>}
    </>
  );
}
