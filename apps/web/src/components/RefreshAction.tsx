import { useContext } from "react";
import { createPortal } from "react-dom";
import { RefreshCw } from "lucide-react";
import { useLanguage } from "../i18n/languageHook";
import { RefreshSlot } from "./refreshSlot";

type Props = {
  refresh: () => void;
  disabled: boolean;
  retry?: boolean;
};

// Each route supplies its own refresh so drafts and the cart survive an update.
export default function RefreshAction({ refresh, disabled, retry }: Props) {
  const slot = useContext(RefreshSlot);
  const { t } = useLanguage();
  return (
    <>
      {slot && createPortal(
        <button type="button" disabled={disabled} onClick={refresh}>
          <RefreshCw size={16} aria-hidden="true" />
          {t("Refresh data")}
        </button>,
        slot,
      )}
      {retry && (
        <button type="button" className="btn btn-secondary" disabled={disabled} onClick={refresh}>
          {t("Refresh")}
        </button>
      )}
    </>
  );
}
