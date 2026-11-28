"use client";
import { formatMoney, useCurrency } from "@/lib/currency";

/** A euro price shown in the visitor's chosen currency (EUR on the server and until the choice is read). */
export function Money({ eur }: { eur: number }) {
  const currency = useCurrency();
  return <bdi>{formatMoney(eur, currency)}</bdi>;
}

/**
 * The small line under a big price. In EUR it shows the indicative MAD amount; in another currency
 * it shows the real EUR price, since that is the one the home is sold for.
 */
export function PriceNote({ eur, indicative, setIn }: { eur: number; indicative: string; setIn: string }) {
  const currency = useCurrency();
  return currency === "EUR"
    ? <>{formatMoney(eur, "MAD")}, {indicative}</>
    : <>{setIn} <bdi className="font-semibold text-navy-800">{formatMoney(eur, "EUR")}</bdi></>;
}
