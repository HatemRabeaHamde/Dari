"use client";
import { useLocale } from "next-intl";

/** Country codes offered first: where Dari's clients live, and Morocco. */
export const PHONE_CODES = ["+31", "+32", "+33", "+34", "+44", "+49", "+212", "+971", "+1"] as const;
const DEFAULT_CODE: Record<string, string> = { nl: "+31", fr: "+33", de: "+49", ar: "+212", ary: "+212", en: "+31" };

export const useDefaultPhoneCode = () => DEFAULT_CODE[useLocale()] ?? "+31";
/** "+31" + "06 1234 5678" → "+31612345678" (a leading 0 of the national number is dropped). */
export const joinPhone = (code: string, number: string) => `${code}${number.replace(/\D/g, "").replace(/^0+/, "")}`;

/** WhatsApp number: country code + national number, always left-to-right (Figma 1.6 / 2.3). */
export function PhoneField({ id, code, number, onCode, onNumber, codeLabel }: {
  id: string; code: string; number: string; onCode: (v: string) => void; onNumber: (v: string) => void; codeLabel: string;
}) {
  return (
    <div dir="ltr" className="mt-2 flex h-[52px] items-center rounded-[12px] border-[1.5px] border-navy-800 bg-ivory-50 focus-within:ring-2 focus-within:ring-gold-500/30">
      <select aria-label={codeLabel} value={code} onChange={(e) => onCode(e.target.value)}
        className="select-chevron h-full shrink-0 bg-transparent ps-4 pe-7 text-[15px] font-medium outline-none [background-position:right_8px_center]">
        {PHONE_CODES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <span aria-hidden="true" className="h-7 w-px bg-sand-300" />
      <input id={id} type="tel" inputMode="tel" autoComplete="tel-national" required value={number}
        onChange={(e) => onNumber(e.target.value.replace(/[^\d ]/g, ""))} placeholder="6 1234 5678"
        className="h-full min-w-0 flex-1 bg-transparent px-4 text-[15px] outline-none placeholder:text-stone-600/70" />
    </div>
  );
}
