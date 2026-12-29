const { chromium, expect } = require("@playwright/test");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const url = "http://127.0.0.1:3125";
    const creds = {
      email: crypto.randomUUID() + "@example.com",
      password: crypto.randomUUID(),
    };
    const first = await b.newContext({ baseURL: url });
    const res = await first.request.post("/api", {
      data: { action: "signup", ...creds },
    });
    expect(res.ok()).toBeTruthy();
    const p = await first.newPage();
    p.setDefaultTimeout(4500);
    await p.goto("/my-kitchen");
    const search = p.locator(".kPanel input").first();
    await search.fill("rice, onion, tomatoes, salt, oil");
    await search.press("Enter");
    const tomato = p.locator(".kCard").filter({ hasText: "Tomato Rice" });
    await expect(tomato).toContainText("100%");
    await p
      .locator(".kPanel span button")
      .filter({ hasText: /^Rice/ })
      .first()
      .click();
    await p.locator("dialog input[type=number]").fill("100");
    await p.locator("dialog .primary").click();
    await expect(tomato).toContainText("80%");
    await p
      .locator(".kPanel span button")
      .filter({ hasText: /^Onion/ })
      .first()
      .click();
    await p.locator("dialog input[type=date]").fill("2020-01-01");
    await p.locator("dialog .primary").click();
    await expect(tomato).toContainText("60%");
    await p.getByText("Save pantry", { exact: true }).click();
    await expect(p.locator(".toast")).toContainText("Pantry saved");
    await p.getByLabel("Additional budget").first().selectOption("100");
    for (const cost of await p.locator(".kInfo small").allInnerTexts()) {
      expect(cost).not.toContain("unavailable");
      expect(Number(cost.split("₹").at(-1))).toBeLessThanOrEqual(100);
    }
    const next = await b.newContext({ baseURL: url });
    const login = await next.request.post("/api", {
      data: { action: "login", ...creds },
    });
    const data = await login.json();
    expect(data.kitchen.pantry["5"].expiry).toBe("2020-01-01");
    const guest = await b.newContext({ baseURL: url });
    expect(
      (
        await (
          await guest.request.post("/api", { data: { action: "read" } })
        ).json()
      ).kitchen,
    ).toBeUndefined();
    console.log("Pantry sync, isolation, expiry, quantities and budget passed");
  } finally {
    await b.close();
  }
})();
