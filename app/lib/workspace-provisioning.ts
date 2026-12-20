import { randomUUID } from "node:crypto";

export function createInitialWorkspace(userId: string, name: string) {
  return {
    id: randomUUID(),
    name: `${name}'s workspace`,
    userId,
    role: "owner" as const,
  };
}
