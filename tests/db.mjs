import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
test("postgres order lifecycle and idempotency", async () => {
  const db = new PGlite();
  await db.exec(
    "create schema auth;create function auth.jwt() returns jsonb language sql as $fn$select jsonb_build_object('aal',current_setting('test.aal',true))$fn$;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as 'select null::uuid';create role anon;create role authenticated;create role service_role;",
  );
  for (const f of [
    "migrations/001_shop",
    "migrations/002_kitchen",
    "migrations/003_customer",
    "migrations/004_cart",
    "migrations/005_account_sync",
    "migrations/006_admin",
    "migrations/007_admin_mfa",
    "seed",
  ])
    await db.exec(readFileSync("supabase/" + f + ".sql", "utf8"));
  const uid = crypto.randomUUID(),
    id = crypto.randomUUID();
  await db.query("insert into auth.users values ($1)", [uid]);
  await db.query("insert into user_pantry values ($1,'{}')", [uid]);
  await db.exec("set role authenticated");
  assert.equal((await db.query("select * from user_pantry")).rows.length, 0);
  await db.exec("reset role");
  const order = (id, total) =>
    db.query("select * from reserve_order($1,$2)", [
      uid,
      {
        id,
        store: 0,
        cart: { 0: 40 },
        total,
        payment: "COD",
        slot: "morning",
        address: "test",
      },
    ]);
  await assert.rejects(order(id, 1));
  await order(id, 6600);
  await order(id, 6600);
  await assert.rejects(order(crypto.randomUUID(), 6600));
  await assert.rejects(
    db.query("select move_order($1,$2,0)", [crypto.randomUUID(), id]),
  );
  await db.query("select move_order($1,$2,0)", [uid, id]);
  assert.equal(
    (await db.query("select qty from inventory where store=0 and item=0"))
      .rows[0].qty,
    40,
  );
  await db.exec(`create or replace function auth.uid() returns uuid language sql as 'select current_setting(''test.uid'')::uuid';
    grant usage on schema auth to authenticated;
    set test.uid = '${uid}'; set role authenticated;`);
  const customerId = crypto.randomUUID();
  const place = (payment) =>
    db.query("select customer_order($1)", [
      {
        id: customerId,
        store: 0,
        payment,
        cart: { 0: 1 },
        total: 200,
        slot: "Tomorrow • 7–10 am",
        address: "Demo · 9000000000 · Test road · 534201",
      },
    ]);
  await assert.rejects(place("Card"));
  await place("COD");
  await place("COD");
  const history = async () =>
    (await db.query("select status from orders where id=$1", [customerId]))
      .rows;
  assert.deepEqual(await history(), [{ status: 0 }]);
  await db.exec(`set test.uid = '${crypto.randomUUID()}'`);
  assert.deepEqual(await history(), []);
  const cancel = () => db.query("select customer_cancel($1,0)", [customerId]);
  await assert.rejects(cancel());
  await db.exec(`set test.uid = '${uid}'`);
  await cancel();
  assert.deepEqual(await history(), [{ status: 6 }]);
  const rename = () =>
    db.query(
      "update user_pantry set profile=$1 where owner=$2 and revision=1 returning revision",
      [{ name: "Test" }, uid],
    );
  assert.equal((await rename()).rows.length, 1);
  assert.equal((await rename()).rows.length, 0);
  await db.exec(`set test.uid = '${crypto.randomUUID()}'`);
  assert.equal((await db.query("select * from user_pantry")).rows.length, 0);
  assert.equal(
    (await db.query("update user_pantry set profile='{}' returning owner")).rows
      .length,
    0,
  );
  await db.exec(`set test.uid = '${uid}'`);
  const sync = (changes) =>
    db
      .query("select sync_cart($1,$2::jsonb) as cart", [
        uid,
        JSON.stringify(changes),
      ])
      .then((r) => r.rows[0].cart);
  const op = (items, mode = "delta") => ({
    id: crypto.randomUUID(),
    mode,
    items,
  });
  const laptop = op({ 0: 2 }, "import");
  assert.deepEqual(await sync([laptop]), { 0: 2 });
  assert.deepEqual(await sync([op({ 0: 1, 1: 3 }, "import")]), { 0: 2, 1: 3 });
  const phone = op({ 0: 1, 1: -3 });
  assert.deepEqual(await sync([phone]), { 0: 3 });
  assert.deepEqual(await sync([phone]), { 0: 3 });
  assert.deepEqual(await sync([op({ 0: -3 })]), {});
  await db.exec(`set test.uid = '${crypto.randomUUID()}'`);
  await assert.rejects(sync([]));
  const admin = crypto.randomUUID();
  const manage = async (payload) =>
    (
      await db.query("select manage_shop($1::jsonb) as result", [
        JSON.stringify(payload),
      ])
    ).rows[0].result;
  const product = {
    name: "Test",
    brand: "Store",
    category: 1,
    unit: "1 kg",
    price: 53,
    mrp: 70,
    photo: 21,
  };
  const create = { action: "product", store: 1, qty: 15, product };
  await assert.rejects(manage(create));
  await db.exec(
    `reset role;insert into auth.users values ('${admin}');insert into staff(uid,role) values('${admin}','admin');set role authenticated;set test.uid='${admin}'`,
  );
  await assert.rejects(manage(create));
  await assert.rejects(db.query("select manage_shop_internal('{}')"));
  await db.exec("set test.aal='aal2'");
  const item = await manage(create);
  assert.equal(item, 239);
  await manage({
    ...create,
    item,
    product: { ...product, revision: 1, price: 55 },
  });
  await assert.rejects(
    manage({ ...create, item, product: { ...product, revision: 1 } }),
  );
  const stock = { action: "stock", store: 1, item, qty: 22, previous: 15 };
  await manage(stock);
  await assert.rejects(manage(stock));
  const row = (await db.query("select shop_catalog()->239 as product")).rows[0]
    .product;
  assert.equal(row.price, 55);
  assert.deepEqual(row.counts, [0, 22, 0]);
  const oid = crypto.randomUUID();
  await db.exec(`set test.uid='${uid}'`);
  const orderNew = (total) =>
    db.query("select customer_order($1)", [
      {
        id: oid,
        store: 1,
        payment: "COD",
        cart: { 239: 1 },
        total,
        slot: "Tomorrow • 7–10 am",
        address: "Demo · 9000000000 · Test road · 534201",
      },
    ]);
  await assert.rejects(orderNew(88));
  await orderNew(90);
  await assert.rejects(manage({ action: "status", id: oid, status: 0 }));
  await db.exec(`set test.uid='${admin}'`);
  for (let status = 0; status < 5; status++)
    await manage({ action: "status", id: oid, status });
  assert.equal(
    (await db.query("select status from orders where id=$1", [oid])).rows[0]
      .status,
    5,
  );
  await db.close();
});
