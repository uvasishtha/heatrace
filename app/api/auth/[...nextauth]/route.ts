import { handlers } from "@/auth";

const authConfigured = Boolean(process.env.AUTH_SECRET);

function oauthUnavailable() {
  return Response.json(
    { error: "GitHub OAuth is not configured for this deployment." },
    { status: 503 },
  );
}

export const GET = authConfigured ? handlers.GET : oauthUnavailable;
export const POST = authConfigured ? handlers.POST : oauthUnavailable;
