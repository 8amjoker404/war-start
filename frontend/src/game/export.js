import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { avatar } from "./models.js";
import { poses, showPose } from "./rig.js";

// Bake the same joint transforms used in the wardrobe, including the hand IK.
export async function characterFile(look) {
  const model = avatar(new T.Scene(), look);
  const { g, rig } = model;
  const clips = poses.map((pose) => {
    const times = Array.from({ length: 49 }, (_, i) => i / 24);
    const tracks = [];
    if (rig.portrait)
      tracks.push({
        node: rig.portrait,
        property: "morphTargetInfluences",
        values: [],
      });
    g.traverse((node) => {
      if (!node.isBone && node !== rig.blaster) return;
      for (const property of ["position", "quaternion", "scale"])
        tracks.push({ node, property, values: [] });
    });
    for (const time of times) {
      showPose(model, pose, time);
      for (const { node, property, values } of tracks) {
        const value =
          property === "morphTargetInfluences"
            ? node[property]
            : node[property].toArray();
        values.push(
          ...(node === rig.blaster && property === "scale" && !node.visible
            ? [0.001, 0.001, 0.001]
            : value),
        );
      }
    }
    return new T.AnimationClip(
      pose,
      2,
      tracks.map(({ node, property, values }) => {
        const Track =
          property === "morphTargetInfluences"
            ? T.NumberKeyframeTrack
            : property === "quaternion"
              ? T.QuaternionKeyframeTrack
              : T.VectorKeyframeTrack;
        return new Track(node.name + "." + property, times, values);
      }),
    );
  });
  showPose(model, "Idle", 0);
  g.updateMatrixWorld(true);
  return new GLTFExporter().parseAsync(g, {
    binary: true,
    animations: clips,
    onlyVisible: false,
  });
}
