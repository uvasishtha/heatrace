import Link from "next/link";
import type { UsageAnalytics, UsageBreakdown, UsageFilters } from "@/app/lib/usage-analytics";

function money(value: number) {
  const precision = value !== 0 && Math.abs(value) < 0.01 ? 4 : 2;
  return `$${value.toLocaleString(undefined, { minimumFractionDigits: precision, maximumFractionDigits: precision })}`;
}

export default function UsageAnalyticsPanel({ data, filters }: { data: UsageAnalytics; filters: UsageFilters }) {
  const maxSpend = Math.max(0.01, ...data.trend.map((point) => point.spend));
  const activeUserChange = data.activeUsers - data.previousActiveUsers;
  const eventRate = data.activeUsers ? `${(data.events / data.activeUsers).toFixed(1)} events` : "—";
  return <section className="mt-6 border border-line bg-char-2 p-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex items-center gap-2"><p className="eyebrow">Private workspace</p><span className="border border-spark/30 bg-spark/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-spark">Your data</span></div>
        <h2 className="mt-1 font-serif text-3xl italic text-bone">AI usage overview</h2>
        <p className="mt-1 text-xs text-ash-dim">Imported events · {filters.from} through {filters.to} (UTC)</p>
      </div>
      <Link href="/usage/imports" className="border border-ember bg-ember px-4 py-2.5 text-sm font-medium text-void transition-colors hover:bg-spark">Import CSV</Link>
    </div>
    <form action="/" className="mt-5 flex flex-wrap items-end gap-3 border-y border-line py-4 text-xs">
      <label className="text-ash-dim">From<input name="from" type="date" defaultValue={filters.from} className="mt-1 block border border-line bg-void px-2 py-1.5 text-bone" /></label>
      <label className="text-ash-dim">To<input name="to" type="date" defaultValue={filters.to} className="mt-1 block border border-line bg-void px-2 py-1.5 text-bone" /></label>
      <Select name="team" label="Team" value={filters.team} values={data.teams} />
      <Select name="provider" label="Provider" value={filters.provider} values={data.providers} />
      <Select name="model" label="Model" value={filters.model} values={data.models} />
      <button className="border border-ember bg-ember px-3 py-2 font-medium text-void">Apply filters</button>
      <Link href="/" className="px-2 py-2 text-ash hover:text-bone">Reset</Link>
    </form>
    {data.events === 0 ? <div className="mt-6 border border-dashed border-line bg-char p-6 sm:p-8">
      <p className="eyebrow">No matching activity</p>
      <h3 className="mt-2 font-serif text-2xl italic text-bone">Bring your usage into this workspace</h3>
      <p className="mt-2 max-w-xl text-sm leading-6 text-ash-dim">Import a CSV to see its reported spend, tokens, and provider, model, and team breakdowns here. If you already imported data, widen the date range or reset the filters.</p>
      <Link href="/usage/imports" className="mt-5 inline-flex border border-ember bg-ember px-4 py-3 text-sm font-medium text-void transition-colors hover:bg-spark">Choose a CSV to import</Link>
    </div> : <>
      {data.syntheticEvents > 0 && <p role="status" className="mt-5 border border-ember/40 bg-ember/5 p-3 text-xs text-ember">{data.syntheticEvents.toLocaleString()} synthetic sample events are included in this workspace and date range. These rows are not organization activity.</p>}
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Reported spend" value={money(data.spend)} detail="Cost values supplied by the CSV" />
        <Kpi label="Tokens" value={data.tokens.toLocaleString()} detail="Imported total_tokens" />
        <Kpi label="Known active users" value={data.activeUsers.toLocaleString()} detail={activeUserChange === 0 ? "No change vs previous period" : `${activeUserChange > 0 ? "+" : "−"}${Math.abs(activeUserChange)} vs previous period`} />
        <Kpi label="Events per known user" value={eventRate} detail={`${data.trend.length} active UTC dates`} />
      </div>
      <p className="mt-3 text-[11px] text-ash-dim">Active users count distinct non-empty user IDs. Spend is summed from imported costs; Heatrace does not estimate provider pricing.</p>
      <div className="mt-6 border border-line bg-char p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><div><p className="eyebrow">Daily activity</p><h3 className="mt-1 font-serif text-xl italic text-bone">Reported spend over time</h3></div><span className="text-xs text-ash-dim">Hover a day for spend, tokens, and known users</span></div>
        <div className="mt-5 flex h-40 items-end gap-1 overflow-x-auto border-b border-line pb-2" role="img" aria-label="Daily imported spend chart">
          {data.trend.map((point) => <div key={point.date} title={`${point.date} UTC: ${money(point.spend)}, ${point.tokens.toLocaleString()} tokens, ${point.users} known users`} className="group flex h-full min-w-7 flex-1 flex-col items-center justify-end">
            <div className="w-full max-w-10 bg-ember/80 group-hover:bg-ember" style={{ height: `${Math.max(4, point.spend / maxSpend * 100)}%` }} />
            <span className="mt-1 whitespace-nowrap text-[9px] text-ash-dim">{point.date.slice(5)}</span>
          </div>)}
        </div>
      </div>
      <div className="mt-6 grid gap-3 lg:grid-cols-3">
        <Breakdown title="Providers" rows={data.providerBreakdown} />
        <Breakdown title="Models" rows={data.modelBreakdown} />
        <Breakdown title="Teams" rows={data.teamBreakdown} />
      </div>
    </>}
  </section>;
}

function Kpi({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="border border-line bg-char p-4"><p className="eyebrow">{label}</p><p className="mt-2 text-2xl font-medium text-bone">{value}</p><p className="mt-1 text-[11px] text-ash-dim">{detail}</p></div>;
}

function Breakdown({ title, rows }: { title: string; rows: UsageBreakdown[] }) {
  const shown = rows.slice(0, 6);
  return <section className="border border-line bg-char p-4">
    <p className="eyebrow">By {title.toLowerCase()}</p>
    <h3 className="mt-1 font-serif text-xl italic text-bone">{title} mix</h3>
    {!shown.length ? <p className="mt-4 text-xs text-ash-dim">No {title.toLowerCase()} values in this range.</p> : <ul className="mt-3 divide-y divide-line">
      {shown.map((row) => <li key={row.name} className="py-3 first:pt-0 last:pb-0">
        <div className="flex items-baseline justify-between gap-2"><span className="truncate text-sm text-bone" title={row.name}>{row.name}</span><span className="shrink-0 text-sm text-ember">{money(row.spend)}</span></div>
        <p className="mt-1 text-[10px] text-ash-dim">{row.events.toLocaleString()} events · {row.tokens.toLocaleString()} tokens · {row.users.toLocaleString()} known users</p>
      </li>)}
    </ul>}
    {rows.length > shown.length && <p className="mt-3 text-[10px] text-ash-dim">Showing the six highest spend groups.</p>}
  </section>;
}

function Select({ name, label, value, values }: { name: string; label: string; value: string; values: string[] }) {
  return <label className="text-ash-dim">{label}<select name={name} defaultValue={value} className="mt-1 block max-w-36 border border-line bg-void px-2 py-2 text-bone"><option value="">All</option>{values.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>;
}
