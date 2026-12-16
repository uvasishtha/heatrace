# Heatrace

Heatrace is a deployment intelligence demo for investigating whether a release may have affected production health. It brings deployment metadata, simulated service telemetry, and regression signals into one focused workflow.

**Live demo:** https://heatrace.vercel.app/

## MVP workflow

1. Review deployment volume, service health, and recent releases on the overview.
2. Search, filter, and sort deployments to find a release.
3. Open an investigation to compare generated error rate, p95 latency, HTTP 5xx, and throughput around its deployment marker.
4. Review detected metric changes in the regression queue and open the related deployment or service history.

All deployment, service, and regression screens use the same in-process demo dataset. The app does not connect to production repositories or observability providers.

## Architecture

- **Next.js App Router and React Server Components** render the overview, deployment investigations, service pages, and regression queue.
- **`app/lib/deployment-data.ts`** defines service metadata, generates a stable set of demo deployment records, creates deterministic telemetry around each deployment, detects metric regressions, and derives dashboard and service summaries from those records.
- **Client components** handle deployment search, filtering, sorting, and active navigation styles. Most screen data and analytics are generated on the server.
- **Auth.js GitHub OAuth** is optional and only authenticates a user. It does not install a GitHub App or grant Heatrace repository ingestion access.

The demo uses generated records rather than a database. Timestamps are relative to the time the server process loads the dataset, so the demonstration stays recent without external services. The three featured incidents (deployments 284, 271, and 256) have deliberately elevated telemetry to make the investigation workflow easy to explore. Regression indicators are calculated from those same metric snapshots using simple percentage-change thresholds; they are illustrative signals, not an alerting system.

```mermaid
flowchart LR
  D[Simulated deployments] --> T[Generated metric snapshots]
  T --> R[Regression thresholds]
  D --> S[Derived service and overview summaries]
  R --> S
  D --> I[Deployment investigations]
  T --> I
  R --> Q[Regression queue]
  S --> O[Overview and service pages]
```

## Run locally

Requirements: Node.js 20.9 or newer and npm.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. The public demo works without credentials.

### Optional GitHub sign-in

1. Copy `.env.example` to `.env.local`.
2. Create a GitHub OAuth App and set its callback URL to `http://localhost:3000/api/auth/callback/github`.
3. Set `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, and `AUTH_SECRET` in `.env.local`. Generate the Auth.js secret with `npx auth secret`.

For production, register the callback `https://<your-domain>/api/auth/callback/github` and set the same variables in the hosting provider’s environment settings. Keep the OAuth client secret and Auth.js secret server-side. Sign-in is optional and does not change the public demo data.

## Build and deploy

Use the committed lockfile for repeatable installs. To validate and run a production build locally:

```bash
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
npm run start
```

The test command uses Node's built-in test runner and TypeScript to check the generated records, telemetry comparison thresholds, overview and service summaries, deployment filters/sorting, and regression queue links. It does not require a browser, database, or additional test package.

The app can be deployed to Vercel with the repository’s default Next.js build settings. No database, API credentials, background worker, or other infrastructure is required. Set the optional `AUTH_*` variables only if GitHub sign-in is wanted.

## Scope and limitations

- Deployment and pull request metadata are generated examples, not fetched from GitHub.
- Telemetry is simulated, not fetched from Datadog or another monitoring service.
- There is no persistent workspace, webhook ingestion, alert delivery, team management, or role-based access control.
- GitHub OAuth verifies identity only; repository access and installation flows are not implemented.
- Regression thresholds are intentionally simple and exist to demonstrate the investigation path, not production detection quality.
