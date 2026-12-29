const { chromium, expect } = require("@playwright/test");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      baseURL: "http://127.0.0.1:3125",
      viewport: { width: 375, height: 850 },
    });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    async function go(path) {
      await p.goto(path);
      await p.waitForLoadState("networkidle");
      expect(await p.evaluate(() => document.body.scrollWidth), path).toBe(375);
    }
    await go("/search?q=milk");
    await p.locator("article .heart").first().click();
    await go("/wishlist");
    await expect(p.locator("article")).toHaveCount(1);
    await go("/product/amul-milk-8");
    await p.getByText(/Choose 1 L/).click();
    await expect(p.locator("main")).toContainText("1 L ·");
    await go("/snap-and-shop");
    await p.locator("textarea").fill("2 litres milk\n5 kg rice");
    await p.getByText("Find products").click();
    await p.getByText("Add to cart").click();
    await go("/smart-swap");
    await p
      .getByText(/Swap & save/)
      .first()
      .click();
    await go("/budget-basket");
    await p.locator("main button.primary").first().click();
    await expect(p.locator("progress")).toBeVisible();
    await go("/recipes/dosa");
    await p.getByText("Customize packs").click();
    await expect(p.getByText("Add to cart")).toBeVisible();
    await go("/categories");
    await go("/account");
    await go("/family-cart");
    expect(errors).toEqual([]);
    console.log(
      "Mobile search, wishlist, variant, list, swap, planner and recipe passed",
    );
  } finally {
    await b.close();
  }
})();
