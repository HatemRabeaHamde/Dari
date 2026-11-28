"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

const KEY = "dari:saved";
const read = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
};

/**
 * Save keeps the home on this device until accounts exist (then it moves to the visitor's profile).
 * Share uses the phone's share sheet, or copies the link on desktop.
 */
export function SaveShare({ refCode, title }: { refCode: string; title: string }) {
  const t = useTranslations("Property");
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => setSaved(read().includes(refCode)), [refCode]);

  function toggle() {
    const list = read();
    const next = list.includes(refCode) ? list.filter((r) => r !== refCode) : [...list, refCode];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode: the button still reflects the choice for this visit */
    }
    setSaved(next.includes(refCode));
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const btn = "flex h-10 items-center gap-2 rounded-full border border-sand-300 bg-white px-[18px] text-sm font-medium text-navy-800 transition hover:border-navy-800";
  return (
    <div className="flex gap-3">
      <button type="button" onClick={toggle} aria-pressed={saved} className={btn}>
        <span aria-hidden="true" className={saved ? "text-gold-500" : ""}>{saved ? "♥" : "♡"}</span> {saved ? t("saved") : t("save")}
      </button>
      <button type="button" onClick={share} className={btn}>
        <span aria-hidden="true">↗</span> {copied ? t("copied") : t("share")}
      </button>
    </div>
  );
}
