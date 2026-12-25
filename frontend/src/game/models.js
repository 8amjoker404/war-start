import { joint, bindBody, animate } from "./rig.js";
import * as T from "three";
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(0.5, 16, 12),
  rock = new T.DodecahedronGeometry(0.5),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 12);
const mats = new Map();
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function part(g, color, x, y, z, w, h, d, geometry = cube) {
  if (!mats.has(color))
    mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.83 }));
  const m = new T.Mesh(geometry, mats.get(color));
  g.add(m);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  return m;
}
// Batch scenery by primitive so hundreds of trees cost only a few draw calls.
export function batch(g) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    sets = new Map();
  g.traverse((o) => {
    if (o.isMesh) {
      if (!sets.has(o.geometry)) sets.set(o.geometry, []);
      sets.get(o.geometry).push(o);
    }
  });
  g.clear();
  sets.forEach((items, geo) => {
    const mesh = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial(),
      items.length,
    );
    items.forEach((o, i) => {
      mesh.setMatrixAt(i, inv.clone().multiply(o.matrixWorld));
      mesh.setColorAt(i, o.material.color);
    });
    g.add(mesh);
  });
}
export function stage(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(58, 1, 0.035, 650);
  scene.add(new T.HemisphereLight(0xfffaff, 0xffd6cc, 1.95));
  const sun = new T.DirectionalLight(0xfff6df, 2.15);
  sun.position.set(6, 10, 4);
  scene.add(sun);
  if (!canvas.classList.contains("preview")) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      left: -29,
      right: 29,
      top: 29,
      bottom: -29,
      near: 0.5,
      far: 110,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.048;
    sun.shadow.bias = -0.00035;
    scene.add(sun.target);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  return {
    scene,
    cam,
    renderer,
    sun,
    dispose() {
      window.removeEventListener("resize", resize);
      renderer.setAnimationLoop(null);
      scene.traverse((o) => {
        if (o.isSkinnedMesh) o.skeleton.dispose();
        if (o.material?.map) o.material.map.dispose();
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
        o.material?.dispose();
      });
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}

export function wooden(parent) {
  const toy = group(parent);
  for (const side of [-1, 1]) {
    part(
      toy,
      "#b3682e",
      side * 0.044,
      0.05,
      0.23,
      0.083,
      0.91,
      0.088,
      tube,
    ).rotation.x = Math.PI / 2;
    part(toy, "#704222", side * 0.043, 0.05, 0.688, 0.043, 0.045, 0.008, ball);
    part(toy, "#623117", side * 0.085, 0.05, 0.19, 0.005, 0.009, 0.66);
  }
  part(toy, "#995025", 0, -0.035, 0.08, 0.15, 0.11, 0.65);
  part(toy, "#864220", 0, -0.145, -0.035, 0.115, 0.3, 0.13).rotation.x = 0.33;
  for (const z of [-0.14, 0.29, 0.57])
    for (let i = 0; i < 4; i++)
      part(
        toy,
        z === 0.29 ? "#36251c" : "#e0b86d",
        0,
        0.037,
        z + i * 0.016,
        0.224,
        0.019,
        0.214,
        tube,
      ).rotation.x = 1.57 + 0.04 * (i % 2);
  batch(toy);
  return toy;
}
export function avatar(parent, { skin: index = 0 }) {
  const female = index === 1,
    skin = ["#854129", "#753722", "#67301e", "#90472c"][index],
    j = ["#edcd91", "#b82c19", "#eb3e21", "#727443"][index],
    pant = ["#ead5b1", "#a62719", "#b82612", "#9b5a32"][index],
    trim = female ? "#ffc74d" : "#ffdf9b",
    g = group(parent),
    dark = "#2b1813",
    locks = "#21130f",
    white = "#fff6de";
  const hips = joint(g, "hips", 0, 0.93),
    torso = joint(hips, "spine", 0, 0.01),
    neck = joint(torso, "neck", 0, 0.62),
    head = joint(neck, "head", 0, 0.22);
  part(hips, pant, 0, 0, 0, 0.53, 0.33, 0.39, ball);
  part(torso, j, 0, 0.32, 0, female ? 0.53 : 0.64, 0.78, 0.41, ball);

  part(torso, skin, 0, 0.6, 0, 0.21, 0.26, 0.2, tube);
  part(torso, j, 0, 0.255, 0, 0.577, 0.485, 0.398, tube);
  for (const y of [0.067, 0.49])
    part(torso, trim, 0, y, 0, 0.585, 0.029, 0.408, tube);
  if (female)
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      for (const y of [0.16, 0.37])
        part(
          torso,
          i % 2 ? trim : dark,
          0.285 * Math.sin(a),
          y,
          0.2 * Math.cos(a),
          0.077,
          0.141,
          0.072,
          rock,
        );
    }
  part(head, skin, 0, -0.044, 0.267, 0.056, 0.062, 0.059, ball);
  part(head, skin, 0, 0.025, 0, 0.62, 0.65, 0.56, ball);

  part(head, locks, 0, 0.164, -0.053, 0.646, 0.438, 0.573, ball);
  for (let i = 0; i < 50; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 50);
    part(
      head,
      locks,
      0.278 * r * Math.sin(a),
      0.381 - 0.16 * r * r,
      0.246 * r * Math.cos(a) - 0.04,
      0.115,
      0.108,
      0.118,
      rock,
    );
  }
  if (female)
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        part(
          head,
          locks,
          s * (0.21 + 0.025 * i),
          0.31 - i * 0.045,
          -0.16 - 0.025 * i,
          0.12,
          0.12,
          0.12,
          ball,
        );
        if (i === 5)
          part(head, trim, s * 0.335, 0.04, -0.29, 0.078, 0.09, 0.078, ball);
      }
  const mouth = joint(head, "mouth", 0, -0.111, 0.252);
  part(mouth, dark, 0, 0, 0, 0.11, 0.022, 0.026, ball);
  const eyes = [];

  const limbs = [];
  for (const s of [-1, 1]) {
    part(head, skin, s * 0.3, 0, 0, 0.108, 0.14, 0.08, ball);
    const eye = joint(head, "eye" + s, s * 0.121, 0.02, 0.25);
    const pupil = joint(eye, "pupil" + s, 0, 0, 0.029);
    const brow = joint(head, "brow" + s, s * 0.127, 0.106, 0.251);
    eyes.push({ eye, pupil, brow, s });
    part(eye, white, 0, 0, 0, 0.14, 0.13, 0.055, ball);
    part(pupil, "#593943", 0, 0, 0, 0.092, 0.116, 0.024, ball);
    part(pupil, dark, 0, 0, 0.012, 0.066, 0.093, 0.018, ball);
    part(pupil, white, -0.013, 0.028, 0.025, 0.027, 0.028, 0.009, ball);
    part(brow, locks, 0, 0, 0, 0.16, 0.035, 0.043, ball);
    const leg = joint(hips, "thigh" + s, s * 0.144),
      arm = joint(torso, "arm" + s, s * (female ? 0.286 : 0.335), 0.47);
    part(leg, pant, 0, -0.24, 0, 0.27, 0.62, 0.32, ball);
    const knee = joint(leg, "shin" + s, 0, -0.44);

    part(knee, skin, 0, -0.156, 0, 0.194, 0.493, 0.198, ball);
    part(leg, pant, 0, -0.217, 0, 0.285, 0.411, 0.33, tube);
    const ankle = joint(knee, "foot" + s, 0, -0.36);
    part(ankle, skin, 0, -0.039, 0.065, 0.204, 0.173, 0.36, ball);
    part(arm, j, 0, -0.133, 0, 0.252, 0.4, 0.29, ball);
    part(arm, trim, 0, -0.224, 0, 0.235, 0.063, 0.253, tube);
    const elbow = joint(arm, "forearm" + s, 0, -0.294),
      hand = joint(elbow, "hand" + s, 0, -0.281);
    part(elbow, skin, 0, -0.112, 0.032, 0.172, 0.42, 0.19, ball);
    part(hand, skin, 0, -0.015, 0.026, 0.164, 0.205, 0.19, ball);
    part(hand, j, 0, 0.07, 0.016, 0.174, 0.057, 0.184, tube);
    part(hand, skin, -s * 0.074, -0.012, 0.086, 0.09, 0.125, 0.09, ball);
    for (let finger = 0; finger < 3; finger++)
      part(
        hand,
        skin,
        0,
        -0.087,
        finger * 0.052 - 0.02,
        0.14,
        0.082,
        0.064,
        ball,
      );
    arm.rotation.z = s * 0.131;
    limbs.push({ leg, knee, ankle, arm, elbow, hand, s });
  }
  const mesh = bindBody(g);

  const blaster = wooden(torso),
    glow = group(blaster);
  const rig = { hips, torso, head, limbs, blaster, eyes, mouth, glow };
  return { g, mesh, rig, pose: (...args) => animate(rig, ...args) };
}
