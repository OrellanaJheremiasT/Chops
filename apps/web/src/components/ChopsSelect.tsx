// The custom select coordinates trigger focus and option navigation. Preserve keyboard access when changing the popup.
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";

import "./ChopsSelect.css";

/** Asocia el valor seleccionable con su etiqueta. */
type SelectOption = {
  value: string;
  label: string;
};

/** Define las opciones y controles que recibe el selector. */
type ChopsSelectProps = {
  id?: string;
  ariaLabel: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  compact?: boolean;
  disabled?: boolean;
};

/** Gestiona la selección, el foco y la apertura de la lista. */
export default function ChopsSelect({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  compact = false,
  disabled = false,
}: ChopsSelectProps) {
  const [expanded, setExpanded] = useState(false);
  const open = expanded && !disabled;
  const [openAbove, setOpenAbove] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const generatedId = useId();
  const listId = `chops-options-${generatedId}`;

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = options[selectedIndex];

  // Close the menu when the user clicks outside of this component.
  useEffect(() => {
    if (!open) return;

    /** Cierra el menú cuando la interacción ocurre fuera del control. */
    function closeIfOutside(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setExpanded(false);
      }
    }

    document.addEventListener("pointerdown", closeIfOutside);
    return () =>
      document.removeEventListener("pointerdown", closeIfOutside);
  }, [open]);

  useEffect(() => {
    if (open) {
      optionRefs.current[focusIndex]?.focus();
    }
  }, [open, focusIndex]);

  /** Abre la lista para elegir una opción. */
  function showOptions() {
    if (options.length === 0) return;

    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom;
      const menuHeight = Math.min(
        options.length * (window.innerWidth <= 767 ? 44 : 38) + 12,
        window.innerWidth <= 767
          ? Math.min(270, window.innerHeight * 0.42)
          : 220,
      );
      setOpenAbove(spaceBelow < menuHeight && rect.top > spaceBelow);
    }

    setFocusIndex(Math.max(0, selectedIndex));
    setExpanded(true);
  }

  /** Aplica la opción elegida y cierra la lista. */
  function choose(nextValue: string) {
    onChange(nextValue);
    setExpanded(false);
    buttonRef.current?.focus();
  }

  /** Interpreta la navegación por teclado desde el botón del selector. */
  function handleTriggerKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      if (!open) showOptions();
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setExpanded(false);
    }
  }

  /** Gestiona la navegación y confirmación dentro de la lista. */
  function handleOptionKey(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (event.key === "Escape") {
      event.preventDefault();
      setExpanded(false);
      buttonRef.current?.focus();
    } else if (event.key === "Tab") {
      setExpanded(false);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const increment = event.key === "ArrowDown" ? 1 : -1;
      setFocusIndex((index + increment + options.length) % options.length);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setFocusIndex(event.key === "Home" ? 0 : options.length - 1);
    }
  }

  return (
    <div
      className={`chops-select${compact ? " chops-select--compact" : ""}`}
      ref={rootRef}
    >
      <button
        id={id}
        ref={buttonRef}
        type="button"
        disabled={disabled}
        className={`chops-select__trigger${open ? " is-open" : ""}`}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? setExpanded(false) : showOptions())}
        onKeyDown={handleTriggerKey}
      >
        <span className="chops-select__value">{selected?.label ?? "—"}</span>
        <ChevronDown
          size={15}
          className="chops-select__chevron"
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={listId}
          className={`chops-select__menu${
            openAbove ? " chops-select__menu--above" : ""
          }`}
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((option, index) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              className={`chops-select__option${
                option.value === value ? " is-selected" : ""
              }`}
              ref={(node) => {
                optionRefs.current[index] = node;
              }}
              tabIndex={index === focusIndex ? 0 : -1}
              onFocus={() => setFocusIndex(index)}
              onKeyDown={(event) => handleOptionKey(event, index)}
              onClick={() => choose(option.value)}
            >
              <span>{option.label}</span>
              {option.value === value && <Check size={15} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
