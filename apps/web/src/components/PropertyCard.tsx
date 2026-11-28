import Image from "next/image";
import { ViewTransition } from "react";
import { Link } from "@/i18n/navigation";
import { eur, tr, type Property } from "@/lib/api";
import { Money } from "@/components/Money";

function badge(createdAt: string) {
  const days = Math.floor((Date.now() - new Date(createdAt).getTime()) / 86_400_000);
  if (days < 2) return "NEW";
  if (days < 7) return `${days} DAYS AGO`;
  return null;
}

/**
 * Prefetched in full, so the property page is ready when the card is clicked: the photo can then
 * grow from the card into the page instead of the page waiting behind a skeleton.
 */
export function PropertyCard({ p, locale }: { p: Property; locale: string }) {
  const photo = p.media[0]?.url;
  const tag = badge(p.createdAt);
  const facts = [p.beds && `${p.beds} bd`, p.baths && `${p.baths} ba`, p.areaM2 && `${p.areaM2} m²`].filter(Boolean).join(" · ") || (p.plotM2 ? `${p.plotM2} m²` : "");
  return (
    <Link href={`/properties/${p.ref}` as never} prefetch transitionTypes={["nav-forward"]} className="group block overflow-hidden rounded-[24px] border border-sand-300 bg-white transition duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(6,34,68,0.12)]">
      <div className="relative h-[280px] bg-gradient-to-br from-ivory-100 to-sand-300">
        {photo && (
          // Same name as the hero on the property page: the photo grows from the card into the page.
          <ViewTransition name={`photo-${p.ref}`} share="morph" default="none">
            <div className="absolute inset-0 overflow-hidden">
              <Image src={photo} alt={tr(p.title, locale)} fill loading="lazy" sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 374px" className="object-cover transition duration-500 ease-out group-hover:scale-[1.04]" />
            </div>
          </ViewTransition>
        )}
        {tag && <span className="absolute left-[18px] top-[18px] rounded-full border border-white/30 bg-navy-900/45 px-3 py-[7px] text-[13px] font-semibold tracking-[1.04px] text-white backdrop-blur-[8px]">{tag}</span>}
        <span className="absolute right-[18px] top-[18px] grid size-[42px] place-items-center rounded-full border border-white/30 bg-navy-900/45 backdrop-blur-[8px]">
          <Image src="/icons/heart.svg" alt="" width={22} height={22} />
        </span>
      </div>
      <div className="flex flex-col gap-2 px-6 pb-6 pt-[22px]">
        <p className="text-[28px] font-semibold text-navy-800"><Money eur={p.priceEur} /></p>
        <p className="text-[19px] font-medium text-navy-700">{tr(p.title, locale)}</p>
        <p className="text-base text-stone-600">{tr(p.city.name, locale)}</p>
        <div className="h-px bg-sand-300" />
        <p className="text-base text-stone-600">{facts}</p>
      </div>
    </Link>
  );
}
