import { characterScale } from "./compound.js";
import { hasCustomRig } from "./catalog.js";
import { finishToy, tripleStick, shakabulaa } from "./toys.js";
import {
  getPortrait,
  getRig,
  names,
  complexions,
  shirts,
  shorts,
} from "./characters.js";
import { outfits } from "./career.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { joint, bindBody, animate } from "./rig.js";
import * as T from "three";
import { riggedAvatar } from "./rigged-avatar.js";
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(0.5, 16, 12),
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
  const mobileRound =
    canvas.closest(".match, .street-film") &&
    window.matchMedia("(pointer: coarse)").matches;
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
    const resolution = mobileRound ? 1024 : 2048;
    sun.shadow.mapSize.set(resolution, resolution);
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
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, mobileRound ? 1.25 : 1.6),
    );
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
      const textures = new Set();
      scene.traverse((o) => {
        if (o.isSkinnedMesh) o.skeleton.dispose();
        for (const map of [
          o.material?.map,
          o.material?.normalMap,
          o.material?.roughnessMap,
          o.material?.metalnessMap,
        ])
          if (map) textures.add(map);
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
        o.material?.dispose();
      });
      for (const texture of textures) texture.dispose();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}

export function wooden(parent, { gun = 0, finish = 0 } = {}) {
  if (gun === 2) return shakabulaa(parent, finish);
  const toy = gun === 1 ? tripleStick(parent) : twinStick(parent);
  finishToy(toy, finish);
  return toy;
}
function twinStick(parent) {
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
  part(
    toy,
    "#995528",
    0,
    -0.035,
    -0.277,
    0.127,
    0.17,
    0.28,
    new RoundedBoxGeometry(1, 1, 1, 3, 0.12),
  );
  return toy;
}
// All garment and face pieces are authored in joint-local metres.
const bead = new T.SphereGeometry(0.5, 8, 6);
function form(bone, color, profile, depth = 1) {
  const geometry = new T.LatheGeometry(
    profile.map(([y, r]) => new T.Vector2(r, y)),
    32,
  );
  return part(bone, color, 0, 0, 0, 1, 1, depth, geometry);
}
function print(bone, y, r, z, trim, scale = 1) {
  const start = bone.children.length;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 9,
        x = r * Math.sin(a),
        v = y + r * Math.cos(a);
      const spot = side * (z - 0.95 * x * x);
      part(bone, "#3a1911", x, v, spot, 0.051, 0.086, 0.03, bead).rotation.z =
        -a;
      part(
        bone,
        trim,
        x,
        v,
        spot + side * 0.011,
        0.025,
        0.054,
        0.017,
        bead,
      ).rotation.z = -a;
    }
    part(bone, trim, 0, y, z * side, r * 1.51, r * 1.51, 0.028, ball);
    part(
      bone,
      "#8c3420",
      0,
      y,
      (z + 0.007) * side,
      r * 1.23,
      r * 1.23,
      0.026,
      ball,
    );
  }
  // Keep the smaller motifs on the curved surface of the shorts.
  if (scale !== 1)
    for (const piece of bone.children.slice(start)) {
      piece.scale.multiplyScalar(scale);
      const layer =
        Math.abs(piece.position.z) - z + 0.95 * piece.position.x ** 2;
      piece.position.x *= scale;
      piece.position.y = y + (piece.position.y - y) * scale;
      piece.position.z =
        Math.sign(piece.position.z) *
        (z - 3.5 * piece.position.x ** 2 + layer * scale);
    }
}
export function avatar(
  parent,
  {
    skin: index = 0,
    body = 0,
    legs = 0,
    outfit = 0,
    gun = 0,
    finish = 0,
    portrait: provided,
  },
) {
  if (hasCustomRig(index) && !provided)
    return riggedAvatar(
      parent,
      getRig(index),
      { gun, finish },
      wooden,
      names[index],
    );
  const female = index % 2 === 1,
    kit = outfits[outfit] || outfits[0];
  const portrait = provided ?? getPortrait(index);
  const skin = complexions[index];
  const j = kit.base || [shirts[index], "#c23524", "#edd894", "#207862"][body];
  const pant =
    kit.legs || [shorts[index], "#9d281e", "#dac6a8", "#233965"][legs];
  const trim = kit.trim || "#ffcf78";
  const g = group(parent),
    hips = joint(g, "hips", 0, 0.93),
    torso = joint(hips, "spine", 0, 0.01),
    neck = joint(torso, "neck", 0, 0.62),
    head = joint(neck, "head", 0, 0.22);
  g.name = names[index];
  part(torso, skin, 0, 0.6, 0, 0.196, 0.268, 0.19, tube);

  form(
    torso,
    j,
    [
      [-0.026, 0],
      [-0.023, 0.286],
      [0.06, 0.28],
      [0.19, 0.249],
      [0.32, 0.261],
      [0.439, 0.29],
      [0.515, 0.27],
      [0.554, 0.204],
      [0.574, 0.11],
      [0.571, 0],
    ],
    0.72,
  );
  form(
    torso,
    trim,
    [
      [0.54, 0.224],
      [0.55, 0.218],
    ],
    0.75,
  );
  if (index === 2) {
    // Denim bib, stitched pocket and straps on Kewe's orange T-shirt.
    form(
      torso,
      pant,
      [
        [-0.042, 0.288],
        [0.058, 0.287],
        [0.18, 0.26],
      ],
      0.74,
    );
    for (const side of [-1, 1]) {
      part(
        torso,
        pant,
        0,
        0.252,
        side * 0.19,
        0.365,
        0.245,
        0.04,
        new RoundedBoxGeometry(1, 1, 1, 3, 0.1),
      );
      for (const sign of [-1, 1]) {
        part(
          torso,
          pant,
          0.151 * sign,
          0.443,
          0.177 * side,
          0.055,
          0.239,
          0.046,
        ).rotation.x = -side * 0.17;
        part(
          torso,
          "#f4bc62",
          0.15 * sign,
          0.349,
          0.207 * side,
          0.036,
          0.036,
          0.016,
          bead,
        );
      }
    }
    part(
      torso,
      "#779ec2",
      0,
      0.24,
      0.207,
      0.175,
      0.116,
      0.02,
      new RoundedBoxGeometry(1, 1, 1, 3, 0.15),
    );
  } else if (index === 3) {
    part(torso, j, 0, 0.488, -0.14, 0.576, 0.29, 0.354, ball);
    for (const sign of [-1, 1]) {
      part(torso, trim, 0.065 * sign, 0.451, 0.211, 0.013, 0.197, 0.014, tube);
      part(torso, trim, 0.065 * sign, 0.354, 0.211, 0.023, 0.035, 0.025, bead);
    }
    part(
      torso,
      j,
      0,
      0.128,
      0.176,
      0.32,
      0.15,
      0.053,
      new RoundedBoxGeometry(1, 1, 1, 4, 0.2),
    );
    form(
      torso,
      j,
      [
        [-0.052, 0.284],
        [0.012, 0.292],
      ],
      0.75,
    );
  } else if (female) print(torso, 0.225, 0.135, 0.189, trim);
  else {
    // Football jersey with a double stripe and a stitched number on both sides.
    for (const side of [-1, 1]) {
      for (const x of [-0.049, 0.049]) {
        part(torso, "#213847", x, 0.28, side * 0.189, 0.044, 0.22, 0.014);
        part(
          torso,
          "#213847",
          x - 0.017 * side,
          0.372,
          side * 0.192,
          0.071,
          0.036,
          0.017,
        ).rotation.z = 0.48 * side;
      }
    }
    for (const y of [0.028, 0.068])
      form(
        torso,
        "#244051",
        [
          [y, 0.29],
          [y + 0.018, 0.288],
        ],
        0.73,
      );
  }
  part(hips, pant, 0, 0, 0, 0.536, 0.271, 0.382, ball);
  const limbs = [];
  for (const s of [-1, 1]) {
    const leg = joint(hips, "thigh" + s, s * 0.14),
      knee = joint(leg, "shin" + s, 0, -0.44),
      ankle = joint(knee, "foot" + s, 0, -0.36);
    // Each hem, pattern and trouser leg shares its thigh transform. Only
    // model the exposed knee below the fabric, so no hidden thigh can clip.
    const hem = female ? -0.349 : -0.397;
    form(
      leg,
      skin,
      [
        [-0.51, 0],
        [-0.47, 0.067],
        [-0.42, 0.082],
        [hem + 0.022, 0.091],
      ],
      1.04,
    );
    form(
      leg,
      pant,
      [
        [hem, 0],
        [hem, 0.137],
        [hem + 0.014, 0.143],
        [-0.13, 0.144],
        [-0.03, 0.139],
        [0.026, 0.13],
        [0.04, 0],
      ],
      1.12,
    );
    if (female) {
      form(
        leg,
        trim,
        [
          [hem + 0.016, 0.144],
          [hem + 0.032, 0.144],
        ],
        1.12,
      );
      if (index === 1) print(leg, -0.212, 0.135, 0.163, trim, 0.53);
    }
    form(knee, skin, [
      [-0.376, 0.057],
      [-0.303, 0.057],
      [-0.158, 0.087],
      [-0.1, 0.091],
      [0.01, 0.076],
      [0.068, 0],
    ]);
    // Low canvas shoes, tied laces and contrast soles.
    const shade = ["#203c51", "#782c32", "#358aba", "#ffbb30"][index];
    const shoe = new RoundedBoxGeometry(1, 1, 1, 4, 0.3);
    part(ankle, "#ffecd1", 0, -0.102, 0.051, 0.205, 0.065, 0.353, shoe);
    part(ankle, shade, 0, -0.046, 0.047, 0.199, 0.133, 0.336, shoe);
    part(ankle, "#ffeed6", 0, -0.052, 0.155, 0.198, 0.094, 0.15, shoe);
    for (let i = 0; i < 3; i++)
      part(
        ankle,
        "#ffecd1",
        0,
        0.02,
        0.026 + i * 0.033,
        0.124,
        0.015,
        0.014,
        shoe,
      );
    form(knee, "#fae4c3", [
      [-0.365, 0.069],
      [-0.253, 0.068],
      [-0.245, 0.07],
    ]);
    form(knee, shade, [
      [-0.272, 0.071],
      [-0.26, 0.071],
    ]);
    const arm = joint(torso, "arm" + s, s * 0.279, 0.464),
      elbow = joint(arm, "forearm" + s, 0, -0.294),
      hand = joint(elbow, "hand" + s, 0, -0.281);
    part(arm, skin, 0, -0.115, 0, 0.156, 0.385, 0.165, ball);
    part(arm, j, 0, 0, 0, 0.197, 0.166, 0.195, ball);
    part(elbow, skin, 0, 0, 0, 0.146, 0.151, 0.148, ball);
    part(knee, skin, 0, 0, 0, 0.158, 0.158, 0.161, ball);

    form(arm, j, [
      [-0.171, 0],
      [-0.17, 0.108],
      [-0.012, 0.098],
      [0.046, 0.072],
      [0.078, 0],
    ]);
    form(arm, trim, [
      [-0.17, 0.109],
      [-0.152, 0.108],
    ]);
    form(elbow, skin, [
      [-0.304, 0.04],
      [-0.23, 0.056],
      [-0.122, 0.078],
      [-0.054, 0.079],
      [0.014, 0.068],
      [0.072, 0],
    ]);
    part(hand, skin, 0, -0.022, 0.009, 0.137, 0.175, 0.134, ball);
    part(hand, skin, -s * 0.061, -0.006, 0.043, 0.065, 0.094, 0.069, ball);
    for (let k = 0; k < 4; k++)
      part(hand, skin, 0, -0.081, k * 0.031 - 0.036, 0.115, 0.067, 0.043, ball);
    if (female)
      for (let i = 0; i < 11; i++)
        part(
          elbow,
          [trim, "#298fac", "#df4d2c"][i % 3],
          0.061 * Math.cos(i * 0.571),
          -0.219,
          0.061 * Math.sin(i * 0.571),
          0.033,
          0.035,
          0.033,
          bead,
        );
    limbs.push({ leg, knee, ankle, arm, elbow, hand, s });
  }
  const mesh = bindBody(g),
    blaster = wooden(torso, { gun, finish }),
    glow = group(blaster);
  g.scale.setScalar(characterScale(index));
  mesh.name = "Character";
  blaster.name = "WoodenToy";
  blaster.scale.setScalar(female ? 0.69 : 1);
  portrait.position.y = index === 2 ? 0.025 : index === 3 ? 0.021 : 0.061;
  portrait.scale.setScalar(0.954);
  portrait.castShadow = portrait.receiveShadow = true;
  // A separate material keeps each player's dissolve independent, even for twins.
  portrait.material = portrait.material.clone();
  portrait.material.onBeforeCompile = mesh.material.onBeforeCompile;
  head.add(portrait);
  const rig = {
    hips,
    torso,
    head,
    limbs,
    blaster,
    glow,
    portrait,
  };
  return { g, mesh, rig, pose: (...args) => animate(rig, ...args) };
}
