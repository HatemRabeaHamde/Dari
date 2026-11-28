import Image from "next/image";
import "./ArchTop.css";

/** Navy arch that rises from the top edge of a navy section into the cream section above it. */
export function ArchTop() {
  return (
    <div aria-hidden className="relative z-10 h-0">
      <Image src="/services/arch-navy.svg" alt="" width={320} height={79} className="absolute -bottom-[13px] left-1/2 -translate-x-1/2" />
    </div>
  );
}
