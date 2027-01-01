import * as T from "three";
import { isMobilePortrait } from "./landscape.js";
import { stage, part, group, avatar, batch } from "./models.js";
import { street } from "./street.js";
import { bursts } from "./highlights.js";

const { smoothstep: step, lerp } = T.MathUtils;
const shots = [
  // start, camera position, focus, dolly
  [0, 7, 4, 5, 0, 1, -6, 2],
  [3, 1, 1.6, 0, 0, 1.5, -6, 1],
  [7, 3, 1.45, -3.9, 2.4, 1.4, -6, 0.4],
  [10, -0.4, 1, -0.5, -3.6, 1.1, -2.8, 1.1],
  [15, -0.5, 2.7, 5, -4, 1, 0.7, 1.5],
  [17.1, -1, 2, 6, -4.45, 1.15, 3.35, 0.8],
  [20, -2, 1.3, -1, 5, 1.1, 0, 1.5],
  [25, 0, 8, 10, 0, 0, 0, 3],
  [29, -5, 1.8, -1.7, 3, 1.35, -2, 1],
  [33, 1, 1, 4, 3, 1, 1, 0.75],
  [37, 2, 2, 1, -3, 1, -0.8, 1],
  [41, -2, 1.8, -1, 3.8, 1.1, 1, 1.7],
  [45, 1, 3.8, 6, -2, 1, 0, 1],
  [49, -0.4, 0.8, 3, 3.7, 0.9, -1, 1.25],
  [53, 0, 6, 8, 0, 1, 0, 2],
  [57, 1.7, 1.65, -0.5, -2, 1.25, -1, 1.4],
  [60, -2, 1.6, -0.8, 2, 1, -1, 1],
  [63, 2.9, 1.25, 3, -1.45, 1, -1, 1.35],
  [69, 2, 2.2, 1, -1.45, 1.4, -1, 1.25],
  [72, 0, 4.9, 9, 0, 1, 0, 1.8],
  [77, 4, 1.25, 5, 0, 0.68, 0, 1],
  [81, -1, 1.5, 3, -1, 1.2, 0, 1],
  [85, 3, 1.75, 3, 0, 1.5, -6, 2],
  [88, 1, 1.55, 2, -1, 1.45, 0, 0.65],
  [91, 0, 0, 1, 0, 0, 0, 0],
];
const lines = [
  [0, 3, "Warri, Nigeria"],
  [3, 6.8, "Mom", "No straying, finish your chores!"],
  [10, 14, "Gate closes"],
  [25, 29, "Who owns the street?"],
  [29, 30.5, "Ada", "Pah-pah!"],
  [41, 44, "Tobi", "I got you! Fall now!"],
  [44, 47, "Fegiro", "You missed me!"],
  [63, 68, "Ada wins the street crown!"],
  [69, 72, "The real boss"],
  [72, 75, "Kewe", "They’re back!"],
  [88, 91, "Ada", "Same time tomorrow?"],
  [91.4, 95, "War Start"],
];
const volleys = [
  [29, 0],
  [29.42, 0],
  [31, 3],
  [32, 2],
  [34, 4],
  [35.4, 1],
  [36, 3],
  [38, 5],
  [39.4, 0],
  [40.5, 1],
  [42, 4],
  [44.7, 3],
  [46, 4],
  [47.4, 0],
  [49, 3],
  [50, 0],
  [52, 3],
  [54, 0],
  [55, 3],
  [56, 0],
  [58, 3],
  [59, 0],
  [59.42, 0],
];
const falls = [Infinity, 46.2, 36.3, 60.3, 47.7, 39.8];

function broom(hand) {
  const brush = group(hand);
  for (let j = -6; j <= 6; j++) {
    part(
      brush,
      j % 2 ? "#bd7929" : "#e8ba60",
      j * 0.015,
      -0.47,
      0,
      0.026,
      0.99,
      0.035,
    ).rotation.z = j * 0.031;
  }
  part(brush, "#673628", 0, -0.16, 0, 0.1, 0.09, 0.1);
  batch(brush);
  return brush;
}

