import test from "node:test";
import assert from "node:assert/strict";
import { products, parse, plan, bill, subtotal } from "../lib/catalog.ts";
test("list units", () =>
  assert.deepEqual(
    parse(
      products,
      "5 kg rice\n1 kg sugar\n2 litres milk\n500 g toor dal\n1 kg onions\n2 packets Maggi",
    ).cart,
    { 230: 5, 77: 1, 8: 4, 44: 1, 5: 1, 100: 2 },
  ));
test("budget and stock", () => {
  for (let b = 0; b < 10000; b += 17) {
    const c = plan(products, [1, 2, 3, 4], b, 90);
    assert.ok(subtotal(products, c) <= b);
    for (const k in c) assert.ok(c[k] <= products[k].stock);
  }
});
test("discount and shipping", () => {
  assert.equal(bill(300, "SAVE10").total, 305);
  assert.equal(bill(499, "").total, 499);
});
test("multilingual", () => assert.equal(parse(products, "పాలు,दूध").cart[8], 2));
