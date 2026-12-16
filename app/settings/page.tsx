import Link from "next/link";

export default function SettingsPage() {
  return (
    <main className="min-h-screen p-8">
      <div className="mx-auto max-w-3xl">
        <header>
          <p className="eyebrow">Account</p>
          <h1 className="mt-1 font-serif text-4xl italic text-bone">Settings</h1>
          <p className="mt-2 text-ash">Manage optional identity sign-in for the public demo.</p>
        </header>

        <section className="mt-8 border border-line bg-char p-6">
          <p className="eyebrow">GitHub OAuth</p>
          <h2 className="mt-2 font-serif text-2xl italic text-bone">Identity sign-in</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-ash">
            GitHub sign-in verifies your identity only. It does not connect repositories or change the simulated deployment and telemetry data.
          </p>
          <Link href="/login" className="mt-6 inline-flex border border-ember bg-ember px-4 py-2 text-sm font-medium text-void transition-colors hover:bg-ember/90">
            View sign-in status →
          </Link>
        </section>
      </div>
    </main>
  );
}
