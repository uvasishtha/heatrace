export type DeploymentStatus = "success" | "failed" | "pending" | "rolled-back";
export type RegressionSeverity = "low" | "medium" | "high" | "critical";
export type RegressionStatus = "detected" | "investigating" | "confirmed" | "resolved" | "false-positive";

export interface PullRequest {
  number: number;
  title: string;
  url: string;
  author: string;
  authorAvatar: string;
  mergedAt: string;
}

export interface Deployment {
  id: number;
  service: string;
  author: string;
  authorAvatar: string;
  pr: PullRequest | null;
  commitSha: string;
  deployedAt: string;
  filesChanged: number;
  linesAdded: number;
  linesRemoved: number;
  status: DeploymentStatus;
  regressionDetected: boolean;
  regressionId?: number;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  deploymentCount: number;
  recentHealth: "healthy" | "degraded" | "critical";
  regressionCount: number;
  errorRate: number;
  p95Latency: number;
  recentDeployments: Deployment[];
  owner: string;
  repository: string;
}

export interface MetricSnapshot {
  timestamp: string;
  errorRate: number;
  p95Latency: number;
  http5xx: number;
  throughput: number;
  deploymentMarker?: boolean;
}

export interface Regression {
  id: number;
  service: string;
  deploymentId: number;
  detectedMetric: "error-rate" | "p95-latency" | "http-5xx";
  beforeValue: number;
  afterValue: number;
  percentageChange: number;
  detectedAt: string;
  severity: RegressionSeverity;
  status: RegressionStatus;
  assignedTo?: string;
}

type ServiceDefinition = Pick<Service, "id" | "name" | "description" | "owner" | "repository">;

const serviceDefinitions: ServiceDefinition[] = [
  { id: "checkout-api", name: "checkout-api", description: "Checkout flow, payment processing, and order confirmation", owner: "platform-team", repository: "github.com/acme/checkout-api" },
  { id: "payments-api", name: "payments-api", description: "Payment processing, refunds, and transaction management", owner: "payments-team", repository: "github.com/acme/payments-api" },
  { id: "auth-service", name: "auth-service", description: "Authentication, authorization, and session management", owner: "identity-team", repository: "github.com/acme/auth-service" },
  { id: "user-service", name: "user-service", description: "User profiles, preferences, and account management", owner: "platform-team", repository: "github.com/acme/user-service" },
  { id: "notification-service", name: "notification-service", description: "Email, push, and in-app notifications", owner: "platform-team", repository: "github.com/acme/notification-service" },
];

const authors = [
  { name: "Sarah Chen", avatar: "SC" }, { name: "Marcus Johnson", avatar: "MJ" },
  { name: "Emily Rodriguez", avatar: "ER" }, { name: "David Park", avatar: "DP" },
  { name: "Lisa Wang", avatar: "LW" }, { name: "James Kim", avatar: "JK" },
];
const prTitles = [
  "Fix race condition in payment processing", "Add retry logic for external API calls",
  "Optimize database queries for user lookup", "Refactor authentication middleware",
  "Add distributed tracing instrumentation", "Improve error handling for edge cases",
  "Add feature flag for new checkout flow", "Optimize Redis connection pooling",
  "Fix cache invalidation bug", "Update logging format for observability",
];

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const incidentDeployments: Record<number, { service: string; hoursAgo: number; owner: string }> = {
  284: { service: "checkout-api", hoursAgo: 2, owner: "Sarah Chen" },
  271: { service: "payments-api", hoursAgo: 24, owner: "Emily Rodriguez" },
  256: { service: "notification-service", hoursAgo: 48, owner: "David Park" },
};

function generateDeployments(): Deployment[] {
  const random = mulberry32(12345);
  const rows: Deployment[] = [];
  const serviceIds = serviceDefinitions.map(({ id }) => id);
  const statuses: DeploymentStatus[] = ["success", "success", "success", "success", "failed", "rolled-back", "pending"];

  for (let id = 284; id >= 100; id -= 1) {
    const incident = incidentDeployments[id];
    const service = incident?.service ?? serviceIds[Math.floor(random() * serviceIds.length)];
    const author = incident ? authors.find((person) => person.name === incident.owner)! : authors[Math.floor(random() * authors.length)];
    const deployedAt = incident
      ? new Date(Date.now() - incident.hoursAgo * 3600000)
      : new Date(Date.now() - Math.floor(random() * 30 * 86400000) - Math.floor(random() * 24 * 3600000));
    const hasPr = random() > 0.15;
    const prNumber = 1000 + Math.floor(random() * 500);
    const status = incident ? "success" : statuses[Math.floor(random() * statuses.length)];
    const commitSha = Array.from({ length: 7 }, () => "0123456789abcdef"[Math.floor(random() * 16)]).join("");

    rows.push({
      id, service, author: author.name, authorAvatar: author.avatar,
      pr: hasPr ? {
        number: prNumber, title: prTitles[Math.floor(random() * prTitles.length)],
        url: `https://github.com/acme/${service}/pull/${prNumber}`,
        author: author.name, authorAvatar: author.avatar,
        mergedAt: new Date(deployedAt.getTime() - Math.floor(random() * 86400000)).toISOString(),
      } : null,
      commitSha, deployedAt: deployedAt.toISOString(),
      filesChanged: Math.floor(random() * 30) + 1,
      linesAdded: Math.floor(random() * 500) + 10,
      linesRemoved: Math.floor(random() * 200) + 5,
      status, regressionDetected: false,
    });
  }

  return rows.sort((a, b) => Date.parse(b.deployedAt) - Date.parse(a.deployedAt));
}

