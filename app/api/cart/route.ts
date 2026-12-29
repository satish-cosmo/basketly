import { createClient } from "@supabase/supabase-js";
import { limitRequests } from "../../../lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  uid: z.uuid(),
  changes: z
    .array(
      z.object({
        id: z.uuid(),
        mode: z.enum(["import", "delta"]),
        items: z.record(
          z.string().regex(/^(0|[1-9]\d{0,5})$/),
          z.int().min(-9999).max(9999),
        ),
      }),
    )
    .max(64),
});
export async function POST(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (
    process.env.BASKETLY_LIVE !== "true" ||
    !token ||
    req.headers.get("origin") !== process.env.SITE_URL ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 403 });
  const limited = await limitRequests(req, "sync");
  if (limited) return limited;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const db = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: "Bearer " + token } },
    },
  );
  const { data, error } = await db.rpc("sync_cart", {
    account_id: parsed.data.uid,
    changes: parsed.data.changes,
  });
  if (error)
    return new Response(null, {
      status: error.code === "PGRST303" ? 401 : 409,
    });
  return NextResponse.json(data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
