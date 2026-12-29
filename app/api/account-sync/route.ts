import { createClient } from "@supabase/supabase-js";
import { limitRequests } from "../../../lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { mergeAccount, type AccountData } from "../../../lib/account-data";

const slug = z.string().regex(/^[a-z0-9-]{1,100}$/);
const profile = z.object({
  name: z.string().max(50),
  wish: z.array(z.int().min(0).max(999999)).max(10000),
  addresses: z.array(z.string().max(400)).max(100),
});
const kitchen = z.object({
  pantry: z.record(
    z.string().regex(/^\d{1,3}$/),
    z.object({
      qty: z.number().positive().max(1000000).optional(),
      unit: z.enum(["pcs", "pack", "g", "kg", "ml", "L"]).optional(),
      expiry: z.union([z.iso.date(), z.literal("")]).optional(),
    }),
  ),
  exclude: z.array(z.int().min(0).max(999)).max(500),
  saved: z.array(slug).max(200),
  history: z.record(slug, z.int().nonnegative()),
});
const part = profile.extend({ kitchen }).partial();
const schema = z.object({
  uid: z.uuid(),
  changes: z
    .array(
      z.object({
        id: z.uuid(),
        before: part,
        after: part,
        importing: z.boolean().optional(),
      }),
    )
    .max(16),
});

export async function POST(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  const fail = (status: number) => new Response(null, { status });
  if (
    process.env.BASKETLY_LIVE !== "true" ||
    !token ||
    req.headers.get("origin") !== process.env.SITE_URL ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail(403);
  const limited = await limitRequests(req, "sync");
  if (limited) return limited;
  const input = schema.safeParse(await req.json().catch(() => null));
  if (!input.success) return fail(400);
  const { uid, changes } = input.data;
  const db = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: "Bearer " + token } },
    },
  );
  const { data: identity } = await db.auth.getClaims(token);
  if (identity?.claims.sub !== uid) return fail(401);
  // Owner RLS applies to reads and writes. Retry against the winning version on concurrent edits.
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: row, error } = await db
      .from("user_pantry")
      .select("contents,profile,applied,revision")
      .eq("owner", uid)
      .maybeSingle();
    if (error) return fail(401);
    let data: AccountData = {
      ...profile.parse({ name: "", wish: [], addresses: [], ...row?.profile }),
      kitchen: kitchen.parse(
        row?.contents ?? { pantry: {}, saved: [], history: {}, exclude: [] },
      ),
    };
    const applied: string[] = row?.applied || [];
    let changed = false;
    for (const change of changes) {
      if (applied.includes(change.id)) continue;
      data = mergeAccount(data, change);
      applied.push(change.id);
      changed = true;
    }
    if (changed) {
      const { kitchen: contents, ...details } = data;
      if (
        !profile.safeParse(details).success ||
        !kitchen.safeParse(contents).success
      )
        return fail(400);
      const values = {
        profile: details,
        contents,
        applied: applied.slice(-128),
      };
      const result = row
        ? await db
            .from("user_pantry")
            .update(values)
            .eq("owner", uid)
            .eq("revision", row.revision)
            .select("revision")
            .maybeSingle()
        : await db
            .from("user_pantry")
            .insert({ owner: uid, ...values })
            .select("revision")
            .single();
      if (result.error?.code === "23505" || (!result.error && !result.data))
        continue;
      if (result.error) return fail(409);
    }
    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  return fail(409);
}
