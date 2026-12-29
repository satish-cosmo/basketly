const { chromium, expect } = require("@playwright/test");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      baseURL: "http://127.0.0.1:3125",
      viewport: { width: 375, height: 860 },
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const go = async (url) => {
      await p.goto(url);
      await p.waitForLoadState("networkidle");
    };
    await go("/");
    await p.locator(".langBtn").click();
    await p.getByText("తెలుగు", { exact: true }).click();
    await expect(p.locator("h1")).toContainText("తాజా సరుకులు");
    for (const width of [320, 375, 768, 1440]) {
      await p.setViewportSize({ width, height: 870 });
      await p.evaluate(() => document.fonts.ready);
      console.log(width, await p.evaluate(() => document.body.scrollWidth));
      if (width === 375 || width === 1440)
        await p.screenshot({ path: ".next/home" + width + ".png" });
    }
    await p.setViewportSize({ width: 375, height: 850 });
    await p.locator(".menuBtn").click();
    await p.getByText("నా ఆర్డర్లు", { exact: true }).click();
    await expect(p.locator("h1")).toHaveText("ఆర్డర్లు");
    await p.locator("input[name=q]").fill("menu");
    await p.locator("input[name=q]").press("Enter");
    await p.locator('aside a[href="/my-kitchen"]').click();
    const input = p.locator(".kPanel input").first();
    await expect(input).toHaveAttribute("aria-label", "పదార్థాలు వెతకండి");
    await input.fill("బియ్యం, టమాటా, ఉల్లిపాయ, నూనె, ఉప్పు");
    await input.press("Enter");
    const tomato = p.locator(".kCard").filter({ hasText: "టమాటా అన్నం" }).first();
    await expect(tomato).toContainText("100%");
    await tomato.locator("a.secondary").click();
    await expect(p.locator(".method")).toContainText("తయారీ విధానం");
    await go("/recipes");
    await expect(p).toHaveURL(/my-kitchen/);
    await p.locator(".langBtn").click();
    await p.getByText("हिन्दी", { exact: true }).click();
    await input.fill("चावल दही नमक");
    await input.press("Enter");
    await expect(p.locator(".kGrid")).toContainText("दही चावल");
    await p.locator(".langBtn").click();
    await p.getByText("English", { exact: true }).click();
    await input.fill("eggs onion tomato");
    await input.press("Enter");
    await expect(p.locator(".kGrid")).toContainText("Egg Curry");
    expect(errors).toEqual([]);
    console.log("Language, menu and recipes passed");
  } finally {
    await b.close();
  }
})();
