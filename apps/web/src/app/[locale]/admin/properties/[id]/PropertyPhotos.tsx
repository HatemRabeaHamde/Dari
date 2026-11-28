"use client";

import Image from "next/image";
import { useActionState } from "react";
import { type Media } from "@/lib/api";
import { removePropertyPhoto, uploadPropertyPhoto } from "../../actions";

function RemovePhoto({ id, photoId }: { id: string; photoId: string }) {
  const [error, submit, pending] = useActionState(removePropertyPhoto.bind(null, id, photoId), "");
  return (
    <form action={submit} onSubmit={(event) => {
      if (!window.confirm("Remove this property photo?")) event.preventDefault();
    }}>
      <button disabled={pending} className="mt-2 text-sm text-red-700 underline disabled:opacity-60">{pending ? "Removing…" : "Remove photo"}</button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
  );
}

export function PropertyPhotos({ id, media }: { id: string; media: Media[] }) {
  const [error, submit, pending] = useActionState(uploadPropertyPhoto.bind(null, id), "");
  return (
    <section className="rounded-card-lg border border-sand-300 bg-white p-5">
      <h2 className="text-xl">Property photos</h2>
      <ul className="mt-3 space-y-4">
        {media.filter((entry) => entry.kind === "image").map((entry) => (
          <li key={entry.id}>
            <div className="relative aspect-[16/10] overflow-hidden rounded-card bg-ivory-100">
              <Image src={entry.url} alt="Property photo" fill sizes="260px" className="object-cover" />
            </div>
            <RemovePhoto id={id} photoId={entry.id} />
          </li>
        ))}
      </ul>
      <form action={submit} className="mt-3 space-y-3">
        <label className="block text-sm font-semibold">Add a photo
          <input type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/avif,image/heic" required className="mt-2 block w-full text-sm" />
        </label>
        <p className="text-xs text-stone-600">Up to 15 MB per photo.</p>
        <button disabled={pending} className="btn btn-primary disabled:opacity-60">{pending ? "Uploading…" : "Upload photo"}</button>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </form>
    </section>
  );
}
