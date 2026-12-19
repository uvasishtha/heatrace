import Link from "next/link";
import { auth } from "@/auth";
import { logout } from "@/app/lib/auth-actions";

export default async function AuthControls() {
  if (!process.env.AUTH_SECRET) return <Link href="/login" className="shrink-0 border border-line px-3 py-2 text-xs font-medium text-ash hover:text-bone">Sign in</Link>;
  const session = await auth();

  if (!session?.user) {
    return (
      <Link
        href="/login"
        className="shrink-0 border border-line px-3 py-2 text-xs font-medium text-ash transition-colors hover:border-spark hover:text-bone"
      >
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-3 border-l border-line pl-3">
      <span className="hidden max-w-32 truncate text-xs text-ash sm:inline">
        {session.user.name ?? session.user.email ?? "GitHub user"}
      </span>
      <form action={logout}>
        <button type="submit" className="text-xs text-ash-dim transition-colors hover:text-bone">
          Sign out
        </button>
      </form>
    </div>
  );
}
