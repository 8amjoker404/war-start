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
  sun.intensity = 2.56;
  const props = group(scene),
    sets = {};
  const stone = new T.DodecahedronGeometry(0.5),
    leaf = new T.SphereGeometry(0.5, 7, 5),
    pole = new T.CylinderGeometry(0.5, 0.5, 1, 8);
  for (const b of [
    ...blocks,
    { x: 0, z: 0, w: 90, d: 80, h: 0.1, y: -0.13, kind: "earth" },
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
  for (let i = 0; i < 72; i++) {
    const a = i * 2.4,
      x = Math.cos(a) * (20 + random() * 6),
      z = Math.sin(a) * (15 + random() * 6),
      h = 3 + random() * 6;
    part(props, "#795231", x, h * 0.5, z, 0.38, h, 0.38, pole);
    for (let j = 0; j < 10; j++) {
      const angle = j * 2.4,
        l = part(
          props,
          ["#58772e", "#819a33", "#405f25"][j % 3],
          x + 1.32 * Math.sin(angle),
          h + random() * 1.3,
          z + 1.32 * Math.cos(angle),
          0.96,
          0.23,
          4.2,
          leaf,
        );
      l.rotation.order = "YXZ";
      l.rotation.y = angle;
      l.rotation.x = random() - 0.45;
    }
  }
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
  for (const mesh of props.children)
    mesh.castShadow = mesh.receiveShadow = true;
}
