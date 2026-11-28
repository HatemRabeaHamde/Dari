"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { submitLead, type LeadResult } from "@/lib/leads";

const topics = ["buying", "building", "selling", "other"] as const;
const field = "mt-2 w-full rounded-[14px] border border-sand-300 bg-ivory-50 px-4 py-3 text-base";
const label = "block text-xs font-semibold uppercase tracking-wider text-navy-800";

export function ContactForm() {
  const t = useTranslations("Contact");
  const forms = useTranslations("Forms");
  const [result, setResult] = useState<LeadResult>();
  const [sending, setSending] = useState(false);
  // Arriving from a listing ("Book a video viewing" / "Contact Dari"): start with that home filled in.
  const query = useSearchParams();
  const ref = query.get("ref")?.match(/^DR-\d{1,8}$/)?.[0];
  const viewing = query.get("topic") === "viewing";
  // From an off-plan project ("Reserve unit B-204"): project slug + unit code.
  const projectSlug = query.get("project")?.match(/^[a-z0-9-]{2,80}$/)?.[0];
  const unit = query.get("unit")?.match(/^[A-Za-z0-9-]{1,20}$/)?.[0];
  const projectName = projectSlug?.split("-").map((w) => w[0]!.toUpperCase() + w.slice(1)).join(" ");
  const preset = ref
    ? t(viewing ? "presetViewing" : "presetAbout", { ref })
    : projectName
      ? unit ? t("presetReserve", { unit, project: projectName }) : t("presetProject", { project: projectName })
      : "";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();

    setResult(undefined);
    setSending(true);
    setResult(await submitLead({
      kind: "contact",
      source: "contact",
      name: read("name"),
      phone: read("phone") || undefined,
      email: read("email") || undefined,
      message: read("message"),
      payload: { topic: read("topic"), ...(ref && { propertyRef: ref, viewing }), ...(projectSlug && { project: projectSlug, unit, reserve: query.get("topic") === "reserve" }) },
    }));
    setSending(false);
  }

  if (result?.ok) {
    return (
      <section className="rounded-[28px] bg-white p-6 shadow-sm sm:p-10" role="status">
        <h2 className="font-display text-[30px]">{t("sentTitle")}</h2>
        <p className="mt-3 text-stone-600">{t("sentBody")}</p>
      </section>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-[28px] bg-white p-6 shadow-sm sm:p-10">
      <h2 className="font-display text-[30px] text-navy-800">{t("formTitle")}</h2>
      <fieldset className="mt-6">
        <legend className={label}>{t("interest")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {topics.map((topic, index) => (
            <label key={topic} className="cursor-pointer">
              <input type="radio" name="topic" value={topic} defaultChecked={index === 0} className="peer sr-only" />
              <span className="flex h-10 items-center rounded-full border border-sand-300 px-4 text-sm peer-checked:bg-navy-800 peer-checked:text-white peer-focus-visible:outline-2">
                {t(`topics.${topic}`)}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <label className={label}>{t("name")}
          <input name="name" autoComplete="name" maxLength={120} required className={field + " normal-case tracking-normal font-normal"} />
        </label>
        <label className={label}>{t("phone")}
          <input name="phone" type="tel" autoComplete="tel" maxLength={24} dir="ltr" placeholder="+31 6 …" className={field + " normal-case tracking-normal font-normal"} />
        </label>
      </div>
      <label className={label + " mt-5"}>{t("emailField")}
        <input name="email" type="email" autoComplete="email" maxLength={200} dir="ltr" className={field + " normal-case tracking-normal font-normal"} />
      </label>
      <label className={label + " mt-5"}>{t("message")}
        <textarea name="message" rows={4} maxLength={2000} required defaultValue={preset} className={field + " normal-case tracking-normal font-normal"} />
      </label>
      {result && !result.ok && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {result.reason === "no_contact" ? t("missingContact") : result.reason === "invalid" ? t("invalid") : forms(`error.${result.reason}`)}
        </p>
      )}
      <button disabled={sending} className="mt-6 h-[54px] w-full rounded-full bg-navy-800 text-[15px] font-semibold text-white disabled:opacity-60">
        {sending ? forms("sending") : t("send")}
      </button>
      <p className="mt-3 text-center text-xs text-stone-600">{t("privacy")}</p>
    </form>
  );
}
