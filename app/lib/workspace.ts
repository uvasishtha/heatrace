import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { auth } from "@/auth";
import { db } from "@/app/lib/db";
import { workspaceMembers, workspaces } from "@/app/lib/db/schema";
import { selectWorkspaceMembership } from "@/app/lib/workspace-selection";

export async function getCurrentWorkspace() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;
  const cookieJar = await cookies();
  const selected = cookieJar.get("heatrace_workspace")?.value;
  const memberships = await db.select({ id: workspaces.id, name: workspaces.name, role: workspaceMembers.role }).from(workspaceMembers).innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId)).where(eq(workspaceMembers.userId, userId));
  return selectWorkspaceMembership(memberships, selected);
}

export async function listUserWorkspaces() {
  const session = await auth();
  if (!session?.user?.id) return [];
  return db.select({ id: workspaces.id, name: workspaces.name, role: workspaceMembers.role }).from(workspaceMembers).innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId)).where(eq(workspaceMembers.userId, session.user.id));
}
