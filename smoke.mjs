import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.TEST_ORIGIN || "http://127.0.0.1:3000";
const errors = [];
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const p = await b.newPage({ viewport: { width: 1440, height: 950 } });
p.on("pageerror", (e) => errors.push(e.message));
await p.goto(base);
await p.evaluate(() => document.fonts.ready);
await p.waitForSelector(".hero .note:not(:empty)");
await p.mouse.move(10, 200);
assert(
  await p.evaluate(
    () =>
      Number(document.querySelector(".head").style.getPropertyValue("--x")) < 0,
  ),
);
const first = await p.innerText(".hero .note");
await p.waitForFunction(
  (s) => document.querySelector(".hero .note").textContent !== s,
  first,
  { timeout: 9000 },
);
await p.screenshot({ path: "/tmp/s.png" });
p.setDefaultTimeout(15000);
const go = async (r) => {
  await p.goto(base + "/#" + r);
  await p.waitForTimeout(100);
};
const click = (s) => p.locator(s).first().click();
await p.fill("#search input", "python");
await p.press("#search input", "Enter");
await p.waitForSelector("#results article");
assert.equal(await p.locator("article").count(), 3);
await click('[data-act="save:python"]');
await click('[data-act="compare:python"]');
await go("compare");
await click('[value="ai"]');
assert.equal(await p.locator("tr:first-child td").count(), 2);
await go("learning");
await p.locator("input").press("End");
await p.reload();
assert.equal(await p.innerText("#done"), "1");
await go("editor");
await p.fill("[name=headline]", "Hello!");
await click('a[href="#draft"]');
await click("[data-act=apply]");
await p.waitForSelector('h1:text("Hello!")');
await go("owner");
await click("[data-act=undo]");
for (let width of [390, 768, 1280]) {
  await p.setViewportSize({ width, height: 850 });
  for (let r of [
    "home",
    "explore",
    "compare",
    "learning",
    "python",
    "editor",
    "owner",
    "roadmaps",
    "certificates",
  ]) {
    await go(r);
    if (r === "home" && width <= 850)
      assert(
        await p.evaluate(
          () =>
            document.querySelector(".scene").getBoundingClientRect().top >
            document.querySelector("#search").getBoundingClientRect().bottom,
        ),
      );
    if (width === 390 && r === "home")
      await p.screenshot({ path: "/tmp/mobile.png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      width + r,
    );
  }
}
await go("explore");
await click("[data-act=clear]");
for (const query of ["prompt engineering", "prompt writing"]) {
  await p.fill("#search input", query);
  await p.press("#search input", "Enter");
  assert.equal(await p.locator("article").count(), 4);
  assert.equal(
    await p.locator("article").filter({ hasText: "100% Free" }).count(),
    0,
  );
}
await click('nav a[href="#certificates"]');
await p.waitForSelector("h2:text('Free certificates')");
assert.equal(await p.locator("article").count(), 11);
assert.equal(
  await p.locator("article").filter({ hasText: "Free reading" }).count(),
  0,
);
await click('nav a[href="#explore"]');
await p.waitForSelector("h2:text('Explore courses')");
assert.equal(await p.locator("article").count(), 12);
await p.selectOption("[name=provider]", "Hugging Face");
assert.equal(await p.locator("article").count(), 4);
assert.deepEqual(errors, []);
console.log("passed", base);
await b.close();
