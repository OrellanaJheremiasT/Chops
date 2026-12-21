import { ChevronDown } from "lucide-react";
import { useLanguage } from "../i18n/languageHook";

type Props = {
  id: string;
  kind: string;
  product: string;
  quantity: number;
  reason: string;
  date: string;
  source: string;
  destination: string;
};

export default function MovementRow({ id, kind, product, quantity, reason, date, source, destination }: Props) {
  const { t } = useLanguage();
  return (
    <details className="ops-history-row movement-row">
      <summary>
        <span>
          <strong>{id} · {t(kind)}</strong>
          <span>{product}</span>
          {reason && <small>{reason}</small>}
        </span>
        <strong>{quantity} {t(quantity === 1 ? "unit" : "units")}</strong>
        <ChevronDown size={15} aria-hidden="true" />
      </summary>
      <p>{source} → {destination}</p>
      <small>{date}</small>
    </details>
  );
}
