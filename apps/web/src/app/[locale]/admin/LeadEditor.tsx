"use client";

import { useActionState } from "react";
import { LEAD_STATUSES } from "@dari/shared";
import { saveLead } from "./actions";

export function LeadEditor({ id, status, note }: { id: string; status: string; note?: string | null }) {
  const [error, submit, pending] = useActionState(saveLead.bind(null, id), "");
  const allowed = LEAD_STATUSES.filter((value) => status !== "done" || value !== "new");
  return (
    <details className="min-w-36">
      <summary className="cursor-pointer font-medium text-navy-800">Edit request</summary>
      <form action={submit} className="mt-2 space-y-3">
        <fieldset disabled={pending} className="space-y-3">
          <label className="block">Status
            <select name="status" defaultValue={status} className="mt-1 block w-full rounded-lg border border-sand-300 p-2">
              {allowed.map((value) => <option value={value} key={value}>{value.replaceAll("_", " ")}</option>)}
            </select>
          </label>
          <label className="block">Staff note
            <textarea name="staffNote" defaultValue={note ?? ""} maxLength={2000} className="mt-1 block w-full rounded-lg border border-sand-300 p-2" />
          </label>
          <button className="rounded-full bg-navy-800 px-4 py-2 text-xs font-semibold text-white">{pending ? "Saving…" : "Save"}</button>
          {error && <p role="alert" className="text-red-700">{error}</p>}
        </fieldset>
      </form>
    </details>
  );
}
