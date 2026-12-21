import Link from "next/link";
import { auth, signIn } from "@/auth";
import { logIn, signUp } from "@/app/lib/auth-actions";

const oauthConfigured = Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);
const messages: Record<string, string> = { credentials: "Email or password is incorrect.", invalid: "Enter your name and a valid email address.", password: "Passwords must match and be at least 12 characters.", account: "We could not create the account. The email may already be registered.", setup: "Authentication is not configured. Set AUTH_SECRET before using Heatrace." };
const heatLevels = [0, 1, 0, 2, 3, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 3, 2, 1, 0, 0, 1, 2, 1, 3, 2, 0, 1, 1, 2, 3, 2, 1, 0, 1, 2, 2, 3, 1, 0, 0, 1, 2, 1, 0, 2, 3, 1, 0];
const heatColors = ["bg-line", "bg-burnt/50", "bg-ember/70", "bg-spark"];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [session, params] = await Promise.all([process.env.AUTH_SECRET ? auth() : null, searchParams]);
  async function github() { "use server"; await signIn("github", { redirectTo: "/" }); }

  return <main className="min-h-screen px-5 py-8 sm:px-8 sm:py-12">
    <div className="mx-auto max-w-5xl">
      <header className="border border-line bg-char p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <p className="eyebrow">Heatrace · Account</p>
            <h1 className="mt-2 font-serif text-4xl italic tracking-tight text-bone sm:text-5xl">Bring usage into focus.</h1>
            <p className="mt-3 text-sm leading-6 text-ash">Import AI usage records into a private workspace shared only with its members.</p>
            <p className="mt-3 border-l border-ember pl-3 text-xs leading-5 text-ash-dim">The Deployment demo is separate and uses simulated records. It does not show your workspace usage.</p>
          </div>
          <div className="w-fit border border-line bg-void p-4">
            <p className="eyebrow">Illustrative activity</p>
            <div className="mt-3 grid grid-cols-7 gap-1" role="img" aria-label="Illustrative weekly activity heatmap">
              {heatLevels.map((level, index) => (
                <span
                  key={index}
                  className={`h-3 w-3 sm:h-4 sm:w-4 rounded ${heatColors[level]} transition-colors hover:bg-spark hover:scale-110 cursor-default`}
                  title={`Day ${index + 1} activity level ${level}`}
                />
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <section className="border border-line bg-char p-6 sm:p-7">
          <p className="eyebrow">Returning member</p>
          <h2 className="mt-2 font-serif text-3xl italic text-bone">Log in</h2>
          {session?.user ? <p className="mt-4 text-sm text-ash">Signed in as {session.user.email}.</p> : <form action={logIn} className="mt-5 space-y-3">
            <label className="block text-xs text-ash">Email<input required name="email" type="email" autoComplete="email" className="mt-1 block w-full border border-line bg-void px-3 py-2.5 text-sm text-bone focus-visible:outline-2 focus-visible:outline-spark" /></label>
            <label className="block text-xs text-ash">Password<input required name="password" type="password" autoComplete="current-password" className="mt-1 block w-full border border-line bg-void px-3 py-2.5 text-sm text-bone focus-visible:outline-2 focus-visible:outline-spark" /></label>
            <button className="mt-1 w-full border border-ember bg-ember px-4 py-3 text-sm font-medium text-void transition-colors hover:bg-spark">Log in</button>
          </form>}
          {oauthConfigured && !session?.user && <form action={github} className="mt-3"><button className="w-full border border-line px-4 py-2.5 text-sm text-ash hover:border-spark hover:text-bone">Continue with GitHub</button></form>}
          {params.error && <p role="alert" className="mt-4 text-sm text-crimson">{messages[params.error] ?? "Unable to sign in."}</p>}
        </section>

        {!session?.user && <section className="border border-line bg-char p-6 sm:p-7">
          <p className="eyebrow">New member</p>
          <h2 className="mt-2 font-serif text-3xl italic text-bone">Create a workspace</h2>
          <p className="mt-2 text-xs leading-5 text-ash-dim">Your account starts with a new private workspace. Existing workspaces stay separate.</p>
          <form action={signUp} className="mt-4 space-y-3">
            <label className="block text-xs text-ash">Name<input required name="name" maxLength={80} autoComplete="name" className="mt-1 block w-full border border-line bg-void px-3 py-2.5 text-sm text-bone focus-visible:outline-2 focus-visible:outline-spark" /></label>
            <label className="block text-xs text-ash">Email<input required name="email" type="email" autoComplete="email" className="mt-1 block w-full border border-line bg-void px-3 py-2.5 text-sm text-bone focus-visible:outline-2 focus-visible:outline-spark" /></label>
            <label className="block text-xs text-ash">Password<input required name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" placeholder="12 characters minimum" className="mt-1 block w-full border border-line bg-void px-3 py-2.5 text-sm text-bone placeholder:text-ash-dim focus-visible:outline-2 focus-visible:outline-spark" /></label>
            <label className="block text-xs text-ash">Confirm password<input required name="confirmPassword" type="password" minLength={12} maxLength={128} autoComplete="new-password" className="mt-1 block w-full border border-line bg-void px-3 py-2.5 text-sm text-bone focus-visible:outline-2 focus-visible:outline-spark" /></label>
            <button className="w-full border border-spark bg-spark px-4 py-3 text-sm font-medium text-void transition-colors hover:bg-ember">Create account</button>
          </form>
        </section>}
      </div>
      <p className="mt-5 text-xs text-ash-dim"><Link href="/" className="text-ember hover:text-bone">Return to usage overview</Link></p>
    </div>
  </main>;
}
