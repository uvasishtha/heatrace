import assert from "node:assert/strict";
import { test } from "node:test";
import {
  compareMetricSnapshots,
  detectMetricRegressions,
  deployments,
  getDeploymentById,
  getMetricSnapshots,
  getRegressionsByDeployment,
  getServiceById,
  healthDays,
  healthClass,
  isOpenRegression,
  overviewStats,
  regressions,
  serviceHeatmapData,
  services,
  type MetricSnapshot,
} from "../app/lib/deployment-data";
import {
  filterAndSortDeployments,
  groupRegressionQueue,
  parseDeploymentQuery,
} from "../app/lib/deployment-query";

function metricSnapshots({
  errorBefore = 1,
  errorAfter = errorBefore,
  latencyBefore = 100,
  latencyAfter = latencyBefore,
  errors5xxBefore = 10,
  errors5xxAfter = errors5xxBefore,
}: {
  errorBefore?: number;
  errorAfter?: number;
  latencyBefore?: number;
  latencyAfter?: number;
  errors5xxBefore?: number;
  errors5xxAfter?: number;
} = {}): MetricSnapshot[] {
  const point = (timestamp: string, errorRate: number, p95Latency: number, http5xx: number): MetricSnapshot => ({
    timestamp,
    errorRate,
    p95Latency,
    http5xx,
    throughput: 100,
  });
  return [
    point("before-1", errorBefore, latencyBefore, errors5xxBefore),
    point("before-2", errorBefore, latencyBefore, errors5xxBefore),
    { ...point("deploy", errorBefore, latencyBefore, errors5xxBefore), deploymentMarker: true },
    point("after-1", errorAfter, latencyAfter, errors5xxAfter),
    point("after-2", errorAfter, latencyAfter, errors5xxAfter),
  ];
}

test("featured deployment telemetry is repeatable and has one deployment marker", () => {
  for (const id of [284, 271, 256]) {
    const snapshots = getMetricSnapshots(id);
    assert.deepEqual(getMetricSnapshots(id), snapshots);
    assert.equal(snapshots.filter((snapshot) => snapshot.deploymentMarker).length, 1);
    assert.equal(snapshots.findIndex((snapshot) => snapshot.deploymentMarker), 12);
    assert.equal(snapshots.length, 25);
  }
});

test("regression detection compares real averages before and after the marker", () => {
  const snapshots = metricSnapshots({
    errorBefore: 2,
    errorAfter: 3,
    latencyBefore: 100,
    latencyAfter: 150,
    errors5xxBefore: 10,
    errors5xxAfter: 20,
  });
  const detections = detectMetricRegressions(snapshots);
  assert.deepEqual(detections.map(({ detectedMetric, percentageChange }) => [detectedMetric, percentageChange]), [
    ["error-rate", 50],
    ["p95-latency", 50],
    ["http-5xx", 100],
  ]);
  assert.deepEqual(compareMetricSnapshots(snapshots, "errorRate"), {
    beforeValue: 2,
    afterValue: 3,
    percentageChange: 50,
  });
});

test("neutral, falling, or malformed telemetry does not raise regressions", () => {
  assert.deepEqual(detectMetricRegressions(metricSnapshots()), []);
  assert.deepEqual(detectMetricRegressions(metricSnapshots({ errorBefore: 2, errorAfter: 1 })), []);
  assert.equal(compareMetricSnapshots(metricSnapshots().filter((snapshot) => !snapshot.deploymentMarker), "errorRate"), null);
  assert.deepEqual(detectMetricRegressions([
    ...metricSnapshots(),
    { ...metricSnapshots()[2] },
  ]), []);
});

test("stored signals and deployment flags come from the same telemetry comparisons", () => {
  for (const deployment of deployments) {
    const signals = getRegressionsByDeployment(deployment.id);
    assert.equal(deployment.regressionDetected, signals.length > 0, `deployment ${deployment.id}`);

    const snapshots = getMetricSnapshots(deployment.id);
    for (const signal of signals) {
      const key = signal.detectedMetric === "error-rate"
        ? "errorRate"
        : signal.detectedMetric === "p95-latency" ? "p95Latency" : "http5xx";
      const comparison = compareMetricSnapshots(snapshots, key);
      assert.ok(comparison);
      assert.equal(signal.percentageChange, comparison.percentageChange);
      assert.equal(signal.beforeValue, Number(comparison.beforeValue.toFixed(2)));
      assert.equal(signal.afterValue, Number(comparison.afterValue.toFixed(2)));
    }
  }

  for (const id of [284, 271, 256]) {
    assert.equal(getRegressionsByDeployment(id).length, 3);
  }
});

