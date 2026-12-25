import { outfits } from "./career.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { joint, bindBody, animate } from "./rig.js";
import * as T from "three";
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(0.5, 16, 12),
  smooth = new T.SphereGeometry(0.5, 36, 28),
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
function strand(bone, color, radius, points, steps = 9) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return part(
    bone,
    color,
    0,
    0,
    0,
    1,
    1,
    1,
    new T.TubeGeometry(path, steps, radius, 6),
  );
}
function face(head, skin, hair, female) {
  const dark = "#29120e",
    black = "#160e0d",
    white = "#fff6e9",
    eyes = [];
  form(
    head,
    skin,
    [
      [-0.294, 0],
      [-0.284, 0.079],
      [-0.257, 0.147],
      [-0.203, 0.222],
      [-0.146, 0.266],
      [-0.087, 0.294],
      [-0.025, 0.301],
      [0.055, 0.303],
      [0.146, 0.298],
      [0.21, 0.276],
      [0.265, 0.226],
      [0.32, 0.13],
      [0.337, 0],
    ],
    0.93,
  );
  part(head, skin, 0, -0.06, 0.275, 0.095, 0.074, 0.08, smooth);
  for (const s of [-1, 1]) {
    part(head, skin, s * 0.033, -0.067, 0.279, 0.049, 0.04, 0.037, ball);
    part(head, "#582415", s * 0.024, -0.078, 0.298, 0.018, 0.008, 0.012, bead);
    part(head, skin, s * 0.302, -0.034, 0, 0.113, 0.15, 0.079, ball);
    part(head, "#76311f", s * 0.314, -0.033, 0.031, 0.056, 0.089, 0.024, ball);
    if (female)
      part(
        head,
        "#ffce57",
        s * 0.312,
        -0.103,
        0.026,
        0.043,
        0.048,
        0.045,
        ball,
      );
    const eye = joint(head, "eye" + s, s * 0.12, 0.022, 0.254);
    eye.rotation.y = s * 0.34;
    const pupil = joint(eye, "pupil" + s, 0, 0.001, 0.027);
    const brow = joint(head, "brow" + s, s * 0.123, 0.126, 0.256);
    brow.rotation.y = s * 0.35;
    eyes.push({ eye, pupil, brow, s });
    part(eye, dark, 0, 0.009, -0.002, 0.162, 0.153, 0.059, smooth);
    part(eye, white, 0, 0, 0, 0.154, 0.134, 0.063, smooth);
    part(pupil, "#421d10", 0, 0, 0, 0.112, 0.13, 0.028, ball);
    part(pupil, "#160a07", 0, 0.003, 0.009, 0.081, 0.107, 0.023, ball);
    part(pupil, "#ffffff", -0.019, 0.031, 0.021, 0.025, 0.023, 0.009, bead);
    part(pupil, "#ffd9a9", 0.021, -0.025, 0.02, 0.009, 0.01, 0.007, bead);
    strand(brow, black, 0.013, [
      [-0.065, 0, -0.009],
      [0, 0.011, 0],
      [0.065, 0, -0.009],
    ]);
  }
  const mouth = joint(head, "mouth", 0, -0.142, 0.256);
  // A curved teeth line follows the cheeks.
  part(mouth, "#491710", 0, -0.004, -0.006, 0.19, 0.077, 0.034, ball);
  const smile = [
    [-0.112, 0.029, -0.011],
    [-0.073, 0.008, 0.009],
    [0, 0.004, 0.013],
    [0.073, 0.008, 0.009],
    [0.112, 0.029, -0.011],
  ];
  strand(mouth, "#642016", 0.009, smile);
  strand(
    mouth,
    "#fff5de",
    0.011,
    smile.map(([x, y, z]) => [x * 0.81, y - 0.011, z + 0.001]),
  );
  strand(mouth, "#aa4b36", 0.009, [
    [-0.067, -0.017, 0.002],
    [0, -0.039, 0],
    [0.067, -0.017, 0.002],
  ]);
  part(head, black, 0, 0.172, -0.053, 0.638, 0.401, 0.572, smooth);
  part(head, black, 0, 0.054, -0.135, 0.602, 0.457, 0.385, smooth);
  if (!hair && !female) {
    const hat = joint(head, "beret", 0, 0.196, 0);
    hat.rotation.z = 0.119;
    form(
      hat,
      "#281c19",
      [
        [-0.026, 0.312],
        [-0.018, 0.329],
        [0.011, 0.332],
        [0.028, 0.322],
      ],
      0.916,
    );
    const crown = part(
      hat,
      "#603a2b",
      -0.032,
      0.079,
      -0.009,
      0.762,
      0.299,
      0.66,
      smooth,
    );
    crown.rotation.z = 0.182;
    strand(hat, "#89624d", 0.004, [
      [-0.32, 0.015, 0.094],
      [-0.19, 0.031, 0.25],
      [0, 0.034, 0.31],
      [0.18, 0.046, 0.264],
      [0.297, 0.055, 0.148],
    ]);
    for (const x of [0.13, 0.187])
      part(hat, "#22140f", x, 0.111, 0.3 - x * 0.24, 0.019, 0.019, 0.01, bead);
  } else if ((female && !hair) || hair === 2) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = 0.035 + i * 0.046;
        strand(head, black, 0.019, [
          [s * x, 0.179, 0.239 - i * 0.019],
          [s * x, 0.285, 0.155 - i * 0.025],
          [s * 0.192, 0.331, -0.007],
          [s * 0.253, 0.289, -0.083],
        ]);
      }
      for (let i = 0; i < 8; i++) {
        const a = i * 0.83;
        const end = [
          s * (0.37 + 0.05 * Math.cos(a)),
          0.273 + 0.106 * Math.sin(a),
          -0.088 + 0.16 * Math.cos(a),
        ];
        strand(head, i % 2 ? "#281713" : black, 0.023, [
          [s * 0.213, 0.31, -0.054],
          [s * 0.31, 0.36 + 0.066 * Math.sin(a), -0.056 + 0.11 * Math.cos(a)],
          end,
        ]);
        part(
          head,
          ["#e7472e", "#efaa33", "#ffdd8b"][i % 3],
          s * 0.272,
          0.334 + 0.04 * Math.sin(a),
          -0.055 + 0.054 * Math.cos(a),
          0.059,
          0.061,
          0.063,
          bead,
        );
      }
    }
  } else {
    for (let i = 0; i < 104; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 104);
      part(
        head,
        i % 3 ? "#211312" : "#291a13",
        0.276 * r * Math.sin(a),
        0.37 - 0.18 * r * r,
        0.26 * r * Math.cos(a) - 0.037,
        0.105,
        0.099,
        0.106,
        bead,
      );
    }
  }
  return { eyes, mouth };
}
function raffia(bone, color, count, top, bottom, width, flare) {
  const shades = [
    "#804922",
    "#bb8345",
    "#cb9a58",
    "#986333",
    "#664020",
    "#ddb374",
  ];
  form(
    bone,
    color,
    [
      [bottom + 0.045, 0.005],
      [bottom + 0.05, width + flare - 0.022],
      [top, width],
      [top + 0.01, 0],
    ],
    0.74,
  );
  for (let i = 0; i < count; i++) {
    const a = i * 2.4;
    const grass = new T.CylinderGeometry(0.011, 0.001, 0.99, 4);
    const h = top - bottom + 0.085 * Math.sin(42 * i);
    const item = part(
      bone,
      shades[i % shades.length],
      (width + flare / 2) * Math.sin(a),
      top - h / 2,
      (width + flare / 2) * 0.74 * Math.cos(a),
      1,
      h,
      1,
      grass,
    );
    item.rotation.z =
      -Math.PI + (Math.sin(a) * flare) / h + 0.087 * Math.sin(i);
    item.rotation.x = (-Math.cos(a) * flare) / h;
  }
}
function print(bone, y, r, z, trim) {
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
}
export function avatar(
  parent,
  { skin: index = 0, hair = 0, body = 0, legs = 0, outfit = 0 },
) {
  const female = index === 1,
    kit = outfits[outfit] || outfits[0];
  const skin = ["#9d5033", "#934529", "#803d24", "#a3522f"][index];
  const j =
    kit.base ||
    [
      female ? "#a72120" : ["#996235", "#aa2420", "#ce3424", "#636833"][index],
      "#c23524",
      "#edd894",
      "#207862",
    ][body];
  const pant =
    kit.legs ||
    [female ? "#a72120" : "#86502c", "#9d281e", "#dac6a8", "#233965"][legs];
  const trim = kit.trim || "#ffcf78";
  const grass = index === 0 && !outfit;
  const g = group(parent),
    hips = joint(g, "hips", 0, 0.93),
    torso = joint(hips, "spine", 0, 0.01),
    neck = joint(torso, "neck", 0, 0.62),
    head = joint(neck, "head", 0, 0.22);
  g.name = female ? "Ada" : "Tobi";
  const { eyes, mouth } = face(head, skin, hair, female);
  part(torso, skin, 0, 0.6, 0, 0.196, 0.268, 0.19, tube);
  const sash = grass && !body;
  form(
    torso,
    sash ? skin : j,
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
  if (sash) {
    for (let i = 0; i < 20; i++) {
      const offset = i * 0.008;
      strand(
        torso,
        ["#855329", "#d1a15d", "#ba8240"][i % 3],
        0.008,
        [
          [-0.208 - offset * 0.5, 0.529, 0.016],
          [-0.189 - offset * 0.49, 0.507, 0.126],
          [-0.12 - offset * 0.44, 0.451 - offset * 0.54, 0.17],
          [0.109 - offset * 0.47, 0.279 - offset * 0.69, 0.196],
          [0.228, 0.207 - offset * 0.81, 0.106],
        ],
        6,
      );
    }
  } else {
    form(
      torso,
      trim,
      [
        [0.54, 0.224],
        [0.55, 0.218],
      ],
      0.75,
    );
    if (female) print(torso, 0.225, 0.135, 0.189, trim);
  }
  part(hips, pant, 0, 0, 0, 0.536, 0.271, 0.382, ball);
  if (grass && !legs) raffia(hips, pant, 168, 0.048, -0.428, 0.279, 0.111);
  else if (female) {
    form(
      hips,
      pant,
      [
        [-0.406, 0],
        [-0.404, 0.342],
        [-0.34, 0.34],
        [0.012, 0.274],
      ],
      0.718,
    );
    print(hips, -0.243, 0.121, 0.229, trim);
    form(
      hips,
      trim,
      [
        [-0.405, 0.343],
        [-0.389, 0.343],
      ],
      0.72,
    );
  }
  const limbs = [];
  for (const s of [-1, 1]) {
    const leg = joint(hips, "thigh" + s, s * 0.14),
      knee = joint(leg, "shin" + s, 0, -0.44),
      ankle = joint(knee, "foot" + s, 0, -0.36);
    form(
      leg,
      skin,
      [
        [-0.51, 0],
        [-0.47, 0.067],
        [-0.42, 0.082],
        [-0.2, 0.105],
        [0, 0.116],
      ],
      1.04,
    );
    if (!female && !(grass && !legs))
      form(
        leg,
        pant,
        [
          [-0.397, 0],
          [-0.395, 0.143],
          [-0.13, 0.144],
          [0, 0.132],
        ],
        1.12,
      );
    form(knee, skin, [
      [-0.376, 0.057],
      [-0.303, 0.057],
      [-0.158, 0.087],
      [-0.1, 0.091],
      [0.01, 0.076],
      [0.068, 0],
    ]);
    part(ankle, skin, 0, -0.059, 0.041, 0.155, 0.134, 0.271, ball);
    for (let k = 0; k < 5; k++)
      part(
        ankle,
        skin,
        s * (k * 0.029 - 0.055),
        -0.087,
        0.169 - k * 0.008,
        0.041 - k * 0.002,
        0.055,
        0.087 - k * 0.006,
        bead,
      );
    const arm = joint(torso, "arm" + s, s * 0.279, 0.464),
      elbow = joint(arm, "forearm" + s, 0, -0.294),
      hand = joint(elbow, "hand" + s, 0, -0.281);
    part(arm, skin, 0, -0.107, 0, 0.156, 0.413, 0.165, ball);
    if (!sash) {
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
    }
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
    blaster = wooden(torso),
    glow = group(blaster);
  mesh.name = "Character";
  blaster.name = "WoodenToy";
  blaster.scale.setScalar(female ? 0.69 : 1);
  const rig = { hips, torso, head, limbs, blaster, eyes, mouth, glow };
  return { g, mesh, rig, pose: (...args) => animate(rig, ...args) };
}
