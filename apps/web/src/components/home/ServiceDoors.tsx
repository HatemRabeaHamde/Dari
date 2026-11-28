"use client";
import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const DOORS = [
  { key: "buy", num: "01", photo: "/services/door-buy.jpg", href: "/properties" },
  { key: "sell", num: "02", photo: "/services/door-sell.jpg", href: "/sell" },
  { key: "build", num: "03", photo: "/services/door-build.jpg", href: "/services" },
] as const;

const CHEVRON_FRAME = "grid shrink-0 place-items-center rounded-full border border-gold-300/40 bg-navy-900/45 text-gold-300 backdrop-blur-sm group-hover:border-gold-300 group-hover:bg-navy-900/75 motion-safe:transition-colors";

const STEPS = ["architect", "contractor", "finishing", "notary"] as const;

function DoorChevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-[18px] motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5">
      <path d="m7 10 5 5 5-5" />
    </svg>
  );
}

export function ServiceDoors() {
  const t = useTranslations("Home.doors");
  const [open, setOpen] = useState(2);

  return (
    <section className="relative overflow-hidden bg-navy-800 pb-16 pt-24 text-white">
      <Image src="/services/zellige.svg" alt="" fill className="pointer-events-none object-cover opacity-60" />
      <Image src="/services/rosette.svg" alt="" width={840} height={840} className="pointer-events-none absolute -top-[260px] end-[-200px] hidden lg:block" />

      <div className="relative mx-auto max-w-page px-6 text-center">
        <Image src="/icons/mark-halo.svg" alt="" width={112} height={43} className="mx-auto" />
        <p className="mt-[8px] text-[13px] font-semibold uppercase tracking-[2.34px] text-gold-300">{t("eyebrow")}</p>
        <h2 className="font-display mt-1 text-[clamp(38px,4.9vw,68px)] leading-none tracking-[-0.025em]">{t("title1")}<br />{t("title2")}</h2>

        <div className="relative mx-auto mt-[58px] hidden h-[150px] w-[440px] md:block">
          <Image src="/services/graphic-arc.svg" alt="" width={420} height={60} className="absolute start-0 top-0" />
          <Image src="/services/dot-a.svg" alt="" width={12} height={12} className="absolute start-1 top-[90px]" />
          <Image src="/services/ring-a.svg" alt="" width={24} height={24} className="absolute -start-0.5 top-[84px]" />
          <Image src="/services/dot-b.svg" alt="" width={12} height={12} className="absolute start-[424px] top-[90px]" />
          <Image src="/services/ring-b.svg" alt="" width={24} height={24} className="absolute start-[418px] top-[84px]" />
          <p className="absolute inset-x-0 top-[72px] text-center text-[10px] font-semibold tracking-[1.6px] text-white/70">{t("both")}</p>
          <p className="absolute start-0 top-[114px] text-[10px] font-semibold tracking-[1.8px] text-gold-300">{t("worldwide")}</p>
          <p className="absolute start-0 top-[130px] font-display text-[17px] italic font-normal">{t("you")}</p>
          <p className="absolute end-0 top-[114px] text-[10px] font-semibold tracking-[1.8px] text-gold-300">{t("morocco")}</p>
          <p className="absolute end-0 top-[130px] font-display text-[17px] italic font-normal">{t("home")}</p>
        </div>

        <div className="mt-10 flex flex-col gap-5 md:flex-row md:justify-center" role="list">
          {DOORS.map((d, i) => {
            const isOpen = open === i;
            return (
              <div
                key={d.key}
                role="listitem"
                onClick={() => setOpen(i)}
                className={`group relative w-full shrink-0 cursor-pointer overflow-hidden rounded-3xl transition-[width] duration-500 ease-out md:rounded-none md:[mask-repeat:no-repeat] md:[mask-size:100%_100%] md:[-webkit-mask-repeat:no-repeat] md:[-webkit-mask-size:100%_100%] ${
                  isOpen
                    ? "min-h-[560px] md:h-[700px] md:w-[666px] md:[-webkit-mask-image:url(/services/mask-open.svg)] md:[mask-image:url(/services/mask-open.svg)]"
                    : "h-[120px] md:h-[700px] md:w-[230px] md:[-webkit-mask-image:url(/services/mask-closed.svg)] md:[mask-image:url(/services/mask-closed.svg)]"
                }`}
              >
                <Image src={d.photo} alt="" fill sizes="666px" className="object-cover" />
                <div className="absolute inset-0" style={{ backgroundImage: isOpen
                  ? "linear-gradient(180deg, rgba(5,23,46,.15) 0%, rgba(5,23,46,.2) 42%, rgba(5,23,46,.85) 72%, rgba(5,23,46,.97) 100%)"
                  : "linear-gradient(180deg, rgba(5,23,46,.35) 0%, rgba(5,23,46,.45) 50%, rgba(5,23,46,.92) 100%)" }} />
                <Image src={`/services/frame-${isOpen ? "open" : "closed"}.svg`} alt="" fill className="pointer-events-none hidden p-3 md:block" />

                {!isOpen ? (
                  <>
                    <div className="absolute inset-0 flex items-center gap-4 px-6 md:hidden">
                      <span className="font-display text-3xl font-normal text-gold-300">{d.num}</span>
                      <span className="font-display flex-1 text-start text-2xl">{t(`${d.key}.title`)}</span>
                      <span className={`${CHEVRON_FRAME} ms-auto size-10`}><DoorChevron /></span>
                    </div>
                    <p className="absolute inset-x-0 top-[120px] hidden md:block text-center font-display text-[54px] font-normal text-gold-300">{d.num}</p>
                    <p className="absolute bottom-[110px] left-1/2 hidden -translate-x-1/2 rotate-180 whitespace-nowrap font-display text-[38px] tracking-[-0.01em] [text-orientation:sideways] [writing-mode:vertical-rl] md:block">{t(`${d.key}.title`)}</p>
                    <div className="absolute inset-x-0 bottom-6 hidden flex-col items-center gap-2 md:flex">
                      <p className="text-center text-[11px] font-semibold tracking-[1.76px] text-gold-300">{t(`${d.key}.tag`)}</p>
                      <span className={`${CHEVRON_FRAME} size-11`}><DoorChevron /></span>
                    </div>
                  </>
                ) : (
                  <div className="absolute inset-x-0 bottom-0 px-6 pb-10 text-start md:px-14 md:pb-[66px]">
                    {d.key === "build" && (
                      <span className="absolute end-6 top-[-130px] hidden size-[110px] md:end-[40px] md:top-[240px] md:grid place-items-center rounded-full bg-gold-500 text-center text-navy-900">
                        <span><span className="font-display block text-[30px] leading-none">2–3</span><span className="mt-1 block text-[10px] font-semibold tracking-[1.6px]">{t("quotes")}</span></span>
                      </span>
                    )}
                    <p className="text-xs font-semibold tracking-[2.16px] text-gold-300">{d.num} · {t(`${d.key}.eyebrow`)}</p>
                    <h3 className="font-display mt-3 max-w-[554px] text-[clamp(34px,4vw,58px)] leading-none tracking-[-0.02em]">{t(`${d.key}.heading1`)}<br />{t(`${d.key}.heading2`)}</h3>
                    <p className="mt-6 max-w-[520px] text-base leading-normal text-white/80">{t(`${d.key}.body`)}</p>
                    {d.key === "build" && (
                      <div className="relative mt-8 max-w-[440px]">
                        <Image src="/services/steps-line.svg" alt="" width={420} height={2} className="absolute start-[9px] top-[8px]" />
                        <ol className="relative flex justify-between">
                          {STEPS.map((s, n) => (
                            <li key={s} className="flex w-1/4 flex-col items-center gap-2 md:w-[140px] text-[13px] font-medium text-white/90 md:first:-ms-[56px] md:last:-me-[56px]">
                              <Image src={`/services/step-${n === 0 ? "on" : "off"}.svg`} alt="" width={18} height={18} />
                              {t(`steps.${s}`)}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                    <div className="mt-8 flex items-center gap-6">
                      <Link href={d.href as never} className="grid h-[52px] place-items-center whitespace-nowrap rounded-[26px] bg-white px-6 md:px-8 text-[15px] font-semibold text-navy-800">{t(`${d.key}.cta`)}</Link>
                      {d.key === "build" && <Link href="/services" className="text-[15px] font-semibold text-gold-300">{t("how")} →</Link>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-12 font-display text-lg italic font-normal text-gold-300">{t("tap")}</p>
        <Link href="/services" className="mx-auto mt-6 flex h-[54px] w-[260px] items-center justify-center rounded-[27px] border border-white/50 text-[15px] font-semibold">{t("explore")} →</Link>
      </div>
      <Image src="/services/arch-edge.svg" alt="" width={320} height={79} className="absolute bottom-[-20px] left-1/2 -translate-x-1/2" />
    </section>
  );
}
