import test from "node:test";
import assert from "node:assert/strict";
import { mergeAccount } from "../lib/account-data.ts";
test("account merges independent edits from two devices", () => {
  const kitchen = {
    pantry: { 1: {} },
    saved: ["rice"],
    exclude: [],
    history: { rice: 1 },
  };
  const original = { name: "First", wish: [1], addresses: ["a"], kitchen };
  const desktop = mergeAccount(original, {
    before: original,
    after: {
      name: "Updated",
      wish: [2],
      addresses: ["b"],
      kitchen: {
        ...kitchen,
        pantry: { 2: {} },
        saved: [],
        history: { rice: 2 },
      },
    },
  });
  const phone = mergeAccount(desktop, {
    before: original,
    after: {
      wish: [1, 3],
      addresses: ["a", "c"],
      kitchen: {
        ...kitchen,
        pantry: { 1: {}, 3: {} },
        saved: ["rice", "dal"],
        history: { rice: 2 },
      },
    },
  });
  assert.deepEqual(phone, {
    name: "Updated",
    wish: [3, 2],
    addresses: ["c", "b"],
    kitchen: {
      pantry: { 2: {}, 3: {} },
      saved: ["dal"],
      exclude: [],
      history: { rice: 3 },
    },
  });
  assert.equal(
    mergeAccount(phone, { before: {}, after: { name: "Old" }, importing: true })
      .name,
    "Updated",
  );
});
