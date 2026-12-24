import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const url = "http://127.0.0.1:3000";
const endpoint = url + "/api/discovery";
let response = await fetch(endpoint, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: "{}",
});
assert.equal(response.status, 401);
assert.equal((await fetch(url + "/.runtime/owner-key.txt")).status, 404);
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.error(e.message));
  await p.goto(url + "/#discovery");
  await p.waitForTimeout(500);
  await p.fill(
    "#unlock input",
    readFileSync(".runtime/owner-key.txt", "utf8").trim(),
  );
  await p.click("#unlock button");
  await p.waitForSelector("[data-job=deep]");
  console.log(await p.innerText(".metrics"));
  assert.equal(await p.locator("[data-job=export]").count(), 1);
  if (process.argv.includes("--run")) {
    await p.click("[data-job=deep]");
    await p.waitForSelector("[role=status]");
    console.log("manual scan started");
    await p.waitForSelector("[data-job=deep]", { timeout: 180000 });
    console.log("scan done", await p.innerText(".metrics"));
  }
  await p.click("[data-job=lock]");
  await p.waitForSelector("#unlock");
  await p.goto(url + "/#explore");
  await p.fill("#search input", "diffusion");
  await p.press("#search input", "Enter");
  await p.waitForSelector('article a[href="#hf-diffusion-course"]');
  assert.equal(await p.locator("article").count(), 1);
  await p.click("article h3 a");
  await p.waitForSelector("details");
  assert.match(await p.innerText(".detail"), /No certificate/);
  console.log(
    "authorization, owner controls, live results and evidence passed",
  );
} finally {
  await browser.close();
}
