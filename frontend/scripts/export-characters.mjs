import { writeFile, mkdir } from "node:fs/promises";
import { characterFile } from "../src/game/export.js";
import { portrait } from "./portraits.mjs";
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};
await mkdir("public/characters", { recursive: true });
for (const [skin, name] of ["Tobi", "Ada"].entries()) {
  const head = await portrait(skin === 1);
  const data = await characterFile({ skin, portrait: head });
  await writeFile("public/characters/" + name + ".glb", new Uint8Array(data));
}
