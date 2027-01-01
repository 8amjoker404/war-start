import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { riggedAvatar } from "../src/game/rigged-avatar.js";
import { poses, showPose } from "../src/game/rig.js";
import { collapse } from "../src/game/elimination.js";

// Keep the actual rig, geometry and animation buffers; skip browser-only PNG
// decoding for these CPU checks. The browser check covers the real materials.
const source = await readFile(
  new URL("../../ui/glbs/ada_v2_rigged.glb", import.meta.url),
);
async function withoutTextures(source) {
  const jsonLength = source.readUInt32LE(12);
  const document = JSON.parse(source.subarray(20, 20 + jsonLength));
  document.materials = [{ name: "Test material" }];
  delete document.images;
  delete document.textures;
  delete document.samplers;
  const json = Buffer.from(JSON.stringify(document));
  const padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 0x20);
  json.copy(padded);
  const binaryChunk = source.subarray(20 + jsonLength);
  const header = Buffer.alloc(20);
  header.write("glTF");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(20 + padded.length + binaryChunk.length, 8);
  header.writeUInt32LE(padded.length, 12);
  header.writeUInt32LE(0x4e4f534a, 16);
  const bytes = Buffer.concat([header, padded, binaryChunk]);
  return new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    "",
  );
}
const file = await withoutTextures(source);
const toy = (parent) => {
  const group = new T.Group();
  parent.add(group);
  return group;
};
const create = () => riggedAvatar(new T.Scene(), file, {}, toy);

test("the game serves the supplied Ada v2 asset", async () => {
  const shipped = await readFile(
    new URL("../public/characters/Ada.glb", import.meta.url),
  );
  assert(shipped.equals(source));
});

test("Ada clones own their skeleton, material and elimination fade", () => {
  const first = create(),
    second = create();
  assert.notEqual(first.mesh.skeleton, second.mesh.skeleton);
  assert.notEqual(first.mesh.skeleton.bones[0], second.mesh.skeleton.bones[0]);
  assert.notEqual(first.mesh.material, second.mesh.material);
  first.mesh.material.userData.fade.value = 1;
  assert.equal(second.mesh.material.userData.fade.value, 0);
});

test("all wardrobe poses and gameplay stances produce finite skinned vertices", () => {
  const model = create();
  function check() {
    model.g.updateMatrixWorld(true);
    model.mesh.skeleton.update();
    model.mesh.computeBoundingBox();
    const bounds = model.mesh.boundingBox;
    assert([...bounds.min, ...bounds.max].every(Number.isFinite));
    assert(
      bounds.getSize(new T.Vector3()).length() < 5,
      "Rig should stay at game scale",
    );
  }
  for (const pose of poses)
    for (const t of [0, 0.25, 0.6, 1.1]) {
      showPose(model, pose, t);
      check();
    }
  for (const motion of [
    { speed: 6, forward: -1 },
    { speed: 4, side: 1 },
    { speed: 2, crouch: 1 },
    { prone: 1, aim: 1 },
    { jump: 0.5, kick: 1 },
  ]) {
    model.pose(1, "fight", 1, motion);
    check();
  }
});

test("native locomotion stays in place and Ada can collapse mid-run", () => {
  const model = create();
  const hips = model.mesh.skeleton.bones[0];
  const start = hips.position.clone();
  model.pose(0.1, "fight", 1, { speed: 6 });
  const running = model.mesh.skeleton.bones[44].quaternion.clone();
  model.pose(0.3, "fight", 1, { speed: 6 });
  assert(running.angleTo(model.mesh.skeleton.bones[44].quaternion) > 0.01);
  assert.equal(hips.position.x, start.x);
  assert.equal(hips.position.z, start.z);
  const fall = collapse(
    { ...model, p: new T.Vector3(), i: 1 },
    { height: () => 0 },
  );
  for (const t of [0, 0.3, 0.7, 1.4, 2]) fall(t);
  assert.equal(model.g.visible, false);
  assert.equal(model.mesh.material.userData.fade.value, 1);
});

test("Emmy uses the supplied rig and supports the full pose menu", async () => {
  const asset = await readFile(
    new URL("../public/characters/Emmy.glb", import.meta.url),
  );
  assert(
    asset.equals(
      await readFile(
        new URL("../../ui/new-charahers/emmy.glb", import.meta.url),
      ),
    ),
  );
  const file = await withoutTextures(asset);
  const model = riggedAvatar(new T.Scene(), file, {}, toy, "Emmy");
  assert.equal(model.g.name, "Emmy");
  for (const pose of poses) {
    showPose(model, pose, 0.46);
    model.g.updateMatrixWorld(true);
    model.mesh.skeleton.update();
    model.mesh.computeBoundingBox();
    const size = model.mesh.boundingBox.getSize(new T.Vector3()).length();
    assert(size > 0.5 && size < 5, pose);
  }
});
test("Shakabulaa uses the supplied wood model", async () => {
  const asset = await readFile(
    new URL("../public/guns/shakabula.glb", import.meta.url),
  );
  assert(
    asset.equals(
      await readFile(
        new URL("../../ui/new-charahers/shakabula.glb", import.meta.url),
      ),
    ),
  );
});
