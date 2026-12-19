import assert from "node:assert/strict";
import { test } from "node:test";
import { deployments, regressions, services } from "../app/lib/deployment-data";
import { getDataProvider } from "../app/lib/data-provider";

test("demo provider is the default and exposes the existing dashboard records", async () => {
  const previousMode = process.env.HEATRACE_DATA_MODE;
  const previousUrl = process.env.HEATRACE_API_BASE_URL;
  delete process.env.HEATRACE_DATA_MODE;
  delete process.env.HEATRACE_API_BASE_URL;
  try {
    const provider = getDataProvider();
    assert.equal(provider.mode, "demo");
    const data = await provider.getDashboardData();
    assert.equal(data.deployments.length, deployments.length);
    assert.equal(data.services.length, services.length);
    assert.equal(data.regressions.length, regressions.length);
    assert.deepEqual(await provider.getDeployment(284), deployments.find((item) => item.id === 284));
    assert.deepEqual(await provider.getMetricSnapshots(284), await provider.getMetricSnapshots(284));
  } finally {
    if (previousMode === undefined) delete process.env.HEATRACE_DATA_MODE;
    else process.env.HEATRACE_DATA_MODE = previousMode;
    if (previousUrl === undefined) delete process.env.HEATRACE_API_BASE_URL;
    else process.env.HEATRACE_API_BASE_URL = previousUrl;
  }
});
