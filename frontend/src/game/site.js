import { surroundings } from "./surroundings.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { blocks } from "./compound.js";
import { part, batch, group } from "./models.js";

function surface(kind, random) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext("2d");
  const brick = kind === "brick" || kind === "stack";
  ctx.fillStyle = brick
    ? "#776957"
    : { cement: "#ada08d", earth: "#b67444", floor: "#b9a38a" }[kind];
  ctx.fillRect(0, 0, 768, 768);
  if (brick)
    for (let j = 0; j < 12; j++)
      for (let i = -1; i < 6; i++) {
        const x = i * 128 + (j % 2) * 64,
          y = j * 64,
          l = 52 + random() * 16;
        ctx.fillStyle = "hsl(36 15% " + l + "%)";
        ctx.fillRect(x + 2, y + 2, 124, 60);
        ctx.fillStyle = "#fff4";
        ctx.fillRect(x + 2, y + 2, 124, 2);
        ctx.fillStyle = "#27170c55";
        ctx.fillRect(x + 2, y + 59, 124, 3);
      }
  for (let i = 0; i < 9000; i++) {
    const r = random() ** 5 * 32 + 1;
    ctx.fillStyle = random() < 0.52 ? "#3822160b" : "#ffedc60c";
    ctx.beginPath();
    ctx.ellipse(random() * 768, random() * 768, r, r * 0.66, 0, 0, 7);
    ctx.fill();
  }
  // Irregular pores, rain streaks and patches of old cement.
  for (let i = 0; i < 1600; i++) {
    const x = random() * 768,
      y = random() * 768;
    ctx.fillStyle = i % 4 ? "#23160928" : "#fff9dc47";
    ctx.fillRect(x, y, random() * 2.4, random() * 2.7);
    if (i % 23 === 0 && brick) {
      const drip = ctx.createLinearGradient(x, y, x, y + 92);
      drip.addColorStop(0, "#452e1530");
      drip.addColorStop(1, "#452e1500");
      ctx.fillStyle = drip;
      ctx.fillRect(x, y, 1 + random() * 7, 92);
    }
  }
  const data = ctx.getImageData(0, 0, 768, 768);
  for (let i = 0; i < data.data.length; i += 4) {
    const v = (random() - 0.5) * 46;
    for (let k = 0; k < 3; k++) data.data[i + k] += v;
  }
  ctx.putImageData(data, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    bumpMap: map,
    bumpScale: 0.025,
    roughness: 1,
  });
}
export function build({ scene, sun }) {
  let seed = 32;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  scene.background = new T.Color(0x96d9f9);
  scene.fog = new T.FogExp2(0xffdbac, 0.024);
  sun.position.set(-14, 19, 10);
  sun.color.set(0xffe3af);
  sun.intensity = 3.24;
  const fill = scene.children.find((node) => node.isHemisphereLight);
  fill.color.set(0xfff6e5);
  fill.groundColor.set(0xebac83);
  fill.intensity = 1.53;
  const props = group(scene),
    sets = {};
  const stone = new T.DodecahedronGeometry(0.5);
  for (const b of [
    ...blocks,
    { x: 0, z: 0, w: 112, d: 116, h: 0.1, y: -0.13, kind: "earth" },
    ...[-8, 8].map((x) => ({
      x,
      z: 0,
      w: 12.6,
      d: 16.6,
      h: 0.14,
      y: -0.14,
      kind: "floor",
    })),
  ]) {
    const { x, z, w, d, h, y, kind } = b;
    if (kind === "sand") {
      for (let i = 0; i < 9; i++)
        part(
          props,
          i % 2 ? "#dcad66" : "#ce9958",
          x + (random() - 0.5) * 0.96,
          -0.06,
          z + (random() - 0.5) * 0.96,
          1.28,
          1.6 - i * 0.12,
          1.3,
          stone,
        );
      continue;
    }
    const geo = new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
    const { position: p, normal: n, uv } = geo.attributes;
    for (let i = 0; i < p.count; i++)
      uv.setXY(
        i,
        (n.getX(i) ? p.getZ(i) : p.getX(i)) / 3.36,
        (n.getY(i) ? p.getZ(i) : p.getY(i)) / 3.36,
      );
    const tint = [];
    const wall = kind === "brick" || kind === "cement" || kind === "pillar";
    for (let i = 0; i < p.count; i++) {
      const value = wall ? Math.min(1, 0.52 + 0.21 * p.getY(i)) : 1;
      tint.push(value, value, value);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
    const key = kind === "pillar" ? "cement" : kind;
    (sets[key] ??= []).push(geo);
    if (kind === "pillar")
      for (const a of [-0.1, 0.1])
        for (const c of [-0.1, 0.1]) {
          part(
            props,
            "#72371d",
            x + a,
            3.94,
            z + c,
            0.025,
            1.1 + random() * 0.4,
            0.025,
          );
          for (let i = 0; i < 3; i++)
            part(props, "#57382a", x + a, 3.6 + i * 0.3, z, 0.02, 0.018, 0.23);
        }
    if (kind === "stack")
      for (let i = -2; i <= 2; i++)
        for (const s of [-1, 1])
          part(
            props,
            "#514737",
            x + i * w * 0.19,
            h + 0.003,
            z + s * d * 0.22,
            w * 0.123,
            0.009,
            d * 0.27,
          );
  }
  for (const [kind, pieces] of Object.entries(sets)) {
    const mesh = new T.Mesh(mergeGeometries(pieces), surface(kind, random));
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  for (const cx of [-8, 8])
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++)
        part(
          props,
          i % 2 ? "#97643a" : "#b28156",
          cx + s * (0.45 + i * 0.2),
          0.93,
          7.48 * s,
          0.17,
          1.9 + random() * 0.54,
          0.065,
        ).rotation.x = s * 0.29;
      for (let i = 0; i < 2; i++)
        part(
          props,
          "#784225",
          cx + 5.73 * s,
          1.35,
          2.7 + i * 0.67,
          0.075,
          2.8,
          0.085,
        ).rotation.z = -s * 0.16;
      for (let i = 0; i < 8; i++)
        part(
          props,
          "#a87646",
          cx + 5.73 * s,
          0.22 + i * 0.32,
          3.035,
          0.095,
          0.069,
          0.86,
        ).rotation.z = -s * 0.16;
      for (let i = 0; i < 10; i++)
        part(
          props,
          "#bc6944",
          cx - 5 + i * 0.5,
          3.33,
          s * 8,
          0.48,
          0.235,
          0.24,
        );
    }
  for (let i = 0; i < 490; i++) {
    const x = random() * 36 - 18,
      z = random() * 24 - 12,
      r = random() ** 3 * 0.24 + 0.035;
    part(
      props,
      ["#dbc6a4", "#ac7754", "#928473", "#e6d8c4"][i % 4],
      x,
      0.004,
      z,
      r,
      0.014 + random() * 0.035,
      r * 0.73,
      i % 3 ? stone : undefined,
    ).rotation.y = random() * 6;
  }
  const leaves = surroundings(scene, props, random);
  for (let i = 0; i < 1400; i++) {
    const x = random() * 36 - 18,
      z = random() * 24 - 12;
    if (Math.abs(z) < 8.6 && Math.abs(x) < 14.4) continue;
    part(
      props,
      i % 2 ? "#8b8a36" : "#5b7026",
      x,
      0.05,
      z,
      0.055,
      random() * 0.45,
      0.045,
      stone,
    ).rotation.z = random() - 0.5;
  }
  batch(props);
  for (const mesh of props.children) {
    mesh.castShadow = mesh.receiveShadow = true;
    if (leaves.includes(mesh.geometry)) mesh.material.side = T.DoubleSide;
  }
}
