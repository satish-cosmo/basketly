const { chromium, expect } = require("@playwright/test");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      baseURL: "http://127.0.0.1:3125",
      viewport: { width: 375, height: 850 },
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const go = async (url) => {
      await p.goto(url);
      await p.waitForLoadState("networkidle");
    };
    await go("/product/orchard-apple-0");
    await p.getByText("ADD", { exact: true }).first().click();
    await go("/recipes");
    await p.locator(".kPanel input").first().fill("rice tomato oil salt");
    await p.locator(".kPanel input").first().press("Enter");
    const result = p
      .locator(".kCard")
      .filter({ hasText: "Tomato Rice" })
      .first();
    await result.locator(".orderNow").click();
    await p.waitForURL("**/checkout?recipe=*");
    await expect(p.locator(".recipeReview .row")).toHaveCount(1);
    await expect(p.locator(".recipeReview")).toContainText("Onion");
    await expect(p.locator(".recipeReview")).not.toContainText("Apple");
    await p.screenshot({ path: ".next/direct.png" });
    await p.reload();
    await expect(p.locator(".recipeReview .row")).toHaveCount(1);
    await p.locator(".recipeReview .step button").last().click();
    await expect(p.locator(".recipeReview")).toContainText("₹68");
    await p.locator(".recipeReview .step button").first().click();
    const click = async (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    await click("Continue");
    for (const [i, value] of [
      "Test User",
      "9876543210",
      "12 Main Road",
      "534201",
    ].entries())
      await p.locator("main input").nth(i).fill(value);
    await click("Save address");
    await click("Continue");
    await p.locator("main input").first().check();
    await click("Continue");
    await expect(p.locator("main")).toContainText("₹69");
    await p.getByText("Place demo order").click();
    await p.waitForURL("**/order-confirmation/*");
    await expect(p.locator("main")).toContainText("Onion");
    await expect(p.locator("main")).not.toContainText("Apple");
    await go("/cart");
    await expect(p.locator("main .row")).toHaveCount(1);
    await expect(p.locator("main .row")).toContainText("Apple");
    await go("/my-kitchen");
    await p.locator(".kPanel input").first().fill("rice tomato oil salt");
    await p.locator(".kPanel input").first().press("Enter");
    await p
      .locator(".kCard")
      .filter({ hasText: "Tomato Rice" })
      .locator(".orderNow")
      .click();
    await expect(p.locator(".recipeReview .row")).toHaveCount(1);
    await expect(p.locator(".recipeReview")).toContainText("Onion");
    expect(errors).toEqual([]);
    console.log(
      "Direct checkout from Recipes and My Kitchen passed. Unrelated cart items preserved.",
    );
  } finally {
    await b.close();
  }
})();
