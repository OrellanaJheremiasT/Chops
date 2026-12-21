import type { ReactNode } from "react";
import { useLanguage } from "../i18n/languageHook";

type Props = {
  label: string;
  value: ReactNode;
  tone?: "warning" | "danger" | "success";
};

export default function Metric({ label, value, tone }: Props) {
  const { t } = useLanguage();
  return (
    <article className={tone ? `stat is-${tone}` : "stat"}>
      <div className="stat-label">{t(label)}</div>
      <div className="stat-value">{value}</div>
    </article>
  );
}
