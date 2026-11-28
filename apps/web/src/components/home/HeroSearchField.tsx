"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

type Option = { value: string; label: string };

export function HeroSearchField({ name, label, options, initialValue = "" }: {
  name: string;
  label: string;
  options: Option[];
  initialValue?: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(initialValue);
  const [active, setActive] = useState<number | null>(null);
  const selected = Math.max(0, options.findIndex((option) => option.value === value));
  const open = active !== null;

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setActive(null);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  useEffect(() => {
    if (active !== null) {
      document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    }
  }, [active, id]);

  function choose(index: number) {
    setValue(options[index].value);
    setActive(null);
    trigger.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        setActive(active === null ? selected : (active + (event.key === "ArrowDown" ? 1 : options.length - 1)) % options.length);
        break;
      case "Home":
      case "End":
        if (active === null) return;
        event.preventDefault();
        setActive(event.key === "Home" ? 0 : options.length - 1);
        break;
      case "Enter":
      case " ":
        if (active === null) return;
        event.preventDefault();
        choose(active);
        break;
      case "Escape":
        if (active === null) return;
        event.preventDefault();
        setActive(null);
        break;
    }
  }

  return (
    <div ref={root} className={`relative min-w-0 lg:flex-1 ${open ? "z-30" : ""}`} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setActive(null);
    }}>
      <input type="hidden" name={name} value={value} />
      <button ref={trigger} type="button" role="combobox" aria-labelledby={`${id}-label ${id}-value`}
        aria-expanded={open} aria-controls={open ? `${id}-options` : undefined}
        aria-activedescendant={active !== null ? `${id}-option-${active}` : undefined}
        onClick={() => setActive(open ? null : selected)} onKeyDown={onKeyDown}
        className={`flex min-h-14 w-full cursor-pointer items-center rounded-[22px] px-3.5 py-2 text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 lg:rounded-full lg:px-4 ${open ? "bg-white/15" : "hover:bg-white/10"}`}>
        <span className="min-w-0">
          <span id={`${id}-label`} className="block text-[11px] font-semibold uppercase tracking-[.1em] text-white/82 lg:text-[13px]">{label}</span>
          <span id={`${id}-value`} className="mt-1 flex items-center gap-2 text-[15px] font-medium leading-tight lg:text-base"><span className="truncate">{options[selected]?.label}</span>
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={`size-3.5 shrink-0 text-white/80 motion-safe:transition-transform ${open ? "rotate-180" : ""}`}>
              <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </span>
      </button>
      {open && (
        <ul id={`${id}-options`} role="listbox" aria-labelledby={`${id}-label`}
          className="absolute start-0 top-full mt-2 max-h-52 w-max min-w-full max-w-[min(15rem,42vw)] overflow-y-auto overscroll-contain rounded-[18px] border border-sand-300 bg-ivory-50 p-1.5 text-sm text-navy-800 shadow-xl">
          {options.map((option, index) => (
            <li key={option.value} id={`${id}-option-${index}`} role="option" aria-selected={index === selected}
              onPointerDown={(event) => event.preventDefault()} onClick={() => choose(index)}
              className={`flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 ${index === active ? "bg-navy-800 text-white" : index === selected ? "bg-ivory-200 font-semibold" : "hover:bg-ivory-100"}`}>
              <span>{option.label}</span>
              {index === selected && <span aria-hidden="true">✓</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
