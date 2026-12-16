import Link from "next/link";
import { auth, signIn } from "@/auth";

const authConfigured = Boolean(
  process.env.AUTH_SECRET &&
    process.env.AUTH_GITHUB_ID &&
    process.env.AUTH_GITHUB_SECRET,
);

export default async function LoginPage() {
  const session = authConfigured ? await auth() : null;

  async function startGitHubSignIn() {
    "use server";
    await signIn("github", { redirectTo: "/" });
  }

  return (
    <>
      <main className="min-h-screen px-5 py-16 sm:px-8">
        <div className="mx-auto max-w-md border border-line bg-char p-7 sm:p-9">
          <p className="eyebrow">GitHub account</p>
          <h1 className="mt-2 font-serif text-4xl italic text-bone">
            {session?.user ? "You’re signed in" : "Sign in to Heatrace"}
          </h1>
          {session?.user ? (
            <div className="mt-6">
              <p className="text-sm text-ash">
                Signed in as <span className="text-bone">{session.user.name ?? session.user.email}</span>.
              </p>
              <Link href="/" className="mt-6 inline-block text-sm text-spark hover:text-bone">
                Return to overview →
              </Link>
            </div>
          ) : authConfigured ? (
            <>
              <p className="mt-3 text-sm leading-6 text-ash">
                Connect your GitHub identity. The deployment demo remains available without signing in.
              </p>
              <form action={startGitHubSignIn} className="mt-7">
                <button type="submit" className="w-full border border-spark bg-spark px-4 py-3 text-sm font-medium text-void transition-colors hover:bg-ember hover:border-ember">
                  Continue with GitHub <span aria-hidden="true">↗</span>
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm leading-6 text-ash">
                GitHub sign-in is ready to configure. Add the Auth.js environment variables and GitHub OAuth callback before enabling it.
              </p>
              <button type="button" disabled className="mt-7 w-full cursor-not-allowed border border-line bg-char-2 px-4 py-3 text-sm text-ash-dim">
                GitHub sign-in not configured
              </button>
              <p className="mt-4 text-xs leading-5 text-ash-dim">
                See the README for the required variables and callback URL.
              </p>
            </>
          )}
          <Link href="/" className="mt-7 inline-block text-xs text-ash-dim hover:text-bone">
            ← Back to public demo
          </Link>
        </div>
      </main>
    </>
  );
}