export function playStory(canvas, look, epilogue, audio, caption, done, onReady) {
  const view = stage(canvas);
  const { scene, cam, renderer } = view;
  const { gate, latch, dad } = street(view);
  const fx = bursts(scene);
  const kids = [1, 0, 2, 3, 0, 1].map((skin, i) => {
    const actor = avatar(
      scene,
      epilogue && i === 0
        ? look
        : { skin, gun: i % 2, body: i > 3 ? 2 : 0, legs: i > 3 ? 1 : 0 },
    );
    actor.brush = broom(actor.rig.limbs[0].hand);
    return actor;
  });
  const capGeo = new T.CylinderGeometry(0.065, 0.069, 0.032, 12);
  const caps = Array.from({ length: 8 }, (_, i) =>
    part(
      scene,
      ["#ed3831", "#ffba26", "#388abb"][i % 3],
      0,
      0,
      0,
      1,
      1,
      1,
      capGeo,
    ),
  );
  const crown = group(scene);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    part(
      crown,
      "#ffbd1f",
      Math.sin(a) * 0.24,
      0,
      Math.cos(a) * 0.24,
      0.14,
      i % 2 ? 0.24 : 0.13,
      0.04,
    ).rotation.y = a;
  }
  batch(crown);
  const sounds = [
    [0.24, "horn", 0, 0.69],
    [1.2, "street", 3, 4.9],
    [7.25, "street", 9.15, 0.75],
    [68.55, "street", 2.5, 6.5],
    [85, "street", 10.95, 3.1],
    ...volleys.map(([t]) => [t, "pow", 0, 0.4]),
  ];
  const start = epilogue ? 68.5 : 0;
  let previous = start - 0.01,
    time = start,
    last = performance.now(),
    active;
  const stopAudio = audio();
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    if (document.hidden || isMobilePortrait()) {
      last = now;
      return;
    }
    time += Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = time;
    if (t >= 95) {
      renderer.setAnimationLoop(null);
      done();
      return;
    }
    const line = lines.find(([a, b]) => t >= a && t < b);
    if (line !== active) {
      active = line;
      caption(
        line && epilogue && line[0] === 88
          ? [88, 91, "", "Same time tomorrow?"]
          : line,
      );
    }
    if (t >= 91) {
      canvas.style.visibility = "hidden";
      return;
    }
    for (const [at, name, offset, duration] of sounds)
      if (previous < at && at <= t) stopAudio.play(name, offset, duration);
    gate.rotation.y = 1.54 * (1 - step(t, 4.5, 7.7) + step(t, 85.6, 89));
    latch.position.x = 4.68 + 0.32 * (step(t, 7.6, 8) - step(t, 85, 85.45));
    dad.position.z =
      t < 60 ? -8 - 15 * step(t, 0.6, 5) : -23 + 14.5 * step(t, 69, 86);
    dad.rotation.y = t < 60 ? Math.PI / 2 : -Math.PI / 2;
    const shot = shots.findLastIndex(([at]) => at <= t);
    const [at, x, y, z, tx, ty, tz, dolly] = shots[shot];
    const duration = shots[shot + 1][0] - at;
    const target = new T.Vector3(tx, ty, tz);
    const offset = new T.Vector3(x, y, z).sub(target);
    const distance = offset.length() - dolly * step(t, at, at + duration);
    cam.position
      .copy(target)
      .add(offset.setLength(distance * Math.max(1, 0.89 / cam.aspect)));
    cam.lookAt(target);
    for (const [i, m] of kids.entries()) {
      const { g, rig, brush } = m;
      const side = i < 3 ? -1 : 1;
      const lane = i % 3;
      g.visible = t >= 10 && (i < 3 || t >= 20);
      const enter = i >= 3 ? step(t, 20, 25) : 1;
      const dash = step(t, 30 + lane * 2, 33 + lane * 2);
      const duel = lane === 0 ? step(t, 51, 56) : 0;
      const fall = i === 0 ? 0 : step(t, falls[i], falls[i] + 0.8);
      const home = step(t, 70, 74);
      const startX = lane === 2 ? 4.45 : 3.85;
      const baseX =
        side *
        (startX + (1 - enter) * 4 - dash * (startX - 2.47) - duel * 1.05);
      const baseZ =
        [-2.8, 0.65, 3.35][lane] + dash * (lane === 0 ? 1.72 : -0.55);
      const clearBlocks = lane === 2 ? 1.5 * Math.sin(dash * Math.PI) : 0;
      const finalX = [-1, -2.7, -4, 1, 2.7, 4.45][i];
      g.position.set(
        lerp(baseX, finalX, home),
        0,
        lerp(baseZ + clearBlocks, i === 2 ? -1.98 : i % 2 ? 0.4 : -0.36, home),
      );
      const running =
        (enter > 0 && enter < 1) ||
        (dash > 0 && dash < 1) ||
        (duel > 0 && duel < 1) ||
        (home > 0 && home < 1);
      const win = i === 0 && t >= 63 && t < 69;
      const sweep = t >= 74;
      const kick = volleys.reduce(
        (k, [when, id]) =>
          id === i && t >= when ? Math.max(k, Math.exp(-(t - when) * 11)) : k,
        0,
      );
      const hide = step(t, 70, 72);
      g.rotation.y = lerp(
        -side * 1.57,
        win ? 0.68 : 0,
        t >= 63 && i === 0 ? step(t, 63, 63.55) : home,
      );
      if (win) g.rotation.y = lerp(1.57, 0.68, step(t, 63, 63.55));
      const crouch = i === 0 ? 1 - step(t, 26, 29) : lane === 2 ? 1 - dash : 0;
      m.pose(t, win ? "Win" : sweep ? "idle" : "fight", running ? 1 : 0, {
        speed: running ? 4 : 0,
        stride: t * 10,
        kick,
        crouch,
        aim: 1,
      });
      if ((i === 1 || i === 2) && t > 15 && t < 20) {
        const pull = Math.sin(
          Math.PI * step(t, 15.6 + (i - 1) * 1.45, 17.1 + (i - 1) * 1.45),
        );
        rig.limbs[1].elbow.rotation.x -= 0.75 * pull;
        rig.blaster.position.z -= 0.11 * pull;
        rig.blaster.rotation.x -= 0.19 * pull;
      }
      const down = fall * (1 - step(t, 69, 70));
      rig.hips.position.y = lerp(rig.hips.position.y, 0.29, down);
      rig.hips.rotation.x = down * 1.53;
      rig.head.rotation.y += step(t, 69, 69.5) * (1 - step(t, 72, 73)) * 0.8;
      if (win) g.position.y = 0.22 * Math.abs(Math.sin((t - 63) * 4));
      if (hide > 0) {
        rig.blaster.visible = true;
        rig.blaster.position.set(
          -0.13 + 0.68 * Math.sin(hide * Math.PI),
          0.33,
          0.36 - 0.69 * hide,
        );
        rig.blaster.rotation.set(0, 1.57 * hide, 0.1);
        rig.limbs[1].arm.rotation.set(0.88, 0, 0.2);
      }
      brush.visible = sweep;
      if (sweep) {
        if (i === 0 && t >= 88 && rig.portrait?.morphTargetInfluences)
          rig.portrait.morphTargetInfluences[1] =
            Math.abs(Math.sin(t * 10)) * 0.7;
        const swing = Math.sin(t * 5 + i * 1.42);
        rig.torso.rotation.x = 0.31;
        rig.head.rotation.x = -0.21;
        const { arm, elbow, hand } = rig.limbs[0];
        arm.rotation.set(-0.38, 0, 0.15 + 0.45 * swing);
        elbow.rotation.set(-0.6, 0, 0);
        hand.rotation.set(0.74, 0, 0);
        brush.rotation.z = -0.21 * swing;
        if (
          Math.sin(t * 5 + i * 1.42) > 0.97 &&
          Math.sin(previous * 5 + i * 1.42) <= 0.97
        )
          fx.emit(
            { x: g.position.x + 0.38, y: 0.06, z: g.position.z + 0.7 },
            t * 1000,
            "dust",
          );
      }
      rig.sync?.();
    }
    crown.visible = t >= 63 && t < 69;
    crown.position.copy(kids[0].g.position);
    crown.position.y += 2.52 + 0.07 * Math.sin(t * 3);
    crown.rotation.y = t;
    for (const [when, i] of volleys) {
      const dt = t - when;
      if (dt < 0 || dt > 1) continue;
      const p = kids[i].g.position;
      if (when > previous)
        fx.emit(
          { x: p.x + (i < 3 ? 1 : -1), y: 1.36, z: p.z },
          t * 1000,
          "hit",
        );
    }
    caps.forEach((cap, i) => {
      const shot = volleys.findLast(([when]) => t >= when);
      cap.visible = !!shot && t - shot[0] < 0.85;
      if (!cap.visible) return;
      const dt = t - shot[0],
        p = kids[shot[1]].g.position;
      cap.position.set(
        p.x + (shot[1] < 3 ? 1 : -1) * (1 + dt * 3),
        1.4 + dt * ((i % 3) + 1) - 5 * dt * dt,
        p.z + Math.sin(i * 3.9) * dt,
      );
      cap.rotation.set(i + dt * 22, dt * 8, dt * 11);
    });
    fx.draw(t * 1000);
    renderer.render(scene, cam);
    onReady?.();
    onReady = undefined;
    previous = t;
  });
  return () => {
    stopAudio.stop();
    view.dispose();
  };
}
