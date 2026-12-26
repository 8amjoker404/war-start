// Run from frontend with Chrome and playwright-core available.
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { writeFile } from "node:fs/promises";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5196, open: false },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.route("**/brand-render", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: "<!doctype html><body></body>",
    }),
  );
  await page.goto(server.resolvedUrls.local[0] + "brand-render");
  const images = await page.evaluate(async () => {
    const files = {};
    const canvas = document.createElement("canvas"),
      c = canvas.getContext("2d");
    const icon = new Image();
    icon.src = "/favicon.svg";
    await icon.decode();
    for (const n of [16, 32, 48, 180, 192, 512]) {
      canvas.width = canvas.height = n;
      c.drawImage(icon, 0, 0, n, n);
      files[
        n === 180 ? "apple-touch-icon" : n === 48 ? "favicon" : "icon-" + n
      ] = canvas.toDataURL();
    }
    await import("/src/fonts.js");
    await Promise.all(
      [
        "italic 900 180px 'Barlow Condensed'",
        "700 32px 'Barlow Condensed'",
      ].map((font) => document.fonts.load(font)),
    );
    const { loadCharacters } = await import("/src/game/characters.js");
    const { avatar, stage } = await import("/src/game/models.js");
    await loadCharacters();
    const surface = document.createElement("canvas");
    surface.className = "preview";
    const { renderer, cam, scene, sun, dispose } = stage(surface);
    renderer.setPixelRatio(1);
    renderer.setSize(1440, 1440);
    cam.aspect = 1;
    cam.fov = 22;
    cam.position.set(0, 1.55, 4);
    cam.lookAt(0, 1.58, 0);
    cam.updateProjectionMatrix();
    sun.position.set(-3, 6, 5);
    const kids = [0, 1].map((skin) => avatar(scene, { skin, gun: 1 }));
    function kid(skin, x, y, size, angle) {
      kids.forEach(({ g, pose }, i) => {
        g.visible = skin === i;
        g.rotation.y = angle;
        pose(0.7, "preview");
      });
      renderer.render(scene, cam);
      c.save();
      c.shadowColor = "#411406a0";
      c.shadowBlur = 18;
      c.shadowOffsetY = 10;
      c.drawImage(surface, x - size / 2, y, size, size);
      c.restore();
    }
    for (const wide of [false, true]) {
      const w = wide ? 1500 : 1200,
        h = wide ? 500 : 630;
      canvas.width = w;
      canvas.height = h;
      const grad = c.createRadialGradient(
        w * 0.62,
        h * 0.56,
        0,
        w * 0.62,
        h * 0.56,
        w * 0.68,
      );
      ["#ffd388", "#d65e27", "#631f1b"].forEach((v, i) =>
        grad.addColorStop(i / 2, v),
      );
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffd68d38";
      for (let y = 0; y < h; y += 13)
        for (let x = 0; x < w; x += 13) {
          c.beginPath();
          c.arc(x, y, 2.7 * Math.abs((2 * x) / w - 1), 0, Math.PI * 2);
          c.fill();
        }
      c.save();
      c.transform(1, 0, -0.47, 1, 0, 0);
      for (const x of [w * 0.23, w * 0.69, w * 0.86]) {
        c.fillStyle = "#ffbe6630";
        c.fillRect(x, 0, 86, h);
        c.fillStyle = "#ffd68855";
        c.fillRect(x - 14, 0, 5, h);
      }
      c.restore();
      if (wide) {
        kid(0, 314, 11, 574, 0.35);
        kid(1, 1190, 8, 564, -0.3);
      } else {
        kid(1, 916, 39, 652, -0.21);
        kid(0, 607, 120, 570, 0.16);
      }
      c.save();
      c.translate(wide ? 750 : 254, wide ? 50 : 120);
      const s = wide ? 0.87 : 0.89;
      c.scale(s, s);
      c.textAlign = "center";
      c.fillStyle = "#123433";
      c.fillRect(-140, 0, 280, 46);
      c.drawImage(icon, -133, 5, 36, 36);
      c.fillStyle = "white";
      c.font = "700 26px 'Barlow Condensed'";
      c.letterSpacing = "3px";
      c.fillText("WARRI, NIGERIA", 20, 32);
      c.letterSpacing = "-4px";
      c.font = "italic 900 190px 'Barlow Condensed'";
      c.lineJoin = "round";
      c.strokeStyle = "#123433";
      c.lineWidth = 10;
      for (const [word, y, color] of [
        ["WAR", 198, "#fff"],
        ["START", 338, "#ffda28"],
      ]) {
        c.fillStyle = "#102623";
        c.strokeText(word, 0, y + 10);
        c.fillText(word, 0, y + 10);
        c.strokeText(word, 0, y);
        c.fillStyle = color;
        c.fillText(word, 0, y);
      }
      c.fillStyle = "#fff";
      c.letterSpacing = "2px";
      c.font = "700 34px 'Barlow Condensed'";
      c.fillText("WHO OWNS THE STREET?", 0, 415);
      c.restore();
      files[wide ? "banner" : "social-banner"] = canvas.toDataURL();
    }
    dispose();
    return files;
  });
  for (const [name, data] of Object.entries(images))
    await writeFile(
      "public/" + name + ".png",
      Buffer.from(data.split(",")[1], "base64"),
    );

  const icons = ["icon-16", "icon-32", "favicon"].map((name) =>
    Buffer.from(images[name].split(",")[1], "base64"),
  );
  const header = Buffer.alloc(6 + icons.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(icons.length, 4);
  let offset = header.length;
  icons.forEach((png, i) => {
    const k = 6 + i * 16;
    header[k] = header[k + 1] = png.readUInt32BE(16);
    header.writeUInt16LE(1, k + 4);
    header.writeUInt16LE(32, k + 6);
    header.writeUInt32LE(png.length, k + 8);
    header.writeUInt32LE(offset, k + 12);
    offset += png.length;
  });
  await writeFile("public/favicon.ico", Buffer.concat([header, ...icons]));
} finally {
  await browser.close();
  await server.close();
}
