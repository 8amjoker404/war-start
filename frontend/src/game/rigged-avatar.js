import { handholds } from "./handholds.js";
import * as T from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { animate, configureFade, joint } from "./rig.js";

// Keep gameplay's control bones separate from the imported Mixamo skeleton.
// This preserves stance, hand IK, hit reactions and falls for the new body.
export function riggedAvatar(parent, file, look, wooden, character = "Ada") {
  if (!file) throw Error(character + "'s rigged model has not loaded");
  const g = new T.Group();
  g.name = character;
  parent.add(g);
  const body = clone(file.scene);
  body.name = character + "Rigged";
  body.scale.setScalar(2.1 / 2.2);
  g.add(body);
  let mesh;
  body.traverse((node) => {
    if (!node.isMesh) return;
    node.material = node.material.clone();
    configureFade(node.material);
    node.castShadow = node.receiveShadow = true;
    node.frustumCulled = false;
    if (node.isSkinnedMesh) mesh = node;
  });
  if (!mesh) throw Error(character + "'s model is missing a skinned mesh");

  const hips = joint(g, "hips", 0, 0.93);
  const torso = joint(hips, "spine", 0, 0.01);
  const neck = joint(torso, "neck", 0, 0.62);
  const head = joint(neck, "head", 0, 0.22);
  const limbs = [-1, 1].map((s) => {
    const leg = joint(hips, "thigh" + s, s * 0.14);
    const knee = joint(leg, "shin" + s, 0, -0.44);
    const ankle = joint(knee, "foot" + s, 0, -0.36);
    const arm = joint(torso, "arm" + s, s * 0.279, 0.464);
    const elbow = joint(arm, "forearm" + s, 0, -0.294);
    const hand = joint(elbow, "hand" + s, 0, -0.281);
    return { s, leg, knee, ankle, arm, elbow, hand };
  });
  const blaster = wooden(torso, look);
  blaster.name = "WoodenToy";
  blaster.scale.setScalar(0.69);
  const glow = new T.Group();
  blaster.add(glow);

  const bone = (name) => {
    // GLTFLoader sanitizes ':' from Mixamo names.
    const found = body.getObjectByName("mixamorig" + name);
    if (!found) throw Error(character + "'s rig is missing " + name);
    return found;
  };
  const bindings = [];
  const down = new T.Vector3(0, -1, 0);
  g.updateWorldMatrix(true, true);
  const inverseRoot = g.getWorldQuaternion(new T.Quaternion()).invert();
  function bind(control, name, child, lower = false) {
    const target = bone(name);
    const rest = target
      .getWorldQuaternion(new T.Quaternion())
      .premultiply(inverseRoot);
    if (child) {
      const direction = bone(child)
        .getWorldPosition(new T.Vector3())
        .sub(target.getWorldPosition(new T.Vector3()))
        .applyQuaternion(inverseRoot)
        .normalize();
      // Normalize the imported limb axes to gameplay's downward rest pose.
      rest.premultiply(new T.Quaternion().setFromUnitVectors(direction, down));
    }
    bindings.push({ control, target, rest, lower });
  }
  bind(hips, "Hips", null, true);
  bind(torso, "Spine");
  bind(head, "Head");
  for (const limb of limbs) {
    const side = limb.s > 0 ? "Left" : "Right";
    bind(limb.leg, side + "UpLeg", side + "Leg", true);
    bind(limb.knee, side + "Leg", side + "Foot", true);
    bind(limb.ankle, side + "Foot", null, true);
    bind(limb.arm, side + "Arm", side + "ForeArm");
    bind(limb.elbow, side + "ForeArm", side + "Hand");
    bind(limb.hand, side + "Hand");
  }
  const carry = handholds(bone, blaster, look.gun);
  const sourceHips = bone("Hips");
  const hipRest = sourceHips.position.clone();
  const mixer = new T.AnimationMixer(body);
  const actions = ["Walking", "Running"].map((name) => {
    const clip = T.AnimationClip.findByName(file.animations, name);
    if (!clip)
      throw Error(character + "'s model is missing the " + name + " clip");
    const action = mixer.clipAction(clip);
    action.play();
    return action;
  });
  let locomotion = false;
  const rotation = new T.Quaternion();
  const parentRotation = new T.Quaternion();
  const rig = {
    hips,
    torso,
    head,
    limbs,
    blaster,
    glow,
    stopLocomotion() {
      locomotion = false;
    },
    sync() {
      g.updateWorldMatrix(true, true);
      for (const { control, target, rest, lower } of bindings) {
        if (locomotion && lower) continue;
        control.getWorldQuaternion(rotation).multiply(rest);
        target.parent.getWorldQuaternion(parentRotation).invert();
        target.quaternion.copy(parentRotation.multiply(rotation));
        target.updateWorldMatrix(false, true);
      }
      sourceHips.position.x = hipRest.x;
      sourceHips.position.z = hipRest.z;
      if (!locomotion)
        sourceHips.position.y =
          hipRest.y + (hips.position.y - 0.93) / body.scale.y;
      g.updateWorldMatrix(true, true);
      carry();
    },
  };
  function pose(t, mode, speed = 0, motion) {
    animate(rig, t, mode, speed, motion);
    // Keep the stock close enough for the shorter imported forearms.
    if (blaster.visible) blaster.position.z = mode === "preview" ? 0.32 : 0.23;
    locomotion =
      speed > 0.05 &&
      !(motion?.crouch > 0.05) &&
      !(motion?.prone > 0.05) &&
      !(motion?.jump >= 0) &&
      !(Math.abs(motion?.side ?? 0) > 0.1) &&
      (motion?.forward ?? 1) > 0;
    if (locomotion) {
      const run = T.MathUtils.smoothstep(motion?.speed ?? speed * 6, 2.7, 6.5);
      const phase = (motion?.stride ?? t * 9) / (Math.PI * 2);
      for (const [i, action] of actions.entries()) {
        action.setEffectiveWeight(i === 0 ? 1 - run : run);
        action.time = (((phase % 1) + 1) % 1) * action.getClip().duration;
      }
      mixer.update(0);
    }
    rig.sync();
  }
  pose(0, "preview");
  return { g, mesh, rig, pose };
}
