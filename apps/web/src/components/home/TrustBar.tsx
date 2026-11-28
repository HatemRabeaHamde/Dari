import Image from "next/image";
import { getTranslations } from "next-intl/server";

const WA = `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP ?? "31202390930"}`;

export async function TrustBar() {
  const t = await getTranslations("Home.trust");
  const items = [
    { badge: "badge-a", icon: "trust-globe", title: t("t1"), sub: t("t1b") },
    { badge: "badge-b", icon: "trust-quotes", title: t("t2"), sub: t("t2b") },
    { badge: "badge-b", icon: "trust-shield", title: t("t3"), sub: t("t3b") },
    { badge: "badge-b", icon: "trust-chat", title: t("t4"), sub: t("t4b"), href: WA },
  ];
  return (
    <section className="border-b border-sand-300 bg-white">
      <ul className="mx-auto grid max-w-[1214px] grid-cols-1 gap-5 px-6 py-6 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4 lg:gap-0 lg:py-7">
        {items.map((it, n) => {
          const Sub = it.href ? "a" : "p";
          return (
            <li key={it.title} className={`flex min-w-0 items-center gap-3 lg:px-4 xl:gap-4 xl:px-5 ${n > 0 ? "lg:border-s lg:border-sand-300" : "lg:ps-0 xl:ps-0"}`}>
              <div className="relative grid size-11 shrink-0 place-items-center xl:size-[52px]">
                <Image src={`/icons/${it.badge}.svg`} alt="" fill />
                <Image src={`/icons/${it.icon}.svg`} alt="" width={26} height={26} className="relative size-[22px] xl:size-[26px]" />
              </div>
              <div>
                <p className="font-display text-lg leading-tight text-navy-800 xl:text-xl">{it.title}</p>
                <Sub {...(it.href ? { href: it.href, target: "_blank", rel: "noreferrer" } : {})} className="mt-1 block text-sm leading-snug text-stone-600 xl:text-[15px]">{it.sub}</Sub>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
