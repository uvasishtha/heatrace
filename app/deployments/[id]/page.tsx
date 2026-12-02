import Link from "next/link";
import Navigation from "@/components/Navigation";
import {
  getDeploymentById,
  getMetricSnapshots,
  getRegressionsByDeployment,
  getServiceById,
} from "@/app/lib/deployment-data";
import { timeAgo } from "@/app/lib/format";

const metricConfig = [
  { key: "errorRate", label: "Error rate", unit: "%", color: "#f36a30" },
  { key: "p95Latency", label: "P95 latency", unit: "ms", color: "#e4b65b" },
  { key: "http5xx", label: "HTTP 5xx", unit: "req", color: "#d9491f" },
  { key: "throughput", label: "Throughput", unit: "rpm", color: "#85bd93" },
] as const;

function MetricChart({
  title,
  unit,
  color,
  values,
  markerIndex,
}: {
  title: string;
  unit: string;
  color: string;
  values: number[];
  markerIndex: number;
}) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = max - min || 1;
  const midpoint = Math.floor(values.length / 2);
  const before = values.slice(0, midpoint).reduce((sum, value) => sum + value, 0) / midpoint;
  const after = values.slice(midpoint + 1).reduce((sum, value) => sum + value, 0) / (values.length - midpoint - 1);
  const change = before === 0 ? 0 : Math.round(((after - before) / before) * 100);
  const points = values
    .map((value, index) => `${(index / (values.length - 1)) * 100},${34 - ((value - min) / spread) * 27}`)
    .join(" ");

  return (
    <section className="border border-line bg-char p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="eyebrow">{title}</p>
          <p className="mt-1 text-2xl font-medium text-bone">{values.at(-1)}<span className="ml-1 text-xs font-normal text-ash-dim">{unit}</span></p>
        </div>
        <span className={`text-xs font-medium ${change > 0 ? "text-crimson" : "text-spark"}`}>{change > 0 ? "↑" : "↓"} {Math.abs(change)}%</span>
      </div>
      <div className="relative mt-5 h-24 border-b border-l border-line">
        <div className="absolute inset-x-0 top-1/3 border-t border-dashed border-line" />
        <div className="absolute inset-x-0 top-2/3 border-t border-dashed border-line" />
        <div className="absolute bottom-0 top-0 border-l border-dashed border-ember/70" style={{ left: `${(markerIndex / (values.length - 1)) * 100}%` }} />
        <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 40" preserveAspectRatio="none" aria-label={`${title} around deployment`} role="img">
          <polyline points={points} fill="none" stroke={color} strokeWidth="1.15" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-ash-dim"><span>−60 min</span><span className="text-ember">deployment</span><span>+60 min</span></div>
    </section>
  );
}

