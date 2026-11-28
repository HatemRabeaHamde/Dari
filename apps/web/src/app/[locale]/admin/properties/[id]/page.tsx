import { notFound, redirect } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { api, type Property } from "@/lib/api";
import { staffRequest } from "../../session";
import { PropertyPhotos } from "./PropertyPhotos";
import { PropertyEditor, PropertyStatus } from "./PropertyEditor";

export const metadata = { title: "Manage property · Dari" };

export default async function EditPropertyPage({ params, searchParams }: PageProps<"/[locale]/admin/properties/[id]">) {
  const [{ id, locale }, query] = await Promise.all([params, searchParams]);
  const create = id === "new";
  const response = await staffRequest(create ? "/auth/me" : `/admin/properties/${encodeURIComponent(id)}`);
  if (!response || response.status === 403 || response.status === 401) redirect(`/${locale}/admin/sign-in`);
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Unable to load property");
  if (create && ((await response.json()) as { role: string }).role !== "staff") redirect(`/${locale}/admin/sign-in`);

  const [property, cities] = await Promise.all([create ? null : response.json() as Promise<Property>, api.cities()]);
  return (
    <main className="marketing mx-auto my-8 max-w-[1214px] px-4 sm:px-6">
      <Link href="/admin?view=properties" className="text-sm font-semibold text-gold-700 hover:underline">← Team space properties</Link>
      <h1 className="mt-3 text-4xl text-navy-800">{property ? `Edit ${property.ref}` : "Add a property"}</h1>
      {query.saved === "1" && <p role="status" className="mt-3 font-medium text-green-800">Property saved.</p>}
      {query.photo === "1" && <p role="status" className="mt-3 font-medium text-green-800">Photo added.</p>}
      {query.photo === "removed" && <p role="status" className="mt-3 font-medium text-green-800">Photo removed.</p>}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <PropertyEditor property={property} cities={cities ?? []} locale={locale} />
        {property && <aside className="space-y-5">
          <PropertyStatus property={property} />
          <PropertyPhotos id={property.id} media={property.media} />
        </aside>}
      </div>
    </main>
  );
}
