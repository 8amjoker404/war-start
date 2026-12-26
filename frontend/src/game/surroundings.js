import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { part } from "./models.js";

// Lots beyond the boundary walls, in metres. Rotations are quarter turns.
// The central gaps between the zinc roofs frame the two nearest shells.
const lots = [
  [4, 0, -24, 0],
  [7, 0, 24, 2],
  [2, -34, -1, 0],
  [5, 34, 0, 1],
  [3, 33, -18, 1],
  [9, -32, 21, 0],
  [6, 34, 16, -1],
  [10, -35, -29, 0],
  [1, 34, 28, 2],
  [8, 7, -44, 2],
];

async function neighbourhood(scene) {
  const { scene: street } = await new GLTFLoader().loadAsync(
    "/unfinished-buildings.glb",
  );
  for (const [id, x, z, turns] of lots) {
    const shell = street.getObjectByName("Structures_" + id);
    shell.position.set(x, -0.08, z);
    shell.rotation.y = (turns * Math.PI) / 2;
    shell.castShadow = shell.receiveShadow = true;
  }
  scene.add(street);
}

// Folded, arching leaves with splits along the veins. Keep a small set of
// reusable shapes so all the plants around the perimeter can be instanced.
function frond(seed, palm) {
  const vertices = [],
    indices = [];
  const n = palm ? 38 : 22;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const width = Math.pow(Math.sin(Math.PI * t), 0.62) * (palm ? 0.29 : 0.39);
    const y = Math.sin(Math.PI * t) * 0.74 + t * (palm ? -0.64 : 0.55);
    const split = palm ? i % 2 === 1 : i % 7 === seed;
    const d = split ? 0.16 : 1;
    for (const side of [-1, 0, 1]) {
      const edge = Math.abs(side);
      vertices.push(
        side * width * d,
        y - edge * width * d * 0.7,
        3.2 * t - edge * d * 0.16,
      );
    }
    if (i > 0)
      for (let k = 0; k < 2; k++) {
        const a = (i - 1) * 3 + k;
        indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
      }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
export function surroundings(scene, props, random) {
  neighbourhood(scene).catch((error) =>
    console.warn("Could not load neighbouring buildings", error),
  );
  const sky = new T.Mesh(
    new T.SphereGeometry(135, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;
 void main(){
 vec3 direction=normalize(v);
 float sun=max(dot(direction,normalize(vec3(-14.,19.,10.))),0.);
 vec3 base=mix(vec3(1.,.84,.63),vec3(.13,.52,.88),smoothstep(-.06,.72,direction.y));
 gl_FragColor=vec4(base+vec3(1.,.72,.35)*(pow(sun,14.)*.62+pow(sun,360.)*2.),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);
  const palm = frond(1, true),
    banana = frond(3, false);
  const trunk = new T.CylinderGeometry(0.34, 0.55, 1, 9);
  const rock = new T.DodecahedronGeometry(0.5);
  for (let i = 0; i < 68; i++) {
    const a = i * 2.4,
      edge = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))),
      x = (Math.cos(a) / edge) * (20 + random() * 2),
      z = (Math.sin(a) / edge) * (14 + random() * 2);
    if (Math.abs(x) < 5 && i % 4 !== 0) continue;
    const high = i % 3 === 0,
      h = high ? 5 + random() * 6 : 2 + random() * 3;
    const tilt = (random() - 0.5) * 0.23;
    part(
      props,
      high ? "#7a5433" : "#647331",
      x,
      h / 2,
      z,
      0.44,
      h,
      0.44,
      trunk,
    ).rotation.z = tilt;
    for (let j = 0; j < 12; j++) {
      const angle = j * 2.4 + i;
      const l = part(
        props,
        ["#56792c", "#96ab36", "#355f2b", "#658c2b"][j % 4],
        x - (Math.sin(tilt) * h) / 2,
        h,
        z,
        1,
        1,
        0.68 + random() * 0.51,
        high ? palm : banana,
      );
      l.rotation.set(
        (j / 12 - 0.6) * (high ? 0.99 : 1.85),
        angle,
        0.35 * Math.cos(angle),
        "YXZ",
      );
    }
    for (let k = 0; k < 5; k++)
      part(
        props,
        "#476835",
        x + random() * 3,
        1,
        z + random() * 2,
        2,
        2 + random() * 3,
        2,
        rock,
      );
  }
  // Corrugated roofs, a raised water tank and power lines beyond the compound.
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const x = i * 11.5,
        z = side * (20 + random() * 6),
        h = 3.8 + random() * 2;
      part(
        props,
        ["#b6855d", "#bda280", "#d6b186"][i + 2 > 2 ? 0 : i + 2],
        x,
        h / 2,
        z,
        8,
        h,
        7,
      );
      for (const s of [-1, 1]) {
        const paint = i % 2 ? "#973f28" : "#5b7974";
        part(
          props,
          paint,
          x,
          h + 0.56,
          z + s * 1.96,
          8.8,
          0.14,
          4.33,
        ).rotation.x = s * 0.32;
        for (let k = -16; k <= 16; k++)
          part(
            props,
            "#703c32",
            x + k * 0.27,
            h + 0.64,
            z + s * 1.96,
            0.029,
            0.036,
            4.34,
          ).rotation.x = s * 0.32;
      }
    }
    const x = side * 15,
      z = side * 16;
    for (const dx of [-0.75, 0.75])
      for (const dz of [-0.75, 0.75])
        part(props, "#4d3730", x + dx, 3, z + dz, 0.09, 6, 0.09);
    part(props, "#463a31", x, 6, z, 1.95, 0.14, 1.95);
    const tank = new T.CylinderGeometry(0.5, 0.5, 1, 24);
    part(props, "#242731", x, 7, z, 1.6, 1.92, 1.6, tank);
    part(props, "#1d2128", x, 8, z, 0.7, 0.14, 0.7, tank);
    for (let i = 0; i < 6; i++)
      part(props, "#30353b", x, 6.2 + 0.32 * i, z, 1.68, 0.092, 1.68, tank);
    for (const xx of [-17, 0, 17]) {
      part(props, "#766456", xx, 4, z, 0.21, 8, 0.21, trunk);
      part(props, "#554337", xx, 7.75, z, 0.13, 0.11, 1.8);
    }
    for (const offset of [-0.71, 0, 0.71])
      for (const base of [-17, 0]) {
        const cable = new T.TubeGeometry(
          new T.CatmullRomCurve3([
            new T.Vector3(base, 7.8, z + offset),
            new T.Vector3(base + 8.5, 6.9, z + offset),
            new T.Vector3(base + 17, 7.8, z + offset),
          ]),
          14,
          0.015,
          4,
        );
        part(props, "#251e1a", 0, 0, 0, 1, 1, 1, cable);
      }
  }
  return [banana, palm];
}
