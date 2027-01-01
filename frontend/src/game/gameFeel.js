import { MathUtils, Vector3 } from "three";
import { blocks, ray } from "./compound.js";

export const defaults = {
  mouse: 100,
  touch: 100,
  focus: 55,
  fov: 72,
  metrics: false,
};
export function preferences() {
  const settings = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.warFeel || "{}");
    for (const key of ["mouse", "touch", "focus", "fov"]) {
      if (Number.isFinite(saved[key]))
        settings[key] = MathUtils.clamp(
          saved[key],
          key === "fov" ? 60 : 20,
          key === "fov" ? 85 : key === "focus" ? 100 : 200,
        );
    }
    settings.metrics = saved.metrics === true;
  } catch {
    /* Use defaults if storage is unavailable. */
  }
  return settings;
}
export function sensitivity(settings, touch, zoom) {
  return (
    ((0.0032 * (touch ? 1.6 * settings.touch : settings.mouse)) / 100) *
    MathUtils.lerp(1, settings.focus / 100, zoom)
  );
}

// Leave room for the near plane on both sides of the boom.
const padded = blocks.map((b) => ({
  minX: b.minX - 0.13,
  maxX: b.maxX + 0.13,
  minZ: b.minZ - 0.13,
  maxZ: b.maxZ + 0.13,
  y: b.y - 0.13,
  h: b.h + 0.26,
}));
export class ChaseCamera {
  zoom = 0;
  run = 0;
  side = 1;
  distance = 3.7;
  external = true;
  boom = new Vector3();
  update(
    cam,
    origin,
    dir,
    { third, shoulder, focus, sprint, reduced, fov },
    dt,
  ) {
    const damp = (a, b, k) => (reduced ? b : MathUtils.damp(a, b, k, dt));
    this.zoom = damp(this.zoom, Number(focus), 18);
    this.run = damp(this.run, Number(sprint && !focus && !reduced), 10);
    this.side = damp(this.side, shoulder, 16);
    cam.fov = MathUtils.lerp(fov + 5 * this.run, 51, this.zoom);
    cam.updateProjectionMatrix();
    cam.position.copy(origin);
    if (!third) {
      this.external = false;
      return false;
    }
    const lateral = this.side * (1.03 - 0.27 * this.zoom);
    const horizontal = Math.hypot(dir.x, dir.z);
    const boom = this.boom.copy(dir).multiplyScalar(-3.55 + 1.5 * this.zoom);
    boom.x -= (dir.z / horizontal) * lateral;
    boom.z += (dir.x / horizontal) * lateral;
    boom.y += 0.4 - 0.17 * this.zoom;
    let limit = boom.length();
    boom.normalize();
    if (boom.y < 0) limit = Math.min(limit, (origin.y - 0.16) / -boom.y);
    for (const b of padded) limit = Math.min(limit, ray(origin, boom, b));
    // Retract immediately to avoid seeing through cover, ease back out.
    this.distance = Math.min(limit, damp(this.distance, limit, 9));
    this.external = this.distance > (this.external ? 0.84 : 1.08);
    if (this.external) {
      cam.position.addScaledVector(boom, this.distance);
      cam.lookAt(
        origin.x + dir.x * 12,
        origin.y + dir.y * 12,
        origin.z + dir.z * 12,
      );
    }
    return this.external;
  }
}
