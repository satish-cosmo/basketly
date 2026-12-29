const { chromium, expect } = require("@playwright/test");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      baseURL: "http://127.0.0.1:3125",
      viewport: { width: 1440, height: 960 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    const go = async (url) => {
      await p.goto(url);
      await p.waitForLoadState("networkidle");
    };
    await go("/");
    await p.locator('.tools a[href="/my-kitchen"]').click();
    await p.locator(".kGrid article").first().waitFor();
    await p.waitForLoadState("networkidle");
    await p.screenshot({ path: ".next/kdesktop.png" });
    const search = p.locator(".kPanel input").first();
    async function add(s) {
      await search.fill(s);
      await search.press("Enter");
    }
    for (const s of ["Biyyam", "oil", "salt"]) await add(s);
    const tomato = p
      .locator("article")
      .filter({ hasText: "Tomato Rice" })
      .first();
    await expect(tomato).toContainText("60%");
    await tomato.locator(".kHeart").click();
    await go("/my-kitchen");
    await expect(tomato.locator(".kHeart")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await tomato.getByText("Add missing to cart").click();
    await expect(p.locator("dialog select")).toHaveCount(2);
    await p.locator('dialog button[aria-label="Remove Onion"]').click();
    await p.locator("dialog .kSticky button:not(.orderNow)").click();
    await p.locator('dialog a[href="/cart"]').click();
    await p.waitForLoadState("networkidle");
    await expect(p.locator("main .row")).toHaveCount(1);
    await go("/my-kitchen");
    await tomato.getByText("Add missing to cart").click();
    await expect(p.locator("dialog select")).toHaveCount(1);
    await p.keyboard.press("Escape");
    for (const s of ["tomatoes", "ullipaya"]) await add(s);
    await expect(tomato).toContainText("100%");
    await p.getByLabel("Additional budget").first().selectOption("100");
    await p.locator(".kTabs button").first().click();
    await expect(tomato).toBeVisible();
    for (const w of [768, 375, 320]) {
      await p.setViewportSize({ width: w, height: 900 });
      await p.screenshot({ path: ".next/k" + w + ".png" });
      expect(await p.evaluate(() => document.body.scrollWidth)).toBe(w);
      await p.locator(".kMobile").click();
      await p.locator("dialog .kSticky").click();
    }
    await p.setViewportSize({ width: 375, height: 900 });
    await tomato.getByText("View Recipe").click();
    await p.locator(".kDetail").first().waitFor();
    for (let i = 0; i < 4; i++) await p.getByLabel("More servings").click();
    await expect(p.locator(".kDetail").last()).toContainText("450 g");
    await p.getByText("Start Cooking").click();
    await p.locator("dialog").getByText("Next").click();
    await p.keyboard.press("Escape");
    await go("/my-kitchen");
    await add("eggs");
    await add("green chilli");
    await p.locator(".kTabs button").first().click();
    await expect(p.locator(".kGrid")).toContainText("Masala Omelette");
    expect(errors).toEqual([]);
    console.log("Kitchen browser scenarios passed");
  } finally {
    await b.close();
  }
})();
