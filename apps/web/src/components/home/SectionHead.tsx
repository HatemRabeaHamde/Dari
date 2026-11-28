import Image from "next/image";

export function SectionHead({ eyebrow, title, sub, mark = true }: { eyebrow: string; title: string; sub?: string; mark?: boolean }) {
  return (
    <div className="text-center">
      {mark && <Image src="/icons/mark-halo.svg" alt="" width={112} height={43} className="mx-auto" />}
      <p className="mt-1 text-sm font-semibold uppercase tracking-[2.24px] text-gold-700">{eyebrow}</p>
      <h2 className="font-display mt-1 text-[clamp(36px,4.4vw,62px)] leading-[1.1] tracking-[-0.02em] text-navy-700">{title}</h2>
      {sub && <p className="mt-3 text-lg text-stone-600">{sub}</p>}
    </div>
  );
}
