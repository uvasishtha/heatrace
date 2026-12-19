import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";
import { createHash } from "node:crypto";
import { and, eq, gte, or, sql } from "drizzle-orm";
import { db } from "@/app/lib/db";
import { loginAttempts, users, workspaceMembers } from "@/app/lib/db/schema";
import { createPersonalWorkspace, createUserWithWorkspace } from "@/app/lib/user-provisioning";
import { verifyPassword } from "@/app/lib/password";

async function ensureOAuthWorkspace(email: string, name: string) {
  let [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    try {
      const id = await createUserWithWorkspace(name, email, "oauth-account-no-password");
      return id;
    } catch {
      // A simultaneous callback may have created this email first. Re-read it
      // and continue; non-unique database failures still surface if absent.
      [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
      if (!user) throw new Error("Could not provision the OAuth account");
    }
  }
  const [membership] = await db.select({ userId: workspaceMembers.userId }).from(workspaceMembers).where(eq(workspaceMembers.userId, user.id)).limit(1);
  if (!membership) await createPersonalWorkspace(user.id, `${name}'s workspace`);
  return user.id;
}

function clientAddress(headers: Headers, emailHash: string) {
  // Vercel overwrites x-real-ip. For other deployments, configure only a
  // trusted reverse proxy and use the final forwarded address it supplies.
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = headers.get("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean);
  return forwarded?.at(-1) ?? `email:${emailHash}`;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: process.env.AUTH_TRUST_HOST === "true" || process.env.VERCEL === "1" || process.env.NODE_ENV !== "production",
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  providers: [
    ...(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET ? [GitHub] : []),
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials, request) {
        const email = String(credentials.email ?? "").trim().toLowerCase();
        const password = String(credentials.password ?? "");
        if (!email || !password || password.length > 128) return null;
        const emailHash = createHash("sha256").update(email).digest("hex");
        const address = clientAddress(request.headers, emailHash);
        const ipHash = createHash("sha256").update(address).digest("hex");
        const windowStart = new Date(Date.now() - 15 * 60 * 1000);
        await db.delete(loginAttempts).where(sql`${loginAttempts.attemptedAt} < ${windowStart}`);
        const [recent] = await db.select({ count: sql<number>`count(*)::int` }).from(loginAttempts).where(and(
          gte(loginAttempts.attemptedAt, windowStart),
          or(eq(loginAttempts.emailHash, emailHash), eq(loginAttempts.ipHash, ipHash)),
        ));
        if ((recent?.count ?? 0) >= 10) return null;
        await db.insert(loginAttempts).values({ emailHash, ipHash });
        const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
        if (!user || !await verifyPassword(password, user.passwordHash)) return null;
        await db.delete(loginAttempts).where(eq(loginAttempts.emailHash, emailHash));
        return { id: user.id, name: user.name, email: user.email };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      if (account?.provider === "github" && user?.email) {
        token.sub = (await ensureOAuthWorkspace(user.email.toLowerCase(), user.name ?? user.email)) ?? token.sub;
      } else if (user?.id) {
        token.sub = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    },
  },
  pages: { signIn: "/login" },
});
