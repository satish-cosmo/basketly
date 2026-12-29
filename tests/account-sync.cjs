const { chromium, expect } = require("@playwright/test");
const crypto = require("node:crypto");
(async () => {
  const baseURL = process.env.PROFILE_URL;
  if (!baseURL) throw Error("Specify test deployment");
  const b = await chromium.launch({ channel: "chrome" });
  const email =
      "basketly-sync-" + crypto.randomUUID().slice(0, 10) + "@example.org",
    password = crypto.randomUUID() + "#9aZ";
  try {
    const a = await b.newPage({
      baseURL,
      viewport: { width: 1280, height: 900 },
    });
    const m = await b.newPage({
      baseURL,
      viewport: { width: 375, height: 820 },
      isMobile: true,
      hasTouch: true,
    });
    const go = (p, path) => p.goto(path, { waitUntil: "networkidle" });
    const both = (path) => Promise.all([go(a, path), go(m, path)]);
    const timeout = 24000;
    async function sign(p, path) {
      p.setDefaultTimeout(timeout);
      p.on("response", (r) => {
        if (r.url().endsWith("/api/account-sync") && !r.ok())
          console.log(path, "sync failed", r.status());
      });
      p.on("pageerror", (e) => console.error(e.message));
      await go(p, path);
      await p.locator("#accountEmail").fill(email);
      await p.locator("#accountPassword").fill(password);
      await p.locator(".authBody .primary").click();
      await p.waitForURL("**/account");
      await p.locator(".identity a[href='/account/profile']").waitFor();
    }
    await sign(a, "/signup");
    await sign(m, "/login");
    await go(a, "/account/profile");
    await a.locator("[name=displayName]").fill("Basketly Test");
    await a.getByText("Save changes", { exact: true }).click();
    await expect(m.locator(".identity h1")).toHaveText("Basketly Test", {
      timeout,
    });
    console.log("profile ok");
    await Promise.all([go(a, "/"), go(m, "/account/addresses")]);
    const fields = m.locator("main form input");
    for (const [i, text] of [
      "Test User",
      "9000000000",
      "Test road",
      "534201",
    ].entries())
      await fields.nth(i).fill(text);
    await Promise.all([
      a.locator("main .heart").first().click(),
      m.getByText("Save address", { exact: true }).click(),
    ]);
    await Promise.all([go(a, "/account/addresses"), go(m, "/wishlist")]);
    await expect(a.locator("main .line label")).toContainText("Test road", {
      timeout,
    });
    await expect(m.locator("main .heart")).toHaveCount(1, { timeout });
    console.log("wishlist and addresses ok");
    await Promise.all([
      a.locator('main button[aria-label="Delete"]').click(),
      m.locator("main .heart").click(),
    ]);
    await both("/my-kitchen");
    const search = a.locator(".kPanel input").first();
    await search.fill("rice");
    await search.press("Enter");
    const added = (p) => p.locator('.kPanel button[aria-label^="Remove "]');
    await expect(added(m)).toHaveCount(1, { timeout });
    await m.locator(".kGrid .kHeart").first().click();
    const saved = (p) => p.locator(".kGrid .kHeart[aria-pressed=true]");
    await expect(saved(a)).toHaveCount(1, { timeout });
    console.log("pantry and saved recipe ok");
    await saved(a).click();
    await added(m).click();
    await expect(added(a)).toHaveCount(0, { timeout });
    await expect(saved(m)).toHaveCount(0, { timeout });
    await Promise.all([go(a, "/wishlist"), go(m, "/account/addresses")]);
    await expect(a.locator("main .heart")).toHaveCount(0);
    await expect(m.locator("main .line label")).toHaveCount(0);
    console.log("removals ok");
  } finally {
    await b.close();
  }
})();
