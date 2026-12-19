import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/app/lib/db";
import { users, workspaces, workspaceMembers } from "@/app/lib/db/schema";

export const LEGACY_DATA_WORKSPACE_ID = "00000000-0000-4000-8000-000000000001";

/** Create an account and its initial membership atomically.
 * The first account claims the pre-existing data workspace; later accounts
 * receive a personal workspace and cannot see another account's imports.
 */
export async function createUserWithWorkspace(name: string, email: string, passwordHash: string) {
  const userId = randomUUID();
  const personalWorkspaceId = randomUUID();
  const personalWorkspaceName = `${name}'s workspace`;
  const statements = [
    db.insert(users).values({ id: userId, name, email, passwordHash }).onConflictDoNothing().returning({ id: users.id }),
    db.execute(sql`
      INSERT INTO ${workspaceMembers} (workspace_id, user_id, role)
      SELECT ${LEGACY_DATA_WORKSPACE_ID}::uuid, ${userId}::uuid, 'owner'::workspace_role
      WHERE EXISTS (SELECT 1 FROM ${users} WHERE ${users.id} = ${userId}::uuid)
        AND EXISTS (SELECT 1 FROM ${workspaces} WHERE ${workspaces.id} = ${LEGACY_DATA_WORKSPACE_ID}::uuid)
        AND NOT EXISTS (SELECT 1 FROM ${workspaceMembers} WHERE ${workspaceMembers.workspaceId} = ${LEGACY_DATA_WORKSPACE_ID}::uuid)
      ON CONFLICT DO NOTHING
    `),
    db.execute(sql`
      INSERT INTO ${workspaces} (id, name)
      SELECT ${personalWorkspaceId}::uuid, ${personalWorkspaceName}
      WHERE EXISTS (SELECT 1 FROM ${users} WHERE ${users.id} = ${userId}::uuid)
        AND NOT EXISTS (SELECT 1 FROM ${workspaceMembers} WHERE ${workspaceMembers.userId} = ${userId}::uuid)
      ON CONFLICT (id) DO NOTHING
    `),
    db.execute(sql`
      INSERT INTO ${workspaceMembers} (workspace_id, user_id, role)
      SELECT ${personalWorkspaceId}::uuid, ${userId}::uuid, 'owner'::workspace_role
      WHERE EXISTS (SELECT 1 FROM ${users} WHERE ${users.id} = ${userId}::uuid)
        AND EXISTS (SELECT 1 FROM ${workspaces} WHERE ${workspaces.id} = ${personalWorkspaceId}::uuid)
      ON CONFLICT DO NOTHING
    `),
  ] as const;
  const results = await db.batch(statements);
  const created = results[0] as { id: string }[];
  if (!created[0]) throw new Error("An account already exists for this email address");
  return userId;
}

export async function createPersonalWorkspace(userId: string, name: string) {
  const workspaceId = randomUUID();
  const statements = [
    db.insert(workspaces).values({ id: workspaceId, name }),
    db.insert(workspaceMembers).values({ workspaceId, userId, role: "owner" }),
  ] as const;
  await db.batch(statements);
  return workspaceId;
}
