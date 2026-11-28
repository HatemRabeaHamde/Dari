import Image from "next/image";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { eur, tr, type Project, type Property } from "@/lib/api";
import { LeadEditor } from "./LeadEditor";
import { signOut } from "./actions";
import { staffRequest } from "./session";

export const metadata = { title: "Team space · Dari" };

const views = {
  leads: { label: "Requests", columns: ["Type", "Contact", "Message", "Status", "Actions"] },
  properties: { label: "Properties", columns: ["Reference", "Property", "Price", "Status", "Actions"] },
  projects: { label: "Off-plan projects", columns: ["Project", "Delivery", "Progress", "Available"] },
  meetings: { label: "Meetings", columns: ["Start (UTC)", "Attendee", "Topic", "Status"] },
};

type View = keyof typeof views;
type Page<T> = { items: T[]; total: number; page: number; pageSize: number };
type Lead = { id: string; kind: string; name: string | null; email: string | null; phone: string | null; message: string | null; payload: Record<string, unknown> | null; status: string; staffNote?: string | null };
type Meeting = { id: string; startsAt: string; attendeeName: string; topic: string | null; status: string };
type Row = { id: string; values: (string | number)[]; lead?: Lead };

function leadDetails(lead: Lead) {
  const fields = Object.entries(lead.payload ?? {}).flatMap(([key, value]) => {
    if (Array.isArray(value)) return [`${key}: ${value.filter((item) => typeof item === "string").join(", ")}`];
    if (typeof value === "string" || typeof value === "number") return [`${key}: ${value}`];
    return [];
  });
  return [lead.message, ...fields].filter(Boolean).join("\n") || "—";
}

async function readRows(response: Response, view: View, locale: string): Promise<{ rows: Row[]; pages: number }> {
  switch (view) {
    case "leads": {
      const result = await response.json() as Page<Lead>;
      return { rows: result.items.map((lead) => ({ id: lead.id, lead, values: [lead.kind.replaceAll("_", " "), [lead.name, lead.phone, lead.email].filter(Boolean).join(" · "), leadDetails(lead), lead.status.replaceAll("_", " ")] })), pages: Math.ceil(result.total / result.pageSize) };
    }
    case "properties": {
      const result = await response.json() as Page<Property>;
      return { rows: result.items.map((property) => ({ id: property.id, values: [property.ref, tr(property.title, locale), eur(property.priceEur), property.status] })), pages: Math.ceil(result.total / result.pageSize) };
    }
    case "projects": {
      const projects = await response.json() as Project[];
      return { rows: projects.map((p) => ({ id: p.id, values: [p.name, p.deliveryQuarter, `${p.progressPct}%`, p.stats.unitsLeft] })), pages: 1 };
    }
    case "meetings": {
      const meetings = await response.json() as Meeting[];
      const formatter = new Intl.DateTimeFormat(locale === "ary" ? "ar-MA" : locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
      return { rows: meetings.map((m) => ({ id: m.id, values: [formatter.format(new Date(m.startsAt)), m.attendeeName, m.topic ?? "—", m.status] })), pages: 1 };
    }
  }
}

export default async function StaffPage({ params, searchParams }: PageProps<"/[locale]/admin">) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const view = (Object.keys(views) as View[]).find((key) => key === query.view) ?? "leads";
  const requestedPage = typeof query.page === "string" && /^\d{1,6}$/.test(query.page) ? Number(query.page) : 1;
  const page = Math.max(1, requestedPage);
  const suffix = view === "leads" || view === "properties" ? `?page=${page}` : "";
  const response = await staffRequest(`/admin/${view}${suffix}`);
  if (!response || response.status === 401 || response.status === 403) redirect(`/${locale}/admin/sign-in`);

  const { rows, pages } = response.ok ? await readRows(response, view, locale) : { rows: [], pages: 0 };
  const { label, columns } = views[view];
  return (
    <main className="mx-auto my-8 grid min-h-[560px] max-w-[1214px] gap-6 px-4 lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="rounded-card-lg bg-navy-800 p-5 text-white">
        <Link href="/" aria-label="Dari home"><Image src="/home/logo-light.png" alt="" width={82} height={52} /></Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-gold-300">Team space</p>
        <nav aria-label="Team space" className="mt-5 flex flex-wrap gap-2 lg:flex-col">
          {(Object.keys(views) as View[]).map((key) => (
            <Link key={key} href={{ pathname: "/admin", query: { view: key } }} aria-current={view === key ? "page" : undefined}
              className={`rounded-xl px-4 py-2 text-sm ${view === key ? "bg-white/15 font-semibold" : "text-white/80 hover:bg-white/10"}`}>
              {views[key].label}
            </Link>
          ))}
        </nav>
        <form action={signOut} className="mt-7 border-t border-white/25 pt-4">
          <button className="rounded-full border border-white/40 px-4 py-2 text-sm">Sign out</button>
        </form>
      </aside>
      <section className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl text-navy-800">{label}</h1>
          {view === "properties" && <Link href="/admin/properties/new" className="rounded-full bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white">Add property</Link>}
        </div>
        {!response.ok ? <p role="alert" className="mt-5 rounded-card bg-white p-5">Could not load the list. Try again shortly.</p> : (
          <div className="mt-5 overflow-x-auto rounded-card border border-sand-300 bg-white">
            <table className="w-full min-w-[560px] text-start text-sm">
              <thead className="bg-ivory-100"><tr>{columns.map((column) => <th key={column} scope="col" className="px-4 py-3 text-start">{column}</th>)}</tr></thead>
              <tbody>
                {rows.map((row) => <tr key={row.id} className="border-t border-sand-300">{row.values.map((value, index) => <td key={index} className="max-w-80 whitespace-pre-line break-words px-4 py-3">{value}</td>)}
                  {view === "properties" && <td className="px-4 py-3"><Link href={`/admin/properties/${row.id}`} className="font-semibold text-gold-700 hover:underline">Edit</Link></td>}
                  {row.lead && <td className="px-4 py-3 align-top"><LeadEditor id={row.id} status={row.lead.status} note={row.lead.staffNote} /></td>}
                </tr>)}
                {!rows.length && <tr><td colSpan={columns.length} className="p-6 text-center text-stone-600">No records to show.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && <nav aria-label="Pagination" className="mt-5 flex flex-wrap items-center gap-4">
          {page > 1 && <Link href={{ pathname: "/admin", query: { view, page: page - 1 } }}>Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={{ pathname: "/admin", query: { view, page: page + 1 } }}>Next</Link>}
        </nav>}
      </section>
    </main>
  );
}
