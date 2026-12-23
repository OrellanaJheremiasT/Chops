import RouteFallback from "./RouteFallback";
import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ApiError } from "../api/client";
import { readSession } from "../api/session";
import { useLanguage } from "../i18n/languageHook";

export default function RequireSession() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const [status, setStatus] = useState<"checking" | "ready" | "anonymous" | "error">("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let request = new AbortController();
    function check() {
      request.abort();
      request = new AbortController();
      const { signal } = request;
      readSession(signal).then(() => {
        if (!signal.aborted) setStatus("ready");
      }).catch((error: unknown) => {
        if (!signal.aborted) setStatus(error instanceof ApiError && error.status === 401 ? "anonymous" : "error");
      });
    }
    function signedOut() {
      request.abort();
      setStatus("anonymous");
    }
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("chops-session") : null;
    channel?.addEventListener("message", signedOut);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    window.addEventListener("chops-session-required", signedOut);
    check();
    return () => {
      request.abort();
      channel?.close();
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("chops-session-required", signedOut);
    };
  }, [attempt]);

  if (status === "anonymous") return <Navigate replace to="/login" state={{ returnTo: pathname }} />;
  if (status === "ready") return <Outlet />;
  if (status === "error") return <div role="alert">
    <p>{t("Could not confirm your session. Check the connection and try again.")}</p>
    <button className="btn btn-secondary" onClick={() => setAttempt(value => value + 1)}>{t("Refresh")}</button>
  </div>;
  return <RouteFallback />;
}
