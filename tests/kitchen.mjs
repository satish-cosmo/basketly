import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { products } from "../lib/catalog.ts";
import {
  book,
  empty,
  names,
  rice,
  recognize,
  evaluate,
  suggest,
} from "../lib/kitchen.ts";
const tomato = book.find((r) => r.slug === "tomato-rice");
const make = (list) => ({
  ...empty,
  pantry: Object.fromEntries(list.map((id) => [id, {}])),
});
test("recipe integrity", () => {
  assert.equal(new Set(book.map((r) => r.slug)).size, 100);
  assert.ok(Object.keys(names).length >= 250);
  for (const r of book) {
    assert.ok(existsSync("public/" + r.photo + ".webp"));
    assert.ok(r.method.length > 45, r.name);
    assert.equal(new Set(r.required.map((l) => l.id)).size, r.required.length);
    for (const l of r.required) assert.ok(names[l.id] && l.q > 0);
    assert.ok(
      r.optional.every((i) => names[i] && !r.required.some((l) => l.id === i)),
    );
  }
});
test("voice, plurals and regional aliases", () => {
  for (const s of [
    "aloo",
    "potatoes",
    "bangaladumpa",
    "బంగాళాదుంప",
    "आलू",
    "potatoe",
  ])
    assert.equal(suggest(s)[0], 6, s);
  assert.deepEqual(
    recognize("I have tomatoes onions eggs rice and green chillies").sort(),
    [4, 5, 10, rice, 25].sort(),
  );
  for (const s of ["rice", "biyyam", "चावल", "బియ్యం"])
    assert.equal(suggest(s)[0], rice);
});
test("tomato rice and omelette readiness", () => {
  const x = evaluate(tomato, make([rice, 4, 5, 54, 76]), {}, products);
  assert.equal(x.percent, 100);
  assert.equal(x.cost, 0);
  const o = book.find((r) => r.slug === "masala-omelette");
  assert.equal(
    evaluate(o, make([4, 5, 10, 25, 54, 76]), {}, products).percent,
    100,
  );
});
test("two missing, existing cart, budget", () => {
  const d = make([rice, 54, 76]);
  const x = evaluate(tomato, d, {}, products);
  assert.equal(x.percent, 60);
  assert.equal(x.missing.length, 2);
  assert.equal(x.cost, products[160].price + products[161].price);
  assert.equal(
    evaluate(tomato, d, { 4: 1 }, products).cost,
    products[161].price,
  );
  assert.equal(evaluate(tomato, d, { 4: 1, 5: 1 }, products).cost, 0);
});
test("quantity conversion, scaling, expiry, unavailable", () => {
  const d = make([rice, 5, 4, 76, 54]);
  d.pantry[rice] = { qty: 0.2, unit: "kg" };
  assert.equal(evaluate(tomato, d, {}, products).cost, 0);
  const x = evaluate(tomato, d, {}, products, 6);
  assert.equal(x.missing[0].gap, 250);
  assert.equal(x.cost, 62);
  d.pantry[4] = { expiry: "2000-01-01" };
  assert.equal(evaluate(tomato, d, {}, products).percent, 80);
  assert.equal(
    evaluate(
      tomato,
      d,
      {},
      products.map((p) => ({ ...p, stock: 0 })),
    ).cost,
    Infinity,
  );
});
test("direct checkout uses only necessary cart packs", async () => {
  const { recipeSelection, afterOrder } = await import("../lib/kitchen.ts");
  const cart = { 0: 1, 4: 3 };
  const selection = recipeSelection(
    evaluate(tomato, make([rice, 54, 76]), cart, products),
    cart,
    products,
  );
  assert.deepEqual(selection.selected, { 4: 1, 161: 1 });
  assert.deepEqual(afterOrder(cart, selection), { 0: 1, 4: 2 });
  delete selection.selected[4];
  assert.deepEqual(afterOrder(cart, selection), cart);
});
