// Run with the Vite development server open.
import { names, designs } from "../src/game/catalog.js";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
  timeout: 120000,
});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(process.env.VITE_URL || "http://localhost:5173");
  for (let skin = 0; skin < names.length; skin++)
    for (let gun = 0; gun < designs.length; gun++) {
      if (process.env.PLAYER && names[skin] !== process.env.PLAYER) continue;
      if (
        process.argv.includes("--missing") &&
        existsSync("public/lineup/" + skin + "-" + gun + ".webp")
      )
        continue;
      const data = await page.evaluate(
        async (look) => {
          const { loadSkin, lineup } = await import("/src/game/runtime.js");
          await loadSkin(look.skin, look.gun);
          return lineup(look);
        },
        { skin, gun, body: 0, legs: 0, outfit: 0, finish: 0 },
      );
      await writeFile(
        "public/lineup/" + skin + "-" + gun + ".webp",
        Buffer.from(data.split(",")[1], "base64"),
      );
    }
} finally {
  await browser.close();
}
