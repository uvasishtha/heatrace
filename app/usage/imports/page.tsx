import { db } from "@/app/lib/db";
import { imports, usageEvents } from "@/app/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { connection } from "next/server";
import UsageImportForm from "@/components/UsageImportForm";
import { getCurrentWorkspace } from "@/app/lib/workspace";

export const runtime = "nodejs";

export default async function UsageImportsPage() {
  await connection();
  const workspace = await getCurrentWorkspace();
  if (!workspace) return <main className="p-8 text-ash">No workspace membership is available for this account.</main>;
  let history: { filename: string; isSynthetic: boolean; recordCount: number; duplicateCount: number; rejectedCount: number; createdAt: Date }[] = [];
  let totals = { events: 0, spend: "0", tokens: 0 };
  let error = "";
  try {
    history = await db.select({ filename: imports.filename, isSynthetic: imports.isSynthetic, recordCount: imports.recordCount, duplicateCount: imports.duplicateCount, rejectedCount: imports.rejectedCount, createdAt: imports.createdAt }).from(imports).where(eq(imports.workspaceId, workspace.id)).orderBy(sql`${imports.createdAt} desc`);
    const [summary] = await db.select({ events: sql<number>`count(*)::int`, spend: sql<string>`coalesce(sum(${usageEvents.cost}), 0)::text`, tokens: sql<number>`coalesce(sum(${usageEvents.totalTokens}), 0)::int` }).from(usageEvents).where(eq(usageEvents.workspaceId, workspace.id));
    totals = summary;
  } catch (cause) {
    const diagnostic = cause as { name?: string; message?: string; code?: string };
    console.error("[usage dashboard database error]", JSON.stringify({ name: diagnostic.name ?? "Error", message: (diagnostic.message ?? "Unknown database error").replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "[redacted connection string]").slice(0, 400), code: diagnostic.code ?? null }));
    error = "Usage data is unavailable. Check the database configuration and migrations.";
  }
  return <main className="min-h-screen px-5 py-6 sm:p-8"><div className="mx-auto max-w-5xl"><p className="eyebrow">Private workspace · {workspace.name}</p><h1 className="mt-1 font-serif text-4xl italic text-bone">Usage imports</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-ash">Import a usage CSV to add its records to this workspace. Teams are labels from your file; they do not create workspace members.</p>
    {error ? <p role="alert" className="mt-6 border border-crimson/40 p-4 text-crimson">{error}</p> : <><UsageImportForm /><div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3"><Metric label="Events" value={totals.events.toLocaleString()} /><Metric label="Reported spend" value={`$${Number(totals.spend).toFixed(4)}`} /><Metric label="Tokens" value={totals.tokens.toLocaleString()} /></div>
    <section className="mt-8 border border-line bg-char"><h2 className="border-b border-line p-5 font-serif text-2xl italic">Import history</h2>{history.length ? <ul className="divide-y divide-line">{history.map((item, index) => <li key={`${item.filename}-${index}`} className="flex flex-wrap justify-between gap-2 p-4 text-sm"><span>{item.filename}{item.isSynthetic && <span className="ml-2 border border-ember/40 px-1.5 py-0.5 text-[10px] uppercase text-ember">Synthetic sample</span>} · {item.recordCount} stored · {item.duplicateCount} duplicates · {item.rejectedCount} rejected</span><time className="text-ash-dim">{item.createdAt.toLocaleString()}</time></li>)}</ul> : <p className="p-5 text-sm text-ash-dim">No imports yet. Upload a CSV to begin.</p>}</section></>}
  </div></main>;
}
function Metric({ label, value }: { label: string; value: string }) { return <div className="border border-line bg-char-2 p-4"><p className="eyebrow">{label}</p><p className="mt-2 text-2xl text-bone">{value}</p></div>; }
