import { AuthContent } from "./AuthContent";

export default function CustomerLoginPage() {
  return (
    <main className="mx-auto my-12 max-w-[512px] px-4 sm:my-16">
      <section className="rounded-[26px] border border-sand-300 bg-white p-6 text-navy-800 shadow-lg sm:p-9">
        <AuthContent />
      </section>
    </main>
  );
}
