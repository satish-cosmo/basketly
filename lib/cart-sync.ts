import type { Cart } from "./catalog";
import { clientId } from "./id";

type Change = { id: string; mode: "delta" | "import"; items: Cart };
const key = (uid: string) => "basketly.cart.queue." + uid;
const pending = (uid: string): Change[] =>
  JSON.parse(localStorage.getItem(key(uid)) || "[]");
function enqueue(uid: string, mode: Change["mode"], items: Cart) {
  if (Object.keys(items).length)
    localStorage.setItem(
      key(uid),
      JSON.stringify([...pending(uid), { id: clientId(), mode, items }]),
    );
}

export function migrateCart(uid: string, existing: Cart, guest: Cart = {}) {
  const marker = "basketly.cart.imported." + uid;
  const items: Cart = localStorage.getItem(marker) ? {} : { ...existing };
  for (const [k, n] of Object.entries(guest))
    items[+k] = Math.max(items[+k] || 0, n);
  enqueue(uid, "import", items);
  localStorage.setItem(marker, "1");
}

export function queueCart(uid: string, before: Cart, after: Cart) {
  const items: Cart = {};
  for (const k of Object.keys({ ...before, ...after })) {
    const delta = (after[+k] || 0) - (before[+k] || 0);
    if (delta) items[+k] = delta;
  }
  enqueue(uid, "delta", items);
}

// Persist edits before navigating. A new page can safely retry an interrupted batch.
export async function syncCart(uid: string, apply: (cart: Cart) => void) {
  async function flush() {
    do {
      const changes = pending(uid).slice(0, 64);
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ uid, changes }),
        keepalive: true,
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) throw Error("Cart sync failed");
      const cart = await res.json();
      const done = new Set(changes.map((c) => c.id));
      const rest = pending(uid).filter((c) => !done.has(c.id));
      if (changes.length) localStorage.setItem(key(uid), JSON.stringify(rest));
      if (!rest.length) {
        apply(cart);
        return;
      }
    } while (true);
  }
  if (navigator.locks) await navigator.locks.request(key(uid), flush);
  else await flush();
}
