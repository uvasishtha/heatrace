import DashboardHeader from "@/components/DashboardHeader";
import UsageAnalyticsPanel from "@/components/UsageAnalyticsPanel";
import { getUsageAnalytics } from "@/app/lib/usage-analytics";
import { normalizeUsageFilters } from "@/app/lib/usage-filter";
import Link from "next/link";
import { connection } from "next/server";

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; team?: string; provider?: string; model?: string }> }) {
  await connection();
  const filters = normalizeUsageFilters(await searchParams);
  let usage: Awaited<ReturnType<typeof getUsageAnalytics>> | null = null;
  let usageError = false;
  try {
    usage = await getUsageAnalytics(filters);
  } catch (cause) {
    const diagnostic = cause as { name?: string; message?: string; code?: string };
    console.error("[usage analytics error]", JSON.stringify({
      name: diagnostic.name ?? "Error",
      message: (diagnostic.message ?? "Unknown database error").replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "[redacted connection string]").slice(0, 400),
      code: diagnostic.code ?? null,
    }));
    usageError = true;
  }
  return <main className="min-h-screen p-5 sm:p-8">
    <div className="mx-auto max-w-7xl">
      <DashboardHeader />
      <div className="heat-rule mt-6" />
      {usageError
        ? <section role="alert" className="mt-6 border border-crimson/30 bg-char-2 p-6"><p className="eyebrow">Workspace analytics</p><h2 className="mt-1 font-serif text-2xl italic text-bone">Usage analytics unavailable</h2><p className="mt-2 text-sm text-ash">Stored usage data could not be loaded. Check the database configuration and migrations, then retry from <Link href="/usage/imports" className="text-ember hover:text-bone">Usage imports</Link>.</p></section>
        : usage && <UsageAnalyticsPanel data={usage} filters={filters} />}
      <p className="mt-8 border-t border-line pt-4 text-xs text-ash-dim">This overview uses only the selected private workspace. The <Link href="/deployments" className="text-ember hover:text-bone">Deployment demo</Link> is separate and uses simulated data.</p>
    </div>
  </main>;
}
