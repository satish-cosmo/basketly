const { chromium, expect } = require("@playwright/test");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ baseURL: "http://127.0.0.1:3125" });
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => console.log("error", e.message));
    await p.goto("/");
    await p.waitForLoadState("networkidle");
    console.log(
      await p.evaluate(
        () => performance.getEntriesByType("navigation")[0].loadEventEnd,
      ),
    );
    for (const width of [1440, 1920, 1024, 768, 375, 320]) {
      await p.setViewportSize({ width, height: 900 });
      await p.evaluate(() => document.fonts.ready);
      if ([1440, 375].includes(width))
        await p.screenshot({ path: width + ".png" });
      console.log(width, await p.evaluate(() => document.body.scrollWidth));
    }
    await p.goto("/product/orchard-apple-0");
    await p.getByText("ADD", { exact: true }).first().click();
    await p.goto("/cart");
    await p.getByText("Checkout", { exact: false }).first().click();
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
    await p.locator("main select").selectOption("Simulate failure");
    await p.getByText("Place demo order").click();
    await expect(p.getByRole("status")).toContainText("failed");
    await p.locator("main select").selectOption("UPI");
    await p.getByText("Place demo order").click();
    await p.waitForURL("**/order-confirmation/*");
    await click("Cancel order");
    await expect(p.locator("main")).toContainText("Requested");
    console.log("checkout OK");
  } finally {
    await b.close();
  }
})();
