import type { InventoryState } from "./catalog";
import type { Area, Operation } from "./OperationsContext";

/** Ubicaciones originales de Main Store en la demo v1. */
const legacyIds: Record<Area, number> = {
  exhibition: 1,
  warehouse: 2,
};

type LegacyStock = {
  balances: InventoryState;
  operations: Operation[];
};

/** Conserva el área histórica y añade la ubicación física de cada extremo. */
type LocatedOp = Operation & {
  fromLocationId: number | null;
  toLocationId: number | null;
};

/** Cada SKU tiene un saldo independiente por ID de ubicación. */
export type LocatedStock = {
  version: 2;
  balances: Record<string, Partial<Record<number, number>>>;
  operations: LocatedOp[];
};

/** Convierte un estado previamente validado. Los saldos ya incluyen su historial. */
export function migrateStock(state: LegacyStock | LocatedStock): LocatedStock {
  if ("version" in state) return state;

  const balances = Object.fromEntries(
    Object.entries(state.balances).map(([sku, stock]) => [
      sku,
      {
        [legacyIds.exhibition]: stock.exhibition,
        [legacyIds.warehouse]: stock.warehouse,
      },
    ]),
  );

  const operations = state.operations.map(op => ({
    ...op,
    fromLocationId: op.from === null ? null : legacyIds[op.from],
    toLocationId: op.to === null ? null : legacyIds[op.to],
  }));

  return { version: 2, balances, operations };
}