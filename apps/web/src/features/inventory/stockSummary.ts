export function stockStatus(quantity: number, threshold: number) {
  if (quantity === 0) return "out";
  return quantity <= threshold ? "low" : "available";
}

export function stockSummary(quantities: readonly number[], threshold: number) {
  let units = 0;
  let low = 0;
  let out = 0;
  for (const quantity of quantities) {
    units += quantity;
    const status = stockStatus(quantity, threshold);
    if (status === "out") out++;
    if (status === "low") low++;
  }
  return { units, low, out };
}
