import { getTranslations } from "next-intl/server";
import { Halo } from "@/components/MarketingDesign";
import { Link } from "@/i18n/navigation";
import { AuthDismiss } from "./AuthDialog";
import { EmailLoginForm } from "./EmailLoginForm";
import { getClientProfile } from "./profile";

export async function AuthContent({ inDialog = false }: { inDialog?: boolean }) {
  const [t, client] = await Promise.all([getTranslations("EmailLogin"), getClientProfile()]);
  return (
    <>
        <Halo className="mx-auto mb-4" />
        {client ? (
          <div className="text-center">
            <span aria-hidden="true" className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-gold-300 text-3xl">✓</span>
            <h1 id="auth-heading" className="font-display text-3xl">{client.name ? t("welcome", { name: client.name }) : t("signedIn")}</h1>
            <p className="mt-2 text-sm text-stone-600">{t("ready")}</p>
            <p className="mt-6 break-all rounded-xl border border-gold-300 bg-ivory-50 px-4 py-3 text-sm">{client.email}</p>
            <Link href="/account" className="mt-6 block rounded-full bg-navy-800 px-5 py-3 font-semibold text-white">{t("profile")}</Link>
            {inDialog ? (
              <AuthDismiss className="mt-4 inline-block text-sm font-semibold">{t("back")}</AuthDismiss>
            ) : (
              <Link href="/properties" className="mt-4 inline-block text-sm font-semibold">{t("back")}</Link>
            )}
          </div>
        ) : <EmailLoginForm />}
    </>
  );
}
