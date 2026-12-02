# Heatrace

> Deployment intelligence for engineering teams.

Heatrace connects **GitHub deployment activity with Datadog production telemetry** to help engineering teams identify and investigate potential production regressions.

Instead of viewing code changes and production metrics separately, Heatrace correlates deployments with changes in error rates, latency, and other service-level metrics.

**Site:** https://heatrace.vercel.app/

## MVP

- 🚀 **Deployment Tracking** — visualize GitHub deployments, pull requests, commits, and code changes
- 📊 **Telemetry Correlation** — connect deployments with Datadog production metrics
- 🚨 **Regression Detection** — identify significant changes in error rates, latency, and HTTP 5xx responses after deployments
- 🔎 **Deployment Drill-downs** — investigate code changes alongside their production impact
- 🔥 **Service Health** — visualize service health and deployment activity across time

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- PostgreSQL
- GitHub REST API
- Datadog API
- Python
- GitHub Actions
- Vercel

## Demo

The public demo is available without signing in. It uses generated GitHub deployment metadata and simulated Datadog-like telemetry; no external APIs or credentials are used.

Try the investigation flow: open the overview, choose **Explore an incident**, then compare the deployment metadata with the before/after metric traces. Deployment search and filters, service pages, and the regression queue are also available.

GitHub OAuth, GitHub App webhooks, Datadog ingestion, and persistent workspace settings are planned and are not implemented in this demo.

## Development

No environment variables or API credentials are required to run the simulated demo locally.

```bash
npm install
npm run dev
```
