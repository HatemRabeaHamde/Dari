import { Breadcrumbs, SectionHeading, WhatsAppGlyph, waLink } from "@/components/MarketingDesign";
import type { Metadata } from "next";
import Image from "next/image";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = { title: "About us · Vision & values" };

const VALUES = [
  ["Trustworthy", "We say what things cost. Fees shown before you commit."],
  ["Warm", "We talk like family who knows the way."],
  ["Quietly premium", "Calm, considered, well made. No pressure."],
  ["Rooted", "Moroccan at heart, at home in Europe."],
];

/** 5.2 About us · Vision & values */
export default function Page() {
  return (
      <main data-footer-tone="ivory" id="main" className="marketing">
        <section className="container-dari pb-24 pt-6">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About us" }]} />
          <div className="mt-8 grid items-center gap-12 lg:grid-cols-[440px_1fr] lg:gap-[103px]">
            <div className="relative rounded-t-[48%] rounded-b-[24px] h-[460px] overflow-hidden lg:h-[620px]">
              <Image src={"/photos/riad-door.jpg"} alt="A carved wooden door in a Moroccan medina" fill priority sizes="440px" className="object-cover" />
            </div>
            <div>
              <p className="eyebrow">About Dari</p>
              <h1 className="mt-4 text-[48px] leading-[1.05] text-navy-800 sm:text-[72px]">Dari means “my home”.</h1>
              <p className="mt-8 max-w-[600px] text-[18px] leading-relaxed text-stone-600 sm:text-[19px]">
                Dari was started by three friends, Moroccan by origin, who have lived their whole lives in Europe. They know both sides: the family in Morocco, and the worry of buying or building from far away.
              </p>
              <p className="mt-8 max-w-[600px] font-display text-[21px] italic leading-relaxed text-gold-700">
                “We operate in Morocco and in Europe. We connect you, take care of the communication and take the worry off your shoulders.”
              </p>
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-navy-800 py-20 text-white">
          <span className="zellige absolute inset-0" aria-hidden />
          <div className="container-dari relative">
            <SectionHeading dark eyebrow="One team, both sides" title="In Europe with you. In Morocco on the ground." />
            <div className="relative mx-auto mt-14 grid max-w-[1100px] gap-12 text-center md:grid-cols-3 md:items-start">
              <div>
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-gold-300"><span className="h-[18px] w-[18px] rounded-full bg-gold-500" /></span>
                <p className="eyebrow-dark mt-5">Europe</p>
                <h3 className="mt-2 text-[26px]">With you</h3>
                <p className="mx-auto mt-3 max-w-[340px] text-[15px] text-white/75">Your contact speaks your language and follows your file from start to finish.</p>
              </div>
              <div className="order-first flex flex-col items-center md:order-none">
                <span className="flex h-20 w-20 items-center justify-center rounded-full border border-gold-300 bg-navy-800 font-display text-[18px]">◆</span>
                <p className="mt-3 text-[12px] font-semibold tracking-[0.14em]">DARI</p>
                <span className="mt-4 hidden h-px w-full border-t border-dashed border-gold-300/60 md:block" />
              </div>
              <div>
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-gold-300"><span className="h-[18px] w-[18px] rounded-full bg-gold-500" /></span>
                <p className="eyebrow-dark mt-5">Morocco</p>
                <h3 className="mt-2 text-[26px]">On the ground</h3>
                <p className="mx-auto mt-3 max-w-[340px] text-[15px] text-white/75">A founder moving back to Morocco runs the team, with a network of partners.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-ivory-50 py-20 text-center">
          <div className="container-dari">
            <SectionHeading eyebrow="Our vision" title={<span className="mx-auto block max-w-[900px] text-[34px] sm:text-[44px]">Anyone, anywhere, can own and build a home in Morocco with confidence.</span>} sub="No hidden costs, no chasing people, no surprises. One trusted team between you and every step." />
          </div>
        </section>

        <section className="bg-ivory-50 pb-24">
          <div className="container-dari">
            <SectionHeading eyebrow="Our values" title="The friend in Morocco you call first." />
            <dl className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
              {VALUES.map(([t, s]) => <div key={t}><dt className="font-display text-[26px] text-navy-800">{t}</dt><dd className="mt-3 text-[15px] text-stone-600">{s}</dd></div>)}
            </dl>
          </div>
        </section>

        <section className="bg-ivory-200 py-24 text-center">
          <div className="container-dari">
            <h2 className="text-[40px] text-navy-800 sm:text-[52px]">Let’s find your home in Morocco.</h2>
            <p className="mt-4 text-[18px] text-stone-600">We reply in English, French, Dutch, German, Arabic or Darija.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-5">
              <Link href="/contact" className="btn btn-xl btn-primary w-[190px] text-[15px]">Contact us</Link>
              <a href={waLink()} className="btn btn-xl btn-wa w-[190px] text-[15px]"><WhatsAppGlyph size={17} /> WhatsApp us</a>
            </div>
          </div>
        </section>
      </main>
  );
}