import { useEffect, useState } from "react";
import { demoMode } from "../api/client";
import { operationLoadError } from "../api/operations";

/** El resultado anterior no puede sustituir una lectura nueva ni activar el modo demo. */
export function useApiSnapshot<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [snapshot, setSnapshot] = useState<T | null>(null);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(!demoMode);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (demoMode) return;
    const controller = new AbortController();
    const { signal } = controller;
    load(signal).then(data => {
      if (!signal.aborted) {
        setSnapshot(data);
        setLoading(false);
      }
    }).catch((cause: unknown) => {
      if (!signal.aborted) {
        setLoadError(operationLoadError(cause));
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, [load, version]);

  function refresh() {
    setLoadError("");
    setLoading(true);
    setVersion(current => current + 1);
  }

  return { snapshot, loading, loadError, failed: Boolean(loadError), refresh, ready: demoMode || snapshot !== null };
}
