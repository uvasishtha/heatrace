export interface WorkspaceMembership { id: string; name: string; role: "owner" | "member" }
export function selectWorkspaceMembership(memberships: WorkspaceMembership[], requestedId?: string): WorkspaceMembership | null {
  return (requestedId ? memberships.find((membership) => membership.id === requestedId) : undefined) ?? memberships[0] ?? null;
}
