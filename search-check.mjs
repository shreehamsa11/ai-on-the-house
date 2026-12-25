import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [390, 1360]) {
    const p = await b.newPage({
      viewport: { width, height: 880 },
      hasTouch: width === 390,
    });
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://127.0.0.1:3000/");
    await p.waitForSelector(".hero");
    await p.waitForTimeout(600);
    const input = p.locator("#search input");
    await input.fill("prompt writing");
    assert.equal(await p.locator("[role=option]").count(), 5);
    await input.press("Escape");
    assert.equal(await input.getAttribute("aria-expanded"), "false");
    await input.fill("diffusion");
    if (width === 390) await p.locator("[role=option]").first().tap();
    else {
      await input.press("ArrowDown");
      await input.press("Enter");
    }
    await p.waitForSelector(".detail");
    await p.goto("http://127.0.0.1:3000/#owner");
    await p.screenshot({ path: "/tmp/top" + width + ".png" });
    await p.click("[data-sim=run]");
    assert.match(await p.innerText(".studio .totals"), /4 pending/);
    await p.click("[data-sim=open-0]");
    await p.click("[data-sim=approve-0]");
    assert.match(await p.innerText(".studio .totals"), /1 approved/);
    await p.click("[data-sim=reset]");
    await p.fill("#deskquery", "python");
    assert((await p.locator(".deskrow").count()) > 0);
    await p.selectOption("#deskfilter", "Reading");
    assert.equal(await p.locator(".deskrow").count(), 0);
    await p.fill("#deskquery", "");
    await p.selectOption("#deskfilter", "All");
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.screenshot({ path: "/tmp/dashboard" + width + ".png" });
    await p.click('a[href="#discovery"]');
    await p.fill(
      "#unlock input",
      readFileSync(".runtime/owner-key.txt", "utf8").trim(),
    );
    await p.click("#unlock button");
    await p.fill("[data-filter=record]", "diffusion");
    assert.equal(await p.locator("[data-entry=record]:visible").count(), 1);
    await p.fill("[data-filter=report]", "failed");
    assert((await p.locator("[data-entry=report]:visible").count()) > 0);
    await p.locator("summary").filter({ hasText: "registry entries" }).click();
    await p.fill("[data-filter=source]", "Harvard CS50");
    assert.equal(await p.locator("[data-entry=source]:visible").count(), 1);
    await p.click("[data-job=lock]");
    await p.waitForSelector("#unlock");
    await p.goto("http://127.0.0.1:3000" + "/#home");
    await p.click('[data-quick="Prompt writing"]');
    assert.equal(await p.locator("#labcards article").count(), 4);
    await p.click("#labreset");
    await p.fill("#labform input", "Diffusion");
    assert.equal(await p.locator("#labcards article").count(), 1);
    const card = p.locator("#labcards article");
    if (width === 390) await card.locator("[data-more]").tap();
    else await card.locator("strong").hover();
    await card.locator(".summary p").waitFor({ state: "visible" });
    assert.equal(
      await card.locator("[data-more]").getAttribute("aria-expanded"),
      "true",
    );
    if (width === 390) await card.locator("[data-more]").tap();
    else await p.mouse.move(0, 0);
    await card.locator(".summary p").waitFor({ state: "hidden" });
    await p.locator(".lab").scrollIntoViewIfNeeded();
    await p.screenshot({ path: "/tmp/lab" + width + ".png" });
    assert.deepEqual(errors, []);
    console.log("passed", width);
    await p.close();
  }
} finally {
  await b.close();
}
