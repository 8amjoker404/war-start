// Transfer the supplied, unrigged cartoon heads into the game's neck coordinate
// system. Bake the base colour to the mesh so exports need no image files.
import { readFile } from "node:fs/promises";
import * as T from "three";
import jpeg from "jpeg-js";
import {complexions} from "../src/game/characters.js";

export async function portrait(skin) {
  const female = skin % 2 === 1;
  const extra = skin >= 2;
  const file = ["black-man", "black-girl", "kid", "girl"][skin];

  const bytes = await readFile("../ui/glbs/cartoon-" + file + "-character.glb");
  const size = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + size));
  const chunk = (i) => {
    const view = gltf.bufferViews[i];
    const start = 28 + size + (view.byteOffset || 0);
    return bytes.subarray(start, start + view.byteLength);
  };
  function accessor(i, Type = Float32Array) {
    const a = gltf.accessors[i],
      v = chunk(a.bufferView);
    return new Type(
      v.buffer,
      v.byteOffset + (a.byteOffset || 0),
      v.length / Type.BYTES_PER_ELEMENT,
    );
  }
  const prim = gltf.meshes[0].primitives[0];
  const vertices = accessor(prim.attributes.POSITION),
    uv = accessor(prim.attributes.TEXCOORD_0),
    normal = accessor(prim.attributes.NORMAL),
    index = accessor(prim.indices, Uint32Array);
  const texture = jpeg.decode(chunk(gltf.images[0].bufferView), {
    useTArray: true,
  });
  const pos = [],
    rgb = [],
    norm = [],
    indices = [],
    blink = [],
    smile = [];
  const points = Array.from({ length: vertices.length / 3 }, (_, i) => [
    ...vertices.subarray(i * 3, i * 3 + 3),
    ...normal.subarray(i * 3, i * 3 + 3),
    uv[i * 2],
    uv[i * 2 + 1],
  ]);
  const mids = new Map(),
    used = new Map();
  function half(i, j) {
    const key = Math.min(i, j) * 1000000 + Math.max(i, j);
    if (!mids.has(key)) {
      mids.set(key, points.length);
      points.push(points[i].map((v, k) => (v + points[j][k]) / 2));
    }
    return mids.get(key);
  }
  const smooth = T.MathUtils.smoothstep;
  function add(i) {
    if (used.has(i)) return used.get(i);
    const [x, y, z, nx, ny, nz, u, v] = points[i],
      ax = Math.abs(x);
    const pixel =
      4 *
      (Math.floor(u * texture.width) +
        Math.floor(v * texture.height) * texture.width);
    const [r, g, b] = texture.data.subarray(pixel, pixel + 3);
    const tint = new T.Color().setRGB(
      r / 255,
      g / 255,
      b / 255,
      T.SRGBColorSpace,
    );
    if (extra) {
      // Match the cast palette while keeping the cap, curls, braids and expression.
      const boy = skin === 2;
      const eye = boy ? 0.392 : 0.524,
        ex = boy ? 0.146 : 0.132;
      const mouth = boy ? 0.215 : 0.388;
      const front = smooth(z, 0.09, 0.22);
      const socket = Math.hypot((ax - ex) / 0.1, (y - eye) / 0.105);
      const lip = Math.hypot(x / (boy ? 0.12 : 0.091), (y - mouth) / 0.06);
      const inFace = front * (1 - smooth(ax, 0.25, 0.32));
      const keep =
        inFace *
        Math.max(
          (1 - smooth(socket, 0.68, 0.81)) * (1 - smooth(r - b, 10, 45)),
          (1 - smooth(lip, 0.64, 0.88)) * (1 - smooth(r - b, 12, 42)),
        );
      const skinColor = new T.Color(complexions[skin]);
      const strength =
        smooth(r, 126, 182) * smooth(g, 54, 100) * (1 - smooth(b - r, -4, 18));
      skinColor.multiplyScalar(0.69 + 0.4 * smooth(g, 80, 200));
      // Preserve the original complexion and cheek shading on Kewe.
      if (!boy) tint.lerp(skinColor, strength * (1 - keep));
      if (!boy && r > g * 1.7 && g < 140 && lip > 1.1)
        tint.multiplyScalar(0.39);
      // Restore the eye outline and reflected light after sampling the texture.
      if (front > 0.93 && socket < 0.91) {
        const dx = ax - ex,
          dy = y - eye;
        const oval = Math.hypot(dx / (boy ? 0.057 : 0.061), dy / 0.063);
        const radial = Math.hypot(dx + 0.007, dy + 0.001);
        const iris = new T.Color("#773716");
        iris.lerp(new T.Color("#170c08"), 1 - smooth(radial, 0.028, 0.036));
        iris.lerp(new T.Color("#fff9ec"), smooth(radial, 0.04, 0.045));
        iris.lerp(new T.Color("#341710"), smooth(oval, 0.9, 1));
        iris.lerp(skinColor, smooth(oval, 1.02, 1.15));
        iris.lerp(
          new T.Color("#fff"),
          1 -
            smooth(
              Math.hypot(dx + 0.008 + 0.015 * Math.sign(x), dy - 0.022),
              0.006,
              0.012,
            ),
        );
        tint.lerp(iris, 1 - smooth(socket, 0.73, 0.88));
      }
      if (!boy && z > 0.19 && lip < 1.1) {
        const line = (y - mouth - 0.8 * x * x) / 0.019;
        const edge = Math.hypot(x / 0.066, line);
        const shade = new T.Color(
          line > 0.13 ? "#fff8ec" : line < -0.52 ? "#e6655d" : "#441610",
        );
        shade.lerp(skinColor, smooth(edge, 0.87, 1.18));
        tint.lerp(shade, 1 - smooth(lip, 0.77, 1.1));
      }
      const scale = boy ? 0.87 : 1.04;
      const px = x * scale,
        py = (y - (boy ? 0.399 : 0.539)) * scale + 0.025,
        pz = z * scale;
      used.set(i, pos.length / 3);
      pos.push(px, py, pz);
      const length = Math.hypot(nx, ny, nz) || 1;
      norm.push(nx / length, ny / length, nz / length);
      rgb.push(tint.r, tint.g, tint.b);
      const lid = front * (1 - smooth(socket, 0.63, 1));
      blink.push(0, (eye - y) * scale * lid * 0.94, -0.009 * lid);
      smile.push(
        0,
        -0.022 *
          inFace *
          (1 - smooth(lip, 0.55, 1.1)) *
          (1 - smooth(y, mouth - 0.022, mouth + 0.012)),
        0,
      );
      return used.get(i);
    }
    const eyeY = female ? 0.491 : 0.519,
      eyeX = female ? 0.111 : 0.152;
    const socket = Math.hypot((ax - eyeX) / 0.096, (y - eyeY) / 0.098);
    const front = smooth(z, 0.14, 0.24);
    const mouthY = female ? 0.355 : 0.329;
    const lips = Math.abs(y - mouthY - (female ? 1.25 : 0.85) * x * x);
    // Reshape the adult jaw into shorter, rounder cheeks. Replace the lower
    // facial-hair surface colour while retaining the mouth and hairline.
    let soften = 0;
    if (!female) {
      const keepSmile =
        front *
        (1 - smooth(ax, 0.088, 0.108)) *
        (1 - smooth(lips, 0.012, 0.022));
      const brown = new T.Color("#995035");
      const hair = smooth(y, 0.48, 0.59) * (1 - smooth(r, 65, 110));
      const jaw = (1 - smooth(y, 0.38, 0.46)) * smooth(z, -0.21, -0.055);
      const forehead = smooth(z, -0.04, 0.16) * (1 - smooth(y, 0.715, 0.78));
      const cheek = Math.exp(-((ax - 0.17) ** 2 + (y - 0.413) ** 2) / 0.007);
      brown.lerp(new T.Color("#ae513a"), cheek * 0.56);
      tint.lerp(brown, Math.max(jaw, forehead * (1 - hair)) * (1 - keepSmile));
      soften = front * (1 - smooth(y, 0.368, 0.41)) * (1 - keepSmile);
    }
    // Sharpen the iris and catchlight on the curved eye surface, preserving
    // eyelids and expression. Both morph targets follow the same surface.
    const eyeDx = ax - eyeX,
      eyeDy = y - eyeY;
    const oval = Math.hypot(
      eyeDx / (female ? 0.043 : 0.051),
      eyeDy / (female ? 0.044 : 0.049),
    );
    if (z > 0.145 && oval < 1.62) {
      const base = new T.Color(female ? "#85452f" : "#995035");
      const irisX = eyeDx + 0.008;
      const radial = Math.hypot(irisX, eyeDy);
      const iris = new T.Color("#28130c");
      iris.lerp(
        new T.Color("#864622"),
        0.8 * (1 - smooth(eyeDy, -0.04, 0.022)),
      );
      iris.lerp(new T.Color("#110d0a"), 1 - smooth(radial, 0.022, 0.027));
      iris.lerp(new T.Color("#fffaf3"), smooth(radial, 0.034, 0.037));
      iris.lerp(new T.Color("#250f0d"), smooth(oval, 0.92, 0.99));
      iris.lerp(base, smooth(oval, 1.04, 1.15));
      iris.lerp(
        new T.Color("#ffffff"),
        1 -
          smooth(
            Math.hypot(irisX + 0.013 * Math.sign(x), eyeDy - 0.017),
            0.005,
            0.01,
          ),
      );
      tint.lerp(iris, 1 - smooth(oval, 1.4, 1.62));
    }
    if (female && z > 0.205 && y > 0.283 && y < 0.409 && ax < 0.088) {
      const corner = x / 0.061;
      const opening = (y - 0.358 - corner * corner * 0.017) / 0.025;
      const border = Math.hypot(corner, opening);
      const mouth = new T.Color("#360e12");
      if (opening > 0.45) mouth.set("#fff7e1");
      if (opening < -0.41) mouth.set("#d85657");
      mouth.lerp(new T.Color("#88432e"), smooth(border, 0.83, 1.13));
      tint.lerp(mouth, 1 - smooth(border, 1.25, 1.58));
    }
    const wide = 1 - smooth(socket, 0.48, 1.23);
    const eyeScale = front * wide * (female ? 0.15 : 0.22);
    const px =
      (x + Math.sign(x) * (ax - eyeX) * eyeScale) * (female ? 1.18 : 0.976);
    const curve =
      front * (1 - smooth(lips, 0.023, 0.071)) * (1 - smooth(ax, 0.095, 0.138));
    const py =
      (y - eyeY) * (female ? 1.15 : y < eyeY ? 0.773 : 0.88) +
      0.021 +
      (y - eyeY) * eyeScale +
      curve * ((y - mouthY) * 0.25 + x * x * 0.54);
    const pz = (z - (female ? 0.049 : -0.014)) * (female ? 1.17 : 0.899);
    used.set(i, pos.length / 3);
    pos.push(px, py, pz);
    const length = Math.hypot(nx, ny, nz) || 1;
    const normal = new T.Vector3(nx / length, ny / length, nz / length);
    if (soften)
      normal
        .lerp(new T.Vector3(x, (y - 0.47) * 1.2, z).normalize(), soften * 0.93)
        .normalize();
    norm.push(...normal.toArray());
    rgb.push(tint.r, tint.g, tint.b);
    const eyelid = front * (1 - smooth(socket, 0.57, 1.01));
    blink.push(0, (0.021 - py) * eyelid * 0.96, -0.014 * eyelid);
    const jawOpen =
      front * (1 - smooth(ax, 0.075, 0.142)) * (1 - smooth(lips, 0.018, 0.065));
    smile.push(
      0,
      -0.027 * jawOpen * (1 - smooth(y, mouthY - 0.022, mouthY + 0.012)),
      0,
    );
    return used.get(i);
  }
  function triangle(a, b, c, level) {
    if (level === 0) {
      indices.push(add(a), add(b), add(c));
      return;
    }
    const d = half(a, b),
      e = half(b, c),
      f = half(c, a);
    triangle(a, d, f, level - 1);
    triangle(d, b, e, level - 1);
    triangle(f, e, c, level - 1);
    triangle(d, e, f, level - 1);
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2];
    const p = [points[a], points[b], points[c]];
    const y = p.reduce((sum, v) => sum + v[1] / 3, 0);
    if (extra) {
      const x = Math.abs(p.reduce((sum, v) => sum + v[0] / 3, 0));
      const z = p.reduce((sum, v) => sum + v[2] / 3, 0);
      if (skin === 2 && (y < 0.064 || (y < 0.088 && x < 0.17 && z < 0.1)))
        continue;
      if (skin === 3 && y < 0.299 && !(x > 0.228 && z < -0.035 && y > -0.277))
        continue;
      const feature =
        z > 0.13 && x < 0.23 && Math.abs(y - (female ? 0.469 : 0.321)) < 0.178;
      const detail =
        feature &&
        ((Math.abs(y - (female ? 0.524 : 0.392)) < 0.079 && x > 0.052) ||
          (x < 0.1 && Math.abs(y - (female ? 0.388 : 0.215)) < 0.05));
      triangle(a, b, c, detail ? 3 : feature ? 2 : 1);
      continue;
    }
    // Keep the low tips of the hair beads, excluding the source shirt collar.
    if (y < (female ? 0.19 : 0.144)) continue;
    if (female && y < 0.236 && p.every((v) => Math.abs(v[0]) < 0.285)) continue;
    const detailed = p.some(
      ([x, y, z]) => z > 0.15 && Math.abs(x) < 0.246 && y > 0.28 && y < 0.68,
    );
    const detail = p.some(
      ([x, y, z]) =>
        z > 0.16 &&
        Math.abs(Math.abs(x) - (female ? 0.092 : 0.152)) < 0.065 &&
        Math.abs(y - (female ? 0.491 : 0.519)) < 0.061,
    );
    const grin = p.some(
      ([x, y, z]) =>
        z > 0.215 &&
        Math.abs(x) < 0.1 &&
        Math.abs(y - (female ? 0.355 : 0.329)) < 0.045,
    );
    triangle(a, b, c, detail || grin ? 3 : detailed ? 2 : 0);
  }
  const geo = new T.BufferGeometry();
  for (const [name, data] of Object.entries({
    position: pos,
    color: rgb,
    normal: norm,
  }))
    geo.setAttribute(name, new T.Float32BufferAttribute(data, 3));
  geo.setIndex(indices);
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = [blink, smile].map((array, i) => {
    const attr = new T.Float32BufferAttribute(array, 3);
    attr.name = i ? "Call" : "Blink";
    return attr;
  });
  const head = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 }),
  );
  head.name = "Portrait";
  return head;
}
