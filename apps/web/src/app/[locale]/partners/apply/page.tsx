import { Breadcrumbs, Halo } from "@/components/MarketingDesign";
import { MarketingLeadForm } from "@/components/MarketingLeadForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Become a partner" };

const WHY = [
  ["Clients with a real project", "Land checked, budget known, documents shared through Dari."],
  ["One contact, one brief", "Dari translates, follows up and keeps everyone on track."],
  ["Shown with your work", "Your projects on Dari, with photos and the cities you cover."],
];
const STEPS = [
  ["01", "Apply", "Tell us your trade, cities and languages, with a few photos of past work."],
  ["02", "Meet the Dari team", "A call and a site visit to see your work and how you price."],
  ["03", "Get matched", "We send you clients whose project fits what you do."],
];

/** 5.4 Become a partner · 5.7 Application sent (?sent=1) */
export default function Page() {
  return (
      <main id="main" className="marketing">
        <section className="relative overflow-hidden bg-navy-800 pb-[120px] pt-[112px] text-white">
          <span className="zellige absolute inset-0" aria-hidden />
          <div className="container-dari relative">
            <Breadcrumbs dark items={[{ label: "Home", href: "/" }, { label: "Become a partner" }]} />
            <div className="mt-6 text-center">
              <Halo className="mx-auto" />
              <p className="eyebrow-dark mt-2">For partners</p>
              <h1 className="mt-4 text-[42px] leading-[1.05] sm:text-[64px]">Build with Dari.<br />Clients who are ready.</h1>
              <p className="mx-auto mt-6 max-w-[700px] text-[17px] text-[#d9d9e0] sm:text-[18px]">Architects, engineers, contractors, notaries and craftsmen. We bring clients from Morocco and abroad, and handle the communication.</p>
              <a href="#apply" className="btn btn-xl btn-light mt-9 w-[280px]">Apply as a partner</a>
            </div>
          </div>
        </section>

        <section className="container-dari pt-16">
          <p className="eyebrow">Why partners join</p>
          <h2 className="mt-2 text-[34px] text-navy-800 sm:text-[40px]">Less chasing, more building.</h2>
          <ul className="mt-8 grid gap-6 lg:grid-cols-3">
            {WHY.map(([t, s]) => (
              <li key={t} className="rounded-card border border-sand-300 bg-white px-7 py-6">
                <Halo className="w-[90px]" />
                <h3 className="mt-4 text-[21px] text-navy-800">{t}</h3>
                <p className="mt-2 text-[15px] text-stone-600">{s}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="container-dari pt-16">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-2 text-[34px] text-navy-800 sm:text-[40px]">Three steps to join.</h2>
          <ol className="mt-8 grid gap-10 lg:grid-cols-3">
            {STEPS.map(([n, t, s]) => (
              <li key={n}><p className="font-display text-[40px] text-gold-500">{n}</p><h3 className="mt-3 text-[22px] text-navy-800">{t}</h3><p className="mt-2 max-w-[340px] text-[15px] text-stone-600">{s}</p></li>
            ))}
          </ol>
        </section>

        <section id="apply" className="container-dari scroll-mt-24 pb-24 pt-16">
          <MarketingLeadForm kind="partner_application" source="partners/apply" successTitle="Application sent." successBody="The Dari team will get in touch on WhatsApp." className="rounded-card-lg border border-sand-300 bg-white p-6 sm:p-10">
            <h2 className="text-[30px] text-navy-800">Apply as a partner</h2>
            <p className="mt-2 text-[15px] text-stone-600">We reply on WhatsApp within 3 working days.</p>
            <div className="mt-7 grid gap-x-11 gap-y-5 md:grid-cols-2">
              {[["p-name", "Full name", "Your name", true], ["p-company", "Company (optional)", "Company or studio", false]].map(([id, l, ph, req]) => (
                <div key={id as string}><label htmlFor={id as string} className="label !text-[12px]">{l as string}</label><input id={id as string} name={id === "p-name" ? "name" : "company"} maxLength={120} required={req as boolean} className="field mt-2" placeholder={ph as string} /></div>
              ))}
              <div><label htmlFor="p-spec" className="label !text-[12px]">Specialty</label>
                <select id="p-spec" name="specialty" className="field mt-2"><option>Architect</option><option>Engineer (BET)</option><option>General contractor</option><option>Notary</option><option>Surveyor</option><option>Zellige / tadelakt</option><option>Joinery & kitchens</option></select></div>
              <div><label htmlFor="p-cities" className="label !text-[12px]">Cities you cover</label><input id="p-cities" name="cities" className="field mt-2" placeholder="Marrakech, Agadir…" /></div>
              <div><label htmlFor="p-langs" className="label !text-[12px]">Languages you speak</label><input id="p-langs" name="languages" className="field mt-2" placeholder="Darija, Arabic, French…" /></div>
              <div><label htmlFor="p-wa" className="label !text-[12px]">WhatsApp</label><input id="p-wa" name="phone" type="tel" required className="field mt-2" placeholder="+212 6 …" /></div>
            </div>
            <label htmlFor="p-portfolio" className="label mt-5 block">Portfolio link (optional)</label>
            <input id="p-portfolio" name="portfolioUrl" type="url" className="field mt-2" />
            <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
              <button className="btn btn-lg btn-primary w-full sm:w-[260px]">Send my application</button>
              <p className="text-[13px] text-stone-600">Clients never get your number from Dari. All contact goes through your Dari partner manager.</p>
            </div>
          </MarketingLeadForm>
        </section>
      </main>
  );
}