test("service summaries, overview counts, and health grid derive from deployments", () => {
  assert.equal(services.reduce((sum, service) => sum + service.deploymentCount, 0), deployments.length);
  assert.equal(overviewStats.find((stat) => stat.id === "total-deployments")?.value, String(deployments.length));
  assert.equal(
    Number(overviewStats.find((stat) => stat.id === "potential-regressions")?.value),
    regressions.filter(isOpenRegression).length,
  );
  assert.equal(serviceHeatmapData.length, services.length);
  assert.equal(serviceHeatmapData.every((service) => service.health.length === healthDays.length), true);
  assert.notEqual(healthClass(25), "bg-char-2");

  for (const service of services) {
    const successful = deployments
      .filter((deployment) => deployment.service === service.id && deployment.status === "success")
      .sort((a, b) => Date.parse(b.deployedAt) - Date.parse(a.deployedAt));
    assert.ok(successful.length > 0);
    const latestSnapshots = getMetricSnapshots(successful[0].id);
    const marker = latestSnapshots.findIndex((snapshot) => snapshot.deploymentMarker);
    const after = latestSnapshots.slice(marker + 1);
    const meanErrorRate = after.reduce((sum, snapshot) => sum + snapshot.errorRate, 0) / after.length;
    const meanLatency = after.reduce((sum, snapshot) => sum + snapshot.p95Latency, 0) / after.length;
    assert.equal(service.errorRate, Number(meanErrorRate.toFixed(2)));
    assert.equal(service.p95Latency, Math.round(meanLatency));
    assert.equal(service.regressionCount, regressions.filter((regression) => regression.service === service.id && isOpenRegression(regression)).length);
  }
});

test("deployment filters search IDs and metadata and sort without mutating source records", () => {
  const originalIds = deployments.map((deployment) => deployment.id);
  const idMatch = filterAndSortDeployments(deployments, {
    search: "284", status: "all", service: "all", sortKey: "id", direction: "asc",
  });
  assert.deepEqual(idMatch.map((deployment) => deployment.id), [284]);

  const service = deployments[0].service;
  const byServiceAndStatus = filterAndSortDeployments(deployments, {
    search: "", status: "success", service, sortKey: "id", direction: "desc",
  });
  assert.ok(byServiceAndStatus.length > 0);
  assert.equal(byServiceAndStatus.every((deployment) => deployment.status === "success" && deployment.service === service), true);
  assert.equal(byServiceAndStatus[0].id > byServiceAndStatus.at(-1)!.id, true);

  const prDeployment = deployments.find((deployment) => deployment.pr !== null);
  assert.ok(prDeployment?.pr);
  assert.equal(filterAndSortDeployments(deployments, {
    search: prDeployment.pr.title.slice(0, 12).toLocaleUpperCase(),
    status: "all", service: "all", sortKey: "id", direction: "asc",
  }).some((deployment) => deployment.id === prDeployment.id), true);
  assert.deepEqual(deployments.map((deployment) => deployment.id), originalIds);
});

test("regression links resolve for open and resolved deployments", () => {
  const groups = groupRegressionQueue(regressions, services);
  for (const id of [284, 271, 256]) {
    const deploymentId = parseDeploymentQuery(String(id));
    assert.equal(deploymentId, id);
    assert.ok(getDeploymentById(deploymentId));
    const service = getServiceById(getDeploymentById(deploymentId)!.service);
    assert.ok(service);
    const queueGroup = groups.find((group) => group.service.id === service.id);
    assert.ok(queueGroup?.deployments.some((items) => items.some((item) => item.deploymentId === id)));
  }
  assert.ok(getRegressionsByDeployment(256).every((regression) => regression.status === "resolved"));
  assert.equal(parseDeploymentQuery("not-a-number"), null);
  assert.equal(parseDeploymentQuery("0"), null);
  assert.equal(parseDeploymentQuery(["271", "284"]), 271);
});
