"use client";
import {
  Camera,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ShieldCheck,
  LogOut,
  Menu,
  ClipboardList,
  ChefHat,
  BookOpen,
  MapPinned,
  Users,
  Receipt,
  HelpCircle,
  Package,
  WalletCards,
  LogIn,
} from "lucide-react";
import { languages, translate } from "../lib/language";
import { food } from "../lib/food";
import AdminAuth from "./admin-auth";
import AdminCatalog from "./admin-catalog";
import Kitchen from "./kitchen";
import {
  type DirectOrder,
  afterOrder,
  book,
  ingredient,
  titleOf,
} from "../lib/kitchen";
import PhotoSearch from "./photo-search";
import { migrateCart, queueCart, syncCart } from "../lib/cart-sync";
import { importAccount, queueAccount, syncAccount } from "../lib/account-sync";
import type { AccountData } from "../lib/account-data";
import { clientId } from "../lib/id";
import { useState, useEffect, useRef, useCallback, ReactNode } from "react";
import { checkout as razorCheckout } from "../lib/pay";
import { create } from "zustand";
import {
  Search,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  MapPin,
  Heart,
  ShoppingCart,
  UserRound,
  Globe,
  LayoutGrid,
  BadgePercent,
  ArrowRight,
  Home,
  Sparkles,
  X,
  Plus,
  Minus,
  Leaf,
  ScanLine,
  Wallet,
  ArrowLeftRight,
  ShoppingBasket,
  Trash2,
} from "lucide-react";
import {
  products,
  categories,
  stores,
  stages,
  Product,
  Cart,
  recipes,
  bundles,
  slug,
  money,
  parse,
  plan,
  bill,
  subtotal,
  matches,
} from "../lib/catalog";
import { State, slots } from "../lib/types";
const useCart = create<{ cart: Cart; set: (cart: Cart) => void }>((set) => ({
  cart: {},
  set: (cart) => set({ cart }),
}));
const tools = [
  [
    "Snap & Shop",
    "Upload your grocery list and we'll find the products.",
    "snap-and-shop",
  ],
  [
    "Budget Basket",
    "Tell us your budget. We'll plan your groceries.",
    "budget-basket",
  ],
  [
    "Smart Swap",
    "Discover affordable alternatives and save more.",
    "smart-swap",
  ],
  [
    "Cook With What You Have",
    "Tell us what\u0027s in your kitchen and discover delicious recipes.",
    "my-kitchen",
  ],
];
const nav = [
  "Fruits & Vegetables",
  "Dairy & Breakfast",
  "Staples",
  "Snacks",
  "Beverages",
  "Household",
  "Personal Care",
];
const groups = [[0, 1], [6, 7], [2, 3, 4, 5, 8], [9], [10], [14], [15]];
const initial = {
  wish: [] as number[],
  recent: [] as number[],
  addresses: [] as string[],
  store: 0,
  code: "",
  saved: {} as Cart,
  name: "",
  language: "EN",
};
const pic = (i: number, alt = "", cls = "") => (
  <img
    className={cls}
    src={i ? "/" + i + ".webp" : "/hero.webp"}
    loading="lazy"
    alt={alt}
  />
);
const href = (p: string) => "/" + p;
export default function Shop({
  path,
  kitchen,
  vision,
}: {
  vision: boolean;
  path: string[];
  kitchen: boolean;
}) {
  const [page = "", sub = ""] = path;
  const [db, setDb] = useState<
    State & {
      uid: string;
      hosted?: boolean;
      onlinePayments?: boolean;
      assigned?: number;
      isAdmin?: boolean;
      mfaRequired?: boolean;
      mfaEnrolled?: boolean;
      catalog?: Product[];
    }
  >({
    role: "customer",
    orders: [],
    audit: [],
    stock: [{}, {}, {}],
    uid: "",
    user: "Demo customer",
  });
  const [stageFilter, filterOrders] = useState("all");
  const [confirmEmail, checkEmail] = useState("");
  const [reveal, showPassword] = useState(false);
  const [local, save] = useState(initial),
    { cart, set: displayCart } = useCart(),
    [modal, open] = useState(""),
    [toast, notify] = useState(""),
    [slide, show] = useState(0),
    [q, search] = useState(""),
    [term, filter] = useState(""),
    [sort, order] = useState(""),
    [brand, choose] = useState(""),
    [max, limit] = useState(1000),
    [available, check] = useState(false),
    [focus, focusOn] = useState(false),
    [hint, rotate] = useState(0),
    [draft, edit] = useState<Cart>({}),
    [note, say] = useState(""),
    [budget, cap] = useState(0),
    [address, select] = useState(""),
    [busy, wait] = useState(false),
    [step, next] = useState(0),
    [list, type] = useState(""),
    [code, coupon] = useState("");
  const lock = useRef(false),
    key = useRef(""),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lang = local.language;
  const t = (text: string) => translate(text, lang);
  const nameOf = (p: Product) => food(p, lang);
  const findFood = (p: Product, text: string) =>
    matches(p, text) ||
    food(p, "TE").includes(text.trim()) ||
    food(p, "HI").includes(text.trim());
  const [owned, setOwned] = useState<number[]>();
  const [direct, buy] = useState<DirectOrder | null>(null),
    [isRecipe, markRecipe] = useState(false);
  useEffect(() => {
    document.documentElement.lang = lang.toLowerCase();
  }, [lang]);
  useEffect(() => {
    const pref = localStorage.getItem("basketly.language");
    if (pref && Object.hasOwn(languages, pref))
      save((prev) => ({ ...prev, language: pref }));
    const have = new URLSearchParams(location.search).get("have");
    if (have) setOwned(have.split(",").map(Number));
  }, []);
  function message(s: string) {
    notify(t(s));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => notify(""), 3200);
  }
  const cloudUid = db.hosted && db.uid !== "visitor" ? db.uid : "";
  const [accountFailed, failAccount] = useState(false);
  const [remoteKitchen, setRemoteKitchen] = useState<AccountData["kitchen"]>();
  const accountFlight = useRef<Promise<void> | null>(null);
  const refreshAccount = useCallback(() => {
    if (!cloudUid) return Promise.resolve();
    if (accountFlight.current) return accountFlight.current;
    accountFlight.current = syncAccount(
      cloudUid,
      ({ name, wish, addresses, kitchen }) => {
        save((prev) => ({ ...prev, name, wish, addresses }));
        select((prev) =>
          addresses.includes(prev) ? prev : addresses[0] || "",
        );
        setRemoteKitchen(kitchen);
        localStorage.setItem("kitchen:" + cloudUid, JSON.stringify(kitchen));
        failAccount(false);
      },
    )
      .catch((e) => {
        failAccount(true);
        throw e;
      })
      .finally(() => {
        accountFlight.current = null;
      });
    return accountFlight.current;
  }, [cloudUid]);
  function recordChange(
    before: Partial<AccountData>,
    after: Partial<AccountData>,
  ) {
    if (!cloudUid) return Promise.resolve();
    queueAccount(cloudUid, before, after);
    return refreshAccount();
  }
  function saveProfile(next: typeof local) {
    save(next);
    if (next.wish !== local.wish)
      void recordChange({ wish: local.wish }, { wish: next.wish }).catch(
        () => {},
      );
    if (next.addresses !== local.addresses)
      void recordChange(
        { addresses: local.addresses },
        { addresses: next.addresses },
      ).catch(() => {});
  }
  const syncing = useRef<Promise<void> | null>(null);
  const [syncFailed, failSync] = useState(false);
  const refreshCart = useCallback(() => {
    if (!cloudUid) return Promise.resolve();
    if (syncing.current) return syncing.current;
    syncing.current = syncCart(cloudUid, displayCart)
      .then(() => failSync(false))
      .catch(() => {
        failSync(true);
        throw Error("Cart sync failed");
      })
      .finally(() => {
        syncing.current = null;
      });
    return syncing.current;
  }, [cloudUid, displayCart]);
  useEffect(() => {
    if (!cloudUid) return;
    const refresh = () => {
      if (!document.hidden) {
        void refreshCart().catch(() => {});
        void refreshAccount().catch(() => {});
      }
    };
    refresh();
    const timer = setInterval(refresh, 8000);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [cloudUid, refreshCart, refreshAccount]);
  function set(next: Cart) {
    if (cloudUid) queueCart(cloudUid, useCart.getState().cart, next);
    displayCart(next);
    if (cloudUid) void refreshCart().catch(() => {});
  }
  async function api(action: string, body: object = {}, redirect = "") {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    try {
      if (cloudUid && action === "logout")
        await accountFlight.current?.catch(() => {});
      if (cloudUid && action === "logout" && syncing.current)
        await syncing.current.catch(() => {});
      if (cloudUid && action === "order") {
        const before = JSON.stringify(cart);
        await refreshCart();
        if (!direct && before !== JSON.stringify(useCart.getState().cart)) {
          message("Your cart changed. Please review it.");
          return;
        }
      }
      const res = await fetch("/api", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, ...body, adminView: page === "admin" }),
      });
      let data = await res.json();
      if (data.confirmation && "email" in body) {
        checkEmail(String(body.email));
        message("Check your inbox to confirm registration.");
        return;
      }
      if (data.checkout) {
        const result = await razorCheckout(data.checkout).catch(() => null);
        if (!result) {
          message("Payment incomplete. Retry or cancel from Orders.");
          return;
        }
        const verified = await fetch("/api", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "verify",
            ...body,
            signature: result.razorpay_signature,
            paymentId: result.razorpay_payment_id,
          }),
        });
        data = await verified.json();
        if (!verified.ok) return message(data.error);
      }
      if (action === "logout") {
        location.replace("/");
        return;
      }
      if (
        data.hosted &&
        ["login", "signup"].includes(action) &&
        db.uid === "visitor"
      ) {
        const previous = JSON.parse(localStorage.getItem(data.uid) || "{}");
        migrateCart(data.uid, previous.cart || {}, cart);
        await syncCart(data.uid, (items) =>
          localStorage.setItem(
            data.uid,
            JSON.stringify({ ...previous, cart: items }),
          ),
        ).catch(() => {});
        localStorage.removeItem("visitor");
      }
      if (!res.ok) {
        message(data.error);
        return;
      }
      if (!db.uid) {
        const cache = JSON.parse(localStorage.getItem(data.uid) || "{}");
        const info = {
          ...initial,
          ...cache,
          language:
            localStorage.getItem("basketly.language") || cache.language || "EN",
        };
        const product = ((data.catalog as Product[]) || products).find(
          (p) => p.slug === sub,
        );
        if (product)
          info.recent = [
            product.id,
            ...info.recent.filter((i: number) => i !== product.id),
          ].slice(0, 12);
        if (data.hosted && data.uid !== "visitor")
          importAccount(data.uid, cache, !!data.kitchen);
        save(info);
        if (data.hosted && data.uid !== "visitor")
          migrateCart(data.uid, cache.cart || {});
        displayCart(cache.cart || {});
        const request = new URLSearchParams(location.search).get("recipe");
        if (page === "checkout" && request) {
          markRecipe(true);
          const raw = sessionStorage.getItem("recipe-order:" + request);
          if (raw) {
            const order: DirectOrder = JSON.parse(raw);
            if (
              order.uid === data.uid &&
              order.id === request &&
              order.store === info.store &&
              book.some((r) => r.slug === order.slug) &&
              Object.entries(order.selected).every(
                ([i, n]) =>
                  (data.catalog || products)[+i] &&
                  Number.isSafeInteger(n) &&
                  n > 0,
              )
            ) {
              buy(order);
              key.current = order.id;
            }
          }
        }
        select(info.addresses[0] || "");
        coupon(info.code);
      }
      setDb(data);
      if (action === "order") {
        const remaining = direct ? afterOrder(cart, direct) : {};
        if (cloudUid) {
          queueCart(cloudUid, cart, remaining);
          await refreshCart().catch(() => {});
        }
        if (direct) sessionStorage.removeItem("recipe-order:" + direct.id);
        localStorage.setItem(
          data.uid,
          JSON.stringify({
            ...local,
            code: direct ? local.code : "",
            cart: remaining,
          }),
        );
      }
      if (redirect) location.assign(redirect);
      else if (action !== "read") message("Updated successfully");
      return true;
    } catch {
      message("Connection problem. Please retry.");
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  useEffect(() => {
    api("read");
    const params = new URLSearchParams(location.search);
    const s = params.get("q") || "";
    search(s);
    filter(s);
    choose(params.get("brand") || "");
    order(params.get("sort") || "");
    limit(Number(params.get("max")) || 1000);
    check(params.has("stock"));
    const t = setInterval(() => rotate((i) => (i + 1) % 3), 4000);
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") open("");
    };
    window.addEventListener("keydown", esc);
    return () => {
      clearInterval(t);
      window.removeEventListener("keydown", esc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (db.uid)
      localStorage.setItem(db.uid, JSON.stringify({ ...local, cart }));
  }, [db.uid, local, cart]);
  useEffect(() => {
    if (db.uid && page === "search")
      history.replaceState(
        null,
        "",
        "/search?" +
          new URLSearchParams({
            q: term,
            brand,
            sort,
            max: String(max),
            ...(available ? { stock: "1" } : {}),
          }),
      );
  }, [term, brand, sort, max, available, db.uid, page]);
  useEffect(() => {
    if (
      !db.uid ||
      ![
        "orders",
        "track-order",
        "order-confirmation",
        "admin",
        "seller",
        "delivery",
      ].includes(page)
    )
      return;
    const t = setInterval(() => {
      if (!document.hidden) api("read");
    }, 15000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db.uid, page]);
  const { wish, recent, store } = local;
  const ps = (db.catalog || products).map((p) => ({
    ...p,
    price: db.prices?.[p.id] ?? p.price,
    stock: db.stock[store][p.id] ?? p.stock,
  }));
  const items = (c: Cart) =>
    Object.keys(c)
      .map((k) => ps[+k])
      .filter(Boolean);
  const count = Object.values(cart).reduce((a, b) => a + b, 0),
    amount = subtotal(ps, cart),
    { total } = bill(amount, local.code);
  const fav = (p: Product) => (
    <button
      disabled={!db.uid}
      aria-pressed={wish.includes(p.id)}
      aria-label={t("Toggle wishlist")}
      className="heart"
      onClick={() =>
        saveProfile({
          ...local,
          wish: wish.includes(p.id)
            ? wish.filter((i) => i !== p.id)
            : [p.id, ...wish],
        })
      }
    >
      <Heart
        size={19}
        fill={wish.includes(p.id) ? "#dc3545" : "white"}
        color={wish.includes(p.id) ? "#dc3545" : "currentColor"}
      />
    </button>
  );
  function change(p: Product, n: number, d = false) {
    if (n > p.stock && n > ((d ? draft : cart)[p.id] || 0))
      return message("Stock limit reached");
    const a = { ...(d ? draft : cart), [p.id]: n };
    if (!n) delete a[p.id];
    if (d) edit(a);
    else {
      set(a);
      if (n === 1) message(nameOf(p) + " " + t("added to cart"));
    }
  }
  function add(a: Cart) {
    const c = { ...cart };
    for (const p of items(a)) {
      c[p.id] = (c[p.id] || 0) + a[p.id];
      if (c[p.id] > p.stock)
        return message(t("Insufficient stock for") + " " + nameOf(p));
    }
    set(c);
    open("cart");
  }
  function stepper(p: Product, d = false) {
    const n = (d ? draft : cart)[p.id];
    return n ? (
      <div className="step">
        <button aria-label={t("Decrease")} onClick={() => change(p, n - 1, d)}>
          <Minus />
        </button>
        {n}
        <button
          aria-label={t("Increase")}
          disabled={n >= p.stock}
          onClick={() => change(p, n + 1, d)}
        >
          <Plus />
        </button>
      </div>
    ) : (
      <button
        className="add"
        disabled={!p.stock || !db.uid}
        onClick={() => change(p, 1, d)}
      >
        {p.stock ? (
          <>
            {t("ADD")} <Plus size={15} />
          </>
        ) : (
          t("Sold out")
        )}
      </button>
    );
  }
  const productLink = (p: Product) => "/product/" + p.slug;
  function cards(arr: Product[], row = false) {
    return arr.length ? (
      <div className={row ? "products rail" : "products"}>
        {arr.map((p) => (
          <article key={p.id}>
            <span className="badge">
              {Math.round(100 * (1 - p.price / p.mrp))}
              {t("% OFF")}
            </span>
            {fav(p)}
            <a href={productLink(p)}>
              {pic(p.image, p.name)}
              <small>{p.brand}</small>
              <b>{nameOf(p)}</b>
              <small>{p.unit}</small>
            </a>
            <div className="line">
              <strong>
                {money(p.price)} <del>{money(p.mrp)}</del>
              </strong>
              {stepper(p)}
            </div>
          </article>
        ))}
      </div>
    ) : (
      <p>
        {t("No products here yet.")}{" "}
        <a href="/search">{t("Explore groceries")}</a>
      </p>
    );
  }
  const heading = (title: string, url = "", scroll = false) => (
    <div className="line heading">
      <h2>{t(title)}</h2>
      {url && (
        <a href={url}>
          {t("View all")} <ArrowRight size={17} />
        </a>
      )}
      {scroll &&
        [-1, 1].map((n) => (
          <button
            className="circle"
            key={n}
            aria-label={n < 0 ? "Previous" : "Next"}
            onClick={(e) =>
              e.currentTarget.parentElement!.nextElementSibling!.scrollBy({
                left: n * 440,
                behavior: "smooth",
              })
            }
          >
            {n < 0 ? <ChevronLeft /> : <ChevronRight />}
          </button>
        ))}
    </div>
  );
  const cats = (row = false) => (
    <div className={row ? "cats rail" : "cats"}>
      {categories.map((c, i) => (
        <a key={c} href={"/category/" + slug(c)}>
          <div
            style={{
              background: [
                "#fff1e4",
                "#edf7e6",
                "#fff4dc",
                "#fbefdf",
                "#fff1d9",
                "#fff6d9",
                "#e9f5ff",
                "#fff0e2",
                "#ffece6",
                "#fff4da",
              ][i % 10],
            }}
          >
            {pic(i, c)}
          </div>
          {t(c)}
        </a>
      ))}
    </div>
  );
  const smart = (
    <div className="tools">
      {tools.map(([name, desc, url], i) => {
        const Icon = [ScanLine, Wallet, ArrowLeftRight, ChefHat][i];
        return (
          <a key={name} href={href(url)}>
            <span>
              <Icon size={32} />
            </span>
            <div>
              <h3>{t(name)}</h3>
              <p>{t(desc)}</p>
              {i === 3 && <b className="kLink">{t("Find Recipes")} →</b>}
            </div>
            <ChevronRight />
          </a>
        );
      })}
    </div>
  );
  const section = (name: string, url: string, arr: Product[]) => (
    <>
      {heading(name, url, true)}
      {cards(arr, true)}
    </>
  );
  const brands = [...new Set(ps.map((p) => p.brand))];
  const brandList = (
    <div className="links">
      {brands.map((b) => (
        <a key={b} href={"/brands/" + slug(b)}>
          {b}
        </a>
      ))}
    </div>
  );
  function packs() {
    return (
      <div className="packs">
        {bundles.map(({ name, items }) => (
          <a key={name} href={"/bundles/" + slug(name)}>
            {pic(ps[items[0]].image, name)}
            <b>{t(name)}</b>
            <small>
              {items.length} {t("ingredients · from")}{" "}
              {money(items.reduce((s, id) => s + ps[id].price, 0))}
            </small>
          </a>
        ))}
      </div>
    );
  }
  const deals = [...ps].sort((a, b) => b.mrp / b.price - a.mrp / a.price);
  const home = (
    <>
      <section className="hero" style={{ backgroundImage: "url(/hero.webp)" }}>
        <div className="copy">
          <div className="eyebrow">
            <Leaf size={15} fill="currentColor" />{" "}
            {t(
              ["FRESH PICKS, EVERY DAY", "MONTHLY ESSENTIALS", "FARM FRESH"][
                slide
              ],
            )}
          </div>
          <h1>
            {t(
              ["Fresh groceries.", "Monthly staples.", "Fresh fruits."][slide],
            )}
            <br />
            <em>
              {t(
                ["Smarter savings.", "More savings.", "Crisp veggies."][slide],
              )}
            </em>
          </h1>
          <p>{t("Everything your home needs, delivered to your doorstep.")}</p>
          <div className="actions">
            <a
              className="primary"
              href={
                ["/search", "/bundles", "/category/fruits-vegetables"][slide]
              }
            >
              {t("Shop Now")} <ArrowRight size={18} />
            </a>
            <a className="secondary" href="/budget-basket">
              <Sparkles size={17} />
              {t("Build My Basket")}
            </a>
          </div>
        </div>
        <div className="dots">
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              aria-label={"Slide " + (i + 1)}
              className={slide === i ? "active" : ""}
              onClick={() => show(i)}
            />
          ))}
        </div>
        <button
          aria-label={t("Next slide")}
          className="circle forward"
          onClick={() => show((slide + 1) % 3)}
        >
          <ChevronRight />
        </button>
      </section>
      {smart}
      {heading("Shop by Category", "/categories", true)}
      {cats(true)}
      {section("Today’s Best Deals", "/deals", deals)}
      {section(
        "Frequently Bought",
        "/search",
        [
          ...new Set([
            ...db.orders.flatMap((o) => items(o.cart)),
            ...recent.map((i) => ps[i]).filter(Boolean),
            ...ps,
          ]),
        ].slice(0, 12),
      )}
      {heading("Monthly Grocery Packages", "/bundles")}
      {packs()}
      {section(
        "Farm Fresh Picks",
        "/category/fruits-vegetables",
        ps.slice(0, 8),
      )}
      {heading("Popular Brands", "/brands")}
      {brandList}
      {recent.length > 0 &&
        section(
          "Recently Viewed",
          "/search",
          recent.map((i) => ps[i]).filter(Boolean),
        )}
    </>
  );
  function rows(c: Cart, d = false) {
    return items(c).map((p) => (
      <div key={p.id} className="row">
        {pic(p.image)}
        <a href={productLink(p)}>
          {p.brand} {nameOf(p)}
          <small>
            {p.unit} · {money(p.price)}
          </small>
        </a>
        {stepper(p, d)}
        <b>{money(p.price * c[p.id])}</b>
      </div>
    ));
  }
  function totals(amount: number) {
    const { fee, discount, total } = bill(amount, local.code);
    return (
      <div className="panel">
        <div className="line">
          {t("Subtotal")}
          <b>{money(amount)}</b>
        </div>
        <div className="line">
          {t("Delivery · free from ₹499")}
          <b>{money(fee)}</b>
        </div>
        <div className="line">
          {t("Coupon")}
          <b>−{money(discount)}</b>
        </div>
        <div className="line">
          <h3>{t("Total")}</h3>
          <h3>{money(total)}</h3>
        </div>
      </div>
    );
  }
  const summary = totals(amount);
  const basket = count ? (
    <>
      {rows(cart)}
      <div className="actions">
        <button onClick={() => save({ ...local, saved: cart })}>
          {t("Save list")}
        </button>
        <a href="/smart-swap">{t("Smart Swap")}</a>
        <button onClick={() => set({})}>{t("Clear cart")}</button>
      </div>
      <div className="line">
        <input
          placeholder={t("Coupon code")}
          value={code}
          onChange={(e) => coupon(e.target.value.toUpperCase())}
        />
        <button
          className="secondary"
          onClick={() => {
            save({ ...local, code });
            message(
              bill(amount, code).discount
                ? "Discount applied"
                : "Invalid code or subtotal below ₹300",
            );
          }}
        >
          {t("Apply")}
        </button>
      </div>
      <small>{t("Use SAVE10 for 10% off ₹300+, up to ₹150")}</small>
      {summary}
      <a className="primary" href="/checkout">
        {t("Checkout")} · {money(total)} <ArrowRight />
      </a>
    </>
  ) : (
    <p>
      {t("Your cart is empty.")} <a href="/search">{t("Shop groceries")}</a>
    </p>
  );

  const [editing, addressEdit] = useState(""),
    [payment, pay] = useState("COD"),
    [slot, pick] = useState("");
  const addresses = (
    <>
      {local.addresses.map((a) => (
        <div className="line panel" key={a}>
          <label>
            <input
              type="radio"
              checked={address === a}
              onChange={() => select(a)}
            />{" "}
            {a}
          </label>
          <button onClick={() => addressEdit(a)}>{t("Edit")}</button>
          <button
            aria-label={t("Delete")}
            onClick={() => {
              saveProfile({
                ...local,
                addresses: local.addresses.filter((v) => v !== a),
              });
              if (a === address) select("");
              addressEdit("");
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <form
        className="panel"
        key={editing}
        onSubmit={(e) => {
          e.preventDefault();
          const a = Array.from(new FormData(e.currentTarget).values()).join(
            " · ",
          );
          saveProfile({
            ...local,
            addresses: [
              a,
              ...local.addresses.filter((v) => v !== a && v !== editing),
            ],
          });
          select(a);
          addressEdit("");
          e.currentTarget.reset();
        }}
      >
        <h3>
          {t(editing ? "Edit" : "Add")} {t("address · Bhimavaram")}
        </h3>
        {[
          "Full name",
          "Mobile number",
          "House, street and locality",
          "PIN code (534201–534204)",
        ].map((s, i) => (
          <input
            key={s}
            required
            name={s}
            placeholder={t(s)}
            aria-label={t(s)}
            defaultValue={editing.split(" · ")[i]}
            maxLength={90}
            pattern={[".{2,}", "[6-9][0-9]{9}", ".{4,}", "53420[1-4]"][i]}
          />
        ))}
        <button className="secondary">{t("Save address")}</button>
      </form>
    </>
  );
  const availableSlots = slots.filter(
    (s) =>
      db.orders.filter((o) => o.store === store && o.slot === s && o.status < 5)
        .length < 10,
  );
  const orderItems = direct?.selected ?? cart;
  const orderAmount = subtotal(ps, orderItems);
  const due = bill(orderAmount, local.code).total;
  const selectedRecipe = direct && book.find((r) => r.slug === direct.slug);
  function adjustOrder(id: number, n: number) {
    if (!direct) return;
    const selected = { ...direct.selected };
    if (n > 0) selected[id] = n;
    else delete selected[id];
    const changed = { ...direct, selected };
    buy(changed);
    sessionStorage.setItem(
      "recipe-order:" + direct.id,
      JSON.stringify(changed),
    );
  }
  const checkout =
    isRecipe && !direct ? (
      <p>
        {t("Recipe checkout expired.")}{" "}
        <a href="/my-kitchen">{t("My Kitchen")}</a>
      </p>
    ) : direct && !orderAmount ? (
      <p>
        {t("No items selected.")} <a href="/my-kitchen">{t("My Kitchen")}</a>
      </p>
    ) : !direct && !count ? (
      basket
    ) : (
      <>
        {direct && selectedRecipe && (
          <section className="recipeReview">
            <a href={"/my-kitchen/" + direct.slug}>
              ← {titleOf(selectedRecipe, lang)}
            </a>
            <h2>{t("Order missing ingredients")}</h2>
            <small>
              {t(
                "Only these packs will be ordered. Other cart items stay in your cart.",
              )}
            </small>
            {direct.unavailable.length > 0 && (
              <p>
                {t("Unavailable")} ·{" "}
                {direct.unavailable.map((i) => ingredient(i, lang)).join(", ")}
              </p>
            )}
            {step === 0 && (
              <>
                {items(orderItems).map((p) => (
                  <div className="row" key={p.id}>
                    {pic(p.image)}
                    <div>
                      {p.brand} {nameOf(p)}
                      <small>
                        {p.unit} · {money(p.price)}{" "}
                        {direct.reserved[p.id]
                          ? " · " + t("Already in cart")
                          : ""}
                      </small>
                    </div>
                    <div className="step">
                      <button
                        aria-label={t("Decrease")}
                        onClick={() => adjustOrder(p.id, orderItems[p.id] - 1)}
                      >
                        <Minus />
                      </button>
                      {orderItems[p.id]}
                      <button
                        aria-label={t("Increase")}
                        disabled={orderItems[p.id] >= p.stock}
                        onClick={() => adjustOrder(p.id, orderItems[p.id] + 1)}
                      >
                        <Plus />
                      </button>
                    </div>
                    <b>{money(orderItems[p.id] * p.price)}</b>
                    <button
                      aria-label={t("Delete")}
                      onClick={() => adjustOrder(p.id, 0)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
                {totals(orderAmount)}
              </>
            )}
          </section>
        )}
        <h2>
          {t(
            ["Account", "Delivery address", "Delivery slot", "Review & pay"][
              step
            ],
          )}
        </h2>
        {
          [
            <p key="a">
              {t(db.user)} · <a href="/login">{t("Sign in")}</a>{" "}
              {db.uid === "visitor" ? (
                <a href="/signup">{t("Create account")}</a>
              ) : (
                t("or continue with this account")
              )}
            </p>,
            addresses,
            <div key="s">
              {availableSlots.map((s) => (
                <label className="panel" key={s}>
                  <input
                    type="radio"
                    checked={slot === s}
                    onChange={() => pick(s)}
                  />{" "}
                  {t(s)}
                </label>
              ))}
              {!availableSlots.length && "No remaining slots"}
            </div>,
            <div key="p">
              <p>
                {address} · {slot}
              </p>
              {items(orderItems).map((p) => (
                <p key={p.id}>
                  {nameOf(p)} · {p.unit} × {orderItems[p.id]}
                </p>
              ))}
              {totals(orderAmount)}
              <h3>
                {db.hosted
                  ? db.onlinePayments
                    ? "Payment via Razorpay or COD"
                    : t("Cash on delivery")
                  : t("Simulated payment")}
              </h3>
              <select value={payment} onChange={(e) => pay(e.target.value)}>
                {(db.hosted
                  ? db.onlinePayments
                    ? ["COD", "UPI", "Card"]
                    : ["COD"]
                  : ["COD", "UPI", "Card", "Simulate failure"]
                ).map((s) => (
                  <option key={s} value={s}>
                    {t(s)}
                  </option>
                ))}
              </select>
            </div>,
          ][step]
        }
        <div className="actions sticky">
          {step > 0 && (
            <button onClick={() => next(step - 1)}>{t("Back")}</button>
          )}
          <button
            className="primary"
            disabled={
              busy ||
              !db.uid ||
              (step === 1 && !address) ||
              (step === 2 && !slot)
            }
            onClick={() => {
              if (db.uid === "visitor") return location.replace("/login");
              if (step < 3) return next(step + 1);
              if (payment === "Simulate failure")
                return message("Payment failed. Choose a method to retry.");
              key.current ||= clientId();
              api(
                "order",
                {
                  address,
                  slot,
                  payment,
                  cart: orderItems,
                  total: due,
                  store,
                  code: local.code,
                  id: key.current,
                },
                "/order-confirmation/" + key.current,
              );
            }}
          >
            {step === 3
              ? (db.hosted
                  ? t("Place order") + " · "
                  : t("Place demo order") + " · ") + money(due)
              : t("Continue")}
          </button>
        </div>
      </>
    );
  const staff = ["admin", "delivery", "seller"].includes(page);
  const roles = (
    <div className="links">
      {["customer", "admin", "seller", "delivery"].map((role) => (
        <button
          key={t(role)}
          onClick={() =>
            api("role", { role }, role === "customer" ? "/account" : "/" + role)
          }
        >
          {t(role)}
        </button>
      ))}
    </div>
  );
  function orders() {
    const arr = db.orders.filter((o) =>
      page === "admin" && db.hosted
        ? (stageFilter === "all" || String(o.status) === stageFilter) &&
          (o.id + " " + o.address + " " + stores[o.store])
            .toLowerCase()
            .includes(term.trim().toLowerCase())
        : staff
          ? sub === "history"
            ? o.status === 5
            : sub === "orders"
              ? o.status < 5
              : true
          : !sub || page === "account" || o.id === sub,
    );
    return (
      <>
        {page === "admin" && db.hosted && (
          <div className="filters">
            <input
              type="search"
              placeholder="Search orders, customers or stores"
              value={term}
              onChange={(e) => filter(e.target.value)}
            />
            <select
              aria-label="Filter order status"
              value={stageFilter}
              onChange={(e) => filterOrders(e.target.value)}
            >
              <option value="all">All orders</option>
              {stages.map((stage, i) => (
                <option value={i} key={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </div>
        )}
        {arr.length === 0 && <p>{t("No orders here.")}</p>}
        {arr.map((o) => (
          <div className="panel" key={o.id}>
            <div className="line">
              <b>
                #{o.id.slice(0, 8)} · {t(stages[o.status])}
              </b>
              <strong>{money(o.total)}</strong>
            </div>
            <p>
              {stores[o.store]} · {new Date(o.date).toLocaleString("en-IN")} ·{" "}
              {o.delivery_day
                ? o.delivery_day + " · " + o.slot.split("•").pop()
                : t(o.slot)}
            </p>
            <p>{o.address}</p>
            <p>
              {items(o.cart)
                .map((p) => nameOf(p) + " × " + o.cart[p.id])
                .join(", ")}
            </p>
            <p>
              {t(o.payment)} {db.hosted ? "" : "· Demo"} {o.refund}
            </p>
            {o.status === 5 && db.role === "customer" && (
              <a className="cookLink" href="/my-kitchen#purchases">
                {t("Would you like to add these groceries to your pantry?")}
              </a>
            )}
            {o.status < 6 && (
              <>
                <progress value={o.status + 1} max="6" />
                <small>{stages.slice(0, 6).map(t).join(" → ")}</small>
              </>
            )}
            <div className="actions">
              {db.role === "customer" && (
                <>
                  <button onClick={() => add(o.cart)}>{t("Buy again")}</button>
                  <a href={"/track-order/" + o.id}>{t("Track")}</a>
                </>
              )}
              {(db.role === "customer"
                ? o.status < 3
                : staff &&
                  (o.status < (page === "seller" ? 3 : 5) ||
                    (!db.hosted &&
                      page === "admin" &&
                      o.refund === "Requested"))) && (
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() =>
                    api("status", {
                      id: o.id,
                      status: o.status,
                      store: o.store,
                    })
                  }
                >
                  {db.role === "customer"
                    ? t("Cancel order")
                    : o.refund === "Requested"
                      ? t("Approve refund")
                      : "Mark " + stages[o.status + 1]}
                </button>
              )}
            </div>
          </div>
        ))}
      </>
    );
  }
  const spend = db.orders
    .filter((o) => o.status !== 6)
    .reduce((s, o) => s + o.total, 0);
  const guest = !db.uid || db.uid === "visitor" || db.user === "Demo customer";
  const displayName = local.name.trim() || db.user.split("@")[0];
  const active = db.orders.find((o) => o.status < 5);
  const profileLink = (
    url: string,
    label: string,
    Icon: typeof Heart,
    detail?: string,
  ) => (
    <a className="profileRow" href={url}>
      <Icon size={20} />
      {t(label)}
      <span>{detail}</span>
      <ChevronRight size={17} />
    </a>
  );
  const account = sub ? (
    <div className="profileDetail">
      <a href="/account">
        <ChevronLeft size={18} />
        {t("My Account")}
      </a>
      <h1>
        {t(
          (
            {
              addresses: "Saved addresses",
              profile: "Edit profile",
              lists: "Saved lists",
              savings: "Savings",
            } as Record<string, string>
          )[sub] || sub,
        )}
      </h1>
      {sub === "profile" ? (
        guest ? (
          <a href="/login" className="primary">
            {t("Sign in")}
          </a>
        ) : (
          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(
                new FormData(e.currentTarget).get("displayName"),
              ).trim();
              localStorage.setItem(
                db.uid,
                JSON.stringify({ ...local, cart, name }),
              );
              if (cloudUid)
                queueAccount(cloudUid, { name: local.name }, { name });
              location.replace("/account");
            }}
          >
            <label>
              {t("Display name")}
              <input
                name="displayName"
                autoComplete="name"
                maxLength={50}
                defaultValue={local.name}
                placeholder={displayName}
              />
            </label>
            <label>
              {t("Email")}
              <input readOnly value={db.user} />
            </label>
            <small>
              {t(
                cloudUid ? "Syncs across your devices" : "Saved on this device",
              )}
            </small>
            <button className="primary">{t("Save changes")}</button>
          </form>
        )
      ) : sub === "addresses" ? (
        addresses
      ) : sub === "lists" ? (
        items(local.saved).length ? (
          <>
            {cards(items(local.saved))}
            <button className="primary" onClick={() => add(local.saved)}>
              {t("Add saved list")}
            </button>
          </>
        ) : (
          <div className="panel">
            {t("No saved items yet")}
            <a href="/categories">
              {t("Categories")}
              <ChevronRight size={16} />
            </a>
          </div>
        )
      ) : (
        <>
          <h3>
            {t("Order value ·")} {money(spend)}
          </h3>
          {db.orders
            .filter((o) => o.status !== 6)
            .map((o) => (
              <div className="panel" key={o.id}>
                {new Date(o.date).toLocaleDateString("en-IN")} ·{" "}
                {money(o.total)}
                <progress value={o.total} max={spend || 1} />
                {t("Savings against current MRP including delivery ·")}{" "}
                {money(
                  items(o.cart).reduce((s, p) => s + p.mrp * o.cart[p.id], 0) -
                    o.total,
                )}
              </div>
            ))}
        </>
      )}
    </div>
  ) : (
    <div className="profileHub">
      <section className="profileTop">
        <div className="identity">
          <div className="monogram">
            {guest ? (
              <UserRound size={30} />
            ) : (
              Array.from(displayName)[0]?.toUpperCase()
            )}
          </div>
          <div>
            <h1>{guest ? t("My Account") : displayName}</h1>
            <p>{guest ? t("Sign in to manage your orders") : db.user}</p>
          </div>
          <a href={guest ? "/login" : "/account/profile"}>
            {t(guest ? "Sign in" : "Edit")}
            <ChevronRight size={15} />
          </a>
        </div>
        <div className="profileShortcuts">
          <a href={guest ? "/login" : "/orders"}>
            <Package />
            {t("My Orders")}
          </a>
          <a href="/account/addresses">
            <MapPin />
            {t("Saved addresses")}
          </a>
          <a href="/wishlist">
            <Heart />
            {t("Wishlist")}
          </a>
        </div>
      </section>
      {!guest && active && (
        <a className="profileTracking" href={"/track-order/" + active.id}>
          <ShoppingBasket />
          {t(stages[active.status])}
          <span>{t("Track order")}</span>
          <ChevronRight size={16} />
        </a>
      )}
      {db.isAdmin && (
        <a className="profileTracking" href="/admin">
          <ShieldCheck />
          Admin dashboard<span>Manage store</span>
          <ChevronRight />
        </a>
      )}
      <h2>{t("Your shopping")}</h2>
      <section>
        {profileLink("/account/lists", "Saved lists", BookOpen)}
        {profileLink("/my-kitchen", "My Kitchen", ChefHat)}
        {!guest && profileLink("/account/savings", "Savings", WalletCards)}
        {db.uid &&
          !db.hosted &&
          profileLink("/family-cart", "Family cart", Users)}
      </section>
      <h2>{t("Settings & support")}</h2>
      <section>
        <button className="profileRow" onClick={() => open("language")}>
          <Globe size={20} />
          {t("Language")}
          <span>{languages[lang as keyof typeof languages]}</span>
          <ChevronRight size={17} />
        </button>
        {profileLink("/help", "Help", HelpCircle)}
        {profileLink("/privacy", "Privacy", ShieldCheck)}
        {!guest && (
          <button
            className="profileRow exitProfile"
            disabled={busy}
            onClick={() => api("logout", {}, "/")}
          >
            <LogOut size={20} />
            {t("Sign out")}
          </button>
        )}
      </section>
      {guest && (
        <p className="authSwitch">
          {t("New to Basketly?")} <a href="/signup">{t("Create account")}</a>
        </p>
      )}
      {db.uid && db.user === "Demo customer" && !db.hosted && (
        <details>
          <summary>{t("Switch demo role")}</summary>
          {roles}
        </details>
      )}
    </div>
  );
  function dashboard() {
    if (!db.uid) return <p>Loading dashboard…</p>;
    if (page === "admin" && db.mfaRequired)
      return <AdminAuth enrolled={!!db.mfaEnrolled} />;
    if (db.role !== page)
      return (
        <>
          <p>
            {t("Access restricted to")} {page}.
          </p>
          {db.user === "Demo customer" && db.uid && roles}
          {db.uid === "visitor" && (
            <a href="/login?admin=1" className="primary">
              Sign in
            </a>
          )}
        </>
      );
    return (
      <>
        <div className="links">
          {(page === "delivery"
            ? ["orders", "history"]
            : [
                "orders",
                "inventory",
                "analytics",
                ...(page === "admin" ? ["products"] : []),
              ]
          ).map((p) => (
            <a key={p} href={"/" + page + "/" + p}>
              {t(p)}
            </a>
          ))}
        </div>
        <div className="panel">
          <h2>
            {db.orders.length} {t("orders ·")} {money(spend)}
          </h2>
          <p>
            {db.orders.filter((o) => o.status === 5).length} {t("delivered ·")}{" "}
            {db.orders.filter((o) => o.status < 5).length} {t("active")}
          </p>
        </div>
        {sub === "analytics" ? (
          <div className="panel">
            {stages.map((s, i) => (
              <label key={s}>
                {s} · {db.orders.filter((o) => o.status === i).length}
                <progress
                  value={db.orders.filter((o) => o.status === i).length}
                  max={db.orders.length || 1}
                />
              </label>
            ))}
          </div>
        ) : db.hosted &&
          page === "admin" &&
          (sub === "inventory" || sub === "products") ? (
          <AdminCatalog
            inventory={sub === "inventory"}
            rows={ps}
            counts={db.stock}
            busy={busy}
            submit={api}
          />
        ) : sub === "inventory" || sub === "products" ? (
          <>
            <input
              placeholder={
                sub === "products"
                  ? "Edit selling prices (₹)"
                  : "Find inventory"
              }
              value={term}
              onChange={(e) => filter(e.target.value)}
            />
            {ps
              .filter((p) => findFood(p, term))
              .map((p) => (
                <form
                  key={p.id}
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    api(sub === "products" ? "price" : "stock", {
                      item: p.id,
                      qty: Number(new FormData(e.currentTarget).get("qty")),
                      store: page === "seller" ? (db.assigned ?? 0) : store,
                    });
                  }}
                >
                  {pic(p.image)}
                  <b>
                    {p.brand} {nameOf(p)}
                  </b>
                  <input
                    type="number"
                    name="qty"
                    min="0"
                    max={sub === "products" ? p.mrp : 9999}
                    required
                    defaultValue={
                      sub === "products"
                        ? p.price
                        : page === "seller"
                          ? (db.stock[db.assigned ?? 0][p.id] ??
                            products[p.id].stock)
                          : p.stock
                    }
                  />
                  <button>{t("Save")}</button>
                </form>
              ))}
          </>
        ) : (
          orders()
        )}
        {page === "admin" && (
          <details>
            <summary>{t("Audit log")}</summary>
            {db.audit.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
          </details>
        )}
        {!db.hosted && roles}
      </>
    );
  }
  const swaps = items(cart)
    .map((p) => ({
      p,
      a: ps
        .filter(
          (a) =>
            p.i === a.i &&
            p.c === a.c &&
            a.unit === p.unit &&
            a.price < p.price &&
            a.stock >= cart[p.id] + (cart[a.id] || 0) &&
            a.name === p.name,
        )
        .sort((a, b) => a.price - b.price)[0],
    }))
    .filter((v) => v.a);
  const swap = (
    <>
      {swaps.length ? (
        swaps.map(({ p, a }) => (
          <div key={p.id} className="panel">
            <h3>
              {nameOf(p)} · {p.unit} × {cart[p.id]}
            </h3>
            <p>
              {p.brand} {money(p.price)} → {a.brand} {money(a.price)}
            </p>
            <button
              className="primary"
              onClick={() => {
                const c = { ...cart, [a.id]: (cart[a.id] || 0) + cart[p.id] };
                delete c[p.id];
                // eslint-disable-next-line react-hooks/refs -- Sync runs on click, never while rendering the swap list.
                set(c);
                notify("Swap applied");
                setTimeout(() => notify(""), 2000);
              }}
            >
              {t("Swap & save")} {money((p.price - a.price) * cart[p.id])}
            </button>
          </div>
        ))
      ) : (
        <p>
          {t("No cheaper matching packs in your cart.")}{" "}
          <a href="/search">{t("Explore groceries")}</a>
        </p>
      )}
      <a href="/cart">
        {t("Review cart ·")} {money(amount)}
      </a>
    </>
  );
  const cost = subtotal(ps, draft);
  const review = (
    <>
      <p>{t(note)}</p>
      {cost > 0 && items(draft).some((p) => p.stock < draft[p.id]) && (
        <p>{t("Remove unavailable packs before adding.")}</p>
      )}
      {cost > 0 && (
        <>
          {rows(draft)}
          {budget > 0 && (
            <>
              <progress value={cost} max={budget} />
              <p>
                {money(budget - cost)} {t("remaining")}
              </p>
            </>
          )}
          <button
            className="primary"
            disabled={!!budget && cost > budget}
            onClick={() => add(draft)}
          >
            {t("Add to cart")} · {money(cost)}
          </button>
        </>
      )}
    </>
  );
  const planner = (
    <>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            b = Number(f.get("budget")),
            ids = [
              ...(f.get("priority") === "Fresh" ? [4, 5, 1, 7] : []),
              230,
              44,
              38,
              54,
              76,
              8,
              5,
              6,
              4,
              1,
              7,
              45,
              77,
              ...(f.get("diet") === "Vegetarian" ? [] : [10, 116]),
            ],
            unique = [...new Set(ids)],
            c = plan(
              ps,
              unique,
              b,
              Math.ceil(
                (Number(f.get("members")) * Number(f.get("days"))) / 14,
              ),
            );
          cap(b);
          edit(c);
          say(
            t("Product budget excludes delivery. Omitted items") +
              " — " +
              (unique
                .filter((i) => !c[i])
                .map((i) => nameOf(ps[i]))
                .join(", ") || "none"),
          );
        }}
      >
        {["budget", "members", "days"].map((s, i) => (
          <label key={s}>
            {t(["Budget (₹)", "Family members", "Days"][i])}
            <input
              type="number"
              name={s}
              defaultValue={[5000, 4, 30][i]}
              min="1"
              max={[100000, 20, 90][i]}
              required
            />
          </label>
        ))}
        <select name="diet">
          <option value="Vegetarian">{t("Vegetarian")}</option>
          <option value="Include meat and eggs">
            {t("Include meat and eggs")}
          </option>
        </select>
        <select name="priority">
          <option value="Staples">{t("Staples")}</option>
          <option value="Fresh">{t("Fresh")}</option>
        </select>
        <button className="primary">{t("Build My Basket")}</button>
      </form>
      {review}
    </>
  );
  const snap = (
    <>
      <div className="panel">
        <p>
          {page === "ai-assistant"
            ? "Basketly AI · Demo suggestions. Try “groceries under ₹500”, “dosa” or a grocery list."
            : t(
                "Upload a grocery list or enter one item per line. Check every match before adding.",
              )}
        </p>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (file.size > 4000000)
              return message("Maximum file size is 4 MB");
            const body = new FormData();
            body.append("image", file);
            wait(true);
            try {
              const r = await fetch("/api/vision", { method: "POST", body });
              const j = await r.json();
              if (j.text) type(j.text);
              else say(j.error);
            } catch {
              say("Upload failed. Type the list below.");
            } finally {
              wait(false);
            }
          }}
        />
        <textarea
          placeholder={"5 kg rice\n2 litres milk\n1 kg onions"}
          value={list}
          onChange={(e) => type(e.target.value)}
        />
        <button
          className="primary"
          disabled={busy}
          onClick={() => {
            if (page === "ai-assistant") {
              const recipe = recipes.find((r) =>
                list.toLowerCase().includes(r.name.toLowerCase()),
              );
              if (recipe) {
                say("Suggested packs for " + recipe.name);
                edit(plan(ps, recipe.items, 100000, 1));
                return;
              }
              const budget = list.match(
                /(?:under|budget|below|₹)\s*₹?\s*(\d+)/i,
              );
              if (budget) {
                const b = Math.min(+budget[1], 100000);
                cap(b);
                edit(plan(ps, [230, 44, 38, 8, 5, 4, 54, 76, 1], b, 2));
                say("Essentials within " + money(b) + " before delivery");
                return;
              }
              cap(0);
            }
            const r = parse(ps, list);
            edit(r.cart);
            say(
              r.unknown.length
                ? t("Check these items") + " — " + r.unknown.join(", ")
                : "Review suggested packs",
            );
          }}
        >
          {busy ? t("Working…") : t("Find products")}
        </button>
      </div>
      {review}
    </>
  );

  function listing() {
    const group = groups[nav.findIndex((s) => slug(s) === sub)];
    const arr = (page === "deals" ? deals : ps).filter(
      (p) =>
        (page !== "category" ||
          (group ? group.includes(p.c) : slug(categories[p.c]) === sub)) &&
        (page !== "brands" || slug(p.brand) === sub) &&
        findFood(p, term) &&
        (!brand || p.brand === brand) &&
        (max === 1000 || p.price <= max) &&
        (!available || p.stock),
    );
    if (sort)
      arr.sort((a, b) =>
        sort === "low" ? a.price - b.price : b.price - a.price,
      );
    return (
      <>
        <div className="filters">
          <input
            placeholder={t("Filter products")}
            value={term}
            onChange={(e) => filter(e.target.value)}
          />
          <select value={brand} onChange={(e) => choose(e.target.value)}>
            <option value="">{t("All brands")}</option>
            {brands.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <select value={sort} onChange={(e) => order(e.target.value)}>
            <option value="">{t("Recommended")}</option>
            <option value="low">{t("Price ↑")}</option>
            <option value="high">{t("Price ↓")}</option>
          </select>
          <label>
            {max === 1000 ? "All prices" : t("Up to") + " " + money(max)}
            <input
              type="range"
              min="10"
              max="1000"
              value={max}
              onChange={(e) => limit(+e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => check(e.target.checked)}
            />{" "}
            {t("In stock")}
          </label>
        </div>
        <p>
          {arr.length} {t("products")}
        </p>
        {cards(arr)}
      </>
    );
  }
  const pack = bundles.find((b) => slug(b.name) === sub);
  function body(): ReactNode {
    if (staff) return dashboard();
    if (kitchen)
      return (
        <Kitchen
          ps={ps}
          cart={cart}
          db={db}
          remoteKitchen={remoteKitchen}
          syncKitchen={
            cloudUid
              ? (before, after) =>
                  recordChange({ kitchen: before }, { kitchen: after })
              : undefined
          }
          lang={lang}
          route={sub || ""}
          store={store}
          owned={owned}
          add={(a) => {
            add(a);
            open("");
          }}
        />
      );
    switch (page) {
      case "":
        return home;
      case "categories":
        return cats();
      case "brands":
        if (!sub) return brandList;
        return listing();
      case "category":
      case "search":
      case "deals":
        return listing();
      case "wishlist":
        return (
          <>
            <a className="cookLink" href="/my-kitchen#saved">
              <Heart />
              {t("Saved recipes")}
            </a>
            {cards(wish.map((i) => ps[i]).filter(Boolean))}
          </>
        );
      case "product": {
        const p = ps.find((p) => p.slug === sub);
        if (!p) break;
        return (
          <>
            <div className="detail">
              {pic(p.image, p.name)}
              <div>
                <a href={"/category/" + slug(categories[p.c])}>
                  {categories[p.c]}
                </a>
                <h1>
                  {p.brand} {nameOf(p)}
                </h1>
                <p>
                  {p.unit} · {p.stock} {t("packs available at")} {stores[store]}
                </p>
                <div className="links">
                  {ps
                    .filter(
                      (v) =>
                        v.brand === p.brand &&
                        v.name === p.name &&
                        v.unit !== p.unit,
                    )
                    .map((v) => (
                      <a key={v.id} href={productLink(v)}>
                        {t("Choose")} {v.unit} · {money(v.price)}
                      </a>
                    ))}
                </div>
                <h2>
                  {money(p.price)} <del>{money(p.mrp)}</del>
                </h2>
                <div className="actions">
                  {stepper(p)}
                  {fav(p)}
                </div>
              </div>
            </div>
            {heading("Similar products")}
            {cards(ps.filter((a) => a.c === p.c && a.id !== p.id))}
          </>
        );
      }
      case "family-cart":
        return db.hosted ? (
          <p>{t("Family sharing is available in the local demo.")}</p>
        ) : (
          <>
            <p>
              {t(
                "Share a grocery list with another local account. Anyone with the invite code can view and replace the list. Orders and addresses stay private.",
              )}
            </p>
            {db.family ? (
              <div className="panel">
                <b>{t("Invite code")}</b>
                <code>{db.family}</code>
                {items(db.shared || {}).map((p) => (
                  <p key={p.id}>
                    {p.brand} {nameOf(p)} × {db.shared?.[p.id]}
                  </p>
                ))}
                <button
                  className="secondary"
                  onClick={() => api("family-save", { cart })}
                >
                  {t("Replace shared list with my cart")}
                </button>
                <button
                  className="primary"
                  disabled={!items(db.shared || {}).length}
                  onClick={() => add(db.shared || {})}
                >
                  {t("Add shared list to cart")}
                </button>
                <button onClick={() => api("read")}>{t("Refresh list")}</button>
              </div>
            ) : (
              <button className="primary" onClick={() => api("family-create")}>
                {t("Create household")}
              </button>
            )}
            <form
              className="panel"
              onSubmit={(e) => {
                e.preventDefault();
                api("family-join", {
                  id: new FormData(e.currentTarget).get("invite"),
                });
              }}
            >
              <input placeholder={t("Invite code")} required name="invite" />
              <button>{t("Join household")}</button>
            </form>
          </>
        );
      case "cart":
        return basket;
      case "checkout":
        return checkout;
      case "orders":
      case "track-order":
      case "order-confirmation":
        return orders();
      case "account":
        return account;
      case "login":
      case "signup":
        if (confirmEmail)
          return (
            <section className="panel" aria-live="polite">
              <h1>Check your email</h1>
              <p>
                Open the confirmation link for {confirmEmail}, then sign in.
              </p>
              <a className="primary" href="/login">
                Sign in
              </a>
              <button
                disabled={busy}
                onClick={() => api("resend", { email: confirmEmail })}
              >
                Resend confirmation
              </button>
              <button onClick={() => checkEmail("")}>Change email</button>
            </section>
          );
        return (
          <form
            className="authCard"
            onSubmit={(e) => {
              e.preventDefault();
              api(
                page,
                Object.fromEntries(new FormData(e.currentTarget)),
                location.search === "?admin=1" ? "/admin" : "/account",
              );
            }}
          >
            <div className="authCover">
              <ShoppingBasket size={32} />
              <strong>Basketly</strong>
            </div>
            <div className="authBody">
              <h1>{t(page === "login" ? "Welcome back" : "Create account")}</h1>
              <p>
                {t(
                  page === "login"
                    ? "Sign in to manage your orders"
                    : "Save your favourites and track orders",
                )}
              </p>
              <label htmlFor="accountEmail">{t("Email")}</label>
              <div className="authField">
                <Mail size={19} />
                <input
                  id="accountEmail"
                  required
                  type="email"
                  autoComplete="email"
                  name="email"
                  placeholder="name@example.com"
                />
              </div>
              <label htmlFor="accountPassword">{t("Password")}</label>
              <div className="authField">
                <LockKeyhole size={19} />
                <input
                  id="accountPassword"
                  required
                  type={reveal ? "text" : "password"}
                  minLength={8}
                  maxLength={128}
                  autoComplete={
                    page === "login" ? "current-password" : "new-password"
                  }
                  name="password"
                  placeholder={t("At least 8 characters")}
                />
                <button
                  type="button"
                  aria-label={t(reveal ? "Hide password" : "Show password")}
                  onClick={() => showPassword(!reveal)}
                >
                  {reveal ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              <button className="primary" disabled={busy}>
                {t(page === "login" ? "Sign in" : "Create account")}
                <ArrowRight size={18} />
              </button>
              <div className="authSwitch">
                {t(
                  page === "login"
                    ? "New to Basketly?"
                    : "Already have an account?",
                )}{" "}
                <a href={page === "login" ? "/signup" : "/login"}>
                  {t(page === "login" ? "Create account" : "Sign in")}
                </a>
              </div>
            </div>
          </form>
        );
      case "smart-shop":
        return (
          <>
            {smart}
            <a className="primary" href="/ai-assistant">
              {t("Basketly AI")}
            </a>
          </>
        );
      case "smart-swap":
        return swap;
      case "budget-basket":
        return planner;
      case "snap-and-shop":
      case "ai-assistant":
        return snap;
      case "bundles":
        if (!sub) return packs();
        if (!pack) break;
        return (
          <>
            {pack.items.map((i) => (
              <p key={i}>{nameOf(ps[i])} · 1 pack</p>
            ))}
            <button
              className="secondary"
              onClick={() =>
                edit(Object.fromEntries(pack.items.map((i) => [i, 1])))
              }
            >
              {t("Customize packs")}
            </button>
            {review}
          </>
        );
      case "about":
        return (
          <p>
            {t(
              "Basketly is a local grocery shopping demo for Bhimavaram. All stores and offers are illustrative.",
            )}
          </p>
        );
      case "privacy":
        return (
          <p>
            {t(
              "Your cart and addresses stay in this browser. Local orders persist in SQLite. Vision uploads go to OpenAI only when configured. Use sample details.",
            )}
          </p>
        );
      case "help":
        return (
          <p>
            {t(
              "Use PIN 534201–534204. Demo orders can be cancelled before packing from",
            )}{" "}
            <a href="/orders">{t("Orders")}</a>
            {t(". Use Account to switch demo roles.")}
          </p>
        );
    }
    return (
      <p>
        {t("Page unavailable.")} <a href="/">{t("Back to Basketly")}</a>
      </p>
    );
  }
  const title =
    tools.find((t) => t[2] === page)?.[0] ||
    pack?.name ||
    (
      {
        "order-confirmation": "Order placed",
        "track-order": "Track order",
        deals: "Today’s Best Deals",
        "ai-assistant": "Basketly AI",
        category: [...nav, ...categories].find((c) => slug(c) === sub),
      } as Record<string, string>
    )[page] ||
    (sub || page).replaceAll("-", " ");
  const accountUrl = db.role === "customer" ? "/account" : "/" + db.role;
  const logo = (
    <a href="/" className="logo">
      <span>
        <ShoppingBasket strokeWidth={2.5} size={37} />
        <Leaf size={17} />
      </span>
      Basketly
    </a>
  );
  return (
    <>
      <header>
        <div className="wrap top">
          <button
            className="menuBtn"
            aria-label={t("Menu")}
            onClick={() => open("menu")}
          >
            <Menu />
            <span>{t("Menu")}</span>
          </button>
          {logo}
          <button className="place" onClick={() => open("location")}>
            <MapPin size={22} />
            <span>
              <small>
                {t(availableSlots.length ? "Delivery tomorrow" : "Slots full")}
              </small>
              {t("Bhimavaram")} <ChevronDown size={14} />
            </span>
          </button>
          <form
            className="search"
            action="/search"
            onSubmit={(e) => {
              const text = q.trim().toLowerCase();
              if (
                [
                  "menu",
                  "మెనూ",
                  "మెను",
                  "मेन्यू",
                  "मेनू",
                  "language",
                  "భాష",
                  "भाषा",
                  "లాంగ్వేజ్",
                ].includes(text)
              ) {
                e.preventDefault();
                focusOn(false);
                search("");
                open(
                  ["menu", "మెనూ", "మెను", "मेन्यू", "मेनू"].includes(text)
                    ? "menu"
                    : "language",
                );
              }
            }}
          >
            <Search />
            <input
              name="q"
              value={q}
              autoComplete="off"
              aria-label={t("Search groceries")}
              onFocus={() => focusOn(true)}
              onBlur={() => setTimeout(() => focusOn(false), 200)}
              onChange={(e) => search(e.target.value)}
              placeholder={t(
                "Search for " +
                  [
                    "rice, milk, vegetables...",
                    "Amul butter",
                    "breakfast essentials",
                  ][hint],
              )}
            />
            <button
              className="photoButton"
              type="button"
              title={t("Search by photo")}
              aria-label={t("Search by photo")}
              onClick={() => {
                focusOn(false);
                open("photo");
              }}
            >
              <Camera size={22} />
            </button>
            {focus && q && (
              <div className="suggest">
                {ps
                  .filter((p) => findFood(p, q))
                  .slice(0, 5)
                  .map((p) => (
                    <a key={p.id} href={productLink(p)}>
                      {pic(p.image)}
                      {p.brand} {nameOf(p)} · {money(p.price)}
                    </a>
                  ))}
                <button>
                  {t("Search for “")}
                  {q}”
                </button>
              </div>
            )}
          </form>
          <button
            className="langBtn"
            aria-label={t("Language")}
            onClick={() => open("language")}
          >
            <Globe size={18} />
            <span className="longLang">
              {languages[lang as keyof typeof languages]}
            </span>
            <span className="shortLang">{lang}</span>
            <ChevronDown size={14} />
          </button>
          <a
            className="desktop"
            href={
              (db.user === "Demo customer" || db.user === "Guest") &&
              db.role === "customer"
                ? "/login"
                : accountUrl
            }
          >
            <UserRound />
            {(db.user === "Demo customer" || db.user === "Guest") &&
            db.role === "customer"
              ? t("Login")
              : t("Account")}
          </a>
          <a aria-label={t("Wishlist")} href="/wishlist">
            <Heart />
          </a>
          <button className="primary cart" onClick={() => open("cart")}>
            <ShoppingCart />
            {count
              ? count + " · " + money(amount)
              : ["My Cart", "कार्ट", "కార్ట్"][
                  ["EN", "HI", "TE"].indexOf(local.language)
                ]}
          </button>
        </div>
        <nav>
          <div className="wrap">
            <button onClick={() => open("categories")}>
              <LayoutGrid size={18} /> {t("All Categories")}{" "}
              <ChevronDown size={15} />
            </button>
            {nav.map((n) => (
              <a key={n} href={"/category/" + slug(n)}>
                {t(n)}
              </a>
            ))}
            <a href="/deals">
              <BadgePercent size={18} />
              {t("Today’s Deals")}
            </a>
            <a href="/my-kitchen">
              <ChefHat size={17} />
              {t("My Kitchen")}
            </a>
          </div>
        </nav>
      </header>
      <main
        className={
          "wrap " +
          (page ? "inner " : "") +
          ([
            "account",
            "admin",
            "orders",
            "order-confirmation",
            "track-order",
            "checkout",
            "cart",
            "login",
            "signup",
            "smart-swap",
            "budget-basket",
            "ai-assistant",
            "snap-and-shop",
          ].includes(page) ||
          (pack && !kitchen)
            ? "narrow"
            : "")
        }
      >
        {page &&
          !kitchen &&
          !["product", "account", "login", "signup"].includes(page) && (
            <h1>{page === "admin" ? "Store admin" : t(title)}</h1>
          )}
        {accountFailed && (
          <button
            className="secondary"
            onClick={() => void refreshAccount().catch(() => {})}
          >
            {t("Account not synced. Tap to retry.")}
          </button>
        )}
        {syncFailed && (
          <button
            className="secondary"
            onClick={() => void refreshCart().catch(() => {})}
          >
            {t("Cart not synced. Tap to retry.")}
          </button>
        )}
        {body()}
      </main>
      <footer>
        <div className="wrap">
          {logo}
          <p>{t("Shop smarter. Save more. Waste less.")}</p>
          <div className="links">
            {["about", "privacy"].map((p) => (
              <a key={p} href={href(p)}>
                {t(p.replace("-", " "))}
              </a>
            ))}
          </div>
          <small>
            {db.hosted
              ? "Hosted · Illustrative catalog"
              : t(
                  "Local demo · Illustrative prices, stores, delivery and payments",
                )}
          </small>
        </div>
      </footer>
      <div className="bottom">
        {[Home, LayoutGrid, ChefHat, ShoppingCart, UserRound].map((Icon, i) => (
          <a
            key={i}
            href={["/", "/categories", "/my-kitchen", "/cart", accountUrl][i]}
          >
            <Icon />
            {
              [
                t("Home"),
                t("Categories"),
                t("My Kitchen"),
                t("Cart") + " " + (count || ""),
                t("Account"),
              ][i]
            }
          </a>
        ))}
      </div>
      {modal === "photo" ? (
        <PhotoSearch
          vision={vision}
          ps={ps}
          lang={lang}
          close={() => open("")}
        />
      ) : (
        modal && (
          <div className="overlay" onClick={() => open("")}>
            <aside
              className={modal === "menu" ? "sideMenu" : ""}
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="line">
                <h2>
                  {modal === "cart" ? (
                    <a href="/cart">
                      {t("My Cart")} ({count})
                    </a>
                  ) : (
                    t(modal)
                  )}
                </h2>
                <button
                  autoFocus
                  aria-label={t("Close")}
                  onClick={() => open("")}
                >
                  <X />
                </button>
              </div>
              {modal === "cart" ? (
                basket
              ) : modal === "categories" ? (
                cats()
              ) : modal === "location" ? (
                <>
                  <p>{t("Bhimavaram · 534201–534204")}</p>
                  <p>{t("Changing store clears your cart.")}</p>
                  {stores.map((s, i) => (
                    <button
                      className="panel"
                      key={s}
                      onClick={() => {
                        if (i !== store) {
                          save({ ...local, store: i });
                          set({});
                        }
                        open("");
                      }}
                    >
                      {s} {i === store ? "✓" : ""}
                    </button>
                  ))}
                </>
              ) : modal === "language" ? (
                <>
                  <p>{t("Choose language")}</p>
                  {["EN", "HI", "TE"].map((language) => (
                    <button
                      className="panel"
                      key={language}
                      onClick={() => {
                        localStorage.setItem("basketly.language", language);
                        save({ ...local, language });
                        open("");
                      }}
                    >
                      {languages[language as keyof typeof languages]}{" "}
                      {language === lang ? "✓" : ""}
                    </button>
                  ))}
                </>
              ) : (
                <div className="menuItems">
                  {[
                    {
                      group: "My Account",
                      items: [
                        ["account", "Account", UserRound],
                        ["orders", "My Orders", ClipboardList],
                        ["wishlist", "Wishlist", Heart],
                        ["account/addresses", "Saved addresses", MapPinned],
                        ["account/lists", "Saved lists", BookOpen],
                        ["account/savings", "Savings", WalletCards],
                        ...(!db.hosted
                          ? [["family-cart", "Family cart", Users] as const]
                          : []),
                      ] as const,
                    },
                    {
                      group: "Shopping",
                      items: [
                        ["my-kitchen", "My Kitchen", ChefHat],

                        ["cart", "My Cart", ShoppingCart],
                        ["categories", "Categories", LayoutGrid],
                        ["deals", "Today’s Deals", BadgePercent],
                        ["brands", "Brands", Receipt],
                        ["bundles", "Bundles", Package],
                        ["smart-shop", "Smart Shop", Sparkles],
                        ["ai-assistant", "Basketly AI", Sparkles],
                      ] as const,
                    },
                  ].map((group) => (
                    <section key={group.group}>
                      <h3>{t(group.group)}</h3>
                      {group.items.map(([route, label, Icon]) => (
                        <a
                          key={route}
                          href={href(route)}
                          aria-current={
                            route === path.join("/") ? "page" : undefined
                          }
                        >
                          <Icon />
                          {t(label)}
                          <ChevronRight />
                        </a>
                      ))}
                    </section>
                  ))}
                  <button onClick={() => open("language")}>
                    <Globe />
                    {t("Language")} ·{" "}
                    <span className="longLang">
                      {languages[lang as keyof typeof languages]}
                    </span>
                    <span className="shortLang">{lang}</span>
                    <ChevronRight />
                  </button>
                  <a href="/help">
                    <HelpCircle />
                    {t("Help")}
                    <ChevronRight />
                  </a>
                  {db.user === "Demo customer" && (
                    <a href="/account">
                      <Users />
                      {t("Switch demo role")}
                      <ChevronRight />
                    </a>
                  )}
                  {db.user === "Demo customer" || db.user === "Guest" ? (
                    <a href="/login">
                      <LogIn />
                      {t("Sign in")}
                      <ChevronRight />
                    </a>
                  ) : (
                    <button onClick={() => api("logout", {}, "/")}>
                      <LogIn />
                      {t("Sign out")}
                    </button>
                  )}
                </div>
              )}
            </aside>
          </div>
        )
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
