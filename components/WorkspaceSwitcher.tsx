import { createWorkspace, switchWorkspace } from "@/app/lib/auth-actions";
import { getCurrentWorkspace, listUserWorkspaces } from "@/app/lib/workspace";

export default async function WorkspaceSwitcher() {
  if (!process.env.AUTH_SECRET) return null;
  const [current, workspaces] = await Promise.all([getCurrentWorkspace(), listUserWorkspaces()]);
  if (!current) return null;
  return <div className="flex items-center gap-2 border-l border-line pl-2"><form action={switchWorkspace}><select aria-label="Current workspace" name="workspaceId" defaultValue={current.id} className="max-w-32 bg-char text-xs text-ash">{workspaces.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}</select><button className="ml-1 text-[10px] text-ember">Switch</button></form><details className="relative"><summary className="cursor-pointer list-none text-xs text-ash hover:text-bone">+ Workspace</summary><form action={createWorkspace} className="absolute right-0 top-7 z-50 flex gap-1 border border-line bg-char p-2"><input name="name" required maxLength={80} placeholder="Workspace name" className="w-32 bg-void px-2 py-1 text-xs text-bone"/><button className="text-xs text-ember">Create</button></form></details></div>;
}
