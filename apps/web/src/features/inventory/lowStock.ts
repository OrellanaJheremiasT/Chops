import { readStorage } from "../../utils/safeStorage";
export const thresholdKey = "chops-low-stock-threshold";
export function lowStockThreshold() {
  const n = Number(readStorage(thresholdKey));
  return Number.isSafeInteger(n) && n > 0 ? n : 5;
}
