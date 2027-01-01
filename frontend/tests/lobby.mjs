// Run against a local Vite server with node tests/lobby.mjs.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
  timeout: 120000,
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(120000);
  const requests = [],
    errors = [];
  page.on("request", (r) => requests.push(r.url()));
  page.on("pageerror", (e) => errors.push(e.message));
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await page.goto(process.env.VITE_URL || "http://localhost:5173");
  await page.locator(".home img").evaluate((img) => img.decode());
  assert.deepEqual(
    requests.filter((url) => /\.glb|three\.js|\.mp3|banner\.png/.test(url)),
    [],
  );
  await tap("Loadout");
  await page.locator(".setup").waitFor();
  assert.equal(
    requests.filter(
      (url) => url.includes("/characters/") && url.endsWith(".glb"),
    ).length,
    1,
  );
  await tap("Toy guns");
  await page.locator(".designs button").first().tap();
  await tap("Lagoon");
  assert((await page.locator(".loadout-tabs").boundingBox()).y >= 0);
  await tap("Done");
  await page.locator(".home").waitFor();
  await page.reload();
  await page
    .getByAltText("Ada with Twin Stick")
    .evaluate((img) => img.decode());
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.warLook).finish),
    3,
  );
  await tap("Start");
  await page.locator(".match .stats").waitFor();
  assert.deepEqual(errors, []);
  console.log("Lobby, loadout, persistence and direct start passed");
} finally {
  await browser.close();
}
