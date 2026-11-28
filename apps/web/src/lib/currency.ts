"use client";
import { useSyncExternalStore } from "react";
import { MAD_PER_EUR } from "./estimate";

/**
 * Display currency (Figma 1.3). Prices are set in EUR; MAD and USD are indicative conversions.
 * The choice lives in the visitor's browser, so pages stay static and render in EUR on the server.
 */
export const CURRENCIES = ["EUR", "MAD", "USD"] as const;
export type DisplayCurrency = (typeof CURRENCIES)[number];

/** Indicative rates per 1 EUR. Update by hand; nothing is charged in these currencies. */
export const PER_EUR: Record<DisplayCurrency, number> = { EUR: 1, MAD: MAD_PER_EUR, USD: 1.08 };

const KEY = "dari:currency";
const EVENT = "dari:currency";

function read(): DisplayCurrency {
  try {
    const v = localStorage.getItem(KEY);
    return (CURRENCIES as readonly string[]).includes(v ?? "") ? (v as DisplayCurrency) : "EUR";
  } catch {
    return "EUR";
  }
}

function subscribe(update: () => void) {
  window.addEventListener(EVENT, update);
  window.addEventListener("storage", update); // other tabs
  return () => {
    window.removeEventListener(EVENT, update);
    window.removeEventListener("storage", update);
  };
}

export function useCurrency(): DisplayCurrency {
  return useSyncExternalStore(subscribe, read, () => "EUR");
}

export function setCurrency(next: DisplayCurrency) {
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** "€685,000", or "≈ 7,400,000 MAD" / "≈ $739,800" (rounded, since they are estimates). */
export function formatMoney(eur: number, currency: DisplayCurrency) {
  if (currency === "EUR") return new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(eur);
  const value = eur * PER_EUR[currency];
  const rounded = Math.round(value / (currency === "MAD" ? 10_000 : 100)) * (currency === "MAD" ? 10_000 : 100);
  return currency === "MAD"
    ? `≈ ${rounded.toLocaleString("en-IE")} MAD`
    : `≈ ${new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(rounded)}`;
}
