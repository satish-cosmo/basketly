import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { products, type Cart } from "./catalog";
export const host = () =>
  createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
export function signed(body: string, secret: string, sig: string) {
  return (
    !!secret &&
    /^[a-f0-9]{64}$/.test(sig) &&
    timingSafeEqual(
      createHmac("sha256", secret).update(body).digest(),
      Buffer.from(sig, "hex"),
    )
  );
}
export async function razor(path: string, body?: object) {
  const authorization =
    "Basic " +
    Buffer.from(
      process.env.RAZORPAY_KEY_ID + ":" + process.env.RAZORPAY_KEY_SECRET,
    ).toString("base64");
  const r = await fetch("https://api.razorpay.com/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: { authorization, "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) throw Error();
  return r.json();
}
type Input = {
  adminView?: boolean;
  otp?: string;
  factor?: string;
  product?: object;
  previous?: number;
  kitchen?: import("./kitchen").KitchenData;
  action: string;
  email?: string;
  password?: string;
  id?: string;
  status?: number;
  store: number;
  qty?: number;
  item?: number;
  cart?: Cart;
  address?: string;
  total?: number;
  payment?: string;
  slot?: string;
  paymentId?: string;
  signature?: string;
};
export async function hosted(req: NextRequest, p: Input) {
  const fail = (error: string) => NextResponse.json({ error }, { status: 400 });
  try {
    const privileged = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
    const client = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const onlinePayments =
      privileged &&
      Boolean(
        process.env.RAZORPAY_KEY_ID?.startsWith("rzp_live_") &&
        process.env.RAZORPAY_KEY_SECRET &&
        process.env.RAZORPAY_WEBHOOK_SECRET,
      );
    const { action, email, password, id, status, store, item, qty } = p;
    let token = req.cookies.get("session")?.value;
    const cookie = {
      httpOnly: true,
      secure: true,
      sameSite: "strict" as const,
      path: "/",
    };
    if (action === "logout") {
      const res = NextResponse.json({});
      res.cookies.delete("session");
      return res;
    }
    if (action === "resend" && email) {
      const { error } = await client.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: new URL("/login", process.env.SITE_URL!).href,
        },
      });
      if (error && error.status === 429)
        return fail("Please wait before requesting another confirmation.");
      return NextResponse.json({ confirmation: true });
    }
    if (action === "signup" || action === "login") {
      if (!email || !password) throw Error();
      const auth = await (action === "signup"
        ? client.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: new URL("/login", process.env.SITE_URL!).href,
            },
          })
        : client.auth.signInWithPassword({ email, password }));
      if (
        auth.error?.code === "email_not_confirmed" ||
        (!auth.error && !auth.data.session)
      )
        return NextResponse.json({ confirmation: true });
      if (auth.error || !auth.data.session) throw Error();
      token = auth.data.session.access_token;
    }
    const user = token ? (await client.auth.getUser(token)).data.user : null;
    const uid = user?.id;
    if (!uid && action !== "read") return fail("Please sign in first.");
    const scoped = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!,
      {
        auth: { persistSession: false, autoRefreshToken: false },
        ...(uid
          ? { global: { headers: { Authorization: `Bearer ${token}` } } }
          : {}),
      },
    );
    const db = privileged ? host() : scoped;
    const staff = uid
      ? (await db.from("staff").select("*").eq("uid", uid).maybeSingle()).data
      : null;
    const isAdmin = staff?.role === "admin";
    const verifiedFactor = user?.factors?.find(
      (f) => f.factor_type === "totp" && f.status === "verified",
    );
    const adminVerified =
      isAdmin &&
      !!token &&
      !!verifiedFactor &&
      (await client.auth.getClaims(token)).data?.claims.aal === "aal2";
    const role = isAdmin
      ? adminVerified && p.adminView
        ? "admin"
        : "customer"
      : staff?.role || "customer";
    if (action === "enroll" || action === "challenge") {
      if (
        !isAdmin ||
        !token ||
        !user?.email ||
        !p.adminView ||
        req.headers.get("origin") !== process.env.SITE_URL
      )
        return fail("Admin sign-in required.");
      const request = async (path: string, body: object, method = "POST") => {
        const response = await fetch(
          process.env.SUPABASE_URL + "/auth/v1/factors" + path,
          {
            method,
            cache: "no-store",
            headers: {
              apikey: process.env.SUPABASE_ANON_KEY!,
              Authorization: "Bearer " + token,
              "Content-Type": "application/json",
            },
            body: method === "POST" ? JSON.stringify(body) : undefined,
          },
        );
        if (!response.ok) throw Error();
        return response.json();
      };
      if (action === "enroll") {
        if (verifiedFactor || !password)
          return fail("Reload and sign in again.");
        const proof = await client.auth.signInWithPassword({
          email: user.email,
          password,
        });
        if (proof.error || proof.data.user?.id !== uid)
          return fail("Check your password.");
        await client.auth.signOut({ scope: "local" });
        for (const f of user.factors || [])
          if (
            f.status === "unverified" &&
            f.factor_type === "totp" &&
            f.friendly_name === "Basketly admin"
          )
            await request("/" + f.id, {}, "DELETE");
        const factor = await request("", {
          factor_type: "totp",
          friendly_name: "Basketly admin",
          issuer: "Basketly",
        });
        return NextResponse.json(
          {
            image:
              "data:image/svg+xml;base64," +
              Buffer.from(factor.totp.qr_code).toString("base64"),
            factor: factor.id,
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      const factor = verifiedFactor?.id ?? p.factor;
      if (!factor || !p.otp) return fail("Reload and try again.");
      try {
        const challenge = await request("/" + factor + "/challenge", {});
        const result = await request("/" + factor + "/verify", {
          challenge_id: challenge.id,
          code: p.otp,
        });
        const claims = (await client.auth.getClaims(result.access_token)).data
          ?.claims;
        if (!claims || claims.sub !== uid || claims.aal !== "aal2")
          throw Error();
        const response = NextResponse.json(
          { verified: true },
          { headers: { "Cache-Control": "no-store" } },
        );
        response.cookies.set("session", result.access_token, cookie);
        return response;
      } catch {
        return fail("Check the code or wait for a new one and retry.");
      }
    }
    if (p.adminView && ["product", "stock", "status"].includes(action)) {
      if (!adminVerified) return fail("Verify admin access first.");
      const result = await scoped.rpc("manage_shop", {
        payload: {
          action,
          item,
          store,
          qty,
          status,
          id,
          product: p.product,
          previous: p.previous,
        },
      });
      if (result.error)
        return fail(
          "Could not save. Refresh and check current values before retrying.",
        );
    } else if (
      action === "kitchen" &&
      uid &&
      role === "customer" &&
      p.kitchen
    ) {
      await db
        .from("user_pantry")
        .upsert({ owner: uid, contents: p.kitchen })
        .throwOnError();
    } else if (action === "stock") {
      if (
        !(role === "admin" || (role === "seller" && store === staff.store)) ||
        item == null ||
        qty == null
      )
        throw Error();
      await db
        .from("inventory")
        .update({ qty })
        .eq("store", store)
        .eq("item", item)
        .throwOnError();
      await db
        .from("audit_log")
        .insert({
          actor: uid,
          action: "stock " + store + " " + item + " " + qty,
        })
        .throwOnError();
    } else if (action === "status") {
      await db
        .rpc(privileged ? "move_order" : "customer_cancel", {
          ...(privileged ? { actor: uid } : {}),
          oid: id,
          expected: status,
        })
        .throwOnError();
    } else if (action === "order") {
      if (
        !uid ||
        role !== "customer" ||
        !id ||
        !p.cart ||
        !p.slot ||
        !p.address ||
        !p.total ||
        !p.payment
      )
        throw Error();
      if (p.payment !== "COD" && !onlinePayments)
        return fail("Online payment unavailable. Select COD.");
      if (!privileged) {
        await db
          .rpc("customer_order", {
            p: {
              id,
              store,
              cart: p.cart,
              total: p.total,
              slot: p.slot,
              address: p.address,
              payment: p.payment,
              code: "code" in p ? p.code : "",
            },
          })
          .throwOnError();
      } else {
        const { data: o } = await db
          .rpc("reserve_order", { actor: uid, p })
          .single<{
            id: string;
            paid: boolean;
            provider: string;
            total: number;
          }>()
          .throwOnError();
        if (p.payment !== "COD" && !o.paid) {
          let provider = o.provider;
          if (!provider) {
            const result = await razor("orders", {
              amount: o.total * 100,
              currency: "INR",
              receipt: id,
            });
            provider = result.id;
            await db
              .from("orders")
              .update({ provider })
              .eq("id", id)
              .is("provider", null)
              .select()
              .single()
              .throwOnError();
          }
          return NextResponse.json({
            checkout: {
              key: process.env.RAZORPAY_KEY_ID,
              order_id: provider,
              amount: o.total * 100,
              currency: "INR",
              name: "Basketly",
            },
          });
        }
      }
    } else if (action === "verify" && onlinePayments) {
      const { data: o } = await db
        .from("orders")
        .select("provider,total")
        .eq("owner", uid!)
        .eq("id", id!)
        .single()
        .throwOnError();
      if (
        !o.provider ||
        !p.paymentId ||
        !/^pay_[a-zA-Z0-9]+$/.test(p.paymentId) ||
        !signed(
          o.provider + "|" + p.paymentId,
          process.env.RAZORPAY_KEY_SECRET!,
          p.signature || "",
        )
      )
        throw Error();
      const payment = await razor("payments/" + p.paymentId);
      if (
        payment.status !== "captured" ||
        payment.order_id !== o.provider ||
        payment.amount !== o.total * 100 ||
        payment.currency !== "INR"
      )
        return fail("Capture pending. Check Orders before retrying.");
      await db
        .rpc("capture_order", {
          event_id: p.paymentId,
          provider_id: o.provider,
          paise: payment.amount,
        })
        .throwOnError();
    } else if (!["read", "login", "signup"].includes(action)) throw Error();
    const stock: Cart[] = [{}, {}, {}];
    const { data: rows } = await db.rpc("shop_catalog").throwOnError();
    const catalog = rows.map(
      (r: {
        id: number;
        category: number;
        name: string;
        brand: string;
        unit: string;
        price: number;
        mrp: number;
        photo: number | null;
        counts: number[];
        revision: number;
      }) => {
        const base = products[r.id];
        r.counts.forEach((qty, index) => {
          stock[index][r.id] = qty;
        });
        return {
          id: r.id,
          c: r.category,
          i: base?.name === r.name ? base.i : 10000 + r.id,
          name: r.name,
          brand: r.brand,
          unit: r.unit,
          price: r.price,
          mrp: r.mrp,
          image: r.photo ?? base?.image ?? 0,
          revision: r.revision,
          stock: r.counts[0],
          slug: base?.slug ?? "item-" + r.id,
        };
      },
    );
    let query = db
      .from("orders")
      .select(
        "id,store,address,slot,payment,paid,total,status,date,delivery_day,refund,order_items(item,qty)",
      )
      .order("date", { ascending: false });
    if (role === "customer") query = query.eq("owner", uid || "");
    if (role === "seller") query = query.eq("store", staff.store);
    if (role === "delivery")
      query = query.eq("driver", uid!).gte("status", 3).lte("status", 5);
    const orders = uid
      ? (await query.throwOnError()).data.map(({ order_items, ...o }) => ({
          ...o,
          address: role === "seller" ? "" : o.address,
          payment:
            o.payment === "COD"
              ? "COD"
              : o.payment + (o.paid ? " paid" : " pending"),
          cart: Object.fromEntries(order_items.map((l) => [l.item, l.qty])),
        }))
      : [];
    const audit =
      role === "admin"
        ? (
            await db
              .from("audit_log")
              .select("action")
              .order("created", { ascending: false })
              .limit(100)
          ).data?.map((r) => r.action) || []
        : [];
    const res = NextResponse.json({
      uid: uid || "visitor",
      kitchen:
        uid && role === "customer"
          ? (
              await db
                .from("user_pantry")
                .select("contents")
                .eq("owner", uid)
                .maybeSingle()
            ).data?.contents
          : undefined,
      user: user?.email || "Guest",
      role,
      stock,
      orders,
      audit,
      hosted: true,
      catalog,
      isAdmin,
      mfaRequired: isAdmin && !adminVerified,
      mfaEnrolled: !!verifiedFactor,
      onlinePayments,
      assigned: staff?.store,
    });
    if (token && action !== "read") res.cookies.set("session", token, cookie);
    return res;
  } catch {
    return fail(
      "Unable to complete request. Check sign-in, stock and configuration.",
    );
  }
}
