import Image from "next/image";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReservationDto, ViewingDto } from "@dari/shared";
import { Link } from "@/i18n/navigation";
import { eur, tr } from "@/lib/api";
import { visitorFetch } from "@/lib/server-api";
import { getClientProfile } from "../login/profile";
import { signOutClient } from "../login/actions";
import { CancelReservation } from "@/components/offplan/CancelReservation";

const STATUS_STYLE: Record<ViewingDto["status"], string> = {
  requested: "bg-gold-300/40 text-navy-800",
  confirmed: "bg-whatsapp/15 text-[#13753a]",
  done: "bg-ivory-100 text-stone-600",
  cancelled: "bg-ivory-100 text-stone-600 line-through",
};

export default async function AccountPage() {
  const [client, t, b, r, locale] = await Promise.all([getClientProfile(), getTranslations("EmailLogin"), getTranslations("Booking"), getTranslations("Reserve"), getLocale()]);
  if (!client) redirect(`/${locale}/login`);

  const token = (await cookies()).get("dari_client")?.value;
  const auth = { headers: { authorization: `Bearer ${token}` } };
  const [res, resRes] = await Promise.all([visitorFetch("/me/viewings", auth).catch(() => null), visitorFetch("/me/reservations", auth).catch(() => null)]);
  const viewings = res?.ok ? ((await res.json()) as ViewingDto[]) : null;
  const reservations = resRes?.ok ? ((await resRes.json()) as ReservationDto[]) : null;
  const day = new Intl.DateTimeFormat(locale === "ary" ? "ar-MA" : locale, { dateStyle: "medium" });
  const when = new Intl.DateTimeFormat(locale === "ary" ? "ar-MA" : locale, { dateStyle: "medium", timeStyle: "short" });

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-10 sm:px-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-sand-300 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className="grid size-14 place-items-center rounded-full bg-gold-300 text-xl font-semibold uppercase text-navy-800">{(client.name ?? client.email ?? "?").charAt(0)}</span>
          <div>
            <h1 className="font-display text-[28px] leading-tight text-navy-800">{client.name ?? t("profile")}</h1>
            <p className="break-all text-sm text-stone-600">{client.email}</p>
          </div>
        </div>
        <form action={signOutClient}><button className="text-sm font-semibold text-gold-700 hover:underline">{t("signOut")}</button></form>
      </section>

      {reservations && reservations.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-[28px] text-navy-800">{r("myReservations")}</h2>
          <ul className="mt-5 space-y-3">
            {reservations.map((x) => {
              const canCancel = x.status !== "cancelled" && x.freeCancellationUntil && new Date(x.freeCancellationUntil) > new Date();
              return (
                <li key={x.id} className="rounded-[20px] border border-sand-300 bg-white p-3 pe-5">
                  <div className="flex items-center gap-4">
                    <Link href={`/off-plan/${x.project.slug}`} className="relative size-20 shrink-0 overflow-hidden rounded-[14px] bg-ivory-100">
                      {x.project.photo && <Image src={x.project.photo} alt="" fill sizes="80px" className="object-cover" />}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-navy-800">{x.project.name} · {x.unit.code}</p>
                      <p className="text-sm text-stone-600">{eur(x.priceEur)} · {r("depositDue", { amount: eur(x.depositEur) })} · {x.project.deliveryQuarter}</p>
                      {canCancel && <p className="mt-1 text-[13px] text-stone-600">{r("freeUntil", { date: day.format(new Date(x.freeCancellationUntil!)) })}</p>}
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${x.status === "deposit_paid" ? "bg-whatsapp/15 text-[#13753a]" : x.status === "cancelled" ? "bg-ivory-100 text-stone-600 line-through" : "bg-gold-300/40 text-navy-800"}`}>
                      {r(`status.${x.status}`)}
                    </span>
                  </div>
                  {canCancel && <div className="mt-3 border-t border-ivory-100 pt-3 ps-24"><CancelReservation id={x.id} /></div>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-display text-[28px] text-navy-800">{b("myViewings")}</h2>
        {viewings === null && <p className="mt-4 text-stone-600">{b("error.unavailable")}</p>}
        {viewings?.length === 0 && (
          <div className="mt-4 rounded-[20px] bg-ivory-100 p-6">
            <p className="text-stone-600">{b("noViewings")}</p>
            <Link href="/properties" className="mt-4 inline-block rounded-full bg-navy-800 px-5 py-3 text-sm font-semibold text-white">{t("browse")}</Link>
          </div>
        )}
        <ul className="mt-5 space-y-3">
          {viewings?.map((v) => (
            <li key={v.id}>
              <Link href={`/properties/${v.property.ref}`} className="flex items-center gap-4 rounded-[20px] border border-sand-300 bg-white p-3 pe-5 transition-colors hover:border-navy-800">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-[14px] bg-ivory-100">
                  {v.property.photo && <Image src={v.property.photo} alt="" fill sizes="80px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-navy-800">{tr(v.property.title, locale)}</p>
                  <p className="text-sm text-stone-600">{tr(v.property.city, locale)} · {eur(v.property.priceEur)}</p>
                  <p className="mt-1 text-[13px] text-stone-600">
                    {v.scheduledAt ? b("scheduledFor", { when: when.format(new Date(v.scheduledAt)) }) : b("waitingForTime", { advisor: v.advisor?.name ?? b("yourAdvisor") })}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[v.status]}`}>{b(`status.${v.status}`)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
