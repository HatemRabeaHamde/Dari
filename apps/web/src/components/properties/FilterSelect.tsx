"use client";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface FilterOption {
  value: string;
  label: string;
}

/**
 * One field of the search bar: a button showing the label and current value, and a panel
 * (desktop: under the field; phones: a sheet from the bottom). Closes on Esc, outside tap, or `close()`.
 * The panel's first element marked `data-autofocus` gets focus when it opens.
 */
export function FilterField({ label, display, active, wide, children }: {
  label: string;
  display: string;
  active: boolean;
  wide?: boolean;
  children: (api: { open: boolean; close: (refocus?: boolean) => void; panelId: string }) => ReactNode;
}) {
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const close = useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  return (
    <div ref={root} className="relative min-w-0 flex-1">
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className="flex w-full flex-col items-start gap-0.5 rounded-full px-5 py-2 text-start outline-none transition-colors hover:bg-ivory-50 focus-visible:ring-2 focus-visible:ring-gold-500/50 aria-expanded:bg-ivory-50"
      >
        <span className="text-[10px] font-semibold uppercase tracking-[1.4px] text-gold-700">{label}</span>
        <span className="flex w-full items-center justify-between gap-2">
          <span dir="auto" className={`truncate text-[15px] ${active ? "font-semibold text-navy-800" : "font-medium text-navy-800/70"}`}>{display}</span>
          <svg aria-hidden="true" width="11" height="7" viewBox="0 0 12 8" fill="none" className={`shrink-0 text-navy-800 transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
            <path d="m1 1.5 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>

      {/* Phones: dim the page behind the sheet; a tap on it closes. */}
      <div aria-hidden="true" onClick={() => close(false)} className={`fixed inset-0 z-40 bg-navy-900/30 transition-opacity md:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} />

      <div
        ref={panel}
        id={panelId}
        role="dialog"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            close();
          }
        }}
        className={`fixed inset-x-3 bottom-3 z-50 rounded-[24px] bg-white p-2 shadow-[0_24px_60px_rgba(6,34,68,0.22)] transition duration-200 ease-out md:absolute md:inset-x-auto md:bottom-auto md:top-[calc(100%+12px)] md:rounded-[20px] md:border md:border-sand-300/70 md:shadow-[0_18px_40px_rgba(6,34,68,0.14)] ${
          wide ? "md:end-0 md:w-[380px]" : "md:start-0 md:w-max md:min-w-[max(100%,240px)] md:max-w-[320px]"
        } ${open ? "visible translate-y-0 opacity-100" : "invisible translate-y-3 opacity-0 md:-translate-y-1"}`}
      >
        <p className="px-3 pb-2 pt-1.5 text-[11px] font-semibold uppercase tracking-[1.4px] text-gold-700 md:hidden">{label}</p>
        {children({ open, close, panelId })}
      </div>
    </div>
  );
}

/**
 * A list (or pills) of choices. The value travels in a hidden input, so the bar stays a plain GET form.
 * Keyboard: ↑ ↓ (and ← → for pills), Home/End, Enter/Space to pick, Esc to close.
 */
export function FilterSelect({ name, label, options, defaultValue = "", layout = "list" }: {
  name: string;
  label: string;
  options: FilterOption[];
  defaultValue?: string;
  layout?: "list" | "pills";
}) {
  const id = useId();
  const [value, setValue] = useState(defaultValue);
  const selected = Math.max(0, options.findIndex((o) => o.value === value));
  const [active, setActive] = useState(selected);

  return (
    <>
      {/* "Any" sends nothing, so URLs stay clean (?city=casablanca, not ?city=casablanca&type=&price=). */}
      <input type="hidden" name={name} value={value} disabled={!value} />
      <FilterField label={label} display={options[selected]!.label} active={Boolean(value)}>
        {({ open, close }) => {
          const choose = (i: number) => {
            setValue(options[i]!.value);
            close();
          };
          const onKey = (e: KeyboardEvent) => {
            const last = options.length - 1;
            const step = { ArrowDown: 1, ArrowUp: -1, ...(layout === "pills" && { ArrowRight: 1, ArrowLeft: -1 }) }[e.key];
            if (step) setActive((a) => Math.min(last, Math.max(0, a + step)));
            else if (e.key === "Home") setActive(0);
            else if (e.key === "End") setActive(last);
            else if (e.key === "Enter" || e.key === " ") choose(active);
            else if (e.key === "Tab") return close(false);
            else return;
            e.preventDefault();
          };
          return (
            <ul
              role="listbox"
              tabIndex={-1}
              data-autofocus
              aria-label={label}
              aria-activedescendant={open ? `${id}-${active}` : undefined}
              onKeyDown={onKey}
              onFocus={() => setActive(selected)}
              className={`max-h-[60vh] overflow-y-auto outline-none md:max-h-[340px] ${layout === "pills" ? "grid grid-cols-3 gap-1.5 p-1" : "flex flex-col gap-0.5"}`}
            >
              {options.map((o, i) => {
                const isSelected = i === selected;
                const isActive = i === active;
                return (
                  <li
                    key={o.value}
                    id={`${id}-${i}`}
                    role="option"
                    aria-selected={isSelected}
                    onPointerEnter={() => setActive(i)}
                    onClick={() => choose(i)}
                    className={
                      layout === "pills"
                        ? `flex h-11 cursor-pointer items-center justify-center rounded-full border text-[15px] transition-colors ${
                            isSelected ? "border-navy-800 bg-navy-800 font-semibold text-white" : `border-sand-300 text-navy-800 ${isActive ? "border-navy-800" : ""}`
                          }`
                        : `flex h-11 cursor-pointer items-center justify-between gap-8 rounded-[14px] px-3.5 text-[15px] text-navy-800 transition-colors ${
                            isActive ? "bg-ivory-50" : ""
                          } ${isSelected ? "font-semibold" : ""}`
                    }
                  >
                    <span dir="auto">{o.label}</span>
                    {layout === "list" && (
                      <svg aria-hidden="true" width="14" height="11" viewBox="0 0 14 11" fill="none" className={`shrink-0 text-gold-700 ${isSelected ? "" : "invisible"}`}>
                        <path d="m1.5 5.5 3.8 3.8L12.5 1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </li>
                );
              })}
            </ul>
          );
        }}
      </FilterField>
    </>
  );
}
