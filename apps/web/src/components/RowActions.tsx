import { useId, useRef } from "react";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useLanguage } from "../i18n/languageHook";

type Props = {
  name: string;
  disabled: boolean;
  onEdit: (trigger: HTMLButtonElement) => void;
  onDelete: () => void;
};

export default function RowActions({ name, disabled, onEdit, onDelete }: Props) {
  const { t } = useLanguage();
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  function choose(action: (button: HTMLButtonElement) => void) {
    const button = trigger.current;
    if (!button || disabled) return;
    panel.current?.hidePopover();
    button.focus();
    action(button);
  }

  return (
    <>
      <button type="button" className="row-trigger" ref={trigger} popoverTarget={id}
        aria-label={`${t("Actions")} · ${name}`} disabled={disabled}>
        <Ellipsis size={18} aria-hidden="true" />
      </button>
      <div className="row-actions" ref={panel} id={id} popover="auto">
        <button type="button" disabled={disabled} onClick={() => choose(onEdit)}>
          <Pencil size={15} aria-hidden="true" />{t("Edit")}
        </button>
        <button type="button" disabled={disabled} onClick={() => choose(onDelete)}>
          <Trash2 size={15} aria-hidden="true" />{t("Delete")}
        </button>
      </div>
    </>
  );
}
