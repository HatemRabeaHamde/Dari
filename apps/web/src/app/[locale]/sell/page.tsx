import { Breadcrumbs, SectionHeading, WhatsAppGlyph, waLink } from "@/components/MarketingDesign";
import { MarketingLeadForm } from "@/components/MarketingLeadForm";
import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = { title: "Sell your property" };

const STEPS = [
  ["01", "Send us your property", "A few photos, the city and your price. Upload them here or send them on WhatsApp."],
  ["02", "We visit and check", "Our team in Morocco visits the home and checks the papers."],
  ["03", "Online and on social", "Professional photos, a clear listing on Dari and on our social media."],
  ["04", "We handle the buyers", "Visits, questions, negotiation and the notary. You decide from Europe."],
];
const GETS = [
  ["The administration", "Papers, checks and every document, in your language."],
  ["Photos and video", "Real photos and a video tour of your home."],
  ["Online listing", "A clear page on Dari, with price and fees shown."],
  ["Social media", "Shared with buyers who follow Dari in Europe."],
  ["Visits", "Buyers visit with our team. You follow by video."],
  ["Notary", "The sale is signed with a notary we trust."],
];

/** 5.1 Sell · 5.5 Property received (?sent=1) */
export default function Page() {
  return (
      <main data-footer-tone="ivory" id="main" className="marketing">
        <section className="relative isolate overflow-hidden pb-16 pt-[112px] text-white lg:min-h-[912px]">
          <Image src={"/photos/villa-palmeraie.jpg"} alt="" fill priority sizes="100vw" className="-z-10 object-cover" />
          <span className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-900/90 via-navy-900/60 to-navy-900/20" />
          <div className="container-dari">
            <Breadcrumbs dark items={[{ label: "Home", href: "/" }, { label: "Sell your property" }]} />
            <div className="mt-10 grid gap-10 lg:grid-cols-[560px_1fr] lg:gap-10">
              <div className="lg:pt-6">
                <p className="eyebrow-dark">Sell with Dari</p>
                <h1 className="mt-4 text-[44px] leading-[1.05] sm:text-[60px]">Give it to Dari. We take care of the rest.</h1>
                <p className="mt-6 text-[18px] text-white/90 sm:text-[19px]">We handle the papers, put your home online and share it on social media. You stay in Europe, we handle the buyers.</p>
                <ul className="mt-8 space-y-3 text-[16px] text-white/90">
                  {["Free to list. No commitment.", "We visit the home and check the papers.", "Our fee is shown before you sign anything."].map((t) => <li key={t}><span className="mr-3 font-semibold text-gold-300">✓</span>{t}</li>)}
                </ul>
              </div>
              <MarketingLeadForm kind="sell_request" source="sell" successTitle="Property received." successBody="Your Dari contact will message you on WhatsApp." className="rounded-card-lg border border-sand-300 bg-white p-6 text-navy-800 sm:p-7">
                <h2 className="text-[24px]">Send your property</h2>
                <p className="mt-1 text-sm text-stone-600">Send your property details here and share photos on WhatsApp.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div><label htmlFor="s-type" className="label">Type</label><input id="s-type" name="propertyType" maxLength={120} className="field mt-2 !h-[50px]" placeholder="Apartment, villa, riad, land…" /></div>
                  <div><label htmlFor="s-city" className="label">City</label><input id="s-city" name="city" maxLength={120} className="field mt-2 !h-[50px]" placeholder="Marrakech, Tangier…" /></div>
                  <div><label htmlFor="s-area" className="label">Area (m²)</label><input id="s-area" name="areaM2" maxLength={24} type="number" min="1" step="any" className="field mt-2 !h-[50px]" placeholder="e.g. 120 m²" /></div>
                  <div><label htmlFor="s-price" className="label">Your price idea (EUR)</label><input id="s-price" name="priceEur" maxLength={24} type="number" min="1" step="any" className="field mt-2 !h-[50px]" placeholder="€300,000" /></div>
                </div>
                <label htmlFor="s-wa" className="label mt-4 block">Your WhatsApp</label>
                <input id="s-wa" name="phone" maxLength={24} type="tel" required className="field mt-2 !h-[50px]" placeholder="+31 6 …" />
                <button className="btn btn-lg btn-primary mt-6 w-full text-[16px]">Send my property</button>
                <div className="my-3 flex items-center gap-4 text-[13px] text-stone-600"><span className="h-px flex-1 bg-sand-300" />or<span className="h-px flex-1 bg-sand-300" /></div>
                <a href={waLink("Hello Dari, I'd like to sell my property. Here are some photos:")} className="btn btn-lg btn-wa w-full text-[16px]"><WhatsAppGlyph size={18} /> Send photos on WhatsApp</a>
                <p className="mt-4 text-center text-[13px] text-stone-600">Your Dari contact replies within 2 hours.</p>
              </MarketingLeadForm>
            </div>
          </div>
        </section>

        <section id="how" className="bg-white py-20">
          <div className="container-dari">
            <SectionHeading eyebrow="How it works" title="Four steps. We do the work." sub="From your first message to the notary." />
            <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(([n, t, s]) => (
                <li key={n} className="rounded-[22px] border border-sand-300 bg-ivory-50 px-6 py-6">
                  <p className="font-display text-[40px] font-normal text-gold-500">{n}</p>
                  <h3 className="mt-6 text-[21px] text-navy-800">{t}</h3>
                  <p className="mt-3 text-[14px] text-stone-600">{s}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-ivory-200 py-24">
          <div className="container-dari">
            <p className="eyebrow">What you get</p>
            <h2 className="mt-2 text-[40px] text-navy-800 sm:text-[52px]">Everything is handled.</h2>
            <div className="mt-10 grid gap-12 lg:grid-cols-[520px_1fr] lg:gap-[100px]">
              <div className="relative h-[340px] overflow-hidden rounded-card-lg"><Image src={"/photos/riad-mouassine.jpg"} alt="" fill sizes="520px" className="object-cover" /></div>
              <dl className="grid gap-x-12 gap-y-9 sm:grid-cols-2">
                {GETS.map(([t, s]) => <div key={t}><dt className="font-display text-[19px] text-navy-800">{t}</dt><dd className="mt-2 text-[14px] text-stone-600">{s}</dd></div>)}
              </dl>
            </div>
          </div>
        </section>
      </main>
  );
}