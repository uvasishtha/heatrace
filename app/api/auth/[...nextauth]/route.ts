import { handlers } from "@/auth";

const oauthConfigured = Boolean(
  process.env.AUTH_SECRET &&
    process.env.AUTH_GITHUB_ID &&
    process.env.AUTH_GITHUB_SECRET,
);

function oauthUnavailable() {
  return Response.json(
    { error: "GitHub OAuth is not configured for this deployment." },
    { status: 503 },
  );
}

export const GET = oauthConfigured ? handlers.GET : oauthUnavailable;
export const POST = oauthConfigured ? handlers.POST : oauthUnavailable;
