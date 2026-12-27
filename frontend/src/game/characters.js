import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { loadToy } from "./toys.js";
export const names = ["Tobi", "Ada", "Kewe", "Fegiro"];
export const complexions = ["#995035", "#85462e", "#f4bca4", "#8d492d"];
export const shirts = ["#e9ad44", "#a72120", "#f17023", "#9556cc"];
export const shorts = ["#25465a", "#a72120", "#527da9", "#283e72"];
const portraits = new Map();
let ada;

export function getAda() {
  return ada;
}

export function getPortrait(skin) {
  return portraits.get(skin).clone();
}

export async function loadCharacters() {
  const loader = new GLTFLoader();
  await Promise.all([
    loadToy(),
    ...names.map(async (name, skin) => {
      const file = await loader.loadAsync("/characters/" + name + ".glb");
      if (name === "Ada") {
        ada = file;
        return;
      }
      const model = file.scene.getObjectByName("Portrait");
      if (!model) throw Error("Missing portrait for " + name);
      portraits.set(skin, model);
    }),
  ]);
}
