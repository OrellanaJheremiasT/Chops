import { Skeleton } from "./Skeleton";
// Probe the health endpoint only in API mode because Pages can run entirely from static assets.
import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

import { demoMode, getApiHealth } from "../api/client";
import { useLanguage } from "../i18n/languageHook";

/** Representa el estado de la conexión que muestra el indicador. */
type ConnectionStatus = "checking" | "online" | "offline";

/** Muestra el estado de la última comprobación de conexión. */
export default function ApiStatus() {
  const { language, t } = useLanguage();
  const [status, setStatus] = useState<ConnectionStatus>("checking");

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (demoMode) return;

    const controller = new AbortController();

    getApiHealth(controller.signal)
      .then(() => {
        if (!controller.signal.aborted) {
          setStatus("online");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus("offline");
        }
      });

    return () => {
      controller.abort();
    };
  }, [refreshKey]);

  if (demoMode) return <p>{t("Demo Data")}</p>;

  const descriptions = {
    checking:
      language === "es"
        ? "Comprobando conexión con la API"
        : "Checking API connection",
    online: language === "es" ? "API conectada" : "API connected",
    offline:
      language === "es"
        ? "API desconectada. Haz clic para reintentar."
        : "API offline. Click to retry.",
  };

  const description = descriptions[status];

  return (
    <button
      type="button"
      className={`api-status ${status}`}
      title={status === "checking" ? undefined : description}
      aria-label={description}
      onClick={() => {
        setStatus("checking");
        setRefreshKey((current) => current + 1);
      }}
    >
      {status === "online" && (
        <CheckCircle2
          size={16}
          color="var(--success-ink)"
          aria-hidden="true"
        />
      )}

      {status === "offline" && (
        <XCircle size={16} color="var(--danger-ink)" aria-hidden="true" />
      )}

      API
      {status === "checking" ? <Skeleton width={60} /> : <span>{t(status === "online" ? "Connected" : "Offline")}</span>}
    </button>
  );
}
