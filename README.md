# Heatrace

Heatrace is an AI usage analytics app for importing normalized CSV usage events and exploring reported spend, tokens, activity, and provider/model/team breakdowns. It is built for product teams who need a small, auditable view of usage data without connecting a model provider account.

**Live app:** https://heatrace.vercel.app/ (deployment status may differ from this branch)

## Product workflow

1. Create an account or sign in with email and password. GitHub sign-in is optional.
2. Open the private workspace created for the account. Every new account receives a new workspace; existing unclaimed workspaces and their data remain untouched. Membership checks control access to imports and events, and the workspace cookie is only a selection preference.
3. Import a CSV using the documented columns below, or download the included synthetic example.
4. Review totals and daily trends, then filter by date, team, provider, or model.
5. Review import history, including accepted, duplicate, rejected, and synthetic-event counts.

The included example is generated and clearly labeled synthetic. It contains no customer or provider data. Deployment investigation screens remain available as a separate legacy demo and use simulated deployment/telemetry records.

## CSV format

Required columns: `event_id`, `occurred_at`, `provider`, `model`, `user_id`, `input_tokens`, `output_tokens`, and `cost`. Optional columns: `team`, `request_id`, and `heatrace_data_type`.

- `occurred_at` must be an ISO 8601 timestamp with an explicit timezone.
- Token counts must be non-negative whole numbers within PostgreSQL's integer range.
- `cost` is the reported cost in USD, up to six decimal places. Heatrace does not estimate provider pricing.
- CSV supports quoted commas, escaped quotes, and multiline fields. Each upload is limited to 5 MB and 10,000 data rows.
- Re-imported events are deduplicated within a workspace. The identity uses event ID, timestamp, provider, model, user, team, request ID, tokens, and cost.
- Include `heatrace_data_type` with the value `synthetic` on every row to mark a sample import. The marker is saved with import history and surfaced in analytics.

Download the sample at [`public/examples/heatrace-synthetic-usage.csv`](public/examples/heatrace-synthetic-usage.csv).

## Screenshots

These screenshots show the working AI usage analytics app after importing the included, clearly labeled synthetic CSV. The values are generated sample data, not customer activity.

![Heatrace workspace usage overview with database-backed metrics and filters](public/screenshots/usage-overview.png)

![Heatrace CSV import screen and persisted import history](public/screenshots/usage-imports.png)

## Architecture

```mermaid
flowchart LR
  B[Browser] --> N[Next.js App Router]
  N --> A[Auth.js credentials or optional GitHub]
  N --> W[Workspace membership check]
  W --> P[CSV validation and normalization]
  P --> D[Neon Postgres]
  D --> Q[Workspace-scoped analytics queries]
  Q --> N
```

- Next.js 16 App Router and React 19 render server-side pages and authenticated API routes.
- Auth.js uses persistent JWT sessions. Passwords are scrypt-hashed. Optional GitHub OAuth authenticates identity only; it does not install an app or ingest repository data.
- Drizzle ORM connects to Neon Postgres. Users, workspaces, memberships, import records, login attempts, and normalized usage events are stored in PostgreSQL.
- Workspace ownership is enforced using the authenticated user's membership on server requests. A workspace-selection cookie is only a preference, not an authorization check.
- CSV imports are validated before writes. Import history and event inserts are committed atomically; duplicate events are handled by a unique workspace-scoped key.

## Metrics and limitations

- **Reported spend** sums the `cost` values in imported rows. Amounts are not recalculated from provider price lists.
- **Tokens** sum imported input and output token counts.
- **Active users** counts distinct non-empty `user_id` values in the selected period. It is a data-derived count, not a count of provisioned accounts.
- Trends group event timestamps by UTC day. The previous-period active-user comparison uses a window of the same length immediately before the selected range.
- Aggregates depend on the completeness and consistency of uploaded data. Heatrace currently has no direct provider integrations, streaming ingestion, invitations, or alerting.
- The deployment demo uses generated examples and simple percentage-change signals; it is not connected to repositories or observability providers.

## Local setup

Requirements: Node.js 20.9 or newer, npm, and a Neon Postgres database.

```bash
npm ci
cp .env.example .env.local
```

Set these required values in `.env.local`:

- `DATABASE_URL`: Neon pooled connection string for application queries.
- `DATABASE_URL_UNPOOLED`: Neon direct connection string used by Drizzle migrations.
- `AUTH_SECRET`: unique high-entropy Auth.js secret. Generate one with `npx auth secret`.

Optional values:

- `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET` enable GitHub sign-in. Set the OAuth callback to `http://localhost:3000/api/auth/callback/github`.
- Set `AUTH_TRUST_HOST=true` only when self-hosting behind a reverse proxy you control and trust. Vercel is detected automatically.

Run migrations and start the app:

```bash
npm run db:migrate
npm run dev
```

Open http://localhost:3000. Each account receives a new private workspace. Existing workspaces and their imports remain unchanged.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Deployment

Deploy with the standard Next.js settings for Vercel or another Node-compatible host. Configure `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, and `AUTH_SECRET` in the host's encrypted environment settings. Apply migrations to the intended database branch with `npm run db:migrate` before serving the updated app. Keep secrets out of source control. Set the GitHub callback URL to `https://<your-domain>/api/auth/callback/github` if enabling GitHub sign-in.

## Current scope

Heatrace provides password and optional GitHub authentication, workspace membership and switching, CSV-based usage imports, import history, filters, and analytics. Workspace invitations, direct provider ingestion, scheduled synchronization, budgets, and alerts are not implemented. The legacy deployment demo is separate and uses simulated data.
