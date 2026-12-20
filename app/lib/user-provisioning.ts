import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/app/lib/db";
import { users, workspaces, workspaceMembers } from "@/app/lib/db/schema";
import { createInitialWorkspace } from "@/app/lib/workspace-provisioning";

/** Create an account and a fresh, private initial workspace atomically. */
export async function createUserWithWorkspace(name: string, email: string, passwordHash: string) {
  const userId = randomUUID();
  const workspace = createInitialWorkspace(userId, name);
  const statements = [
    db.insert(users).values({ id: userId, name, email, passwordHash }).onConflictDoNothing().returning({ id: users.id }),
    db.execute(sql`
      INSERT INTO ${workspaces} (id, name)
      SELECT ${workspace.id}::uuid, ${workspace.name}
      WHERE EXISTS (SELECT 1 FROM ${users} WHERE ${users.id} = ${userId}::uuid)
      ON CONFLICT (id) DO NOTHING
    `),
    db.execute(sql`
      INSERT INTO ${workspaceMembers} (workspace_id, user_id, role)
      SELECT ${workspace.id}::uuid, ${workspace.userId}::uuid, ${workspace.role}::workspace_role
      WHERE EXISTS (SELECT 1 FROM ${users} WHERE ${users.id} = ${userId}::uuid)
        AND EXISTS (SELECT 1 FROM ${workspaces} WHERE ${workspaces.id} = ${workspace.id}::uuid)
      ON CONFLICT DO NOTHING
    `),
  ] as const;
  const results = await db.batch(statements);
  const created = results[0] as { id: string }[];
  if (!created[0]) throw new Error("An account already exists for this email address");
  return userId;
}

export async function createPersonalWorkspace(userId: string, name: string) {
  const workspace = createInitialWorkspace(userId, name);
  const statements = [
    db.insert(workspaces).values({ id: workspace.id, name: workspace.name }),
    db.insert(workspaceMembers).values({ workspaceId: workspace.id, userId: workspace.userId, role: workspace.role }),
  ] as const;
  await db.batch(statements);
  return workspace.id;
}
