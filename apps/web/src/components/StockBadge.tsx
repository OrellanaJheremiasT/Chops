import { stockStatus } from "../features/inventory/stockSummary";
import { useLanguage } from "../i18n/languageHook";

type Props = {
  quantity: number;
  threshold: number;
  showQuantity?: boolean;
};

const tones = { available: "success", low: "warning", out: "danger" };

export default function StockBadge({ quantity, threshold, showQuantity }: Props) {
  const { t } = useLanguage();
  const status = stockStatus(quantity, threshold);
  const labels = {
    available: showQuantity ? "In Stock" : "Available",
    low: "Low Stock",
    out: "Out of Stock",
  };
  return (
    <span className={`badge badge-${tones[status]}`}>
      {showQuantity && quantity} {t(labels[status])}
    </span>
  );
}
