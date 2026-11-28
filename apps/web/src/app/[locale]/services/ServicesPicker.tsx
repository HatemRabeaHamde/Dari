"use client";

import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useEffect, useRef, useState } from "react";
import { Halo } from "@/components/MarketingDesign";
import { MarketingLeadForm } from "@/components/MarketingLeadForm";
import { ServiceIcon } from "./ServiceIcon";
import { allServices, categories } from "./catalog";

/** Services pre-selected when coming from the Home estimate (?pick=land,design,…). */
const PICK: Record<string, string[]> = { land: ["01", "02"], design: ["05", "08"], construction: ["09", "10"], finishing: ["13", "16"] };

export default function ServicesPicker({ initialPick = "", openQuote = false }: { initialPick?: string; openQuote?: boolean }) {
  const [sel, setSel] = useState<string[]>(() => Array.from(new Set(initialPick.split(",").flatMap((k) => PICK[k] ?? []))));
  const [open, setOpen] = useState(openQuote);
  const dialog = useRef<HTMLDialogElement>(null);
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowBar(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  const toggle = (n: string) => setSel((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));
  const chosen = allServices.filter((service) => sel.includes(service.n));
  const stages = new Set(chosen.map((c) => c.category)).size;

  return (
    <>
      {/* Category tiles */}
      <section id="categories" className="scroll-mt-24 bg-ivory-50 pb-12 pt-12">
        <div className="container-dari text-center">
          <p className="eyebrow">Our services</p>
          <h2 className="mt-2 text-[30px] text-navy-800 sm:text-[34px]">What do you need help with?</h2>
          <p className="mt-2 text-[16px] text-stone-600">Pick a category. You will see its services, then get 2–3 quotes.</p>
          <div className="no-scrollbar -mx-4 mt-8 flex snap-x gap-4 overflow-x-auto px-4 lg:mx-0 lg:grid lg:grid-cols-5 lg:px-0">
            {categories.map((c) => (
              <a key={c.id} href={`#${c.id}`} className="group relative h-[300px] w-[220px] shrink-0 snap-start overflow-hidden rounded-card text-start lg:w-auto">
                <Image src={c.image} alt="" fill sizes="220px" className="object-cover transition duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-navy-900/80 to-transparent" />
                <span className="absolute inset-x-3 bottom-3 rounded-[14px] border border-white/70 bg-navy-900/35 px-4 py-3 backdrop-blur">
                  <span className="block font-display text-[19px] text-white">{c.name}</span>
                  <span className="text-[13px] font-medium text-gold-300">{c.services.length} services   ↓</span>
                </span>
              </a>
            ))}
          </div>
          <p className="mt-5 text-[15px] font-medium text-gold-700">✦&nbsp; Pick one service or several, from any stage. They all go into one request.</p>

          <div className="mt-10 flex flex-col items-start gap-4 rounded-card border border-gold-500 bg-navy-800 px-7 py-5 text-start sm:flex-row sm:items-center">
            <Halo className="hidden w-[78px] sm:block" />
            <div className="flex-1">
              <p className="font-display text-[22px] text-white">Selling a property in Morocco?</p>
              <p className="text-[14px] text-white/80">Give it to Dari. We handle the papers, the photos, the visits and the notary.</p>
            </div>
            <Link href="/sell" className="btn h-11 bg-gold-300 px-6 text-[15px] text-navy-800 hover:bg-gold-500">Sell with Dari  →</Link>
          </div>
        </div>
      </section>

      {/* One section per category */}
      {categories.map((c, ci) => (
        <section key={c.id} id={c.id} className={`scroll-mt-20 py-20 ${ci % 2 === 0 ? "bg-white" : "bg-ivory-50"}`}>
          <div className="container-dari grid gap-10 lg:grid-cols-[440px_1fr] lg:gap-20">
            <div>
              <p className="eyebrow">{c.n}  ·  {c.duration}</p>
              <h2 className="mt-2 text-[38px] text-navy-800 sm:text-[42px]">{c.name}</h2>
              <p className="mt-4 text-[17px] leading-relaxed text-stone-600">{c.intro}</p>
              <div className="relative mt-8 h-[326px] overflow-hidden rounded-[22px] shadow-card">
                <Image src={c.image} alt="" fill sizes="440px" className="object-cover" />
                <span className="absolute inset-2 rounded-2xl border border-white/80" />
              </div>
            </div>
            <ul className="grid content-start gap-[18px] sm:grid-cols-2">
              {c.services.map((s) => {
                const on = sel.includes(s.n);
                return (
                  <li key={s.n}>
                    <button type="button" onClick={() => toggle(s.n)} aria-pressed={on}
                      className={`group relative flex min-h-[240px] w-full flex-col rounded-[22px] border p-[6px] text-start transition ${on ? "border-gold-500 bg-navy-800 shadow-card" : "border-sand-300 bg-white hover:shadow-card"}`}>
                      <span className="flex h-full w-full flex-col rounded-[17px] border border-gold-500/40 px-[18px] pb-4 pt-6">
                        <span className="flex items-start justify-between">
                          <span className={`rounded-t-full flex h-[56px] w-[48px] items-end justify-center pb-2.5 ${on ? "border border-gold-500/60 bg-white/5 text-gold-300" : "border border-gold-300 bg-ivory-200 text-gold-700"}`}><ServiceIcon name={s.icon} /></span>
                          <span className={`font-display text-[16px] ${on ? "text-gold-300" : "text-gold-700"}`}>{s.n}</span>
                        </span>
                        <span className={`mt-5 block font-display text-[20px] leading-tight ${on ? "text-white" : "text-navy-800"}`}>{s.name}</span>
                        <span className={`mt-1.5 block text-[14px] leading-snug ${on ? "text-white/80" : "text-stone-600"}`}>{s.desc}</span>
                        <span className="mt-auto flex items-center gap-3 pt-3" aria-hidden>
                          <span className="h-px flex-1 bg-gold-500/40" /><span className="text-[10px] text-gold-500">✦</span><span className="h-px flex-1 bg-gold-500/40" />
                        </span>
                        <span className="mt-2 flex items-center justify-between">
                          <span className={`text-[13px] font-medium ${on ? "text-gold-300" : "text-gold-700"}`}>{s.time}</span>
                          <span className={`flex items-center gap-2.5 text-[14px] font-semibold ${on ? "text-white" : "text-navy-800"}`}>
                            {on ? "Added" : "Add"}
                            <span className={`flex h-[38px] w-[38px] items-center justify-center rounded-full text-[18px] ${on ? "bg-gold-500 text-navy-800" : "border border-navy-800 bg-white"}`}>{on ? "✓" : "+"}</span>
                          </span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ))}

      {/* Sticky "Your request" tray (3.1 empty · 3.2 picking from several stages) */}
      <div className={`fixed inset-x-0 bottom-3 z-30 px-3 transition duration-300 sm:bottom-6 ${showBar ? "translate-y-0 opacity-100" : "invisible translate-y-6 opacity-0"}`}>
        <div className="mx-auto flex max-w-page items-center gap-4 rounded-[22px] border border-gold-500 bg-navy-800 px-4 py-3.5 text-white shadow-modal sm:px-6">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-[20px] ${sel.length ? "bg-gold-500 text-navy-800" : "border border-gold-300 text-gold-300"}`}>{sel.length}</span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-300">Your request</p>
            {sel.length === 0 ? (
              <p className="truncate text-[15px] font-medium">No services yet. Tap “Add” on any service below.</p>
            ) : (
              <ul className="no-scrollbar mt-1 flex gap-2 overflow-x-auto">
                {chosen.map((s) => (
                  <li key={s.n} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white/[0.12] px-2.5 py-0.5 text-[13px] font-medium">
                    {s.short}<button type="button" onClick={() => toggle(s.n)} aria-label={`Remove ${s.short}`} className="text-white/60 hover:text-white">×</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {sel.length > 0 && <p className="hidden text-[13px] text-[#bfc7d4] lg:block">From {stages} stage{stages > 1 ? "s" : ""} · add more anytime</p>}
          <button type="button" onClick={() => setOpen(true)} disabled={sel.length === 0}
            className={`btn h-[46px] shrink-0 px-6 text-[15px] ${sel.length ? "bg-white text-navy-800" : "bg-white/15 text-white/55"}`}>
            Get 2–3 quotes  →
          </button>
        </div>
      </div>

      <dialog ref={dialog} onClose={() => setOpen(false)} aria-labelledby="quote-title"
        className="fixed inset-0 m-auto max-h-[90dvh] w-[min(540px,92vw)] overflow-y-auto rounded-card-lg bg-white p-6 text-navy-800 backdrop:bg-black/55 sm:p-10">
        <div className="flex justify-end">
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="size-10 rounded-full text-xl hover:bg-ivory-100">×</button>
        </div>
        {open && (
          <MarketingLeadForm kind="quote_request" source="services" className=""
            successTitle="Request sent." successBody="Your Dari contact will message you on WhatsApp to discuss your project.">
            <Halo className="mx-auto" />
            <h2 id="quote-title" className="mt-3 text-center text-[30px]">Get 2–3 quotes</h2>
            <p className="label mt-7">Your services · {chosen.length}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {chosen.map((service) => (
                <li key={service.n}>
                  <input type="hidden" name="services" value={service.n} />
                  <button type="button" onClick={() => toggle(service.n)} aria-label={`Remove ${service.short}`}
                    className="rounded-full bg-navy-800 px-4 py-2 text-sm text-white">{service.short} ×</button>
                </li>
              ))}
            </ul>
            <a href="#categories" onClick={() => setOpen(false)} className="mt-3 inline-block text-sm font-semibold text-gold-700">Add a service</a>
            <label htmlFor="q-wa" className="label mt-6 block">Your WhatsApp</label>
            <input id="q-wa" name="phone" type="tel" autoComplete="tel" required maxLength={24} className="field mt-2" placeholder="+212 6 …" />
            <label htmlFor="q-msg" className="label mt-5 block">Your message</label>
            <textarea id="q-msg" name="message" maxLength={2000} required={!chosen.length} className="textarea mt-2" placeholder="City, plot size, timing…" />
            <button className="btn btn-xl btn-primary mt-4 w-full">Send request</button>
          </MarketingLeadForm>
        )}
      </dialog>
    </>
  );
}
