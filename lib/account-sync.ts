import { clientId } from "./id";
import type { AccountChange, AccountData } from "./account-data";
const key = (uid: string) => "basketly.account.pending." + uid;
function queue(uid: string): AccountChange[] {
  return JSON.parse(localStorage.getItem(key(uid)) || "[]");
}

export function queueAccount(
  uid: string,
  before: Partial<AccountData>,
  after: Partial<AccountData>,
  importing = false,
) {
  const op = { id: clientId(), before, after, importing };
  localStorage.setItem(key(uid), JSON.stringify([...queue(uid), op]));
}

export function importAccount(
  uid: string,
  cache: Partial<AccountData>,
  hasPantry: boolean,
) {
  const marker = "basketly.account.imported." + uid;
  if (localStorage.getItem(marker)) return;
  const data: Partial<AccountData> = {};
  if (cache.name) data.name = cache.name.slice(0, 50);
  if (cache.wish?.length) data.wish = cache.wish;
  if (cache.addresses?.length) data.addresses = cache.addresses;
  const pantry = localStorage.getItem("kitchen:" + uid);
  if (!hasPantry && pantry) data.kitchen = JSON.parse(pantry);
  if (Object.keys(data).length) queueAccount(uid, {}, data, true);
  localStorage.setItem(marker, "1");
}

export async function syncAccount(
  uid: string,
  apply: (data: AccountData) => void,
) {
  async function flush() {
    while (true) {
      const changes = queue(uid).slice(0, 16);
      const body = JSON.stringify({ uid, changes });
      const res = await fetch("/api/account-sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        keepalive: !!changes.length && new Blob([body]).size < 48000,
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw Error("Account sync failed");
      const data = await res.json();
      const done = new Set(changes.map((c) => c.id));
      const rest = queue(uid).filter((c) => !done.has(c.id));
      if (changes.length) localStorage.setItem(key(uid), JSON.stringify(rest));
      if (!rest.length) {
        apply(data);
        return;
      }
    }
  }
  if (navigator.locks) await navigator.locks.request(key(uid), flush);
  else await flush();
}
