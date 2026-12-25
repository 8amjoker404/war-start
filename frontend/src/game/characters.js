import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const portraits = new Map();

export function getPortrait(skin) {
  return portraits.get(skin).clone();
}

export async function loadCharacters() {
  const loader = new GLTFLoader();
  await Promise.all(
    ["Tobi", "Ada"].map(async (name, skin) => {
      const file = await loader.loadAsync("/characters/" + name + ".glb");
      const model = file.scene.getObjectByName("Portrait");
      if (!model) throw Error("Missing portrait for " + name);
      portraits.set(skin, model);
    }),
  );
}
