import { useLanguage } from "../i18n/languageHook";
import { sumUnits } from "../features/reports/operationTotals";
import Metric from "./Metric";

export default function LossSummary({ losses }: { losses: readonly { quantity: number }[] }) {
  const { t } = useLanguage();
  return (
    <>
      <h3>{t("Loss reports")}</h3>
      <Metric label="Reported loss units" value={sumUnits(losses)} />
      <Metric label="Loss reports" value={losses.length} />
    </>
  );
}
