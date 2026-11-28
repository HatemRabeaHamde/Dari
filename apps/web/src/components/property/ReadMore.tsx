"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

/** Three lines first, the rest on demand; the button only appears when there is more to read. */
export function ReadMore({ text }: { text: string }) {
  const t = useTranslations("Property");
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const p = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (p.current) setOverflows(p.current.scrollHeight > p.current.clientHeight + 2);
  }, [text]);
  return (
    <>
      <p ref={p} className={`mt-4 max-w-[70ch] text-lg leading-[1.6] text-stone-600 ${open ? "" : "line-clamp-3"}`}>{text}</p>
      {(overflows || open) && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-4 text-sm font-semibold text-gold-700">
          {open ? t("readLess") : t("readMore")}
        </button>
      )}
    </>
  );
}
