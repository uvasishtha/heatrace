export interface UsageFilters { from: string; to: string; team: string; provider: string; model: string }
function safeDate(value: string | undefined, fallback: string): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) return fallback;
  if (new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value) return fallback;
  return value;
}
export function normalizeUsageFilters(params: { from?: string; to?: string; team?: string; provider?: string; model?: string }, now = new Date()): UsageFilters {
  const end = now.toISOString().slice(0, 10);
  const startDate = new Date(now); startDate.setUTCDate(startDate.getUTCDate() - 29);
  let from = safeDate(params.from, startDate.toISOString().slice(0, 10));
  let to = safeDate(params.to, end);
  if (from > to) [from, to] = [to, from];
  const maximumStart = new Date(`${to}T00:00:00Z`);
  maximumStart.setUTCDate(maximumStart.getUTCDate() - 365);
  if (from < maximumStart.toISOString().slice(0, 10)) from = maximumStart.toISOString().slice(0, 10);
  return {
    from,
    to,
    team: (params.team ?? "").slice(0, 256),
    provider: (params.provider ?? "").slice(0, 256),
    model: (params.model ?? "").slice(0, 256),
  };
}
