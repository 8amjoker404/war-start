import * as T from "three";
import { group, part, batch } from "./models.js";
import { surroundings } from "./surroundings.js";

function saloon(parent, color, rust) {
  const car = group(parent);
  const round = new T.CylinderGeometry(0.5, 0.5, 1, 18);
  part(car, color, 0, 0.7, 0, 4.3, 0.73, 1.85);
  part(car, "#234457", -0.18, 1.34, 0, 2.43, 0.75, 1.73);
  part(car, color, -0.18, 1.75, 0, 2.57, 0.12, 1.86);
  for (const s of [-1, 1]) {
    for (const x of [-1.37, -0.25, 1])
      part(car, color, x, 1.37, s * 0.88, 0.1, 0.76, 0.09);
    for (const x of [-1.32, 1.32]) {
      part(
        car,
        "#282431",
        x,
        0.41,
        s * 0.92,
        0.85,
        0.28,
        0.85,
        round,
      ).rotation.x = Math.PI / 2;
      part(
        car,
        "#afa193",
        x,
        0.41,
        s * 1.07,
        0.43,
        0.05,
        0.43,
        round,
      ).rotation.x = Math.PI / 2;
    }
    part(car, "#88796b", s * 2.16, 0.5, 0, 0.14, 0.17, 1.95);
    part(car, "#ffefac", 2.16, 0.88, s * 0.62, 0.04, 0.24, 0.39);
    part(car, "#982f23", -2.16, 0.88, s * 0.62, 0.04, 0.24, 0.39);
    if (rust)
      for (let i = 0; i < 23; i++)
        part(
          car,
          i % 2 ? "#8d4425" : "#b0572a",
          2 * Math.sin(i * 17),
          0.89 + 0.12 * Math.sin(i * 41),
          s * 0.935,
          0.07 + (i % 4) * 0.055,
          0.07 + (i % 3) * 0.045,
          0.02,
        ).rotation.z = i;
  }
  batch(car);
  return car;
}

export function street({ scene, sun }) {
  scene.background = new T.Color("#ffcf90");
  scene.fog = new T.FogExp2("#ffd398", 0.039);
  sun.position.set(-12, 16, 8);
  sun.color.set("#ffdda5");
  sun.intensity = 3.2;
  const props = group(scene),
    gate = group(scene, -2.6, 0, -6);
  let seed = 52;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  surroundings(scene, props, random);
  part(props, "#b15e35", 0, -0.11, 0, 110, 0.2, 110);
  for (let i = 0; i < 1250; i++) {
    const r = random() ** 3 * 0.18 + 0.03;
    part(
      props,
      ["#934221", "#ce8051", "#efac6c", "#7f5843"][i % 4],
      random() * 30 - 15,
      0,
      random() * 23 - 12,
      r,
      0.012,
      r * 0.56,
    ).rotation.y = i;
  }
  for (const s of [-1, 1]) {
    part(props, "#c8a379", s * 10, 1.31, -6, 14.8, 2.62, 0.32);
    part(props, "#80553d", s * 10, 2.66, -6, 14.8, 0.14, 0.46);
    part(props, "#c6b090", s * 2.78, 1.62, -6, 0.42, 3.24, 0.58);
    part(props, "#eed3a4", s * 2.78, 3.28, -6, 0.58, 0.13, 0.71);
    part(props, "#aa8357", s * 11, 1.6, 10, 13, 3.2, 0.4);
    part(props, "#ac4e2c", s * 10, 3.38, 11, 14, 0.2, 4).rotation.x = 0.24;
    for (let i = 0; i < 18; i++)
      part(props, "#836045", s * (4 + i * 0.64), 1.33, -5.81, 0.04, 2.6, 0.03);
  }
  for (let i = 0; i < 32; i++) {
    part(
      gate,
      i % 2 ? "#27635d" : "#34776b",
      0.08 + i * 0.162,
      1.39,
      0,
      0.165,
      2.76,
      0.12,
    );
    part(gate, "#143e3e", i * 0.162, 1.39, 0.075, 0.025, 2.76, 0.05);
  }
  for (const y of [0.16, 1.4, 2.7])
    part(gate, "#143e3e", 2.59, y, 0.125, 5.2, 0.13, 0.08);
  const latch = part(gate, "#d8bc7c", 5, 1.42, 0.22, 0.64, 0.12, 0.12);
  const wreck = saloon(scene, "#608786", true);
  wreck.position.set(-5.25, 0, 0.8);
  wreck.rotation.y = Math.PI / 2;
  const dad = saloon(scene, "#365184", false);
  dad.rotation.y = -Math.PI / 2;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const x = 3.25 * s + (i % 2) * 0.43,
        z = 2.25 + (i % 3) * 0.85,
        y = 0.17 + Math.floor(i / 3) * 0.345;
      for (const dx of [-0.17, 0.17])
        part(props, "#b99e81", x + dx, y, z, 0.08, 0.34, 0.84);
      for (const dz of [-0.38, 0, 0.38])
        part(props, "#ab957f", x, y, z + dz, 0.31, 0.34, 0.08);
    }
  }
  batch(props);
  for (const m of [
    ...props.children,
    ...gate.children,
    ...wreck.children,
    ...dad.children,
  ])
    m.castShadow = m.receiveShadow = true;
  return { gate, latch, dad };
}
