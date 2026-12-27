import * as T from "three";
import { collapse } from "./elimination.js";
import { obstruction } from "./compound.js";

const ground = { height: () => 0 };
const { smoothstep, lerp } = T.MathUtils;

// Keep animation coordinates separate from the simulation's player state.
export function tagOut(model, source) {
  const p = model.g.position;
  const fall = collapse({ ...model, p }, ground, { p: source });
  return (t) => {
    model.g.visible = t < 1.96;
    fall(t);
  };
}

// Start above the roofless room and settle into the player's actual camera.
export function flyIn(cam, origin, elapsed) {
  const u = smoothstep(elapsed, 0, 2.35);
  const destination = cam.quaternion.clone();
  cam.position.lerp(new T.Vector3(origin.x, 17, origin.z + 0.5), 1 - u);
  cam.lookAt(origin.x + (1 - u) * 4, 1, origin.z - 2);
  cam.quaternion.slerp(destination, u);
}

// One reusable batch for chalk flecks on impact and the winner's confetti.
export function bursts(scene) {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial(),
    160,
  );
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const particles = [],
    dummy = new T.Object3D(),
    color = new T.Color();
  const palette = [0xffd537, 0x55ffec, 0xff754f, 0xfffcdf, 0x689cff];
  function emit(origin, now, kind) {
    const win = kind === "win",
      dust = kind === "dust",
      out = kind === "out";
    const count = win ? 96 : out ? 30 : 10;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        r = (win ? 1.8 : 1.1) * Math.random();
      particles.push({
        x: origin.x,
        y: origin.y,
        z: origin.z,
        now,
        vx: Math.cos(a) * (r + 0.45),
        vz: Math.sin(a) * (r + 0.45),
        vy: dust
          ? Math.random() * 0.95
          : win
            ? 4 + Math.random() * 3
            : Math.random() * 3,
        life: win ? 2.6 : out ? 0.85 : 0.35,
        size: win ? 0.09 : out ? 0.072 : 0.05,
        tint: dust ? 0xe2a068 : win ? palette[i % 5] : palette[i % 2 ? 0 : 3],
      });
    }
    if (particles.length > 160) particles.splice(0, particles.length - 160);
  }
  function draw(now) {
    if (!particles.length) {
      mesh.count = 0;
      return;
    }
    let n = 0;
    for (const p of particles) {
      const t = (now - p.now) / 1000,
        size = p.size * (1 - (t / p.life) ** 3);
      const y = p.y + p.vy * t - 3.6 * t * t;
      if (size <= 0 || y < 0) continue;
      dummy.position.set(p.x + p.vx * t, y, p.z + p.vz * t);
      dummy.rotation.set(t * 8, p.vx + t * 12, t * 7);
      dummy.scale.set(size, size * 0.5, size * 0.18);
      dummy.updateMatrix();
      mesh.setMatrixAt(n, dummy.matrix);
      mesh.setColorAt(n, color.setHex(p.tint));
      particles[n++] = p;
    }
    particles.length = mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { emit, draw };
}

// Find a clear camera angle inside the room, including near walls and corners.
export function finalShot(model, won, reduced) {
  const { g } = model,
    scale = g.scale.y;
  const target = g.position.clone();
  const initialY = g.position.y;
  target.y = scale * 1.1;
  let angle = g.rotation.y,
    best = -Infinity;
  const dir = new T.Vector3();
  for (let i = 0; i < 16; i++) {
    const a = g.rotation.y + (i * Math.PI) / 8;
    dir.set(Math.sin(a), won ? 0.08 : 0.53, Math.cos(a)).normalize();
    const score =
      Math.min(4.5, obstruction(target, dir)) +
      0.6 * Math.cos(a - g.rotation.y);
    if (score > best) {
      best = score;
      angle = a;
    }
  }
  const start = g.rotation.y;
  const turn = Math.atan2(Math.sin(angle - start), Math.cos(angle - start));
  return (cam, t) => {
    const progress = reduced ? 0.5 : smoothstep(t, 0, 2.45);
    if (won) {
      const jump = reduced ? 0 : Math.max(0, Math.sin((t - 0.22) * 5.6)) ** 2;
      g.visible = true;
      g.position.y =
        initialY * (1 - smoothstep(t, 0, 0.25)) + jump * 0.28 * scale;
      g.rotation.y = start + turn * smoothstep(t, 0, 0.48);
      model.pose(t, "Win");
      model.rig.torso.rotation.z = Math.sin(t * 6) * 0.085;
      model.rig.sync?.();
    }
    target.y = scale * (won ? 1.22 : lerp(1.15, 0.38, smoothstep(t, 0.25, 1)));
    const orbit = angle + (progress - 0.5) * 0.38;
    dir
      .set(Math.sin(orbit), won ? 0.08 : 0.5 + progress * 0.46, Math.cos(orbit))
      .normalize();
    const distance = Math.min(
      (won ? 3.65 - 0.9 * progress : 2.7 + progress) * scale,
      Math.max(0.3, obstruction(target, dir) - 0.16),
    );
    cam.position.copy(target).addScaledVector(dir, distance);
    cam.lookAt(target);
  };
}
