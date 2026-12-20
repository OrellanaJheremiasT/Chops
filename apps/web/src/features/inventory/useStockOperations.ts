import { useCallback } from "react";
import { useApiSnapshot } from "../../components/useApiSnapshot";
import { demoMode } from "../../api/client";
import { loadOperations } from "../../api/operations";
import { activeLocations, locationOptions } from "../../demo/locations";
import { useOperations } from "../../demo/operationsHook";

/** Ventas, mermas y conteos comparten el catálogo y los saldos, pero consultan historiales distintos. */
export function useStockOperations<T>(list: (signal: AbortSignal) => Promise<T[]>) {
  const demo = useOperations();
  const load = useCallback((signal: AbortSignal) => loadOperations(list, signal), [list]);
  const state = useApiSnapshot(load);
  const { snapshot } = state;
  const areas = snapshot?.areas ?? [];
  const active = areas.filter(area => area.active);
  return {
    demo,
    items: demoMode ? demo.items : snapshot?.items ?? [],
    physical: demoMode ? demo.physical : snapshot?.physical ?? {},
    locations: demoMode ? activeLocations() : active,
    options: demoMode ? locationOptions() : active.map(loc => ({ value: String(loc.id), label: loc.label })),
    locationName: (id: number) => demoMode
      ? demo.locations.find(area => area.id === id)?.name
      : areas.find(area => area.id === id)?.label,
    history: snapshot?.history ?? [],
    ...state,
  };
}
