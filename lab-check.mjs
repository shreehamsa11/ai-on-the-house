import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [1360, 390, 768, 320]) {
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      hasTouch: width < 1000,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    await p.goto(
      (process.env.TEST_ORIGIN || "http://localhost:3000") + "/#lab",
    );
    await p.waitForSelector("#labcount");
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(400);
    const board = p.locator("#lab");
    await board.screenshot({ path: "/tmp/board" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(await p.locator(".charge").count(), 10);
    await p.click("#motion");
    assert.equal(
      await p
        .locator(".charge")
        .first()
        .evaluate((e) => getComputedStyle(e).animationPlayState),
      "paused",
    );
    await p.click("#motion");
    await p.selectOption("#lab [name=cert]", "No certificate");
    assert.match(await p.innerText("#labcount"), /^1 matching course$/);
    assert.equal(await p.innerText("#providers"), "Hugging Face");
    assert.equal(await p.innerText("#credentials"), "No certificate");
    await p.selectOption("#lab [name=topic]", "Python for AI");
    assert(await p.isDisabled("#viewMatches"));
    await p.click("#labreset");
    await p.selectOption("#lab [name=level]", "Beginner");
    await p.click("#viewMatches");
    assert.equal(await p.evaluate(() => document.activeElement.id), "labcards");
    assert.equal(
      await p.locator("#labcards article").count(),
      parseInt(await p.innerText("#labcount")),
    );
    await p.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(
      await p
        .locator(".processor")
        .evaluate((e) => e.getAnimations({ subtree: true }).length),
      0,
    );
    assert.deepEqual(errors, []);
    console.log("passed", width);
    await p.close();
  }
} finally {
  await browser.close();
}