export default async function DeploymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const deployment = getDeploymentById(Number(id));

  if (!deployment) {
    return <><Navigation /><main className="min-h-screen p-8"><div className="mx-auto max-w-5xl"><Link href="/deployments" className="text-sm text-ash-dim hover:text-bone">← All deployments</Link><section className="mt-8 border border-line bg-char p-10 text-center"><p className="eyebrow">Not found</p><h1 className="mt-2 font-serif text-3xl italic">Deployment #{id} doesn’t exist</h1><Link href="/deployments" className="mt-5 inline-block text-sm text-spark">Browse deployments →</Link></section></div></main></>;
  }

  const service = getServiceById(deployment.service)!;
  const snapshots = getMetricSnapshots(deployment.id);
  const markerIndex = snapshots.findIndex((snapshot) => snapshot.deploymentMarker);
  const regressions = getRegressionsByDeployment(deployment.id);
  const charts = metricConfig.map((metric) => ({
    ...metric,
    values: snapshots.map((snapshot) => snapshot[metric.key]),
  }));

  return (
    <>
      <Navigation />
      <main className="min-h-screen p-5 sm:p-8">
        <div className="mx-auto max-w-7xl">
          <Link href="/deployments" className="text-sm text-ash-dim hover:text-bone">← All deployments</Link>
          <header className="mt-6 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">Deployment investigation · #{deployment.id}</p>
              <h1 className="mt-1 font-serif text-4xl italic text-bone">{deployment.service}</h1>
              <p className="mt-2 max-w-2xl text-sm text-ash">Production telemetry in the hour around this release, paired with the change that shipped.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`border px-2.5 py-1 text-[10px] uppercase tracking-wider ${deployment.regressionDetected ? "border-crimson/30 bg-crimson/10 text-crimson" : "border-spark/30 bg-spark/10 text-spark"}`}>{deployment.regressionDetected ? "Regression detected" : deployment.status}</span>
              <Link href={`/services/${deployment.service}`} className="border border-line px-3 py-2 text-xs text-ash hover:border-ember hover:text-bone">Service view →</Link>
            </div>
          </header>

          <section className="mt-7 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-char p-4"><p className="eyebrow">Deployed</p><p className="mt-1 text-sm text-bone">{new Date(deployment.deployedAt).toLocaleString()}</p><p className="mt-1 text-xs text-ash-dim">{timeAgo(deployment.deployedAt)}</p></div>
            <div className="bg-char p-4"><p className="eyebrow">Author</p><p className="mt-1 text-sm text-bone">{deployment.author}</p><p className="mt-1 text-xs text-ash-dim">{service.owner}</p></div>
            <div className="bg-char p-4"><p className="eyebrow">Change size</p><p className="mt-1 text-sm text-bone">{deployment.filesChanged} files changed</p><p className="mt-1 text-xs text-spark">+{deployment.linesAdded} <span className="text-crimson">−{deployment.linesRemoved}</span></p></div>
            <div className="bg-char p-4"><p className="eyebrow">Source</p>{deployment.pr ? <><a className="mt-1 block text-sm text-spark hover:text-bone" href={deployment.pr.url} target="_blank" rel="noreferrer">PR #{deployment.pr.number} ↗</a><p className="mt-1 truncate text-xs text-ash-dim">{deployment.pr.title}</p></> : <p className="mt-1 font-mono text-sm text-bone">{deployment.commitSha}</p>}</div>
          </section>

          <section className="mt-8">
            <div className="mb-4 flex items-end justify-between gap-4"><div><p className="eyebrow">Datadog · simulated demo data</p><h2 className="mt-1 font-serif text-2xl italic">Production impact</h2></div><span className="text-xs text-ash-dim">60 min before / after</span></div>
            {deployment.regressionDetected && <div className="mb-4 border border-crimson/30 bg-crimson/10 px-4 py-3 text-sm text-crimson">Signals changed after this deployment. Compare the metric traces below with the code change before deciding whether to roll back.</div>}
            <div className="grid gap-4 sm:grid-cols-2">{charts.map((chart) => <MetricChart key={chart.key} title={chart.label} unit={chart.unit} color={chart.color} values={chart.values} markerIndex={markerIndex} />)}</div>
          </section>

          <section className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
            <div className="border border-line bg-char">
              <div className="border-b border-line p-5"><p className="eyebrow">GitHub change</p><h2 className="mt-1 font-serif text-2xl italic">What shipped</h2></div>
              <div className="p-5">
                <p className="text-sm font-medium text-bone">{deployment.pr?.title ?? "Direct commit deployment"}</p>
                <p className="mt-2 text-xs text-ash-dim">{deployment.pr ? `Merged by ${deployment.pr.author} · ` : "Commit "}{deployment.commitSha}</p>
                <a href={`https://${service.repository}`} target="_blank" rel="noreferrer" className="mt-2 inline-block font-mono text-[10px] text-ash-dim underline underline-offset-2 hover:text-spark">{service.repository} ↗</a>
                <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                  <div className="border border-line bg-char-2 p-3"><p className="eyebrow">Files</p><p className="mt-1 text-lg">{deployment.filesChanged}</p></div>
                  <div className="border border-line bg-char-2 p-3"><p className="eyebrow">Added</p><p className="mt-1 text-lg text-spark">+{deployment.linesAdded}</p></div>
                  <div className="border border-line bg-char-2 p-3"><p className="eyebrow">Removed</p><p className="mt-1 text-lg text-crimson">−{deployment.linesRemoved}</p></div>
                </div>
                <p className="mt-4 text-xs leading-5 text-ash-dim">Repository file-level diffs will appear here when GitHub App access is connected. This demo shows deployment metadata and generated telemetry.</p>
              </div>
            </div>
            <aside className="border border-line bg-char p-5">
              <p className="eyebrow">Correlation</p><h2 className="mt-1 font-serif text-2xl italic">Signals</h2>
              {regressions.length ? <ul className="mt-4 divide-y divide-line">{regressions.map((regression) => <li key={regression.id} className="py-3 first:pt-0"><p className="text-sm text-bone">{regression.detectedMetric.replaceAll("-", " ")}</p><p className="mt-1 text-xs text-crimson">{regression.beforeValue} → {regression.afterValue} · +{regression.percentageChange}%</p><p className="mt-1 text-[10px] uppercase tracking-wider text-ash-dim">{regression.severity} · {regression.status}</p></li>)}</ul> : <p className="mt-4 text-sm text-spark">No regression signals linked to this deployment.</p>}
              <Link href={`/regressions?deployment=${deployment.id}`} className="mt-4 block border-t border-line pt-4 text-xs text-ash hover:text-bone">Open regression queue →</Link>
            </aside>
          </section>
        </div>
      </main>
    </>
  );
}
