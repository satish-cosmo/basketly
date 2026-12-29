import type { NextRequest } from "next/server";
import { policy } from "./rate-policy";

export async function limitRequests(
  req: NextRequest,
  action: string,
  email = "",
) {
  if (process.env.BASKETLY_LIVE !== "true" || action === "logout") return;
  const ip = process.env.VERCEL
    ? (
        req.headers.get("x-vercel-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        ""
      )
        .split(",")[0]
        .trim()
    : "";
  const session = req.cookies.get("session")?.value || "";
  const secret = process.env.BASKETLY_RATE_KEY?.trim();
  const key = process.env.SUPABASE_ANON_KEY;
  try {
    if (!secret || !key) throw Error();
    const limits = policy(action, ip, session, email, secret);
    const res = await fetch(
      process.env.SUPABASE_URL + "/rest/v1/rpc/consume_limits",
      {
        method: "POST",
        headers: { apikey: key, "Content-Type": "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
        body: JSON.stringify({ proof: secret, limits }),
      },
    );
    if (!res.ok) throw Error();
    const retry = await res.json();
    if (!Number.isInteger(retry) || retry < 0) throw Error();
    if (retry > 0)
      return Response.json(
        { error: "Please wait " + retry + " seconds before retrying." },
        {
          status: 429,
          headers: {
            "Retry-After": String(retry),
            "Cache-Control": "no-store",
          },
        },
      );
  } catch {
    if (action === "read") return;
    return Response.json(
      { error: "Service temporarily unavailable. Please retry shortly." },
      {
        status: 503,
        headers: { "Retry-After": "10", "Cache-Control": "no-store" },
      },
    );
  }
}
