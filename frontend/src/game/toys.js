import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as T from "three";

export const designs = [
  {
    name: "Twin Stick",
    description: "Two smooth sticks tied together with twine.",
  },
  {
    name: "Triple Stick",
    description: "Three wooden sticks, a carved stock and two wrapped grips.",
  },
];
export const finishes = [
  { name: "Natural", color: "#c08345" },
  { name: "Palm green", color: "#1da87e" },
  { name: "Sunset", color: "#ed5729" },
  { name: "Lagoon", color: "#37b6f6" },
];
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
