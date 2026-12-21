import type { KeyboardEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { useLanguage } from "../i18n/languageHook";

type Props<T extends string> = {
  className: string;
  label: string;
  value: T;
  options: readonly { value: T; label: string; icon?: LucideIcon }[];
  onChange: (value: T) => void;
};

export default function ViewTabs<T extends string>({ className, label, value, options, onChange }: Props<T>) {
  const { t } = useLanguage();

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = options.length;
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = (index + count - 1) % count; break;
      case "ArrowRight": next = (index + 1) % count; break;
      case "Home": next = 0; break;
      case "End": next = count - 1; break;
      default: return;
    }
    event.preventDefault();
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
    onChange(options[next].value);
  }

  return (
    <div className={`view-tabs ${className}`} role="tablist" aria-label={t(label)}>
      {options.map(({ value: option, label, icon: Icon }, index) => (
        <button
          type="button"
          key={option}
          role="tab"
          aria-selected={value === option}
          tabIndex={value === option ? 0 : -1}
          className={value === option ? "active" : undefined}
          onKeyDown={event => move(event, index)}
          onClick={() => onChange(option)}
        >
          {Icon && <Icon size={16} aria-hidden="true" />}
          {t(label)}
        </button>
      ))}
    </div>
  );
}
