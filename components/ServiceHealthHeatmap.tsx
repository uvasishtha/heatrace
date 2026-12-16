import Link from "next/link";
import { Fragment } from "react";
import { serviceHeatmapData, healthDays, healthClass, healthLabel } from "@/app/lib/deployment-data";

export default function ServiceHealthHeatmap() {
  return (
    <section className="border border-line bg-char p-6 lg:col-span-2">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="eyebrow">Five-day view</p>
          <h2 className="mt-1 font-serif text-2xl italic text-bone">
            Service Health
          </h2>
        </div>

        <p className="max-w-[16rem] text-right text-xs text-ash-dim">
          Recent deployment outcomes. Lower scores indicate failed releases or regressions.
        </p>
      </div>

      <div className="mt-6 overflow-x-auto">
        <div className="min-w-max">
          <div
            className="grid gap-1"
            style={{
              gridTemplateColumns: `120px repeat(${healthDays.length}, 1fr)`,
            }}
          >
            <div />

            {healthDays.map((day) => (
              <div
                key={day}
                className="text-center text-[10px] text-ash-dim"
              >
                {day}
              </div>
            ))}

            {serviceHeatmapData.map((service) => (
              <Fragment key={service.id}>
                <Link
                  href={`/services/${service.id}`}
                  className="flex items-center text-sm text-ash hover:text-bone transition-colors pr-2"
                >
                  {service.name}
                </Link>

                  {service.health.map((health, idx) => (
                  <span
                    key={`${service.id}-${idx}`}
                    role="img"
                    aria-label={`${service.name} deployments on ${healthDays[idx]}: ${health === null ? "none" : healthLabel(health)}`}
                    title={`${service.name} · ${healthDays[idx]} · ${health === null ? "No deployments" : healthLabel(health)}`}
                    className={`h-6 w-6 ${health === null ? "bg-char-2" : healthClass(health)}`}
                  />
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 text-xs text-ash-dim">
        <span>No deployments</span>
        <div className="h-3 w-3 bg-char-2" />
        <span>Critical</span>
        <div className="h-3 w-3 bg-crimson" />
        <div className="h-3 w-3 bg-burnt" />
        <div className="h-3 w-3 bg-ember" />
        <div className="h-3 w-3 bg-spark" />
        <span>Healthy</span>
      </div>
    </section>
  );
}
