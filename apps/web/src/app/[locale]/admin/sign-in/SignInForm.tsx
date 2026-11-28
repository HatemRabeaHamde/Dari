"use client";

import { useActionState } from "react";
import { signIn } from "../actions";

export function SignInForm() {
  const [error, submit, pending] = useActionState(signIn, "");
  return (
    <form action={submit} className="mt-6 space-y-5">
      <label className="block font-semibold">Staff email
        <input name="email" type="email" autoComplete="username" required maxLength={200} className="field mt-2" />
      </label>
      <label className="block font-semibold">Password
        <input name="password" type="password" autoComplete="current-password" required maxLength={200} className="field mt-2" />
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="btn btn-primary w-full disabled:opacity-60" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
