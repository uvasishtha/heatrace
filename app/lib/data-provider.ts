import * as demo from "./deployment-data";
import type { Deployment, MetricSnapshot, Regression, Service } from "./deployment-data";

export interface DashboardData {
  deployments: Deployment[];
  services: Service[];
  regressions: Regression[];
  overviewStats: typeof demo.overviewStats;
  recentDeployments: Deployment[];
  serviceHeatmapData: typeof demo.serviceHeatmapData;
  healthDays: string[];
  getMetricSnapshots(deploymentId: number): Promise<MetricSnapshot[]>;
}

export interface DataProvider {
  readonly mode: "demo" | "live";
  getDashboardData(): Promise<DashboardData>;
  getDeployment(id: number): Promise<Deployment | undefined>;
  getService(id: string): Promise<Service | undefined>;
  getMetricSnapshots(deploymentId: number): Promise<MetricSnapshot[]>;
}

export class DataProviderError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "DataProviderError";
  }
}

const demoProvider: DataProvider = {
  mode: "demo",
  async getDashboardData() {
    return {
      deployments: demo.deployments,
      services: demo.services,
      regressions: demo.regressions,
      overviewStats: demo.overviewStats,
      recentDeployments: demo.recentDeployments,
      serviceHeatmapData: demo.serviceHeatmapData,
      healthDays: demo.healthDays,
      getMetricSnapshots: (id: number) => demoProvider.getMetricSnapshots(id),
    };
  },
  async getDeployment(id) { return demo.getDeploymentById(id); },
  async getService(id) { return demo.getServiceById(id); },
  async getMetricSnapshots(id) { return demo.getMetricSnapshots(id); },
};

/** Live API contract: GET /dashboard, /deployments/:id, /services/:id,
 * and /deployments/:id/metrics return the corresponding shared domain types.
 */
class LiveApiProvider implements DataProvider {
  readonly mode = "live" as const;
  constructor(private readonly baseUrl: string) {}

  private async request<T>(path: string): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl.replace(/\/$/, "")}${path}`, { cache: "no-store" });
    } catch (error) {
      throw new DataProviderError(`Live data request failed for ${path}: network error`, { cause: error });
    }
    if (!response.ok) throw new DataProviderError(`Live data request failed for ${path}: HTTP ${response.status}`);
    try { return await response.json() as T; }
    catch (error) { throw new DataProviderError(`Live data response for ${path} was not valid JSON`, { cause: error }); }
  }

  async getDashboardData() {
    const data = await this.request<Omit<DashboardData, "getMetricSnapshots">>("/dashboard");
    return { ...data, getMetricSnapshots: (id: number) => this.getMetricSnapshots(id) };
  }
  async getDeployment(id: number) { return this.request<Deployment | undefined>(`/deployments/${id}`); }
  async getService(id: string) { return this.request<Service | undefined>(`/services/${encodeURIComponent(id)}`); }
  getMetricSnapshots(id: number) { return this.request<MetricSnapshot[]>(`/deployments/${id}/metrics`); }
}

export function getDataProvider(): DataProvider {
  const mode = process.env.HEATRACE_DATA_MODE ?? "demo";
  if (mode === "demo") return demoProvider;
  if (mode !== "live") throw new DataProviderError(`Invalid HEATRACE_DATA_MODE: ${mode}`);
  const baseUrl = process.env.HEATRACE_API_BASE_URL;
  if (!baseUrl) throw new DataProviderError("HEATRACE_API_BASE_URL is required when HEATRACE_DATA_MODE=live");
  return new LiveApiProvider(baseUrl);
}
