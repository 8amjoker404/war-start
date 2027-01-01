import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as T from "three";

import { finishes } from "./catalog.js";
export { designs, finishes } from "./catalog.js";
let template;
export async function loadToy(buffer) {
  const loader = new GLTFLoader();
  const file = buffer
    ? await loader.parseAsync(buffer, "")
    : await loader.loadAsync("/guns/wooden_toy_gun.glb");
  template = file.scene;
  template.traverse((node) => {
    if (!node.isMesh) return;
    if (!node.geometry.attributes.normal) {
      node.geometry = node.geometry.toNonIndexed();
      node.geometry.computeVertexNormals();
    }
  });
}

// Align the two handholds with the same grip positions as Twin Stick.
export function tripleStick(parent) {
  const toy = new T.Group();
  const model = template.clone();
  model.rotation.y = -Math.PI / 2;
  model.scale.setScalar(1.25);
  model.position.z = 0.085;
  toy.add(model);
  parent.add(toy);
  return toy;
}
export function finishToy(toy, finish) {
  if (!finish) return;
  const color = finishes[finish].color;
  toy.traverse((node) => {
    if (!node.isMesh) return;
    const { r, g, b } = node.material.color;
    // Leave the grain and end caps exposed. Tint only the binding bands.
    if (
      node.name.startsWith("part")
        ? Number(node.name.slice(4)) >= 11
        : node.geometry.type === "CylinderGeometry" &&
          node.scale.y < 0.025 &&
          r > g &&
          g > b
    ) {
      node.material = node.material.clone();
      node.material.color.set(color);
    }
  });
}

let shakaTemplate, shakaRequest;
export function loadShakabulaa() {
  shakaRequest ??= new GLTFLoader()
    .loadAsync("/guns/shakabula.glb")
    .then((file) => {
      shakaTemplate = file.scene;
    })
    .catch((error) => {
      shakaRequest = null;
      throw error;
    });
  return shakaRequest;
}

export function shakabulaa(parent, finish) {
  const toy = new T.Group();
  const model = shakaTemplate.clone();
  // The supplied mesh points along -X. Match the +Z carry axis of both sticks.
  model.rotation.y = Math.PI / 2;
  model.scale.setScalar(0.63);
  model.position.set(0, -0.075, 0.135);
  toy.add(model);
  // The original bindings are baked into a single texture. Keep them intact.
  if (finish) {
    const material = new T.MeshStandardMaterial({
      color: finishes[finish].color,
    });
    const band = new T.CylinderGeometry(0.071, 0.071, 0.018, 20);
    for (let i = 0; i < 3; i++) {
      const wrap = new T.Mesh(band, material);
      wrap.position.set(0, -0.19 + i * 0.021, 0.455 - i * 0.004);
      wrap.rotation.x = -0.16;
      toy.add(wrap);
    }
  }
  parent.add(toy);
  return toy;
}
