import { preview } from "vite";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { parseArgs } from "node:util";
const {
  positionals: [siteDir],
} = parseArgs({ allowPositionals: true });
assert(siteDir, "Pass the path to the static Sites release directory");
const vercel = JSON.parse(await readFile("vercel.json", "utf8"));
const netlify = await readFile("netlify.toml", "utf8");
assert.equal(vercel.outputDirectory, "dist");
assert.equal(vercel.buildCommand, "npm run build");
assert.match(netlify, /publish = "dist"/);
assert.match(netlify, /command = "npm run build"/);
for (const dir of [siteDir, "dist"]) {
  const root = resolve(dir);
  assert.match(
    await readFile(resolve(root, "index.html"), "utf8"),
    /AI on the House/,
  );
  const server = await preview({
    configFile: false,
    root,
    build: { outDir: root },
    preview: { host: "127.0.0.1", port: 0 },
  });
  try {
    console.log("Testing", root);
    const child = spawn(process.execPath, ["smoke.mjs"], {
      stdio: "inherit",
      env: {
        ...process.env,
        TEST_ORIGIN: server.resolvedUrls.local[0].replace(/\/$/, ""),
      },
    });
    const [code] = await once(child, "exit");
    assert.equal(code, 0);
  } finally {
    await server.close();
  }
}
