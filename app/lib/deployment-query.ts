import type { Deployment, DeploymentStatus, Regression, Service } from "./deployment-data";

export type DeploymentSortKey = "id" | "service" | "author" | "deployedAt" | "status";
export type SortDirection = "asc" | "desc";

export interface DeploymentQuery {
  search: string;
  status: DeploymentStatus | "all";
  service: string | "all";
  sortKey: DeploymentSortKey;
  direction: SortDirection;
}

export function filterAndSortDeployments(
  records: Deployment[],
  query: DeploymentQuery,
): Deployment[] {
  const needle = query.search.trim().toLocaleLowerCase();
  const filtered = records.filter((deployment) => {
    if (query.status !== "all" && deployment.status !== query.status) return false;
    if (query.service !== "all" && deployment.service !== query.service) return false;
    if (!needle) return true;

    const searchable = [
      deployment.id.toString(),
      deployment.service,
      deployment.author,
      deployment.commitSha,
      deployment.pr?.title ?? "",
      deployment.pr?.number.toString() ?? "",
    ];
    return searchable.some((value) => value.toLocaleLowerCase().includes(needle));
  });

  return filtered.sort((a, b) => {
    const left = a[query.sortKey];
    const right = b[query.sortKey];
    const comparison = typeof left === "number" && typeof right === "number"
      ? left - right
      : String(left).localeCompare(String(right));
    return query.direction === "asc" ? comparison : -comparison;
  });
}

export function parseDeploymentQuery(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d+$/.test(raw)) return null;
  const deploymentId = Number(raw);
  return Number.isSafeInteger(deploymentId) && deploymentId > 0 ? deploymentId : null;
}

export interface RegressionQueueGroup {
  service: Service;
  deployments: Regression[][];
}

export function groupRegressionQueue(
  allRegressions: Regression[],
  services: Service[],
): RegressionQueueGroup[] {
  return services.map((service) => {
    const serviceRegressions = allRegressions
      .filter((regression) => regression.service === service.id)
      .sort((a, b) => Date.parse(b.detectedAt) - Date.parse(a.detectedAt));
    const byDeployment = new Map<number, Regression[]>();

    for (const regression of serviceRegressions) {
      const existing = byDeployment.get(regression.deploymentId);
      if (existing) existing.push(regression);
      else byDeployment.set(regression.deploymentId, [regression]);
    }

    return { service, deployments: [...byDeployment.values()] };
  });
}
