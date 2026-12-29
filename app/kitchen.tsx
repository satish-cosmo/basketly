"use client";
import { useCallback, useState, useEffect, useRef, ReactNode } from "react";
import {
  Carrot,
  Apple,
  Milk,
  Wheat,
  Bean,
  Flame,
  Leaf,
  Drumstick,
  Droplet,
  Croissant,
  Nut,
  Amphora,
  Utensils,
  Snowflake,
  Cake,
  Package,
  Search,
  X,
  Check,
  Plus,
  Minus,
  Camera,
  Mic,
  Heart,
  Clock,
  SlidersHorizontal,
  ChevronDown,
  ChefHat,
  Share2,
  Users,
  Bookmark,
  Settings2,
} from "lucide-react";
import { type Cart, type Product, money, subtotal } from "../lib/catalog";
import { type State } from "../lib/types";
import {
  book,
  empty,
  names,
  rice,
  ingredient,
  unit,
  size,
  today,
  mapped,
  sections,
  amount,
  basics,
  suggest,
  recognize,
  evaluate,
  quickPantry,
  recipeSelection,
  startOrder,
  titleOf,
  type Result,
  type KitchenData,
  type Entry,
} from "../lib/kitchen";
import { cooking } from "../lib/food";
import { translate } from "../lib/language";
import "./kitchen.css";
type Props = {
  remoteKitchen?: KitchenData;
  syncKitchen?: (before: KitchenData, after: KitchenData) => Promise<void>;
  ps: Product[];
  cart: Cart;
  db: State & { uid: string };
  lang: string;
  add: (a: Cart) => void;
  route: string;
  store: number;
  owned?: number[];
};
const icons = [
  Carrot,
  Apple,
  Milk,
  Wheat,
  Bean,
  Flame,
  Leaf,
  Drumstick,
  Droplet,
  Croissant,
  Nut,
  Amphora,
  Utensils,
  Snowflake,
  Cake,
  Package,
];
const quick = [4, 5, rice, 10, 8, 6, 11];
const filters = [
  "Vegetarian",
  "Non-vegetarian",
  "Vegan",
  "Eggless",
  "Breakfast",
  "Lunch",
  "Dinner",
  "Snacks",
  "Desserts",
  "South Indian",
  "North Indian",
  "Andhra",
  "International",
  "Under 15 minutes",
  "Under 30 minutes",
  "Under 60 minutes",
  "Easy",
  "Budget-friendly",
];
type Voice = {
  lang: string;
  start: () => void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onerror: () => void;
  onend: () => void;
};
function Drawer({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="kDrawer"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="line kHead">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export default function Kitchen({
  ps,
  cart,
  db,
  lang,
  add,
  route,
  store,
  owned,
  remoteKitchen,
  syncKitchen,
}: Props) {
  const key = "kitchen:" + db.uid;
  const [data, update] = useState<KitchenData>(empty),
    [ready, load] = useState(false),
    [modal, open] = useState(""),
    [query, search] = useState(""),
    [edit, choose] = useState(-1),
    [entry, setEntry] = useState<Entry>({}),
    [notice, msg] = useState(""),
    [tab, view] = useState(2),
    [sort, order] = useState("Best Match"),
    [budget, limit] = useState(""),
    [filter, setFilter] = useState<string[]>([]),
    [onlySaved, favorites] = useState(false),
    [servings, serve] = useState(2),
    [target, select] = useState<Result>(),
    [basket, setBasket] = useState<Record<number, { id: number; n: number }>>(
      {},
    ),
    [review, inspect] = useState<number[]>([]),
    [listening, listen] = useState(false),
    [busy, wait] = useState(false),
    [step, go] = useState(0),
    [remaining, tick] = useState(0),
    [expiry, setExpiry] = useState(false),
    [excludeQuery, exclude] = useState(""),
    [leftovers, setLeft] = useState<KitchenData>(empty),
    [saveState, status] = useState(""),
    [voice, allowVoice] = useState(false);
  const [notifyLater] = useState(() => {
    let timer: ReturnType<typeof setTimeout>;
    return (fn: () => void) => {
      clearTimeout(timer);
      timer = setTimeout(fn, 3600);
    };
  });
  const t = (s: string) => translate(s, lang),
    ing = (id: number) => ingredient(id, lang);
  const date = today(),
    ids = Object.keys(data.pantry).map(Number);
  const r = book.find((r) => r.slug === route);
  const signed =
    db.uid !== "visitor" &&
    db.user !== "Demo customer" &&
    db.role === "customer";
  useEffect(() => {
    if (!db.uid) return;
    const cache = localStorage.getItem(key);
    update((signed ? db.kitchen : null) || (cache ? JSON.parse(cache) : empty));
    load(true);
    allowVoice(
      "SpeechRecognition" in window || "webkitSpeechRecognition" in window,
    );
    if (location.hash === "#saved") favorites(true);
    if (location.hash === "#purchases") open("purchases");
    if (location.hash === "#cook" && r) open("cook");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db.uid]);
  useEffect(() => {
    if (remoteKitchen) update(remoteKitchen);
  }, [remoteKitchen]);
  const notify = useCallback(
    (s: string) => {
      msg(s);

      notifyLater(() => msg(""));
    },
    [notifyLater],
  );
  const [enqueue] = useState(() => {
    let promise = Promise.resolve();
    return (fn: () => Promise<void>) => {
      promise = promise.then(fn);
    };
  });
  function commit(d: KitchenData, explicit = false) {
    update(d);
    localStorage.setItem(key, JSON.stringify(d));
    if (!signed) {
      if (explicit) notify(t("Pantry saved"));
      return;
    }
    status("Saving…");
    if (syncKitchen) {
      void syncKitchen(data, d)
        .then(() => {
          status("");
          if (explicit) notify(t("Pantry saved"));
        })
        .catch(() => status("Saved on this device only. Retry Save pantry."));
      return;
    }
    enqueue(async () => {
      try {
        const res = await fetch("/api", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "kitchen", kitchen: d }),
          keepalive: true,
        });
        if (!res.ok) throw Error();
        status("");
        if (explicit) notify(t("Pantry saved"));
      } catch {
        status("Saved on this device only. Retry Save pantry.");
      }
    });
  }
  function change(i: number, e?: Entry) {
    const pantry = { ...data.pantry };
    if (e) pantry[i] = e;
    else delete pantry[i];
    commit({ ...data, pantry });
    view(2);
  }
  function insert(values: number[]) {
    const pantry = { ...data.pantry };
    for (const i of values) pantry[i] ??= {};
    commit({ ...data, pantry });
    view(2);
    search("");
    open("");
  }
  function toggle(i: number) {
    if (data.pantry[i]) change(i);
    else change(i, {});
    search("");
  }
  const expired = (i: number) =>
    !!data.pantry[i]?.expiry && data.pantry[i].expiry! < date;
  const saved = (s: string) => data.saved.includes(s);
  function heart(s: string) {
    return (
      <button
        className="kHeart"
        aria-label={saved(s) ? "Unsave recipe" : "Save recipe"}
        aria-pressed={saved(s)}
        onClick={() =>
          commit({
            ...data,
            saved: saved(s)
              ? data.saved.filter((x) => x !== s)
              : [s, ...data.saved],
          })
        }
      >
        <Heart size={19} fill={saved(s) ? "#d83953" : "none"} />
      </button>
    );
  }
  const [preview, showPreview] = useState(false);
  const quickData = owned ? quickPantry(owned) : undefined;
  const current = r
    ? evaluate(
        r,
        quickData
          ? { ...data, pantry: { ...data.pantry, ...quickData.pantry } }
          : data,
        cart,
        ps,
        servings,
        date,
      )
    : undefined;
  function orderNow(x: Result, extras?: Cart) {
    const { selected, unavailable } = recipeSelection(x, cart, ps, extras);
    const cost = subtotal(ps, selected);
    if (!cost) return null;
    return (
      <button
        className="primary orderNow"
        onClick={() => startOrder(x, cart, ps, store, db.uid, extras)}
      >
        {t(unavailable.length ? "Order available items" : "Order now")} ·{" "}
        {money(cost)}
      </button>
    );
  }
  const steps = r
    ? (lang !== "EN" && cooking[r.i]
        ? cooking[r.i][lang === "TE" ? 3 : 4]
        : r.method
      ).split(/(?<=[.।])\s+/)
    : [];
  const cookingMode = modal === "cook";
  useEffect(() => {
    if (!cookingMode) return;
    let handle: WakeLockSentinel | undefined,
      done = false;
    async function keep() {
      if (document.hidden || !navigator.wakeLock) return;
      try {
        handle = await navigator.wakeLock.request("screen");
        if (done) await handle.release();
      } catch {}
    }
    keep();
    document.addEventListener("visibilitychange", keep);
    return () => {
      done = true;
      handle?.release();
      document.removeEventListener("visibilitychange", keep);
    };
  }, [cookingMode]);
  useEffect(() => {
    if (!remaining || !cookingMode) return;
    const id = setTimeout(() => {
      tick(Math.max(0, remaining - 1));
      if (remaining === 1) notify("Timer finished");
    }, 1000);
    return () => clearTimeout(id);
  }, [remaining, cookingMode, notify]);
  if (!ready) return <p role="status">{t("Loading recipes…")}</p>;
  const matches = book
    .filter(
      (r) =>
        !r.required.some((x) => data.exclude.includes(x.id)) &&
        (!onlySaved || saved(r.slug)),
    )
    .map((r) => evaluate(r, data, cart, ps, 2, date))
    .filter(
      (x) =>
        (!ids.length || onlySaved || x.lines.some((l) => l.have > 0)) &&
        (budget === "" || x.cost <= +budget) &&
        filter.every((f) => {
          const a = x.r;
          if (f === "Vegetarian") return a.diet !== "Non-vegetarian";
          if (f === "Eggless") return !a.required.some((i) => i.id === 10);
          if (f.startsWith("Under")) return a.time < Number(f.split(" ")[1]);
          if (f === "Budget-friendly") return x.cost <= 100;
          return [a.cuisine, a.meal, a.level, a.diet].includes(f);
        }),
    )
    .sort(
      (a, b) =>
        (expiry ? a.expiry.localeCompare(b.expiry) : 0) ||
        (sort === "Fewest Missing Ingredients"
          ? a.missing.length - b.missing.length
          : sort === "Lowest Additional Cost"
            ? a.cost - b.cost
            : sort === "Fastest to Cook"
              ? a.r.time - b.r.time
              : sort === "Most Popular"
                ? (data.history[b.r.slug] || 0) - (data.history[a.r.slug] || 0)
                : 0) ||
        b.percent - a.percent ||
        a.missing.length - b.missing.length ||
        (ids.length ? a.cost - b.cost : 0),
    );
  const groups = [
    matches.filter((m) => !m.missing.length),
    matches.filter((m) => [1, 2].includes(m.missing.length)),
    matches,
  ];
  const found = groups[tab];
  const start = (x: Result) => {
    select(x);
    setBasket(
      Object.fromEntries(
        x.lines
          .filter((l) => l.gap && l.options.length)
          .map((l) => [l.id, { id: l.options[0].p.id, n: l.options[0].n }]),
      ),
    );
    open("buy");
  };
  const purchase = Object.values(basket).reduce<Cart>((a, x) => {
    a[x.id] = (a[x.id] || 0) + x.n;
    return a;
  }, {});
  const price = subtotal(ps, purchase);
  function chips(list: number[]) {
    return (
      <div className="kChips">
        {list.map((i) => (
          <button
            key={i}
            aria-pressed={!!data.pantry[i]}
            onClick={() => toggle(i)}
          >
            {data.pantry[i] ? <Check /> : <Plus />}
            {ing(i)}
          </button>
        ))}
      </div>
    );
  }
  function detect(text: string) {
    const values = recognize(text);
    if (!values.length) {
      notify("No ingredients recognized. Try typing a name.");
      return;
    }
    inspect(values);
    open("review");
  }
  async function scan(file: File) {
    if (file.size > 4000000) return notify("Please choose an image under 4 MB");
    const form = new FormData();
    form.append("image", file);
    form.append("mode", "fridge");
    wait(true);
    try {
      const res = await fetch("/api/vision", { method: "POST", body: form });
      const j = await res.json();
      if (j.text) detect(j.text);
      else notify(j.error);
    } catch {
      notify("Scan failed. Try ingredient search.");
    } finally {
      wait(false);
    }
  }
  function speak() {
    const w = window as unknown as Record<string, new () => Voice>;
    const recognition = new (
      w.SpeechRecognition || w.webkitSpeechRecognition
    )();
    recognition.lang =
      lang === "TE" ? "te-IN" : lang === "HI" ? "hi-IN" : "en-IN";
    recognition.onresult = (e) => detect(e.results[0][0].transcript);
    recognition.onend = () => listen(false);
    recognition.onerror = () => {
      listen(false);
      notify("Voice unavailable. Try ingredient search.");
    };
    try {
      recognition.start();
      listen(true);
    } catch {
      listen(false);
      notify("Cannot start voice input.");
    }
  }
  const combined = recognize(query);
  const suggestions = suggest(query).slice(0, 8);
  const selector = (
    <>
      <div className="line">
        <h3>
          {t("My Ingredients")} ({ids.length})
        </h3>
        {ids.length > 0 && (
          <button
            onClick={() => {
              if (confirm(t("Clear your pantry?")))
                commit({ ...data, pantry: {} });
            }}
          >
            {t("Clear all")}
          </button>
        )}
      </div>
      <div className="kSearch">
        <Search />
        <input
          aria-label={t("Search ingredients")}
          placeholder={t("Search ingredients...")}
          value={query}
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && combined.length > 1) insert(combined);
            else if (e.key === "Enter" && suggestions.length)
              insert([suggestions[0]]);
            if (e.key === "Escape") search("");
          }}
        />
        {query && (
          <button onClick={() => search("")}>
            <X />
          </button>
        )}
      </div>
      {query &&
        (combined.length > 1 ? (
          <button className="kMulti" onClick={() => insert(combined)}>
            {t("Add ingredients")} · {combined.map(ing).join(", ")}
          </button>
        ) : suggestions.length ? (
          chips(suggestions)
        ) : (
          <p>{t("Ingredient not found")}</p>
        ))}
      <div className="kChips">
        {ids.map((i) => {
          const e = data.pantry[i];
          return (
            <span key={i} className={expired(i) ? "past" : ""}>
              <button
                onClick={() => {
                  choose(i);
                  setEntry({ ...e, unit: e.unit || unit(i) });
                  open("edit");
                }}
              >
                {ing(i)} {e.qty ? e.qty + " " + e.unit : ""}{" "}
                {expired(i) ? "· Expired" : e.expiry || ""}
                <Settings2 />
              </button>
              <button aria-label={"Remove " + ing(i)} onClick={() => change(i)}>
                <X />
              </button>
            </span>
          );
        })}
      </div>
      <div className="kActions">
        <button onClick={() => open("scan")}>
          <Camera />
          {t("Scan my fridge")}
        </button>
        {voice && (
          <button disabled={listening} onClick={speak}>
            <Mic />
            {listening ? "Listening…" : t("Voice")}
          </button>
        )}
      </div>
      <div className="kActions">
        <button onClick={() => open("basics")}>
          {t("I have basic essentials")}
        </button>
        <button onClick={() => open("purchases")}>{t("Purchases")}</button>
      </div>
      <div className="kActions">
        <button className="secondary" onClick={() => commit(data, true)}>
          {t("Save pantry")}
        </button>
        <button className="primary kMobile" onClick={() => open("ingredients")}>
          {t("Add ingredients")}
        </button>
      </div>
      {saveState && <small>{saveState}</small>}
    </>
  );
  const categories = (
    <div className="kCategories">
      {sections.map(({ name, ids }, j) => {
        const Icon = icons[j];
        return (
          <details key={name} open={j === 0}>
            <summary>
              <Icon />
              {t(name)}
              <small>{ids.length}</small>
              <ChevronDown />
            </summary>
            {chips(ids)}
          </details>
        );
      })}
    </div>
  );
  const tabs = ["Ready to Cook", "Missing 1–2 Ingredients", "All Matches"];
  const title = (x: Result) => titleOf(x.r, lang);
  function badge(x: Result) {
    return (
      <div className={"kScore " + (!x.missing.length ? "full" : "")}>
        <div className="line">
          <span>
            {x.available}/{x.lines.length} {t("available")}
          </span>
          <b>
            {x.percent}% {t("match")}
          </b>
        </div>
        <progress value={x.percent} max="100" />
      </div>
    );
  }
  function meta(x: Result) {
    return (
      <div className="kMeta">
        <span className={x.r.diet === "Non-vegetarian" ? "meat" : ""}>
          {t(x.r.diet)}
        </span>
        <Clock />
        <span title={x.r.prep + " min prep + " + x.r.cook + " min cooking"}>
          {x.r.time} min
        </span>{" "}
        · {t(x.r.level)} <Users />
        {x === current ? servings : 2}
      </div>
    );
  }
  function card(x: Result) {
    const { r, missing, cost } = x,
      url = "/my-kitchen/" + r.slug;
    return (
      <article className="kCard" key={r.slug}>
        <a href={url}>
          <img loading="lazy" alt={title(x)} src={"/" + r.photo + ".webp"} />
        </a>
        {heart(r.slug)}
        <div className="kInfo">
          <h3>{title(x)}</h3>
          {meta(x)}
          {badge(x)}
          <div className="kMissing">
            {missing.length ? (
              <>
                <b>{t("Missing")} </b>
                {missing
                  .map(
                    (l) =>
                      ing(l.id) +
                      (l.have > 0
                        ? " (" + (l.need - l.have) + " " + unit(l.id) + ")"
                        : ""),
                  )
                  .join(", ")}
              </>
            ) : (
              <strong>{t("You have all the ingredients!")}</strong>
            )}
          </div>
          {missing.length > 0 && (
            <small>
              {Number.isFinite(cost)
                ? cost
                  ? t("Additional cost") + " · " + money(cost)
                  : t("Already in cart")
                : t("Some items unavailable")}
            </small>
          )}
          <div className="kBtns">
            <a href={url} className="secondary">
              {t("View Recipe")}
            </a>
            {!missing.length ? (
              <a className="primary" href={url + "#cook"}>
                {t("Start Cooking")}
              </a>
            ) : (
              x.lines.some((l) => l.gap > 0) && (
                <button className="primary" onClick={() => start(x)}>
                  {t("Add missing to cart")}
                </button>
              )
            )}
          </div>
          {!!missing.length && orderNow(x)}
        </div>
      </article>
    );
  }
  const filtersUI = (
    <>
      <div className="kChips">
        {filters.map((f) => (
          <button
            key={f}
            aria-pressed={filter.includes(f)}
            onClick={() =>
              setFilter(
                filter.includes(f)
                  ? filter.filter((v) => v !== f)
                  : [...filter, f],
              )
            }
          >
            {t(f)}
          </button>
        ))}
      </div>
      <h3>{t("Additional budget")}</h3>
      <div className="kChips">
        {[0, 50, 100, 200].map((n) => (
          <button
            aria-pressed={budget === String(n)}
            key={n}
            onClick={() => limit(String(n))}
          >
            {money(n)}
          </button>
        ))}
      </div>
      <input
        type="number"
        min="0"
        placeholder="Custom budget (₹)"
        value={budget}
        onChange={(e) => limit(e.target.value)}
      />
      <label>
        <input
          type="checkbox"
          checked={expiry}
          onChange={(e) => setExpiry(e.target.checked)}
        />{" "}
        {t("Use before expiry")}
      </label>
      <h3>{t("Exclude ingredients")}</h3>
      <input
        value={excludeQuery}
        onChange={(e) => exclude(e.target.value)}
        placeholder={t("Search ingredients...")}
      />
      <div className="kChips">
        {[
          ...new Set([...data.exclude, ...suggest(excludeQuery).slice(0, 6)]),
        ].map((id) => (
          <button
            key={id}
            aria-pressed={data.exclude.includes(id)}
            onClick={() => {
              commit({
                ...data,
                exclude: data.exclude.includes(id)
                  ? data.exclude.filter((v) => v !== id)
                  : [...data.exclude, id],
              });
              exclude("");
            }}
          >
            {ing(id)}
          </button>
        ))}
      </div>
      <small>
        Exclusions check named ingredients only. Check labels for allergens.
      </small>
      <button
        onClick={() => {
          limit("");
          setFilter([]);
          setExpiry(false);
          commit({ ...data, exclude: [] });
        }}
      >
        {t("Reset filters")}
      </button>
    </>
  );
  const main = (
    <>
      <h1>{t("What's in your kitchen?")}</h1>
      <p>
        {t("Select the ingredients you have and discover what you can cook.")}
      </p>
      <div className="kLayout">
        <section className="kPanel">
          {selector}
          {ids.some(expired) && (
            <p role="status">
              {t("Expired items are excluded. Replace them before cooking.")}
            </p>
          )}
          <div className="kDesktop">{categories}</div>
        </section>
        <section className="kResults">
          {!ids.length && !onlySaved && (
            <div className="kWelcome">
              <h3>{t("Let's see what you can cook!")}</h3>
              <p>
                {t("Add ingredients from your kitchen to discover recipes.")}
              </p>
              {chips(quick)}
            </div>
          )}
          <div className="line">
            <h2>
              {onlySaved
                ? t("Saved recipes") + " (" + matches.length + ")"
                : ids.length
                  ? matches.length +
                    " " +
                    t("recipes found with your ingredients")
                  : t("Explore recipes") + " (" + matches.length + ")"}
            </h2>
            <button
              className="kSave"
              onClick={() => {
                favorites(!onlySaved);
                view(2);
              }}
              aria-pressed={onlySaved}
            >
              <Bookmark size={18} fill={onlySaved ? "currentColor" : "none"} />
              {t("Saved")} {data.saved.length}
            </button>
          </div>
          <div className="kTabs">
            {tabs.map((s, i) => (
              <button key={i} aria-pressed={i === tab} onClick={() => view(i)}>
                {t(s)} <b>{groups[i].length}</b>
              </button>
            ))}
          </div>
          <div className="kSort">
            <button onClick={() => open("filters")}>
              <SlidersHorizontal size={17} />
              {t("Filters")} {filter.length + data.exclude.length || ""}
            </button>
            <select
              aria-label="Additional budget"
              value={
                ["", "0", "50", "100", "200"].includes(budget)
                  ? budget
                  : "custom"
              }
              onChange={(e) =>
                e.target.value === "custom"
                  ? open("filters")
                  : limit(e.target.value)
              }
            >
              <option value="">{t("Any budget")}</option>
              {[0, 50, 100, 200].map((n) => (
                <option value={n} key={n}>
                  ≤ {money(n)}
                </option>
              ))}
              <option value="custom">
                {budget && !["0", "50", "100", "200"].includes(budget)
                  ? money(+budget)
                  : t("Custom")}
              </option>
            </select>
            <select
              aria-label="Sort recipes"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              {[
                "Best Match",
                "Fewest Missing Ingredients",
                "Lowest Additional Cost",
                "Fastest to Cook",
                "Most Popular",
              ].map((s) => (
                <option key={s} value={s}>
                  {t(s)}
                </option>
              ))}
            </select>
          </div>
          <small>
            {t(
              "Without quantities, matches assume enough on hand. Costs exclude delivery.",
            )}
            {sort === "Most Popular" ? " Ranked by your cooking history." : ""}
          </small>
          {!found.length && (
            <p>
              {t(
                tab === 0 ? "No complete matches yet." : "No matching recipes.",
              )}{" "}
              <button
                onClick={() => {
                  view(2);
                  setFilter([]);
                  limit("");
                  favorites(false);
                }}
              >
                {t("All Matches")}
              </button>
            </p>
          )}
          <div className="kGrid">{found.map(card)}</div>
        </section>
      </div>
    </>
  );
  function finish(x: Result) {
    const pantry = { ...data.pantry };
    for (const l of x.lines) {
      let used = l.need;
      for (const id of l.sources) {
        if (!used) break;
        const e = pantry[id],
          v = amount(id, e);
        if (!isFinite(v)) break;
        if (v <= used) {
          delete pantry[id];
          used -= v;
        } else {
          pantry[id] = {
            ...e,
            qty: Number((v - used).toFixed(3)),
            unit: unit(id),
          };
          used = 0;
        }
      }
    }
    const next = {
      ...data,
      history: {
        ...data.history,
        [x.r.slug]: (data.history[x.r.slug] || 0) + 1,
      },
    };
    commit(next);
    setLeft({ ...next, pantry });
    open("finish");
    go(0);
    tick(0);
  }
  const safety = r?.required.some((l) => l.id === 116)
    ? "Keep raw poultry separate. Cook chicken to 74°C in the thickest part."
    : r?.required.some((l) => l.id === 10)
      ? "Cook egg dishes to 71°C. Use a clean plate for cooked eggs."
      : r?.required.some((l) => l.id === 117)
        ? "Cook fish to 63°C in the thickest part."
        : "Wash fresh produce and use clean utensils. Never use food past its use-by date.";
  const detail = current && r && (
    <>
      <a className="kBack" href="/my-kitchen">
        ← {t("My Kitchen")}
      </a>
      <div className="kDetail">
        <img alt={title(current)} src={"/" + r.photo + ".webp"} />
        <section>
          <div className="line">
            <h1>{title(current)}</h1>
            {heart(r.slug)}
            <button
              aria-label="Share recipe"
              onClick={async () => {
                try {
                  const url =
                    location.origin + location.pathname + "?kitchen=1";
                  if (navigator.share)
                    await navigator.share({ title: r.name, url });
                  else {
                    await navigator.clipboard.writeText(url);
                    notify("Link copied");
                  }
                } catch {
                  notify("Share cancelled or unavailable");
                }
              }}
            >
              <Share2 />
            </button>
          </div>
          <p>
            {r.cuisine} · {r.meal} ·{" "}
            {r.required
              .slice(0, 3)
              .map((l) => ing(l.id))
              .join(" · ")}
          </p>
          {meta(current)}
          <p>
            {t("Prep")} {r.prep} min · {t("Cook")} {r.cook} min
          </p>
          <div className="line">
            <b>{t("Servings")}</b>
            <div className="step">
              <button
                disabled={servings <= 1}
                aria-label="Fewer servings"
                onClick={() => serve(servings - 1)}
              >
                <Minus />
              </button>
              {servings}
              <button
                disabled={servings >= 20}
                aria-label="More servings"
                onClick={() => serve(servings + 1)}
              >
                <Plus />
              </button>
            </div>
          </div>
          {badge(current)}
          {orderNow(current)}
          <small>
            {t(
              "Without quantities, matches assume enough on hand. Costs exclude delivery.",
            )}
          </small>
          <div className="kBtns">
            <button className="primary" onClick={() => open("cook")}>
              <ChefHat />
              {t("Start Cooking")}
            </button>
            {current.lines.some((l) => l.gap > 0) && (
              <button className="secondary" onClick={() => start(current)}>
                {!ids.length ? t("Customize packs") : t("Add missing to cart")}
              </button>
            )}
          </div>
        </section>
      </div>
      <div className="kDetail recipeColumns">
        <section className="panel">
          {owned && current.missing.length === 0 && (
            <strong>{t("You have all the main ingredients.")}</strong>
          )}
          {owned &&
            current.lines.some((l) => l.options.length && l.gap > 0) && (
              <button
                className="secondary"
                onClick={() => showPreview(!preview)}
              >
                {t("Select missing ingredients")}
              </button>
            )}
          {preview &&
            current.lines
              .filter((l) => l.gap && l.options.length)
              .map((l) => (
                <div className="row" key={l.id}>
                  {ing(l.id)} · {l.options[0].p.brand} {l.options[0].p.unit} ×{" "}
                  {l.options[0].n} ·{" "}
                  {money(l.options[0].p.price * l.options[0].n)}
                </div>
              ))}
          {current.lines.some((l) => l.id === 14 || l.id === 25) && (
            <small>
              Approximate pack conversions use 300 g per coconut and 5 g per
              chilli.
            </small>
          )}
          {[true, false].map((missing) => (
            <div key={String(missing)}>
              <h3>{t(missing ? "You need" : "You already have")}</h3>
              {current.lines
                .filter((l) => l.missing === missing)
                .map((l) => (
                  <div className="kLine" key={l.id}>
                    <div className="line">
                      <b>{ing(l.id)}</b>
                      <span>
                        {l.need} {unit(l.id)}
                      </span>
                    </div>
                    {l.missing && (
                      <small>
                        {l.have > 0
                          ? "At home " + l.have + " " + unit(l.id) + " · "
                          : ""}
                        {l.inCart
                          ? "In cart " + l.inCart + " " + unit(l.id) + " · "
                          : ""}
                        {l.gap
                          ? "Need " +
                            l.gap +
                            " " +
                            unit(l.id) +
                            " · " +
                            (l.options.length
                              ? money(l.options[0].n * l.options[0].p.price)
                              : t("Unavailable"))
                          : t("Already in cart")}
                      </small>
                    )}
                    {l.missing && l.options.length > 0 && l.gap > 0 && (
                      <div className="packChoice">
                        <img
                          width={50}
                          alt=""
                          src={"/" + l.options[0].p.image + ".webp"}
                        />
                        <span>
                          {l.options[0].p.brand} · {l.options[0].p.unit} ×{" "}
                          {l.options[0].n}
                        </span>
                        <button
                          className="add"
                          onClick={() => {
                            const opt = l.options[0];
                            add({ [opt.p.id]: opt.n });
                            notify(t("Added to cart"));
                          }}
                        >
                          <Plus size={15} />
                          {t("Add to cart")}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              {!(missing ? current.missing.length : current.available) && (
                <p>
                  {missing ? t("You have all the ingredients!") : t("None yet")}
                </p>
              )}
            </div>
          ))}
          {current.missing.length > 0 && (
            <b>
              {isFinite(current.cost)
                ? t("Additional cost") + " · " + money(current.cost)
                : t("Some items unavailable")}
            </b>
          )}
          <h3>{t("Optional ingredients")}</h3>
          <span>
            {r.optional
              .filter((id) => !data.exclude.includes(id))
              .map(ing)
              .join(", ") || "—"}
          </span>
          {r.required.some((l) => l.id === 11) &&
            !data.exclude.includes(11) &&
            !data.exclude.includes(
              +Object.keys(names).find((k) => names[+k] === "Tofu")!,
            ) && (
              <small>
                Firm tofu can replace paneer by weight for a lighter texture.
                Contains soy. Check allergen labels.
              </small>
            )}
        </section>
        <section className="panel method recipeSteps">
          <h3>{t("How to cook")}</h3>
          {steps.map((s, i) => (
            <p key={i}>
              <b>{i + 1}. </b>
              {s}
            </p>
          ))}
          <small>{safety}</small>
        </section>
      </div>
    </>
  );
  const delivered = db.orders.filter((o) => o.status === 5);
  const frequently = [
    ...new Set(
      book
        .filter((x) => data.history[x.slug])
        .sort((a, b) => data.history[b.slug] - data.history[a.slug])
        .flatMap((x) => x.required.map((l) => l.id)),
    ),
  ].slice(0, 10);
  const close = () => open("");
  const headings: Record<string, string> = {
    ingredients: "Add ingredients",
    filters: "Filters",
    edit: ing(edit),
    basics: "Basic essentials",
    scan: "Scan my fridge",
    purchases: "Purchases",
    review: "Review ingredients",
    buy: target ? "Complete your " + title(target) : "",
    cook: r?.name || "",
    finish: "Finished cooking",
    added: "Added to cart",
  };
  return (
    <div className="kitchen">
      {detail || main}
      {modal && (
        <Drawer title={t(headings[modal])} close={close}>
          {modal === "ingredients" && (
            <>
              {categories}
              <button className="primary kSticky" onClick={close}>
                {t("Show")} {found.length} {t("Recipes")}
              </button>
            </>
          )}
          {modal === "filters" && (
            <>
              {filtersUI}
              <button
                className="primary kSticky"
                onClick={() => {
                  view(2);
                  close();
                }}
              >
                {t("Show")} {matches.length} {t("Recipes")}
              </button>
            </>
          )}
          {modal === "edit" && (
            <form
              className="kForm"
              onSubmit={(e) => {
                e.preventDefault();
                change(edit, entry);
                close();
              }}
            >
              <label>
                {t("Quantity (optional)")}
                <input
                  type="number"
                  step="any"
                  min="0.001"
                  max="1000000"
                  value={entry.qty ?? ""}
                  onChange={(e) =>
                    setEntry({
                      ...entry,
                      qty: e.target.value ? +e.target.value : undefined,
                    })
                  }
                />
              </label>
              <select
                aria-label="Unit"
                value={entry.unit}
                onChange={(e) => setEntry({ ...entry, unit: e.target.value })}
              >
                {(unit(edit) === "ml"
                  ? ["ml", "L"]
                  : unit(edit) === "g"
                    ? [
                        "g",
                        "kg",
                        ...([0, 1, 4, 5, 6, 7, 14].includes(edit)
                          ? ["pcs"]
                          : []),
                      ]
                    : [unit(edit)]
                ).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <label>
                {t("Use by")}
                <input
                  type="date"
                  value={entry.expiry || ""}
                  onChange={(e) =>
                    setEntry({ ...entry, expiry: e.target.value })
                  }
                />
              </label>
              <button className="primary">{t("Save")}</button>
              <button
                type="button"
                onClick={() => {
                  change(edit);
                  close();
                }}
              >
                {t("Mark finished")}
              </button>
            </form>
          )}
          {modal === "basics" && (
            <>
              <p>{basics.map(ing).join(", ")}</p>
              <button className="primary" onClick={() => insert(basics)}>
                {t("Add ingredients")}
              </button>
            </>
          )}
          {modal === "purchases" && (
            <>
              {frequently.length > 0 && (
                <>
                  <h3>Frequently used</h3>
                  {chips(frequently)}
                </>
              )}
              {!delivered.length && <p>No delivered orders yet.</p>}
              {delivered.map((o) => (
                <div className="panel" key={o.id}>
                  <b>
                    {o.date} · #{o.id.slice(0, 8)}
                  </b>
                  <p>Would you like to add these groceries to your pantry?</p>
                  {chips([
                    ...new Set(
                      Object.keys(o.cart)
                        .map((k) => mapped(ps[+k]))
                        .filter((id) => names[id]),
                    ),
                  ])}
                </div>
              ))}
            </>
          )}
          {modal === "scan" && (
            <>
              <p>
                Choose a kitchen photo to send to OpenAI. Check every
                suggestion. Photos cannot establish quantity, freshness or
                safety.
              </p>
              <input
                disabled={busy}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) scan(f);
                }}
              />
              {busy && <p>Scanning…</p>}
            </>
          )}
          {modal === "review" && (
            <>
              <p>Confirm only ingredients you have and can safely use.</p>
              {review.map((id) => (
                <button
                  key={id}
                  onClick={() => inspect(review.filter((i) => i !== id))}
                >
                  {ing(id)} <X />
                </button>
              ))}
              <button
                disabled={!review.length}
                className="primary"
                onClick={() => insert(review)}
              >
                {t("Add ingredients")}
              </button>
            </>
          )}
          {modal === "buy" && target && (
            <>
              {target.missing.map((l) => {
                const item = basket[l.id],
                  p = item && ps[item.id];
                return (
                  <section className="kLine" key={l.id}>
                    <div className="line">
                      <b>
                        {ing(l.id)} · {l.gap} {unit(l.id)}
                      </b>
                      {item && (
                        <button
                          aria-label={"Remove " + ing(l.id)}
                          onClick={() => {
                            const b = { ...basket };
                            delete b[l.id];
                            setBasket(b);
                          }}
                        >
                          <X />
                        </button>
                      )}
                    </div>
                    {!l.gap ? (
                      <p>{t("Already in cart")}</p>
                    ) : !l.options.length ? (
                      <p>{t("Unavailable")}</p>
                    ) : item ? (
                      <>
                        <select
                          aria-label={"Choose " + ing(l.id)}
                          value={p.id}
                          onChange={(e) => {
                            const id = +e.target.value;
                            setBasket({
                              ...basket,
                              [l.id]: {
                                id,
                                n: Math.ceil(l.gap / size(ps[id])),
                              },
                            });
                          }}
                        >
                          {l.options.map(({ p, n }, i) => (
                            <option key={p.id} value={p.id}>
                              {p.brand} {p.name} · {p.unit} × {n} ·{" "}
                              {money(p.price * n)}{" "}
                              {i === 0 ? "· Lowest cost" : ""}
                            </option>
                          ))}
                        </select>
                        <div className="line">
                          <img
                            width="54"
                            alt=""
                            src={"/" + p.image + ".webp"}
                          />
                          <div className="step">
                            {[-1, 1].map((d) => (
                              <button
                                key={d}
                                aria-label={d === 1 ? "Increase" : "Decrease"}
                                disabled={
                                  item.n + d < 1 ||
                                  item.n + d + (cart[p.id] || 0) > p.stock
                                }
                                onClick={() =>
                                  setBasket({
                                    ...basket,
                                    [l.id]: { ...item, n: item.n + d },
                                  })
                                }
                              >
                                {d === 1 ? "+" : "−"}
                              </button>
                            ))}
                          </div>
                          <span>
                            {item.n} × {money(p.price)}
                          </span>
                          <b>{money(p.price * item.n)}</b>
                        </div>
                        {size(p) * item.n < l.gap && (
                          <small>Below required quantity</small>
                        )}
                      </>
                    ) : (
                      <button
                        onClick={() =>
                          setBasket({
                            ...basket,
                            [l.id]: {
                              id: l.options[0].p.id,
                              n: l.options[0].n,
                            },
                          })
                        }
                      >
                        Restore
                      </button>
                    )}
                  </section>
                );
              })}
              <div className="kSticky">
                <div className="line">
                  <b>{t("Total")}</b>
                  <h3>{money(price)}</h3>
                </div>
                <button
                  className="primary"
                  disabled={!price}
                  onClick={() => {
                    add(purchase);
                    open("added");
                  }}
                >
                  {t("Add to cart")} ·{" "}
                  {Object.values(purchase).reduce((s, v) => s + v, 0)}{" "}
                  {t("packs")}
                </button>
                {orderNow(target, purchase)}
              </div>
            </>
          )}
          {modal === "added" && (
            <>
              <a className="primary" href="/cart">
                {t("View Cart")}
              </a>
              <a className="secondary" href="/checkout">
                {t("Proceed to Checkout")}
              </a>
              <a href="/my-kitchen">{t("Continue Exploring Recipes")}</a>
            </>
          )}
          {modal === "cook" && current && (
            <>
              <progress value={step + 1} max={steps.length} />
              <small>
                {step + 1} / {steps.length} · {current.r.time} min total
              </small>
              <h2>{steps[step]}</h2>
              <small>{safety}</small>
              <div className="line">
                <button onClick={() => tick(remaining + 60)}>+1 min</button>
                <b>
                  {Math.floor(remaining / 60)}:
                  {String(remaining % 60).padStart(2, "0")}
                </b>
                <button onClick={() => tick(remaining ? 0 : 300)}>
                  {remaining ? t("Stop") : t("5 min timer")}
                </button>
              </div>
              <div className="line">
                <button disabled={!step} onClick={() => go(step - 1)}>
                  Previous
                </button>
                <button
                  className="primary"
                  onClick={() =>
                    step === steps.length - 1 ? finish(current) : go(step + 1)
                  }
                >
                  {t(step === steps.length - 1 ? "Finish" : "Next")}
                </button>
              </div>
            </>
          )}
          {modal === "finish" && (
            <>
              <p>Would you like to update your remaining ingredients?</p>
              {ids
                .filter((i) =>
                  current?.lines.some((l) => l.sources.includes(i)),
                )
                .map((i) => (
                  <label key={i}>
                    {ing(i)} · {leftovers.pantry[i]?.unit || unit(i)}
                    <input
                      type="number"
                      min="0"
                      placeholder="Quantity unknown"
                      value={
                        leftovers.pantry[i]?.qty ??
                        (leftovers.pantry[i] ? "" : 0)
                      }
                      onChange={(e) => {
                        const pantry = { ...leftovers.pantry };
                        if (+e.target.value > 0)
                          pantry[i] = {
                            ...(leftovers.pantry[i] || data.pantry[i]),
                            qty: +e.target.value,
                          };
                        else delete pantry[i];
                        setLeft({ ...leftovers, pantry });
                      }}
                    />
                  </label>
                ))}
              <button
                className="primary"
                onClick={() => {
                  commit(leftovers, true);
                  close();
                }}
              >
                Update pantry
              </button>
              <button onClick={close}>Keep unchanged</button>
            </>
          )}
          {notice && <p role="status">{notice}</p>}
        </Drawer>
      )}
      {!modal && notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </div>
  );
}
