"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { signIn, signOut } from "@/auth";
import { db } from "@/app/lib/db";
import { workspaceMembers } from "@/app/lib/db/schema";
import { hashPassword } from "@/app/lib/password";
import { auth } from "@/auth";
import { AuthError } from "next-auth";
import { createPersonalWorkspace, createUserWithWorkspace } from "@/app/lib/user-provisioning";

export async function signUp(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmPassword") ?? "");
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect("/login?error=invalid");
  if (password !== confirmation) redirect("/login?error=password");
  let passwordHash: string;
  try { passwordHash = await hashPassword(password); } catch { redirect("/login?error=password"); }
  try { await createUserWithWorkspace(name, email, passwordHash); }
  catch (cause) {
    const error = cause as { name?: string; code?: string };
    console.error("[signup database error]", JSON.stringify({ name: error.name ?? "Error", code: error.code ?? null }));
    redirect("/login?error=account");
  }
  try { await signIn("credentials", { email, password, redirectTo: "/" }); }
  catch (error) { if (error instanceof AuthError) redirect("/login?error=credentials"); throw error; }
}

export async function logIn(formData: FormData) {
  try { await signIn("credentials", { email: formData.get("email"), password: formData.get("password"), redirectTo: "/" }); }
  catch (error) { if (error instanceof AuthError) redirect("/login?error=credentials"); throw error; }
}

export async function createWorkspace(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  if (!name) return;
  const workspaceId = await createPersonalWorkspace(session.user.id, name);
  (await cookies()).set("heatrace_workspace", workspaceId, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect("/");
}

export async function switchWorkspace(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const [membership] = await db.select({ workspaceId: workspaceMembers.workspaceId }).from(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, session.user.id))).limit(1);
  if (!membership) redirect("/");
  (await cookies()).set("heatrace_workspace", membership.workspaceId, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect("/");
}

export async function logout() { await signOut({ redirectTo: "/login" }); }
