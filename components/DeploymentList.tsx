"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Deployment, DeploymentStatus } from "@/app/lib/deployment-data";
import {
  filterAndSortDeployments,
  type DeploymentSortKey,
  type SortDirection,
} from "@/app/lib/deployment-query";

const STATUSES: (DeploymentStatus | "all")[] = ["all", "success", "failed", "pending", "rolled-back"];

function StatusBadge({ status }: { status: DeploymentStatus }) {
  const styles: Record<DeploymentStatus, string> = {
    success: "bg-spark/10 text-spark border-spark/30",
    failed: "bg-crimson/10 text-crimson border-crimson/30",
    pending: "bg-ember/10 text-ember border-ember/30",
    "rolled-back": "bg-ash-dim/10 text-ash-dim border-ash-dim/30",
  };
  return (
    <span className={`border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${styles[status]}`}>
      {status}
    </span>
  );
}

function SortHeading({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
}: {
  label: string;
  sortKey: DeploymentSortKey;
  activeKey: DeploymentSortKey;
  direction: SortDirection;
  onSort: (key: DeploymentSortKey) => void;
}) {
  const active = activeKey === sortKey;
  return (
    <th scope="col" aria-sort={active ? (direction === "asc" ? "ascending" : "descending") : "none"} className="px-4 py-3 font-medium">
      <button type="button" onClick={() => onSort(sortKey)} className="hover:text-bone focus-visible:outline focus-visible:outline-1 focus-visible:outline-ember">
        {label} {active && (direction === "asc" ? "↑" : "↓")}
      </button>
    </th>
  );
}

export default function DeploymentList({ deployments }: { deployments: Deployment[] }) {
  const [statusFilter, setStatusFilter] = useState<DeploymentStatus | "all">("all");
  const [serviceFilter, setServiceFilter] = useState<string | "all">("all");
  const [search, setSearch] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: DeploymentSortKey; direction: SortDirection }>({ key: "deployedAt", direction: "desc" });
  const services = useMemo(() => [...new Set(deployments.map((deployment) => deployment.service))].sort(), [deployments]);
  const filteredDeployments = useMemo(() => filterAndSortDeployments(deployments, {
    search,
    status: statusFilter,
    service: serviceFilter,
    sortKey: sortConfig.key,
    direction: sortConfig.direction,
  }), [deployments, search, statusFilter, serviceFilter, sortConfig]);

  const handleSort = (key: DeploymentSortKey) => {
    setSortConfig((previous) => ({
      key,
      direction: previous.key === key && previous.direction === "asc" ? "desc" : "asc",
    }));
  };

  return (
    <>
      <div className="mb-6 border border-line bg-char p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative">
              <label htmlFor="deployment-search" className="sr-only">Search deployments</label>
              <input
                id="deployment-search"
                type="search"
                placeholder="Search ID, service, author, PR, or commit"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-64 border border-line bg-char-2 py-2 pl-10 pr-4 text-sm text-bone placeholder-ash-dim focus:border-ember focus:outline-none focus:ring-1 focus:ring-ember"
              />
              <svg aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ash-dim" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            <label className="sr-only" htmlFor="deployment-service-filter">Filter by service</label>
            <select
              id="deployment-service-filter"
              value={serviceFilter}
              onChange={(event) => setServiceFilter(event.target.value)}
              className="border border-line bg-char-2 px-3 py-2 text-sm text-bone focus:border-ember focus:outline-none focus:ring-1 focus:ring-ember"
            >
              <option value="all">All services</option>
              {services.map((service) => <option key={service} value={service}>{service}</option>)}
            </select>

            <label className="sr-only" htmlFor="deployment-status-filter">Filter by status</label>
            <select
              id="deployment-status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as DeploymentStatus | "all")}
              className="border border-line bg-char-2 px-3 py-2 text-sm text-bone focus:border-ember focus:outline-none focus:ring-1 focus:ring-ember"
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status === "all" ? "All statuses" : status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <p aria-live="polite" className="text-sm text-ash-dim">
            {filteredDeployments.length} of {deployments.length} deployments
          </p>
        </div>
      </div>

      <div className="overflow-hidden border border-line bg-char">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-char-2 text-[10px] uppercase tracking-wider text-ash-dim">
                <SortHeading label="ID" sortKey="id" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} />
                <SortHeading label="Service" sortKey="service" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} />
                <SortHeading label="Author" sortKey="author" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} />
                <th scope="col" className="px-4 py-3 font-medium">PR / Commit</th>
                <SortHeading label="Deployed" sortKey="deployedAt" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} />
                <th scope="col" className="px-4 py-3 font-medium">Changes</th>
                <SortHeading label="Status" sortKey="status" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} />
                <th scope="col" className="px-4 py-3 font-medium">Regression</th>
                <th scope="col" className="px-4 py-3 font-medium">Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredDeployments.map((deployment) => (
                <tr key={deployment.id} className="transition-colors hover:bg-char-1">
                  <td className="px-4 py-3 font-mono"><Link href={`/deployments/${deployment.id}`} className="text-ash-dim underline-offset-2 hover:text-spark hover:underline">#{deployment.id}</Link></td>
                  <td className="px-4 py-3"><Link href={`/services/${deployment.service}`} className="font-medium text-bone hover:text-spark">{deployment.service}</Link></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-char text-[10px] font-medium text-ash">{deployment.authorAvatar}</span>
                      <span className="text-ash">{deployment.author}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {deployment.pr ? (
                      <a href={deployment.pr.url} target="_blank" rel="noopener noreferrer" className="text-ash underline underline-offset-2 hover:text-bone">PR #{deployment.pr.number}</a>
                    ) : <span className="font-mono text-ash-dim">{deployment.commitSha}</span>}
                  </td>
                  <td className="px-4 py-3 text-ash-dim"><Link href={`/deployments/${deployment.id}`} className="hover:text-bone">{new Date(deployment.deployedAt).toLocaleString()}</Link></td>
                  <td className="px-4 py-3 text-ash">{deployment.filesChanged} files · +{deployment.linesAdded}/-{deployment.linesRemoved}</td>
                  <td className="px-4 py-3"><StatusBadge status={deployment.status} /></td>
                  <td className="px-4 py-3">
                    {deployment.regressionDetected ? (
                      <Link href={`/regressions?deployment=${deployment.id}`} className="border border-crimson/30 bg-crimson/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-crimson hover:bg-crimson/20">Detected</Link>
                    ) : <span className="text-ash-dim">—</span>}
                  </td>
                  <td className="px-4 py-3"><Link href={`/deployments/${deployment.id}`} className="text-xs text-spark hover:text-bone">Investigate →</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredDeployments.length === 0 && (
          <div role="status" className="p-12 text-center text-ash-dim">No deployments match the current filters.</div>
        )}
      </div>
    </>
  );
}
