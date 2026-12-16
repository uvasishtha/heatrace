"use client";

import { services } from "@/app/lib/deployment-data";
import Link from "next/link";

function HealthBadge({ health }: { health: string }) {
  const styles: Record<string, string> = {
    healthy: "bg-spark/10 text-spark border-spark/30",
    degraded: "bg-ember/10 text-ember border-ember/30",
    critical: "bg-crimson/10 text-crimson border-crimson/30",
  };
  return (
    <span className={`px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider border ${styles[health] || styles.healthy}`}>
      {health}
    </span>
  );
}

export default function ServicesPage() {
  return (
    <>
      <main className="min-h-screen p-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8">
            <p className="eyebrow">Deployment intelligence</p>
            <h1 className="mt-1 font-serif text-4xl italic text-bone">
              Services
            </h1>
            <p className="mt-2 text-ash">
              All monitored services with health status, deployment activity, and regression history.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <Link key={service.id} href={`/services/${service.id}`} className="border border-line bg-char-2 p-6 hover:border-ember/50 hover:bg-char transition-colors">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium text-bone">{service.name}</p>
                    <p className="mt-1 text-xs text-ash-dim">{service.description}</p>
                  </div>
                  <HealthBadge health={service.recentHealth} />
                </div>

                <div className="mt-6 grid grid-cols-3 gap-4 text-center">
                  <div className="bg-char p-3 rounded">
                    <p className="eyebrow">Deployments</p>
                    <p className="mt-1 text-2xl font-medium text-bone">{service.deploymentCount}</p>
                  </div>
                  <div className="bg-char p-3 rounded">
                    <p className="eyebrow">Regressions</p>
                    <p className={`mt-1 text-2xl font-medium ${service.regressionCount > 0 ? "text-crimson" : "text-spark"}`}>{service.regressionCount}</p>
                  </div>
                  <div className="bg-char p-3 rounded">
                    <p className="eyebrow">Error Rate</p>
                    <p className="mt-1 text-2xl font-medium text-bone">{service.errorRate.toFixed(1)}%</p>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-line">
                  <p className="text-xs text-ash-dim">P95 Latency: <span className="text-bone">{service.p95Latency}ms</span></p>
                  <p className="text-xs text-ash-dim mt-1">Owner: <span className="text-bone">{service.owner}</span></p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
