import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { ChaseCamera, defaults, sensitivity } from "../src/game/gameFeel.js";
import { move, player, advance } from "../src/game/simulation.js";
import { eye, target } from "../src/game/compound.js";

const opts = {
  third: true,
  shoulder: 1,
  focus: false,
  sprint: false,
  reduced: false,
  fov: 72,
};
const forward = new Vector3(0, 0, -1);
test("both shoulders tag the closest visible player under the reticle", () => {
  for (const shoulder of [-1, 1]) {
    const a = player(0, 0),
      b = player(1, 0),
      cam = new PerspectiveCamera();
    Object.assign(a.p, { x: 0, z: 0, yaw: 0 });
    const chase = new ChaseCamera();
    assert(
      chase.update(
        cam,
        eye(a.p),
        forward,
        { ...opts, shoulder, reduced: true },
        0.016,
      ),
    );
    assert.equal(Math.sign(cam.position.x), shoulder);
    const sight = {
      origin: cam.position,
      direction: cam.getWorldDirection(new Vector3()),
    };
    const center = cam.position.clone().addScaledVector(sight.direction, 5);
    Object.assign(b.p, { x: center.x, z: center.z });
    assert.equal(target(a.p, [b.p]), undefined);
    a.sight = sight;
    a.input = { fire: true };
    a.last = b.last = 100;
    advance(
      {
        live: true,
        seats: new Map([
          [0, a],
          [1, b],
        ]),
      },
      100,
    );
    assert.equal(b.p.hp, 2);
  }
});
test("a clear camera ray cannot tag through a wall from the player's eyes", () => {
  const a = player(0, 0).p,
    b = player(1, 0).p;
  Object.assign(a, { x: -10, z: 1 });
  Object.assign(b, { x: -11.4, z: -2 });
  const sight = { origin: { x: b.x, y: 1.7, z: 1 }, direction: forward };
  assert.equal(target(a, [b], sight), undefined);
  a.x = b.x;
  assert.equal(target(a, [b], sight), b);
});
test("wall retraction is immediate, recovery is gradual", () => {
  const rig = new ChaseCamera(),
    cam = new PerspectiveCamera();
  const o = { x: 0, y: 1.7, z: 11.5 };
  assert.equal(rig.update(cam, o, forward, opts, 0.016), false);
  assert.equal(cam.position.z, o.z);
  o.z = 0;
  rig.update(cam, o, forward, opts, 0.016);
  assert(rig.distance < 1);
  for (let i = 0; i < 50; i++) rig.update(cam, o, forward, opts, 0.016);
  assert(rig.external && rig.distance > 3.5);
});
test("sprint widens view, focus narrows both views and scales sensitivity", () => {
  const rig = new ChaseCamera(),
    cam = new PerspectiveCamera(),
    o = { x: 0, y: 1.7, z: 0 };
  rig.update(cam, o, forward, { ...opts, sprint: true }, 0.1);
  assert(cam.fov > 72 && cam.fov < 77);
  for (const third of [true, false]) {
    rig.update(
      cam,
      o,
      forward,
      { ...opts, third, focus: true, reduced: true },
      0.1,
    );
    assert.equal(cam.fov, 51);
    if (!third) assert.equal(cam.position.z, 0);
  }
  for (const touch of [true, false])
    assert.equal(
      sensitivity(defaults, touch, 1),
      sensitivity(defaults, touch, 0) * 0.55,
    );
});
test("sprint builds speed and brakes to rest without drift", () => {
  const a = player(0, 0);
  Object.assign(a.p, { x: 0, z: 0 });
  const run = () => move(a, { yaw: 0, z: -1, sprint: true });
  run();
  assert(a.vz < 0 && a.vz > -6);
  run();
  run();
  run();
  assert.equal(a.vz, -6);
  move(a, {});
  assert(a.vz < 0 && a.vz > -6);
  move(a, {});
  move(a, {});
  assert.equal(a.vz, 0);
  const z = a.p.z;
  move(a, {});
  assert.equal(a.p.z, z);
});
