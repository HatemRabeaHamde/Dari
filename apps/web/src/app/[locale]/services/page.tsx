import { Breadcrumbs, SectionHeading, WhatsAppGlyph, waLink } from "@/components/MarketingDesign";
import { MarketingLeadForm } from "@/components/MarketingLeadForm";
import type { Metadata } from "next";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import ServicesPicker from "./ServicesPicker";

export const metadata: Metadata = { title: "Build with Dari · Services" };

const FAQ = [
  ["Do I need an account?", "No. A WhatsApp number is enough to ask for quotes."],
  ["Is asking for quotes free?", "Yes. Asking is free and without commitment. You decide after."],
  ["Can I follow my build from abroad?", "Yes. Your Dari contact visits the site and sends photo updates at every stage."],
  ["How do you choose partners?", "We work with partners we know, check their past work, and keep the ones clients are happy with."],
  ["Is an architect mandatory?", "For a new build, yes: the permit needs plans signed by an architect."],
  ["How fast do you reply?", "Your Dari contact replies on WhatsApp within 2 hours."],
];

/** 3.1 Services · 3.2 picking · 3.3 quote form (?quote=1) · 3.4 request sent */
export default async function Page({ searchParams }: { searchParams: Promise<{ pick?: string; quote?: string }> }) {
  const sp = await searchParams;
  return (
      <main data-footer-tone="white" id="main" className="marketing">
        {/* Hero */}
        <section className="relative isolate min-h-[798px] overflow-hidden text-white">
          <Image src={"/photos/plans.jpg"} alt="" fill priority sizes="100vw" className="-z-10 object-cover" />
          <span className="absolute inset-0 -z-10 bg-gradient-to-b from-navy-900/75 via-navy-900/60 to-navy-900/85" />
          <div className="container-dari pt-[112px]">
            <Breadcrumbs dark items={[{ label: "Home", href: "/" }, { label: "Services" }]} />
            <div className="mt-24 text-center">
              <p className="eyebrow-dark">Build with Dari</p>
              <h1 className="mx-auto mt-4 max-w-[900px] text-[40px] leading-[1.08] sm:text-[56px]">Build your home in Morocco.<br />Without managing ten people.</h1>
              <p className="mx-auto mt-6 max-w-[860px] text-[17px] text-navy-mute sm:text-[19px]">
                Tell us your project. Dari finds trusted architects, contractors and notaries, gets you 2–3 quotes and manages everything for you, on WhatsApp.
              </p>
              <div className="mt-9 flex flex-wrap justify-center gap-8">
                <a href="#categories" className="btn btn-xl btn-light w-[220px]">Find your service  ↓</a>
                <a href={waLink("Hello Dari, I'd like to build in Morocco")} className="btn btn-xl btn-wa w-[220px]"><WhatsAppGlyph size={18} /> Ask on WhatsApp</a>
              </div>
              <p className="mt-4 text-[13px] text-gold-300">Free to ask  ·  No commitment  ·  No account needed</p>
              <ul className="mt-14 flex flex-wrap justify-center gap-x-9 gap-y-3 text-[15px] font-medium">
                {["Partners we know", "2–3 quotes, explained", "One contact for everything", "Reply in 2 hours on WhatsApp"].map((t) => (
                  <li key={t}><span className="mr-2 font-semibold text-gold-300">✓</span>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <ServicesPicker initialPick={sp.pick} openQuote={sp.quote === "1"} />

        {/* How quotes work */}
        <section className="relative overflow-hidden bg-navy-800 py-20 text-white">
          <span className="zellige absolute inset-0" aria-hidden />
          <div className="container-dari relative">
            <SectionHeading dark eyebrow="How quotes work" title="We compare the quotes with you." sub="Then you choose. Dari follows the work until you get your keys." />
            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              <article className="rounded-card border border-navy-line bg-white/[0.06] px-7 py-7">
                <p className="font-display text-[40px] text-gold-500">01</p>
                <h3 className="mt-3 text-[24px]">We match you</h3>
                <p className="mt-2 text-[15px] text-navy-mute">2–3 partners we&apos;ve worked with, in your city and your language.</p>
                <p className="mt-10 text-[12px] font-medium text-gold-300">Architect · Marrakech · FR AR</p>
              </article>
              <article className="rounded-card border border-navy-line bg-white/[0.06] px-7 py-7">
                <p className="font-display text-[40px] text-gold-500">02</p>
                <h3 className="mt-3 text-[24px]">We explain every quote</h3>
                <p className="mt-2 text-[15px] text-navy-mute">Line by line, side by side. We show what&apos;s included and what&apos;s missing.</p>
                <ul className="mt-5 space-y-2 text-[12px] text-navy-mute">
                  {[["Partner A", 82, "✓", "bg-gold-300"], ["Partner B", 68, "!", "bg-[#cc734d]"], ["Partner C", 75, "✓", "bg-gold-300"]].map(([n, w, s, c]) => (
                    <li key={n as string} className="flex items-center gap-4"><span className="w-[60px]">{n}</span><span className="h-1.5 w-[200px] rounded-full bg-white/[0.12]"><span className={`block h-1.5 rounded-full ${c}`} style={{ width: `${w}%` }} /></span><span className={s === "!" ? "font-semibold text-[#f29973]" : "font-semibold text-gold-300"}>{s}</span></li>
                  ))}
                </ul>
              </article>
              <article className="rounded-card border border-navy-line bg-white/[0.06] px-7 py-7">
                <p className="font-display text-[40px] text-gold-500">03</p>
                <h3 className="mt-3 text-[24px]">We follow the build</h3>
                <p className="mt-2 text-[15px] text-navy-mute">Site visits, photo updates and one contact on WhatsApp until handover.</p>
                <p className="mt-10 text-[12px] font-medium text-gold-300">Structure · day 62  ✓</p>
              </article>
            </div>
            <div className="mt-10 text-center">
              <a href="#categories" className="btn btn-xl btn-light w-[300px]">Choose your services  ↑</a>
              <p className="mt-3 text-[13px] text-gold-300">Free  ·  No commitment  ·  Reply within 2 hours</p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="relative bg-ivory-50 py-20">
          <div className="container-dari">
            <SectionHeading eyebrow="Questions" title="Before you start." />
            <dl className="mt-10 grid gap-4 md:grid-cols-2">
              {FAQ.map(([q, a]) => (
                <div key={q} className="rounded-card-sm border border-sand-300 bg-white px-6 py-5">
                  <dt className="font-display text-[19px] text-navy-800">{q}</dt>
                  <dd className="mt-2 text-[14px] text-stone-600">{a}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 text-center"><a href={waLink()} className="btn btn-md btn-wa w-[200px]"><WhatsAppGlyph size={16} /> Ask us on WhatsApp</a></div>
          </div>
        </section>

        {/* Not sure what you need */}
        <section className="bg-white py-20">
          <div className="container-dari">
            <SectionHeading eyebrow="Get started" title="Not sure what you need?" sub="Tell us your project. Your Dari contact replies on WhatsApp within 2 hours." />
            <MarketingLeadForm kind="quote_request" source="services/general" successTitle="Request sent." successBody="Your Dari contact will message you on WhatsApp." className="mx-auto mt-10 max-w-[820px] rounded-card-lg border border-sand-300 bg-ivory-50 p-6 sm:p-8">
              <label htmlFor="ns-wa" className="label">Your WhatsApp</label>
              <input id="ns-wa" type="tel" name="phone" required maxLength={24} className="field field-white mt-2" placeholder="+212 6 … or +33 6 …" />
              <label htmlFor="ns-msg" className="label mt-6 block">Your message</label>
              <textarea id="ns-msg" name="message" required maxLength={2000} className="textarea mt-2 bg-white" placeholder="Tell us about your project in a few words…" />
              <button className="btn btn-xl btn-primary mt-7 w-full">Send request</button>
              <p className="mt-4 text-center text-[14px] text-stone-600">No account needed. Your Dari contact replies within 2 hours.</p>
            </MarketingLeadForm>
            <p className="mt-14 text-center text-[15px] font-semibold text-navy-800">Architect, contractor or craftsman?  <Link href="/partners/apply" className="hover:text-gold-700">Apply as a Dari partner  →</Link></p>
          </div>
        </section>
      </main>

  );
}