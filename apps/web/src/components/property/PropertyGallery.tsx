"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Media } from "@/lib/api";

const isEmbed = (url: string) => /^https:\/\/(www\.youtube-nocookie\.com|player\.vimeo\.com)\//.test(url);

/**
 * Figma 1.5 gallery: one large photo, four smaller ones, a "Video tour" button and "+N photos".
 * Any tile opens a full-screen viewer (photos and videos together) with arrows, swipe,
 * keyboard (← → Esc) and thumbnails. Built on <dialog>, so focus and Esc come for free.
 */
export function PropertyGallery({ media, title, viewName }: { media: Media[]; title: string; viewName: string }) {
  const t = useTranslations("Gallery");
  const locale = useLocale();
  const rtl = locale === "ar" || locale === "ary";
  const photos = media.filter((m) => m.kind !== "video");
  const videos = media.filter((m) => m.kind === "video");
  const items = [...photos, ...videos]; // viewer order: photos first, then videos
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);

  const open = (i: number) => {
    setIndex(i);
    dialog.current?.showModal();
    document.documentElement.style.overflow = "hidden";
  };
  const close = useCallback(() => {
    dialog.current?.close();
  }, []);
  const go = useCallback((step: number) => setIndex((i) => (i === null ? i : (i + step + items.length) % items.length)), [items.length]);

  // However the viewer closes (×, Esc, backdrop) the page scrolls again; also if the page unmounts while it's open.
  const onClosed = () => {
    setIndex(null);
    document.documentElement.style.overflow = "";
  };
  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go, rtl]);

  if (!photos.length) {
    return <div className="mt-6 h-[300px] rounded-[20px] bg-gradient-to-br from-ivory-100 to-sand-300 md:h-[520px]" />;
  }

  const [cover, ...rest] = photos;
  const thumbs = rest.slice(0, 4);
  const hidden = photos.length - 1 - thumbs.length;
  const current = index === null ? null : items[index];
  const chip = "flex h-10 items-center gap-2 rounded-full bg-white/95 px-4 text-sm font-medium text-navy-800 shadow-[0_3px_9px_rgba(8,26,43,0.14)] backdrop-blur transition hover:bg-white";

  return (
    <>
      {/* Every tile carries its own height, so the grid never depends on a parent height
          (a missing one collapsed it to a thin strip while the page was streaming in). */}
      <div className={`mt-6 grid gap-3 ${thumbs.length ? "md:grid-cols-[minmax(0,887fr)_minmax(0,186fr)_minmax(0,186fr)]" : ""}`}>
        <div className="relative h-[300px] overflow-hidden rounded-[20px] bg-ivory-100 sm:h-[420px] md:row-span-2 md:h-[520px]">
          <ViewTransition name={viewName} share="morph" default="none">
            <button type="button" onClick={() => open(0)} className="absolute inset-0 cursor-zoom-in" aria-label={t("open", { title })}>
              <Image src={cover!.url} alt={title} fill priority sizes="(max-width: 768px) 100vw, 887px" className="object-cover" />
            </button>
          </ViewTransition>
          <div className="pointer-events-none absolute inset-x-6 bottom-6 flex flex-wrap gap-2">
            {videos.length > 0 && (
              <button type="button" onClick={() => open(photos.length)} className={`pointer-events-auto ${chip}`}>
                <span aria-hidden="true" className="grid size-[18px] place-items-center rounded-[4px] bg-navy-800 text-[9px] text-white">▶</span>
                {t("videoTour")}
              </button>
            )}
            <button type="button" onClick={() => open(0)} className={`pointer-events-auto ${chip} md:hidden`}>
              {t("count", { n: photos.length })}
            </button>
          </div>
        </div>
        {thumbs.map((m, i) => (
          <button key={m.id} type="button" onClick={() => open(i + 1)} className="group relative hidden h-[254px] overflow-hidden rounded-[20px] bg-ivory-100 md:block" aria-label={t("openPhoto", { n: i + 2 })}>
            <Image src={m.url} alt="" fill sizes="186px" className="object-cover transition duration-500 ease-out group-hover:scale-[1.05]" />
            {i === thumbs.length - 1 && hidden > 0 && (
              <span className="absolute inset-0 grid place-items-center bg-navy-900/45 text-lg font-semibold text-white">{t("more", { n: hidden })}</span>
            )}
          </button>
        ))}
      </div>

      <dialog
        ref={dialog}
        aria-label={t("viewer", { title })}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-navy-900/95 p-0 text-white backdrop:bg-navy-900/80 open:flex open:flex-col"
        onClick={(e) => e.target === e.currentTarget && close()}
        onClose={onClosed}
      >
        <div className="flex items-center justify-between px-5 py-4">
          <p className="text-sm text-white/80" aria-live="polite">{index !== null && `${index + 1} / ${items.length}`}{current?.kind === "video" && ` · ${t("video")}`}</p>
          <button type="button" onClick={close} aria-label={t("close")} className="grid size-11 place-items-center rounded-full bg-white/10 text-2xl hover:bg-white/20">×</button>
        </div>

        <div
          className="relative min-h-0 flex-1"
          onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            const start = touchX.current;
            const end = e.changedTouches[0]?.clientX;
            if (start !== null && end !== undefined && Math.abs(end - start) > 50) go((end < start ? 1 : -1) * (rtl ? -1 : 1));
            touchX.current = null;
          }}
        >
          {current && current.kind !== "video" && (
            <Image key={current.id} src={current.url} alt={`${title} · ${(index ?? 0) + 1}`} fill sizes="100vw" className="object-contain" />
          )}
          {current?.kind === "video" &&
            (isEmbed(current.url) ? (
              <iframe
                key={current.id}
                src={`${current.url}?autoplay=1`}
                title={t("videoOf", { title })}
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 m-auto aspect-video max-h-full w-full max-w-[1200px]"
              />
            ) : (
              <video key={current.id} src={current.url} poster={current.posterUrl ?? photos[0]?.url} controls autoPlay playsInline className="absolute inset-0 m-auto max-h-full max-w-full" />
            ))}
          {items.length > 1 && (
            <>
              <button type="button" onClick={() => go(-1)} aria-label={t("previous")} className="absolute start-4 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-2xl backdrop-blur hover:bg-white/25 rtl:rotate-180">‹</button>
              <button type="button" onClick={() => go(1)} aria-label={t("next")} className="absolute end-4 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-2xl backdrop-blur hover:bg-white/25 rtl:rotate-180">›</button>
            </>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto px-5 py-4" role="tablist" aria-label={t("thumbnails")}>
          {items.map((m, i) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              onClick={() => setIndex(i)}
              className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-[10px] ring-2 transition ${i === index ? "ring-gold-500" : "opacity-60 ring-transparent hover:opacity-100"}`}
            >
              <Image src={m.kind === "video" ? (m.posterUrl ?? photos[0]!.url) : m.url} alt="" fill sizes="80px" className="object-cover" />
              {m.kind === "video" && <span className="absolute inset-0 grid place-items-center bg-navy-900/40 text-sm">▶</span>}
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
