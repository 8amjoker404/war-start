// Run with the local Vite server open.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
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
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(120000);
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  const ready = () =>
    page.locator(".war-loader").waitFor({ state: "detached" });
  const shot = async (name) => {
    await ready();
    if (process.env.SCREENSHOTS)
      await page.screenshot({
        path: process.env.SCREENSHOTS + "/" + name + ".png",
      });
  };
  await page.goto(process.env.VITE_URL || "http://localhost:5173");
  await tap("Loadout");
  await tap("Emmy");
  await page.getByText("Emmy’s original outfit").waitFor();
  await shot("emmy");
  await page.locator("select").selectOption("Run");
  await tap("Toy guns");
  await page.getByRole("button", { name: /Shakabulaa/i }).tap();
  await page.getByText("Emmy’s Shakabulaa").waitFor();
  await tap("Lagoon");
  await shot("shaka");
  await tap("Done");
  await page.getByAltText("Emmy with Shakabulaa").waitFor();
  await page.reload();
  await page
    .getByAltText("Emmy with Shakabulaa")
    .evaluate((img) => img.decode());
  await shot("saved-emmy");
  const look = await page.evaluate(() => JSON.parse(localStorage.warLook));
  assert.equal(look.skin, 4);
  assert.equal(look.gun, 2);
  assert.equal(look.finish, 3);
  await tap("Start");
  await page.locator(".match .stats").waitFor();
  await shot("emmy-round");
  await page.keyboard.press("v");
  await page.waitForTimeout(900);
  await shot("emmy-first");
  assert.deepEqual(errors, []);
  console.log("Emmy and Shakabulaa selection, persistence and round passed");
} finally {
  await browser.close();
}