const rawDeployments = generateDeployments();

function generateMetricSnapshots(deployment: Deployment): MetricSnapshot[] {
  const seed = Number.parseInt(deployment.commitSha, 16);
  const random = mulberry32(seed);
  const incident = incidentDeployments[deployment.id] !== undefined;
  const baseError = incident ? 0.35 : 0.15 + random() * 0.25;
  const baseLatency = incident ? 160 : 85 + random() * 45;
  const base5xx = incident ? 12 : 4 + random() * 12;
  const throughput = 900 + random() * 500;

  return Array.from({ length: 25 }, (_, index) => {
    const minute = (index - 12) * 5;
    const after = minute > 0;
    const changed = incident && after;
    const noise = () => 0.97 + random() * 0.06;
    const timestamp = new Date(Date.parse(deployment.deployedAt) + minute * 60000);
    return {
      timestamp: timestamp.toISOString(),
      errorRate: Number((baseError * (changed ? 8 : noise())).toFixed(2)),
      p95Latency: Math.round(baseLatency * (changed ? 2.7 : noise())),
      http5xx: Math.round(base5xx * (changed ? 5 : noise())),
      throughput: Math.round(throughput * (changed ? 0.82 : noise())),
      deploymentMarker: minute === 0,
    };
  });
}

type MetricKey = "errorRate" | "p95Latency" | "http5xx";
type DetectedMetric = Regression["detectedMetric"];

export interface MetricComparison {
  beforeValue: number;
  afterValue: number;
  percentageChange: number;
}

export interface DetectedMetricRegression extends MetricComparison {
  detectedMetric: DetectedMetric;
  severity: RegressionSeverity;
}

const detectionRules: { key: MetricKey; label: Regression["detectedMetric"]; threshold: number }[] = [
  { key: "errorRate", label: "error-rate", threshold: 50 },
  { key: "p95Latency", label: "p95-latency", threshold: 50 },
  { key: "http5xx", label: "http-5xx", threshold: 100 },
];

export function compareMetricSnapshots(
  snapshots: MetricSnapshot[],
  key: MetricKey,
): MetricComparison | null {
  const markers = snapshots.flatMap((snapshot, index) => snapshot.deploymentMarker ? [index] : []);
  if (markers.length !== 1) return null;
  const marker = markers[0];
  const beforeValues = snapshots.slice(0, marker).map((snapshot) => snapshot[key]);
  const afterValues = snapshots.slice(marker + 1).map((snapshot) => snapshot[key]);
  if (!beforeValues.length || !afterValues.length) return null;
  if ([...beforeValues, ...afterValues].some((value) => !Number.isFinite(value))) return null;
  const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const beforeValue = average(beforeValues);
  const afterValue = average(afterValues);
  const percentageChange = beforeValue ? Math.round(((afterValue - beforeValue) / beforeValue) * 100) : 0;
  return { beforeValue, afterValue, percentageChange };
}

export function detectMetricRegressions(snapshots: MetricSnapshot[]): DetectedMetricRegression[] {
  return detectionRules.flatMap((rule) => {
    const comparison = compareMetricSnapshots(snapshots, rule.key);
    if (!comparison || comparison.percentageChange < rule.threshold) return [];
    return [{
      ...comparison,
      detectedMetric: rule.label,
      severity: comparison.percentageChange >= 300 ? "critical" : comparison.percentageChange >= 150 ? "high" : "medium",
    }];
  });
}

const telemetryByDeploymentId = new Map(
  rawDeployments.map((deployment) => [deployment.id, generateMetricSnapshots(deployment)]),
);
const detectedByDeploymentId = new Map(
  rawDeployments.map((deployment) => [deployment.id, detectMetricRegressions(telemetryByDeploymentId.get(deployment.id) ?? [])]),
);

export const deployments: Deployment[] = rawDeployments.map((deployment) => {
  const detected = (detectedByDeploymentId.get(deployment.id)?.length ?? 0) > 0;
  return { ...deployment, regressionDetected: detected };
});

