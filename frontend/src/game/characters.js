import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { loadToy } from "./toys.js";
import { names } from "./catalog.js";
export { names };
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

const pending = new Map();
let toy;
export function loadSkin(skin) {
  if (!pending.has(skin)) {
    const name = names[skin];
    const request = new GLTFLoader()
      .loadAsync("/characters/" + name + ".glb")
      .then((file) => {
        if (name === "Ada") {
          ada = file;
          return;
        }
        const model = file.scene.getObjectByName("Portrait");
        if (!model) throw Error("Missing portrait for " + name);
        portraits.set(skin, model);
      })
      .catch((error) => {
        pending.delete(skin);
        throw error;
      });
    pending.set(skin, request);
  }
  toy ??= loadToy().catch((error) => {
    toy = null;
    throw error;
  });
  return Promise.all([pending.get(skin), toy]);
}
export function loadCharacters() {
  return Promise.all(names.map((_, skin) => loadSkin(skin)));
}
