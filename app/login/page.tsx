import Link from "next/link";
import { auth, signIn } from "@/auth";
import { logIn, signUp } from "@/app/lib/auth-actions";

const oauthConfigured = Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);
const messages: Record<string, string> = { credentials: "Email or password is incorrect.", invalid: "Enter your name and a valid email address.", password: "Passwords must match and be at least 12 characters.", account: "We could not create the account. The email may already be registered.", setup: "Authentication is not configured. Set AUTH_SECRET before using Heatrace." };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [session, params] = await Promise.all([process.env.AUTH_SECRET ? auth() : null, searchParams]);
  async function github() { "use server"; await signIn("github", { redirectTo: "/" }); }
  return <main className="min-h-screen px-5 py-12 sm:px-8"><div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
    <section className="border border-line bg-char p-7"><p className="eyebrow">Account</p><h1 className="mt-2 font-serif text-3xl italic text-bone">{session?.user ? "Signed in" : "Log in"}</h1>{session?.user ? <p className="mt-4 text-sm text-ash">Signed in as {session.user.email}.</p> : <form action={logIn} className="mt-5 space-y-3"><input required name="email" type="email" autoComplete="email" placeholder="Email" className="w-full border border-line bg-void px-3 py-2 text-sm text-bone"/><input required name="password" type="password" autoComplete="current-password" placeholder="Password" className="w-full border border-line bg-void px-3 py-2 text-sm text-bone"/><button className="w-full bg-ember px-4 py-2.5 text-sm font-medium text-void">Log in</button></form>}
      {oauthConfigured && !session?.user && <form action={github} className="mt-3"><button className="w-full border border-line px-4 py-2.5 text-sm text-ash">Continue with GitHub</button></form>}
      {params.error && <p role="alert" className="mt-4 text-sm text-crimson">{messages[params.error] ?? "Unable to sign in."}</p>}
    </section>
    {!session?.user && <section className="border border-line bg-char p-7"><p className="eyebrow">New to Heatrace</p><h2 className="mt-2 font-serif text-3xl italic text-bone">Create account</h2><form action={signUp} className="mt-5 space-y-3"><input required name="name" maxLength={80} autoComplete="name" placeholder="Name" className="w-full border border-line bg-void px-3 py-2 text-sm text-bone"/><input required name="email" type="email" autoComplete="email" placeholder="Email" className="w-full border border-line bg-void px-3 py-2 text-sm text-bone"/><input required name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" placeholder="Password (12 characters minimum)" className="w-full border border-line bg-void px-3 py-2 text-sm text-bone"/><input required name="confirmPassword" type="password" minLength={12} maxLength={128} autoComplete="new-password" placeholder="Confirm password" className="w-full border border-line bg-void px-3 py-2 text-sm text-bone"/><button className="w-full border border-spark bg-spark px-4 py-2.5 text-sm font-medium text-void">Create account</button></form></section>}
    <p className="text-xs text-ash-dim md:col-span-2">Your workspace data is private to its members. <Link href="/" className="text-ember">Return to dashboard</Link></p>
  </div></main>;
}
