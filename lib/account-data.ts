import type { KitchenData } from "./kitchen";
export type AccountData = {
  name: string;
  wish: number[];
  addresses: string[];
  kitchen: KitchenData;
};
export type AccountChange = {
  id: string;
  before: Partial<AccountData>;
  after: Partial<AccountData>;
  importing?: boolean;
};

function mergeList<T>(current: T[], before: T[], after: T[]) {
  const removed = new Set(before.filter((v) => !after.includes(v)));
  return [
    ...new Set([
      ...after.filter((v) => !before.includes(v)),
      ...current.filter((v) => !removed.has(v)),
    ]),
  ];
}
export function mergeAccount(
  current: AccountData,
  { before, after, importing }: AccountChange,
): AccountData {
  const next = { ...current };
  if (after.name !== undefined && (!importing || !current.name))
    next.name = after.name;
  if (after.addresses)
    next.addresses = mergeList(
      current.addresses,
      before.addresses || [],
      after.addresses,
    );
  if (after.wish)
    next.wish = mergeList(current.wish, before.wish || [], after.wish);
  if (after.kitchen) {
    const old = before.kitchen ?? {
      pantry: {},
      saved: [],
      exclude: [],
      history: {},
    };
    const k = after.kitchen;
    const pantry = { ...current.kitchen.pantry },
      history = { ...current.kitchen.history };
    for (const id of Object.keys({ ...old.pantry, ...k.pantry })) {
      const item = k.pantry[+id];
      if (!item) delete pantry[+id];
      else if (
        JSON.stringify(old.pantry[+id]) !== JSON.stringify(item) &&
        !(importing && pantry[+id])
      )
        pantry[+id] = item;
    }
    for (const [id, n] of Object.entries(k.history)) {
      history[id] = importing
        ? Math.max(history[id] || 0, n)
        : (history[id] || 0) + n - (old.history[id] || 0);
    }
    next.kitchen = {
      pantry,
      history,
      saved: mergeList(current.kitchen.saved, old.saved, k.saved),
      exclude: mergeList(current.kitchen.exclude, old.exclude, k.exclude),
    };
  }
  return next;
}
