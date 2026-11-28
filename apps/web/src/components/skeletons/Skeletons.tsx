/** Shown by loading.tsx the moment a link is clicked, so navigation never feels frozen. */
const block = "skeleton rounded-[20px]";

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-[24px] border border-sand-300 bg-white">
          <div className="skeleton h-[280px]" />
          <div className="space-y-3 p-6">
            <div className={`${block} h-7 w-1/2`} />
            <div className={`${block} h-5 w-3/4`} />
            <div className={`${block} h-4 w-1/3`} />
          </div>
        </div>
      ))}
    </div>
  );
}

function PropertyLoadingStatus({ label }: { label: string }) {
  return (
    <div role="status" className="mb-4">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="h-1 w-24 overflow-hidden rounded-full bg-sand-300">
        <div className="property-loading-track h-full w-full rounded-full bg-gold-500" />
      </div>
    </div>
  );
}

export function ListPageSkeleton({ label, property = false }: { label: string; property?: boolean }) {
  return (
    <main className={`mx-auto max-w-page pb-24 ${property ? "px-4 pt-6 sm:px-6" : "px-6 pt-28"}`} aria-busy={property ? undefined : true} aria-label={label}>
      {property && <PropertyLoadingStatus label={label} />}
      <div className={`${block} h-14 w-2/3 max-w-xl`} />
      <div className={`${block} mt-4 h-5 w-1/2 max-w-md`} />
      <div className={`${block} mt-10 h-24`} />
      <div className="mt-10"><CardGridSkeleton /></div>
    </main>
  );
}

export function DetailPageSkeleton({ label }: { label: string }) {
  return (
    <main className="mx-auto max-w-page px-4 pb-24 pt-6 sm:px-6" aria-label={label}>
      <PropertyLoadingStatus label={label} />
      <div className={`${block} h-4 w-56`} />
      <div className={`${block} mt-6 h-12 w-2/3`} />
      <div className="mt-6 grid h-[460px] gap-3 md:grid-cols-[2fr_1fr]">
        <div className={block} />
        <div className="hidden gap-3 md:grid md:grid-rows-2"><div className={block} /><div className={block} /></div>
      </div>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">{[1, 2, 3, 4].map((i) => <div key={i} className={`${block} h-5`} />)}</div>
        <div className={`${block} h-72`} />
      </div>
    </main>
  );
}
