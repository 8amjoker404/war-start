import { writeFile, mkdir } from "node:fs/promises";
import { characterFile } from "../src/game/export.js";
// GLTFExporter reads binary blobs through FileReader in a browser.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};
await mkdir("public/characters", { recursive: true });
for (const [skin, name] of ["Tobi", "Ada"].entries()) {
  const data = await characterFile({ skin });
  await writeFile("public/characters/" + name + ".glb", new Uint8Array(data));
}
