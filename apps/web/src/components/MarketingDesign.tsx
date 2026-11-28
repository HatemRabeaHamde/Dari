import Image from "next/image";
import { Link } from "@/i18n/navigation";
import type { ReactNode } from "react";

export function waLink(message?: string) {
  const phone = (process.env.NEXT_PUBLIC_WHATSAPP ?? "31202390930").replace(/\D/g, "");
  return `https://wa.me/${phone}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function Breadcrumbs({ items, dark }: { items: { label: string; href?: string }[]; dark?: boolean }) {
  return <nav aria-label="Breadcrumb" className={`text-sm ${dark ? "text-white/80" : "text-stone-600"}`}>
    <ol className="flex flex-wrap items-center gap-2">
      {items.map(({ label, href }, i) => <li key={label} className="flex items-center gap-2">
        {i > 0 && <span aria-hidden="true">/</span>}
        {href ? <Link href={href} transitionTypes={["nav-back"]} className="hover:underline">{label}</Link> : <span aria-current="page">{label}</span>}
      </li>)}
    </ol>
  </nav>;
}

export function Halo({ className }: { className?: string }) {
  return <Image src="/icons/mark-halo.svg" alt="" width={112} height={43} className={className} />;
}

/** The WhatsApp mark, drawn in the current text color (white on round buttons, ink on green text buttons). */
export function WhatsAppGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className="shrink-0">
      <path d="M12 1.5A10.5 10.5 0 0 0 2.97 17.37L1.5 22.5l5.25-1.37A10.5 10.5 0 1 0 12 1.5zm0 19.1a8.6 8.6 0 0 1-4.37-1.2l-.31-.19-3.15.84.84-3.05-.21-.32A8.6 8.6 0 1 1 12 20.6zm4.72-6.43c-.26-.13-1.53-.75-1.77-.84-.24-.09-.41-.13-.58.13-.17.26-.67.84-.82 1.01-.15.17-.3.19-.56.06a7.06 7.06 0 0 1-3.5-3.06c-.26-.46.27-.43.77-1.43.08-.17.04-.32-.02-.45l-.8-1.92c-.21-.5-.43-.43-.58-.44h-.5a.96.96 0 0 0-.7.33 2.93 2.93 0 0 0-.91 2.18 5.08 5.08 0 0 0 1.07 2.7 11.6 11.6 0 0 0 4.44 3.92c1.66.72 2.31.78 3.14.66.5-.08 1.53-.63 1.75-1.23.22-.6.22-1.12.15-1.23-.06-.11-.23-.17-.49-.3z" />
    </svg>
  );
}

export function SectionHeading({ dark, eyebrow, title, sub }: {
  dark?: boolean; eyebrow: string; title: ReactNode; sub?: string;
}) {
  return <div className="text-center">
    <Halo className="mx-auto" />
    <p className={`mt-3 ${dark ? "eyebrow-dark" : "eyebrow"}`}>{eyebrow}</p>
    <h2 className={`mt-2 text-[clamp(32px,4vw,58px)] leading-tight ${dark ? "text-white" : "text-navy-800"}`}>{title}</h2>
    {sub && <p className={`mx-auto mt-4 max-w-2xl ${dark ? "text-white/80" : "text-stone-600"}`}>{sub}</p>}
  </div>;
}
