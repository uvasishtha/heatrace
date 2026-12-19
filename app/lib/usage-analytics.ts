import { and, desc, eq, gte, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "@/app/lib/db";
import { imports, usageEvents } from "@/app/lib/db/schema";
import type { UsageFilters } from "@/app/lib/usage-filter";
import { getCurrentWorkspace } from "@/app/lib/workspace";

export type { UsageFilters } from "@/app/lib/usage-filter";
export interface UsageBreakdown { name: string; events: number; spend: number; tokens: number; users: number }
export interface UsageAnalytics {
  events: number;
  spend: number;
  tokens: number;
  activeUsers: number;
  previousActiveUsers: number;
  syntheticEvents: number;
  trend: { date: string; spend: number; tokens: number; users: number }[];
  teams: string[];
  providers: string[];
  models: string[];
  teamBreakdown: UsageBreakdown[];
  providerBreakdown: UsageBreakdown[];
  modelBreakdown: UsageBreakdown[];
}

function number(value: string | number | null | undefined) { return Number(value ?? 0); }
function projectBreakdown(rows: { name: string; events: string; spend: string; tokens: string; users: string }[]): UsageBreakdown[] {
  return rows.map((row) => ({ name: row.name, events: number(row.events), spend: number(row.spend), tokens: number(row.tokens), users: number(row.users) }));
}

export async function getUsageAnalytics(filters: UsageFilters): Promise<UsageAnalytics> {
  const workspace = await getCurrentWorkspace();
  if (!workspace) throw new Error("Authenticated workspace membership required");
  const workspaceId = workspace.id;
  const start = new Date(`${filters.from}T00:00:00.000Z`);
  const endExclusive = new Date(`${filters.to}T00:00:00.000Z`);
  endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
  const days = Math.max(1, Math.round((endExclusive.getTime() - start.getTime()) / 86_400_000));
  const previousStart = new Date(start);
  previousStart.setUTCDate(previousStart.getUTCDate() - days);
  const where = (from: Date, to: Date) => and(
    eq(usageEvents.workspaceId, workspaceId),
    gte(usageEvents.occurredAt, from),
    lt(usageEvents.occurredAt, to),
    filters.team ? eq(usageEvents.team, filters.team) : undefined,
    filters.provider ? eq(usageEvents.provider, filters.provider) : undefined,
    filters.model ? eq(usageEvents.model, filters.model) : undefined,
  );
  const summaryQuery = db.select({
    events: sql<string>`count(*)::text`,
    spend: sql<string>`coalesce(sum(${usageEvents.cost}), 0)::text`,
    tokens: sql<string>`coalesce(sum(${usageEvents.totalTokens}), 0)::text`,
    users: sql<string>`count(distinct ${usageEvents.userId})::text`,
    syntheticEvents: sql<string>`count(*) filter (where ${imports.isSynthetic})::text`,
  }).from(usageEvents).innerJoin(imports, eq(usageEvents.importId, imports.id)).where(where(start, endExclusive));
  const previousQuery = db.select({ users: sql<string>`count(distinct ${usageEvents.userId})::text` })
    .from(usageEvents).where(where(previousStart, start));
  const trendQuery = db.select({
    date: sql<string>`to_char(date_trunc('day', ${usageEvents.occurredAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
    spend: sql<string>`sum(${usageEvents.cost})::text`,
    tokens: sql<string>`sum(${usageEvents.totalTokens})::text`,
    users: sql<string>`count(distinct ${usageEvents.userId})::text`,
  }).from(usageEvents).where(where(start, endExclusive))
    .groupBy(sql`date_trunc('day', ${usageEvents.occurredAt} at time zone 'UTC')`)
    .orderBy(sql`date_trunc('day', ${usageEvents.occurredAt} at time zone 'UTC')`);
  const breakdown = (column: typeof usageEvents.provider | typeof usageEvents.model | typeof usageEvents.team) => db.select({
    name: column,
    events: sql<string>`count(*)::text`,
    spend: sql<string>`sum(${usageEvents.cost})::text`,
    tokens: sql<string>`sum(${usageEvents.totalTokens})::text`,
    users: sql<string>`count(distinct ${usageEvents.userId})::text`,
  }).from(usageEvents).where(and(where(start, endExclusive), isNotNull(column)))
    .groupBy(column).orderBy(desc(sql`sum(${usageEvents.cost})`));
  const [summaryRows, previousRows, trendRows, dimensions, providerRows, modelRows, teamRows] = await Promise.all([
    summaryQuery,
    previousQuery,
    trendQuery,
    Promise.all([
      db.selectDistinct({ value: usageEvents.team }).from(usageEvents).where(and(eq(usageEvents.workspaceId, workspaceId), isNotNull(usageEvents.team))),
      db.selectDistinct({ value: usageEvents.provider }).from(usageEvents).where(eq(usageEvents.workspaceId, workspaceId)),
      db.selectDistinct({ value: usageEvents.model }).from(usageEvents).where(eq(usageEvents.workspaceId, workspaceId)),
    ]),
    breakdown(usageEvents.provider),
    breakdown(usageEvents.model),
    breakdown(usageEvents.team),
  ]);
  const summary = summaryRows[0];
  const previous = previousRows[0];
  return {
    events: number(summary?.events),
    spend: number(summary?.spend),
    tokens: number(summary?.tokens),
    activeUsers: number(summary?.users),
    previousActiveUsers: number(previous?.users),
    syntheticEvents: number(summary?.syntheticEvents),
    trend: trendRows.map((row) => ({ date: row.date, spend: number(row.spend), tokens: number(row.tokens), users: number(row.users) })),
    teams: dimensions[0].map((row) => row.value).filter((value): value is string => !!value),
    providers: dimensions[1].map((row) => row.value),
    models: dimensions[2].map((row) => row.value),
    teamBreakdown: projectBreakdown(teamRows as { name: string; events: string; spend: string; tokens: string; users: string }[]),
    providerBreakdown: projectBreakdown(providerRows as { name: string; events: string; spend: string; tokens: string; users: string }[]),
    modelBreakdown: projectBreakdown(modelRows as { name: string; events: string; spend: string; tokens: string; users: string }[]),
  };
}
