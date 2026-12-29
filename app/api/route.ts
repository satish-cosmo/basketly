import { limitRequests } from "../../lib/rate-limit";
import { hosted } from "../../lib/hosted";
import { DatabaseSync } from "node:sqlite";
import { randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { products, bill, subtotal } from "../../lib/catalog";
import { State, slots } from "../../lib/types";
let conn: DatabaseSync;
function database() {
  if (!conn) {
    conn = new DatabaseSync(
      process.env.BASKETLY_MOBILE_HOST
        ? "basketly-mobile.sqlite"
        : "basketly.sqlite",
    );
    conn.exec(
      "PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS households(id TEXT PRIMARY KEY,owner TEXT,cart TEXT); CREATE TABLE IF NOT EXISTS memberships(uid TEXT PRIMARY KEY, household TEXT); CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE,hash TEXT,data TEXT); CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid TEXT,expiry INTEGER)",
    );
  }
  return conn;
}
const rates = new Map<string, number>();
const error = (error: string) => NextResponse.json({ error }, { status: 400 });
const schema = z.object({
  kitchen: z
    .object({
      pantry: z.record(
        z.string().regex(/^\d{1,3}$/),
        z.object({
          qty: z.number().positive().max(1000000).optional(),
          unit: z.enum(["pcs", "pack", "g", "kg", "ml", "L"]).optional(),
          expiry: z.union([z.iso.date(), z.literal("")]).optional(),
        }),
      ),
      exclude: z.array(z.int().nonnegative().max(999)).max(500),
      saved: z.array(z.string().regex(/^[a-z-]{1,60}$/)).max(100),
      history: z.record(
        z.string().regex(/^[a-z-]{1,60}$/),
        z.int().nonnegative(),
      ),
    })
    .optional(),
  action: z.string(),
  otp: z
    .string()
    .regex(/^\d{6}$/)
    .optional(),
  factor: z.uuid().optional(),
  adminView: z.boolean().optional(),
  previous: z.int().min(0).max(9999).optional(),
  product: z
    .object({
      name: z.string().trim().min(1).max(90),
      brand: z.string().trim().min(1).max(60),
      unit: z.string().trim().min(1).max(40),
      category: z.int().min(0).max(19),
      price: z.int().positive().max(1000000),
      mrp: z.int().positive().max(1000000),
      revision: z.int().positive().optional(),
      photo: z.int().min(20).max(175).nullable(),
    })
    .optional(),
  email: z.email().optional(),
  password: z.string().min(8).max(128).optional(),
  id: z.string().max(64).optional(),
  role: z.enum(["customer", "admin", "seller", "delivery"]).optional(),
  item: z
    .int()
    .min(0)
    .max(process.env.BASKETLY_LIVE === "true" ? 999999 : products.length - 1)
    .optional(),
  qty: z.int().min(0).max(9999).optional(),
  store: z.int().min(0).max(2).default(0),
  cart: z
    .record(z.string().regex(/^(0|[1-9]\d*)$/), z.int().positive())
    .optional(),
  code: z.string().default(""),
  address: z
    .string()
    .min(18)
    .max(400)
    .regex(/^[^\n]+ · [6-9]\d{9} · .+ · 53420[1-4]$/)
    .optional(),
  slot: z.enum(slots).optional(),
  payment: z.enum(["COD", "UPI", "Card"]).optional(),
  total: z.int().optional(),
  status: z.int().optional(),
  paymentId: z.string().optional(),
  signature: z.string().optional(),
});
export async function POST(req: NextRequest) {
  if (
    (process.env.VERCEL ||
      (!["localhost", "127.0.0.1", "[::1]"].includes(req.nextUrl.hostname) &&
        req.nextUrl.hostname !== process.env.BASKETLY_MOBILE_HOST)) &&
    process.env.BASKETLY_LIVE !== "true"
  )
    return error("Local demo disabled");
  if (
    (req.headers.get("origin") &&
      new URL(req.headers.get("origin")!).host !== req.headers.get("host")) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return error("Invalid origin");
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return error(
      "Check the fields, phone number and service PIN (534201–534204).",
    );
  const {
    action,
    email,
    password,
    id,
    role,
    item,
    qty,
    store,
    cart,
    code,
    address,
    slot,
    payment,
    total,
    status,
  } = parsed.data;
  const token = req.cookies.get("basket")?.value || "",
    live = process.env.BASKETLY_LIVE === "true";
  if (live) {
    const limited = await limitRequests(req, action, email);
    if (limited) return limited;
    return hosted(req, parsed.data);
  }
  const key =
    Math.floor(Date.now() / 60000) +
    ":" +
    (action === "login" || action === "signup" ? "auth" : token);
  rates.set(key, (rates.get(key) || 0) + 1);
  if (rates.get(key)! > 100) return error("Try again in a minute");

  const db = database();
  db.exec("BEGIN IMMEDIATE");
  try {
    let uid = db
      .prepare("SELECT uid FROM sessions WHERE token=? AND expiry>?")
      .get(token, Date.now())?.uid as string | undefined;
    if (action === "logout") uid = undefined;
    if (action === "login" || action === "signup") {
      if (!email || !password) throw Error();
      const user = db
        .prepare("select * from users where email=?")
        .get(email.toLowerCase());
      if (action === "login") {
        if (
          !user ||
          !timingSafeEqual(
            Buffer.from(String(user.hash), "hex"),
            scryptSync(password, String(user.id), 64),
          )
        )
          throw Error();
        uid = String(user.id);
      } else {
        if (user) throw Error();
        uid = undefined;
      }
    }
    const fresh = !uid || ["login", "signup"].includes(action);
    if (!uid) {
      uid = randomUUID();
      const data: State = {
        role: "customer",
        orders: [],
        stock: [{}, {}, {}],
        audit: [],
        user: action === "signup" ? email! : "Demo customer",
      };
      db.prepare("insert into users values(?,?,?,?)").run(
        uid,
        action === "signup" ? email!.toLowerCase() : null,
        password ? scryptSync(password, uid, 64).toString("hex") : null,
        JSON.stringify(data),
      );
    }
    const data: State = JSON.parse(
      String(db.prepare("select data from users where id=?").get(uid)!.data),
    );
    const stock = data.stock[store];
    const adjust = (c: NonNullable<typeof cart>, sign: number) => {
      for (const [k, n] of Object.entries(c)) {
        const i = Number(k);
        stock[i] = (stock[i] ?? products[i].stock) + sign * n;
        if (stock[i] < 0) throw Error();
      }
    };
    if (
      action === "kitchen" &&
      parsed.data.kitchen &&
      data.role === "customer"
    ) {
      data.kitchen = parsed.data.kitchen;
    } else if (
      action === "price" &&
      item != null &&
      qty &&
      qty <= products[item].mrp &&
      data.role === "admin"
    ) {
      data.prices = { ...data.prices, [item]: qty };
    } else if (action === "family-create" && data.role === "customer") {
      const household = randomUUID();
      db.prepare("insert into households values(?,?,?)").run(
        household,
        uid,
        "{}",
      );
      db.prepare("insert or replace into memberships values(?,?)").run(
        uid,
        household,
      );
    } else if (action === "family-join" && id && data.role === "customer") {
      if (!db.prepare("select id from households where id=?").get(id))
        throw Error();
      db.prepare("insert or replace into memberships values(?,?)").run(uid, id);
    } else if (action === "family-save" && cart && data.role === "customer") {
      if (Object.keys(cart).some((k) => !products[+k])) throw Error();
      if (
        !db
          .prepare(
            "update households set cart=? where id=(select household from memberships where uid=?)",
          )
          .run(JSON.stringify(cart), uid).changes
      )
        throw Error();
    } else if (action === "role" && role && data.user === "Demo customer")
      data.role = role;
    else if (
      action === "stock" &&
      item != null &&
      qty != null &&
      (data.role === "admin" || (data.role === "seller" && !store))
    )
      stock[item] = qty;
    else if (
      action === "order" &&
      data.role === "customer" &&
      id &&
      cart &&
      slot &&
      address &&
      payment &&
      total &&
      Object.keys(cart).length
    ) {
      if (!data.orders.some((o) => o.id === id)) {
        if (
          data.orders.filter(
            (o) => o.slot === slot && o.status < 5 && o.store === store,
          ).length >= 10 ||
          bill(
            subtotal(
              products.map((p) => ({
                ...p,
                price: data.prices?.[p.id] ?? p.price,
              })),
              cart,
            ),
            code,
          ).total !== total
        )
          throw Error();
        adjust(cart, -1);
        data.orders.unshift({
          id,
          cart,
          slot,
          address,
          payment,
          total,
          date: new Date().toLocaleDateString("en-IN"),
          status: 0,
          store,
        });
      }
    } else if (action === "status") {
      const o = data.orders.find((o) => o.id === id && o.store === store);
      if (!o || o.status !== status) throw Error();
      if (data.role === "customer" && status < 3) {
        o.status = 6;
        adjust(o.cart, 1);
        if (o.payment !== "COD") o.refund = "Requested";
      } else if (data.role === "admin" && o.refund === "Requested")
        o.refund = "Refunded";
      else if (
        status < 5 &&
        (data.role === "admin" ||
          (!store &&
            (data.role === "seller"
              ? status < 3
              : data.role === "delivery" && status >= 3)))
      )
        o.status++;
      else throw Error();
    } else if (!["read", "signup", "login", "logout"].includes(action))
      throw Error();
    if (action !== "read")
      data.audit.unshift(
        new Date().toISOString() +
          " " +
          data.role +
          " " +
          action +
          " " +
          (id ?? item ?? ""),
      );
    db.prepare("update users set data=? where id=?").run(
      JSON.stringify(data),
      uid,
    );
    if (data.role === "customer") {
      const h = db
        .prepare(
          "select id,cart from households join memberships on id=household where uid=?",
        )
        .get(uid);
      if (h) {
        data.family = String(h.id);
        data.shared = JSON.parse(String(h.cart));
      }
    }
    if (data.role === "seller" || data.role === "delivery") {
      data.orders = data.orders
        .filter(
          (o) =>
            !o.store &&
            (data.role === "seller" || (o.status >= 3 && o.status <= 5)),
        )
        .map((o) => ({
          ...o,
          address: data.role === "seller" ? "" : o.address,
        }));
      data.audit = [];
    }
    const res = NextResponse.json({ ...data, uid });
    if (fresh) {
      const t = randomUUID();
      db.prepare("delete from sessions where token=?").run(token);
      db.prepare("insert into sessions values(?,?,?)").run(
        t,
        uid,
        Date.now() + 604800000,
      );
      res.cookies.set("basket", t, {
        httpOnly: true,
        sameSite: "strict",
        maxAge: 604800,
        path: "/",
      });
    }
    db.exec("COMMIT");
    return res;
  } catch {
    db.exec("ROLLBACK");
    return error(
      "Unable to complete request. Check credentials, permissions, prices and stock.",
    );
  }
}
