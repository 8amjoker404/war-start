// Run with the Vite development server open.
import { chromium } from "playwright-core";
import { writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
  timeout: 120000,
});
try {
  const page = await browser.newPage();
  await page.route("**/lineup-render", (r) =>
    r.fulfill({ contentType: "text/html", body: "<body></body>" }),
  );
  await page.goto(
    (process.env.VITE_URL || "http://localhost:5173") + "/lineup-render",
  );
  await page.evaluate(async () => {
    const { loadCharacters } = await import("/src/game/characters.js");
    await loadCharacters();
  });
  for (let skin = 0; skin < 4; skin++)
    for (let gun = 0; gun < 2; gun++) {
      const data = await page.evaluate(
        async (look) => (await import("/src/game/lineup.js")).lineup(look),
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
