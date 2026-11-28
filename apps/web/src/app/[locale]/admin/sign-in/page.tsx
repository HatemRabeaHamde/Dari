import { Halo } from "@/components/MarketingDesign";
import { SignInForm } from "./SignInForm";

export const metadata = { title: "Staff sign in · Dari" };

export default function StaffSignInPage() {
  return (
    <main className="marketing mx-auto my-16 max-w-md px-4">
      <section className="rounded-card-lg border border-sand-300 bg-white p-8 shadow-sm">
        <Halo className="mx-auto" />
        <h1 className="mt-3 text-center text-4xl">Team space</h1>
        <SignInForm />
      </section>
    </main>
  );
}