const incidentOwners: Record<number, string> = { 284: "Sarah Chen", 271: "Emily Rodriguez", 256: "David Park" };
const incidentStatuses: Record<number, RegressionStatus> = { 284: "confirmed", 271: "investigating", 256: "resolved" };

export const regressions: Regression[] = deployments.flatMap((deployment) => {
  const matches = detectedByDeploymentId.get(deployment.id) ?? [];
  return matches.map((match, index) => ({
    id: deployment.id * 10 + index,
    service: deployment.service,
    deploymentId: deployment.id,
    detectedMetric: match.detectedMetric,
    beforeValue: Number(match.beforeValue.toFixed(2)),
    afterValue: Number(match.afterValue.toFixed(2)),
    percentageChange: match.percentageChange,
    detectedAt: new Date(Date.parse(deployment.deployedAt) + 10 * 60000).toISOString(),
    severity: match.severity,
    status: incidentStatuses[deployment.id] ?? "detected",
    assignedTo: incidentOwners[deployment.id],
  }));
});

export const services: Service[] = serviceDefinitions.map((definition) => {
  const serviceDeployments = deployments.filter((deployment) => deployment.service === definition.id);
  const latest = serviceDeployments.find((deployment) => deployment.status === "success") ?? serviceDeployments[0];
  const snapshots = latest ? getMetricSnapshots(latest.id) : [];
  const after = snapshots.slice((snapshots.findIndex((snapshot) => snapshot.deploymentMarker)) + 1);
  const mean = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  const errorRate = mean(after.map((snapshot) => snapshot.errorRate));
  const p95Latency = mean(after.map((snapshot) => snapshot.p95Latency));
  const regressionCount = regressions.filter((regression) => regression.service === definition.id && isOpenRegression(regression)).length;
  const recentHealth = errorRate >= 2 ? "critical" : errorRate >= 0.5 ? "degraded" : "healthy";

  return {
    ...definition, deploymentCount: serviceDeployments.length, recentHealth,
    regressionCount, errorRate: Number(errorRate.toFixed(2)), p95Latency: Math.round(p95Latency),
    recentDeployments: serviceDeployments.slice(0, 5),
  };
});

export const serviceHeatmapData = services.map((service) => ({
  id: service.id,
  name: service.name,
  health: Array.from({ length: 5 }, (_, dayOffset) => {
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    dayStart.setDate(dayStart.getDate() - (4 - dayOffset));
    const nextDay = new Date(dayStart.getTime() + 86400000);
    const activity = deployments.filter((deployment) => deployment.service === service.id && Date.parse(deployment.deployedAt) >= dayStart.getTime() && Date.parse(deployment.deployedAt) < nextDay.getTime());
    if (!activity.length) return null;
    const bad = activity.filter((deployment) => deployment.status !== "success" || deployment.regressionDetected).length;
    return Math.round(100 - (bad / activity.length) * 75);
  }),
}));

export const healthDays = Array.from({ length: 5 }, (_, index) => {
  const day = new Date();
  day.setDate(day.getDate() - (4 - index));
  return day.toLocaleDateString(undefined, { weekday: "short" });
});
export function healthClass(value: number): string {
  if (value >= 90) return "bg-spark";
  if (value >= 75) return "bg-ember";
  if (value >= 60) return "bg-burnt";
  if (value >= 40) return "bg-crimson";
  return "bg-crimson";
}
export function healthLabel(value: number): string {
  if (value >= 90) return "Healthy";
  if (value >= 75) return "Good";
  if (value >= 60) return "Degraded";
  if (value >= 40) return "Unhealthy";
  return "Critical";
}

export const overviewStats = [
  { id: "total-deployments", label: "Deployments", value: deployments.length.toLocaleString(), change: `${deployments.filter((item) => item.status === "success").length} successful`, trend: "up" as const },
  { id: "potential-regressions", label: "Open regressions", value: regressions.filter(isOpenRegression).length.toString(), change: `${new Set(regressions.filter(isOpenRegression).map((item) => item.deploymentId)).size} deployments`, trend: "down" as const },
  { id: "services-monitored", label: "Services monitored", value: services.length.toString(), change: `${services.filter((item) => item.recentHealth === "healthy").length} healthy`, trend: "up" as const },
];

export const recentDeployments = deployments.slice(0, 10);
export function isOpenRegression(regression: Regression): boolean {
  return regression.status !== "resolved" && regression.status !== "false-positive";
}
export function getDeploymentById(id: number): Deployment | undefined { return deployments.find((deployment) => deployment.id === id); }
export function getMetricSnapshots(deploymentId: number): MetricSnapshot[] {
  return (telemetryByDeploymentId.get(deploymentId) ?? []).map((snapshot) => ({ ...snapshot }));
}
export function getRegressionsByDeployment(deploymentId: number): Regression[] { return regressions.filter((regression) => regression.deploymentId === deploymentId); }
export function getServiceById(id: string): Service | undefined { return services.find((service) => service.id === id); }
