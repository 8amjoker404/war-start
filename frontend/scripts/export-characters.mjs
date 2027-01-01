import { writeFile, mkdir, readFile, copyFile } from "node:fs/promises";
import { characterFile } from "../src/game/export.js";
import { names } from "../src/game/characters.js";
import { loadToy } from "../src/game/toys.js";
import { portrait } from "./portraits.mjs";
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};
await mkdir("public/characters", { recursive: true });
await mkdir("public/guns", { recursive: true });
await copyFile(
  "../ui/glbs/wooden_toy_gun.glb",
  "public/guns/wooden_toy_gun.glb",
);
await copyFile(
  "../ui/new-charahers/shakabula.glb",
  "public/guns/shakabula.glb",
);
const toy = await readFile("public/guns/wooden_toy_gun.glb");
await loadToy(toy.buffer.slice(toy.byteOffset, toy.byteOffset + toy.length));
for (const [skin, name] of names.entries()) {
  if (name === "Emmy") {
    await copyFile(
      "../ui/new-charahers/emmy.glb",
      "public/characters/Emmy.glb",
    );
    continue;
  }
  if (name === "Ada") {
    await copyFile("../ui/glbs/ada_v2_rigged.glb", "public/characters/Ada.glb");
    continue;
  }
  const head = await portrait(skin);
  const data = await characterFile({
    skin,
    gun: skin >= 2 ? 1 : 0,
    portrait: head,
  });
  await writeFile("public/characters/" + name + ".glb", new Uint8Array(data));
}
