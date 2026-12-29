import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { randomUUID, createHash } from "node:crypto";
import { policy } from "../lib/rate-policy.ts";
test("distributed limits separate actions, accounts, and reset windows", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon;create role authenticated;");
    await db.exec(
      readFileSync("supabase/migrations/008_rate_limits.sql", "utf8"),
    );
    const key = randomUUID();
    await db.query(
      "insert into basketly_private.limiter_config(digest) values($1)",
      [createHash("sha256").update(key).digest()],
    );
    await db.exec("set role anon");
    const rules = (
      action,
      session = "session",
      email = "someone@example.org",
    ) => policy(action, "192.0.2.5", session, email, key);
    const hit = async (rules, proof = key) =>
      (
        await db.query("select consume_limits($1,$2::jsonb) as retry", [
          proof,
          JSON.stringify(rules),
        ])
      ).rows[0].retry;
    await assert.rejects(hit(rules("login"), randomUUID()));
    await assert.rejects(
      db.query("select * from basketly_private.rate_buckets"),
    );
    assert.equal(await hit(rules("signup")), 0);
    assert.ok((await hit(rules("resend", "other", "Someone@Example.org"))) > 0);
    assert.equal(await hit(rules("resend", "other", "another@example.org")), 0);
    for (let i = 0; i < 10; i++)
      assert.equal(await hit(rules("login", String(i))), 0);
    assert.ok((await hit(rules("login"))) > 0);
    assert.equal(await hit(rules("sync")), 0);
    assert.equal(await hit(rules("order")), 0);
    assert.equal(await hit(rules("vision")), 0);
    assert.ok((await hit(rules("vision"))) > 0);
    await db.exec(
      "reset role;update basketly_private.rate_buckets set reset_at=now()-interval '1 second';set role anon",
    );
    assert.equal(await hit(rules("login")), 0);
    assert.equal(await hit(rules("vision")), 0);
  } finally {
    await db.close();
  }
});
