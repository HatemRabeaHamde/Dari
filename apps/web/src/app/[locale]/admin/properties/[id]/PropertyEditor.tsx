"use client";

import { startTransition, useActionState } from "react";
import { LOCALES, PROPERTY_TYPES } from "@dari/shared";
import { tr, type City, type Property } from "@/lib/api";
import { changePropertyStatus, saveProperty } from "../../actions";

const field = "field mt-2";
const numbers = [
  { key: "priceEur", label: "Price (EUR)", min: 1, max: 100_000_000, required: true },
  { key: "beds", label: "Bedrooms", min: 0, max: 50 },
  { key: "baths", label: "Bathrooms", min: 0, max: 50 },
  { key: "areaM2", label: "Interior area (m²)", min: 1, max: 1_000_000 },
  { key: "plotM2", label: "Plot area (m²)", min: 1, max: 10_000_000 },
] as const;

export function PropertyEditor({ property, cities, locale }: { property: Property | null; cities: City[]; locale: string }) {
  const [error, submit, pending] = useActionState(saveProperty.bind(null, property?.id ?? null), "");
  const languages = [...new Set([...LOCALES, ...Object.keys(property?.title ?? {}), ...Object.keys(property?.description ?? {})])];

  function content(language: string) {
    return (
      <div className="mt-3 space-y-4">
        <label className="block text-sm font-semibold">Title ({language.toUpperCase()})
          <input className={field} name={`title.${language}`} maxLength={4000} defaultValue={property?.title[language]} required={language === "en"} />
        </label>
        <label className="block text-sm font-semibold">Description ({language.toUpperCase()})
          <textarea className="textarea mt-2" name={`description.${language}`} maxLength={4000} defaultValue={property?.description[language]} required={language === "en"} />
        </label>
      </div>
    );
  }

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      startTransition(() => submit(data));
    }} className="rounded-card-lg border border-sand-300 bg-white p-5 sm:p-8">
      <fieldset disabled={pending} className="space-y-6">
        <legend className="font-display text-2xl">Property details</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm font-semibold">Property type
            <select name="type" className={field} defaultValue={property?.type} required>
              {PROPERTY_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">City
            <select name="citySlug" className={field} defaultValue={property?.city.slug ?? ""} required>
              <option value="" disabled>Select a city</option>
              {cities.map((city) => <option key={city.id} value={city.slug}>{tr(city.name, locale)}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">District
            <input name="district" className={field} maxLength={120} defaultValue={property?.district ?? ""} />
          </label>
        </div>
        {content("en")}
        <details className="rounded-card border border-sand-300 p-4">
          <summary className="cursor-pointer font-semibold">Translations</summary>
          {languages.filter((language) => language !== "en").map((language) => <div key={language}>{content(language)}</div>)}
        </details>
        <div className="grid gap-4 sm:grid-cols-3">
          {numbers.map(({ key, label, min, max }) => (
            <label key={key} className="text-sm font-semibold">{label}
              <input name={key} type="number" min={min} max={max} step={1} className={field} defaultValue={property?.[key] ?? ""} required={key === "priceEur"} />
            </label>
          ))}
        </div>
        <label className="block text-sm font-semibold">Features (one per line)
          <textarea name="features" defaultValue={property?.features.join("\n")} className="textarea mt-2" />
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button className="btn btn-primary disabled:opacity-60">{pending ? "Saving…" : property ? "Save property" : "Create draft"}</button>
      </fieldset>
    </form>
  );
}

export function PropertyStatus({ property }: { property: Property }) {
  const [error, submit, pending] = useActionState(changePropertyStatus.bind(null, property.id), "");
  const { status } = property;
  return (
    <form action={submit} className="rounded-card-lg border border-sand-300 bg-white p-5">
      <p className="font-semibold">Listing status</p>
      <p className="mt-1 capitalize text-stone-600">{status.replaceAll("_", " ")}</p>
      <fieldset disabled={pending} className="mt-4 flex flex-wrap gap-2">
        {status !== "online" && status !== "sold" && <button className="btn btn-primary" name="action" value="publish">Publish</button>}
        {status === "online" && <button className="btn border border-sand-300" name="action" value="pause">Pause</button>}
        {(status === "online" || status === "paused") && <button className="btn border border-sand-300" name="action" value="mark-sold"
          onClick={(event) => { if (!window.confirm("Mark this property as sold?")) event.preventDefault(); }}>Mark as sold</button>}
      </fieldset>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </form>
  );
}
