"use client";

import { useActionState, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { emailLogin } from "./actions";
import "./EmailLoginForm.css";

const inputClass = "mt-2 h-13 w-full rounded-xl border border-sand-300 bg-ivory-50 px-4 text-base font-normal normal-case tracking-normal text-navy-800 focus-visible:outline-2 focus-visible:outline-navy-800";

/**
 * Email-code sign-in (and sign-up). `heading` replaces the default title, e.g. "Log in to book a viewing";
 * `onSignedIn` runs once the code is accepted and the session cookie is set.
 */
export function EmailLoginForm({ heading, onSignedIn, children }: { heading?: { title: string; intro: string }; onSignedIn?: () => void; children?: React.ReactNode } = {}) {
  const t = useTranslations("EmailLogin");
  const [state, submit, pending] = useActionState(emailLogin, {});
  useEffect(() => {
    if (state.signedIn) onSignedIn?.();
  }, [state.signedIn, onSignedIn]);
  const [signup, setSignup] = useState(false);
  const hasCode = Boolean(state.challengeId);

  return (
    // A flex column with `order`: "Change email" shows above the code but comes after the main button in the DOM,
    // because pressing Enter submits with the form's first submit button.
    <form action={submit} className="flex flex-col gap-4" aria-busy={pending}>
      {hasCode ? (
        <div className="space-y-3 text-center">
          <h1 id="auth-heading" className="font-display text-[clamp(25px,5vw,32px)] leading-tight">{t("checkEmail")}</h1>
          <p className="text-sm leading-relaxed text-stone-600">{t("codeIntro", { email: state.email ?? "" })}</p>
        </div>
      ) : (
        <>
          {heading ? (
            <div className="space-y-2 text-center">
              <h2 id="auth-heading" className="font-display text-[clamp(24px,4.5vw,28px)] leading-tight">{heading.title}</h2>
              <p className="text-sm leading-relaxed text-stone-600">{heading.intro}</p>
              {children && <div className="pt-3 text-start">{children}</div>}
            </div>
          ) : (
          <div className="grid items-center text-center">
            {[false, true].map((create) => (
              <div key={String(create)} className="auth-mode-copy col-start-1 row-start-1 space-y-3"
                aria-hidden={signup !== create} data-active={signup === create}>
                <h1 id={signup === create ? "auth-heading" : undefined} className="font-display text-[clamp(25px,5vw,32px)] leading-tight">
                  {t(create ? "createTitle" : "title")}
                </h1>
                <p className="text-sm leading-relaxed text-stone-600">{t(create ? "createIntro" : "intro")}</p>
              </div>
            ))}
          </div>
          )}
          <div className="auth-mode-switch relative isolate grid grid-cols-2 rounded-full bg-ivory-100 p-1 text-sm" data-signup={signup}>
            <span aria-hidden="true" className="auth-mode-indicator absolute -z-10 rounded-full bg-white shadow-sm" />
            {[false, true].map((create) => (
              <button key={String(create)} type="button" aria-pressed={signup === create} disabled={pending} onClick={() => setSignup(create)}
                className={`min-h-9 rounded-full px-2 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-gold-700 ${signup === create ? "text-navy-800" : "text-stone-600 hover:text-navy-800"}`}>
                {t(create ? "create" : "verify")}
              </button>
            ))}
          </div>
          <div>
            <div className="auth-name-field" data-visible={signup} inert={!signup}>
              <div className="min-h-0 overflow-hidden">
                <label className="block pb-4 text-xs font-semibold uppercase tracking-widest text-gold-700">
                  {t("name")}<input name="name" autoComplete="name" minLength={2} maxLength={100} required={signup} disabled={!signup} className={inputClass} />
                </label>
              </div>
            </div>
            <label className="block text-xs font-semibold uppercase tracking-widest text-gold-700">
              {t("email")}<input name="email" type="email" autoComplete="email" required maxLength={200} className={inputClass} />
            </label>
          </div>
        </>
      )}
      {hasCode && <CodeInput key={state.challengeId} label={t("code")} />}
      {state.error && <p role="alert" className="order-3 text-sm text-red-700">{t(state.error)}</p>}
      <button type="submit" disabled={pending} name="action" value="continue" className="order-4 min-h-13 w-full rounded-full bg-navy-800 px-4 font-semibold text-white hover:bg-navy-700 disabled:opacity-60">
        {pending ? t("working") : hasCode ? t(signup ? "verifyCreate" : "verify") : t("send")}
      </button>
      {hasCode && (
        <div className="order-1 -mt-1 text-center">
          <button type="submit" name="action" value="change" formNoValidate disabled={pending} className="text-sm font-semibold">{t("change")}</button>
        </div>
      )}
      {hasCode && state.resendAt && <Resend key={state.resendAt} until={state.resendAt} pending={pending} />}
    </form>
  );
}

function CodeInput({ label }: { label: string }) {
  const [code, setCode] = useState("");
  return (
    <label className="group relative order-2 block" dir="ltr">
      <span className="sr-only">{label}</span>
      <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
        className="absolute inset-0 z-10 w-full cursor-text opacity-0" />
      <span aria-hidden="true" className="grid grid-cols-6 gap-2 sm:gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={`grid h-14 place-items-center rounded-xl border border-sand-300 bg-ivory-50 font-display text-2xl sm:h-16 ${i === Math.min(code.length, 5) ? "group-focus-within:border-navy-800 group-focus-within:ring-1 group-focus-within:ring-navy-800" : ""}`}>{code[i]}</span>
        ))}
      </span>
    </label>
  );
}

function Resend({ until, pending }: { until: number; pending: boolean }) {
  const t = useTranslations("EmailLogin");
  const [seconds, setSeconds] = useState(60);
  useEffect(() => {
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSeconds(left);
      if (!left) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  return (
    <div className="order-5 text-center text-sm">
      <button type="submit" name="action" value="resend" formNoValidate disabled={pending || seconds > 0} className="font-semibold disabled:text-stone-600">
        {seconds ? t("resendIn", { time: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` }) : t("resend")}
      </button>
    </div>
  );
}
