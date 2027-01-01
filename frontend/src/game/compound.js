// Metres, Y up. Rendering, movement, sight lines and tags share these bounds.
export const blocks = [],
  windows = [],
  spawns = [];
function block(x, z, w, d, h, kind = "brick", y = 0) {
  blocks.push({
    x,
    z,
    w,
    d,
    h,
    y,
    kind,
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  });
}
function wall(x, z, length, vertical, openings) {
  const segment = (a, b, h, kind, y) => {
    const m = (a + b) / 2,
      l = b - a;
    if (l > 0)
      block(
        x + (vertical ? 0 : m),
        z + (vertical ? m : 0),
        vertical ? 0.24 : l,
        vertical ? l : 0.24,
        h,
        kind,
        y,
      );
  };
  let start = -length / 2;
  for (const [c, width, sill] of openings) {
    segment(start, c - width / 2, 2.45);
    if (sill) {
      segment(c - width / 2, c + width / 2, 0.8);
      windows.push({
        x: x + (vertical ? 0 : c),
        z: z + (vertical ? c : 0),
        vertical,
        width,
      });
    }
    start = c + width / 2;
  }
  segment(start, length / 2, 2.45);
  segment(-length / 2, length / 2, 0.28, "cement", 2.45);
  segment(-length / 2, length / 2, 0.48, "brick", 2.73);
}
for (const cx of [-8, 8]) {
  for (const s of [-1, 1]) {
    wall(cx, s * 8, 12, false, [
      [-3, 2, true],
      [1, 1.65],
      [4, 1.75, true],
    ]);
    wall(cx + 6 * s, 0, 16, true, [
      [-5, 2, true],
      [-1.5, 1.8],
      [4, 2.2, true],
    ]);
    for (const k of [-1, 1]) {
      block(cx + s * 6, k * 8, 0.36, 0.36, 3.45, "pillar");
      spawns.push({ x: cx + (s < 0 ? -2.6 : 5), z: k * 6.5 });
      block(cx + 3 * s, 4 * k, 1.9, 0.85, k === s ? 1.36 : 1.02, "stack");
    }
    block(cx + 5 * s, 1.6, 1.45, 1.45, 0.76, "sand");
  }
  wall(cx, 0, 12, false, [
    [-4, 1.8],
    [2.5, 1.85],
  ]);
  wall(cx, 0, 16, true, [
    [-3.5, 1.75],
    [3.5, 1.75],
  ]);
}
for (const s of [-1, 1]) {
  block(s * 18, 0, 0.3, 24, 2.75);
  block(0, s * 12, 36, 0.3, 2.75);
  block(s * 7, s * 10, 3, 0.8, 1.25, "stack");
  block(0, s * 5, 1.4, 2, 1.4, "stack");
}
export function blocked(x, z, r = 0.34) {
  return blocks.some(
    (b) =>
      b.y === 0 &&
      x > b.minX - r &&
      x < b.maxX + r &&
      z > b.minZ - r &&
      z < b.maxZ + r,
  );
}
export function vault(p, dx, dz) {
  for (const w of windows) {
    const along = w.vertical ? p.z - w.z : p.x - w.x,
      dist = w.vertical ? w.x - p.x : w.z - p.z,
      dir = w.vertical ? dx : dz;
    if (
      Math.abs(along) > w.width / 2 - 0.36 ||
      Math.abs(dist) > 1.05 ||
      dir * Math.sign(dist) < 0.65
    )
      continue;
    const x = w.vertical ? w.x + Math.sign(dist) * 0.73 : p.x,
      z = w.vertical ? p.z : w.z + Math.sign(dist) * 0.73;
    if (!blocked(x, z)) return { x, z };
  }
}
// Ray versus axis-aligned box, with parallel rays handled explicitly.
export function ray(o, d, b) {
  let near = 0,
    far = 100;
  for (const [key, min, max] of [
    ["x", b.minX, b.maxX],
    ["z", b.minZ, b.maxZ],
    ["y", b.y, b.y + b.h],
  ]) {
    if (Math.abs(d[key]) < 1e-7) {
      if (o[key] < min || o[key] > max) return Infinity;
      continue;
    }
    const a = (min - o[key]) / d[key],
      c = (max - o[key]) / d[key];
    near = Math.max(near, Math.min(a, c));
    far = Math.min(far, Math.max(a, c));
    if (near > far) return Infinity;
  }
  return near;
}
export function obstruction(o, d) {
  let distance = Infinity;
  for (const b of blocks) distance = Math.min(distance, ray(o, d, b));
  return distance;
}
// Kewe is younger. Keep the camera, tag bounds and rendered rig in sync.
export const characterScale = (skin) => (skin === 2 ? 0.85 : 1);
export const height = (p) =>
  characterScale(p.skin) *
  (p.vaulting ? 1.32 : p.pose === 2 ? 0.62 : p.pose === 1 ? 1.55 : 2.1);
export const eye = (p) => ({ x: p.x, z: p.z, y: p.y + height(p) * 0.83 });
export function aim(yaw, pitch) {
  return {
    x: Math.sin(yaw) * Math.cos(pitch),
    z: -Math.cos(yaw) * Math.cos(pitch),
    y: Math.sin(pitch),
  };
}
export function target(p, players, sight) {
  const from = eye(p);
  const o = sight?.origin ?? from,
    d = sight?.direction ?? aim(p.yaw, p.pitch);
  let best = obstruction(o, d),
    hit;
  for (const q of players) {
    if (q === p || !q.hp) continue;
    const r = characterScale(q.skin) * (q.pose === 2 ? 0.58 : 0.38);
    const t = ray(o, d, {
      minX: q.x - r,
      maxX: q.x + r,
      minZ: q.z - r,
      maxZ: q.z + r,
      y: q.y,
      h: height(q),
    });
    if (t < best) {
      best = t;
      hit = q;
    }
  }
  // A shoulder camera can see round a corner where the player cannot tag.
  if (hit && sight) {
    const dx = o.x + d.x * best - from.x,
      dy = o.y + d.y * best - from.y,
      dz = o.z + d.z * best - from.z;
    const length = Math.hypot(dx, dy, dz);
    if (
      length > 0 &&
      obstruction(from, { x: dx / length, y: dy / length, z: dz / length }) <
        length
    )
      return;
  }
  return hit;
}
