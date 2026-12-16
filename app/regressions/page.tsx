import Link from "next/link";
import { isOpenRegression, regressions, services } from "@/app/lib/deployment-data";
import { timeAgo } from "@/app/lib/format";
import { groupRegressionQueue, parseDeploymentQuery } from "@/app/lib/deployment-query";

const DOT_STYLES = {
  critical: "bg-crimson",
  degraded: "bg-ember",
  healthy: "bg-spark",
} as const;

const METRIC_LABELS = {
  "error-rate": "Error rate",
  "p95-latency": "p95 latency",
  "http-5xx": "HTTP 5xx",
} as const;

const SEVERITY_STYLES = {
  low: "text-ash-dim",
  medium: "text-burnt",
  high: "text-ember",
  critical: "text-crimson",
} as const;

const STATUS_STYLES = {
  detected: "border-ember/30 text-ember",
  investigating: "border-burnt/40 text-burnt",
  confirmed: "border-crimson/30 text-crimson",
  resolved: "border-spark/30 text-spark",
  "false-positive": "border-line text-ash-dim",
} as const;

export default async function RegressionsPage({
  searchParams,
}: {
  searchParams: Promise<{ deployment?: string | string[] }>;
}) {
  const { deployment } = await searchParams;
  const highlighted = parseDeploymentQuery(deployment);
  const byService = groupRegressionQueue(regressions, services);

  const affected = byService.filter((g) => g.deployments.length > 0);
  const clean = byService.filter((g) => g.deployments.length === 0);
  const openCount = regressions.filter(isOpenRegression).length;

  return (
    <>
      <main className="min-h-screen p-8">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Production health</p>
              <h1 className="mt-1 font-serif text-4xl italic text-bone">
                Regressions
              </h1>
            </div>
            <p className="text-sm text-ash-dim">
              {openCount} open signals across {services.length} services
            </p>
          </div>

          <div className="heat-rule mt-6" />

          <div className="mt-8 space-y-3">
            {affected.map(({ service, deployments: serviceDeployments }) => (
              <section
                key={service.id}
                className="border border-line bg-char p-5 transition-colors hover:border-line-bright"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${DOT_STYLES[service.recentHealth]}`}
                  />
                  <Link
                    href={`/services/${service.id}`}
                    className="text-sm font-medium text-bone hover:text-spark"
                  >
                    {service.name}
                  </Link>
                  <span className="ml-auto text-xs text-ash-dim">
                    {serviceDeployments.length === 1
                      ? "1 deployment"
                      : `${serviceDeployments.length} deployments`}
                  </span>
                </div>

                <ul className="mt-4 divide-y divide-line border-t border-line">
                  {serviceDeployments.map((items) => {
                    const deploymentId = items[0].deploymentId;
                    const detectedAt = items.reduce((latest, r) =>
                      Date.parse(r.detectedAt) > Date.parse(latest) ? r.detectedAt : latest
                    , items[0].detectedAt);

                    return (
                      <li key={deploymentId}>
                        <Link
                          href={`/deployments/${deploymentId}`}
                          className={`flex items-start gap-4 py-3 pl-4 transition-colors hover:bg-char-2 ${
                            highlighted === deploymentId
                              ? "bg-char-2 outline outline-1 -outline-offset-1 outline-ember/40"
                              : ""
                          }`}
                        >
                          <span className="w-20 shrink-0 pt-0.5 text-xs text-ash-dim">
                            Deploy #{deploymentId}
                          </span>

                          <span className="min-w-0 flex-1 space-y-1">
                            {items.map((r) => (
                              <span
                                key={r.id}
                                className="flex items-baseline gap-2 text-sm"
                              >
                                <span className="text-ash">
                                  {METRIC_LABELS[r.detectedMetric]}
                                </span>
                                <span className="font-medium text-crimson">
                                  {r.beforeValue} → {r.afterValue} ({r.percentageChange >= 0 ? "+" : ""}{r.percentageChange}%)
                                </span>
                                <span
                                  className={`text-[10px] uppercase tracking-wider ${SEVERITY_STYLES[r.severity]}`}
                                >
                                  {r.severity}
                                </span>
                                <span className={`border px-1.5 py-0.5 text-[9px] uppercase tracking-wider ${STATUS_STYLES[r.status]}`}>
                                  {r.status.replaceAll("-", " ")}
                                </span>
                              </span>
                            ))}
                          </span>

                          <span className="shrink-0 pt-0.5 text-xs text-ash-dim">
                            {timeAgo(detectedAt)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}

            {clean.map(({ service }) => (
              <section
                key={service.id}
                className="flex items-center gap-3 border border-line bg-char p-5"
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${DOT_STYLES[service.recentHealth]}`}
                />
                <Link
                  href={`/services/${service.id}`}
                  className="text-sm font-medium text-bone hover:text-spark"
                >
                  {service.name}
                </Link>
                <span className="ml-auto text-xs text-spark">
                  No regression signals
                </span>
              </section>
            ))}
          </div>

          {clean.length > 0 && affected.length > 0 && (
            <p className="mt-8 text-xs text-ash-dim">
              {affected.length} of {services.length} services affected.
            </p>
          )}
        </div>
      </main>
    </>
  );
}
