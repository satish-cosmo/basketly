const { request, expect } = require("@playwright/test");
const url = "http://127.0.0.1:3125/api";
async function main() {
  const a = await request.newContext(),
    b = await request.newContext();
  async function call(action, data = {}, context = a, ok = true) {
    const res = await context.post(url, { data: { action, ...data } });
    expect(res.ok(), action + " " + res.status()).toBe(ok);
    return res.json();
  }
  await call("read");
  await call("stock", { item: 0, qty: 1 }, a, false);
  const family = (await call("family-create")).family;
  await call("family-save", { cart: { 1: 2 } });
  expect((await call("read", {}, b)).shared).toBeUndefined();
  expect((await call("family-join", { id: family }, b)).shared).toEqual({
    1: 2,
  });
  await call("role", { role: "admin" });
  await call("price", { item: 0, qty: 150 });
  await call("role", { role: "seller" });
  await call("stock", { item: 0, qty: 1, store: 1 }, a, false);
  await call("stock", { item: 0, qty: 1 });
  await call("role", { role: "customer" });
  const order = {
    cart: { 0: 1 },
    payment: "COD",
    slot: "Tomorrow • 7–10 am",
    address: "Test User · 9876543210 · Demo Street · 534201",
    total: 185,
  };
  const results = await Promise.all(
    ["one", "two"].map((id) =>
      a.post(url, { data: { action: "order", ...order, id } }),
    ),
  );
  expect(results.filter((r) => r.ok())).toHaveLength(1);
  const o = (await call("read")).orders[0];
  expect((await call("read", {}, b)).orders).toHaveLength(0);
  expect((await call("order", { ...order, id: o.id })).orders).toHaveLength(1);
  await call("role", { role: "seller" });
  for (let status = 0; status < 3; status++)
    await call("status", { id: o.id, status });
  await call("role", { role: "delivery" });
  for (let status = 3; status < 5; status++)
    await call("status", { id: o.id, status });
  expect((await call("read")).orders[0].status).toBe(5);
  const credentials = {
    email: crypto.randomUUID() + "@example.com",
    password: crypto.randomUUID(),
  };
  await call("signup", credentials, b);
  await call("role", { role: "admin" }, b, false);
  await call("logout", {}, b);
  expect((await call("login", credentials, b)).user).toBe(credentials.email);
  await a.dispose();
  await b.dispose();
  console.log(
    "Role isolation, auth, family, concurrent stock and delivery passed",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
