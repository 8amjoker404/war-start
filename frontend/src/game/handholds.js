import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";

// Locations in toy space. Twin Stick has no forward handle, so support
// its barrel from below. The other two have distinct upright foregrips.
const grips = [
  [
    [-0.151, -0.035],
    [-0.046, 0.34],
  ],
  [
    [-0.151, -0.026],
    [-0.145, 0.31],
  ],
  [
    [-0.143, -0.066],
    [-0.16, 0.455],
  ],
];

const forward = new Vector3(0, 0, 1);

// Build a closed hand once in the coordinate system of the toy. The
// imported wrist axes differ, so use the knuckles as the palm basis.
function makeHand(bone, side, gun) {
  const prefix = side > 0 ? "Left" : "Right";
  const upper = bone(prefix + "Arm"),
    lower = bone(prefix + "ForeArm"),
    hand = bone(prefix + "Hand");
  const digit = (name) => bone(prefix + "Hand" + name);
  const z = digit("Middle1").position.clone().normalize();
  const y = digit("Index1").position.clone().sub(digit("Pinky1").position);
  const x = y.clone().cross(z).normalize();
  y.crossVectors(z, x);
  const palm = new Quaternion()
    .setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
    .invert();
  const fingers = [];
  for (const name of ["Index", "Middle", "Ring", "Pinky", "Thumb"]) {
    const thumb = name === "Thumb";
    const parent = palm.clone();
    for (let i = 1; i <= 3; i++) {
      const node = digit(name + i);
      const axis =
        i < 3
          ? digit(name + (i + 1))
              .position.clone()
              .normalize()
          : new Vector3(0, 1, 0);
      const direction = thumb
        ? new Vector3(-side, i === 1 ? 0.35 : -0.32, i === 1 ? 0.1 : 0.85)
        : new Vector3(-side, 0, [0, 0.12, -0.65, -2.4][i]);
      const rest = node.quaternion.clone();
      const current = axis.applyQuaternion(rest).applyQuaternion(parent);
      const turn = new Quaternion().setFromUnitVectors(
        current,
        direction.normalize(),
      );
      const curled = parent
        .clone()
        .invert()
        .multiply(turn)
        .multiply(parent)
        .multiply(rest);
      fingers.push({ node, rest, curled });
      parent.multiply(curled);
    }
  }
  const [height, depth] = grips[gun][side > 0 ? 1 : 0];
  const support = side > 0 && gun === 0;
  const offset = new Vector3(side * 0.079, 0, 0.065);
  if (support) {
    const roll = new Quaternion().setFromAxisAngle(forward, -Math.PI / 2);
    offset.applyQuaternion(roll);
    palm.premultiply(roll);
  }
  return {
    upper,
    lower,
    hand,
    palm,
    fingers,
    side,
    offset,
    anchor: new Vector3(0, height, depth),
    middle: digit("Middle1"),
  };
}

export function handholds(bone, toy, gun = 0) {
  const hands = [makeHand(bone, -1, gun), makeHand(bone, 1, gun)];
  const shoulder = new Vector3(),
    elbow = new Vector3(),
    wrist = new Vector3(),
    goal = new Vector3(),
    pole = new Vector3(),
    axis = new Vector3(),
    bend = new Vector3(),
    dir = new Vector3();
  const turn = new Quaternion(),
    parent = new Quaternion(),
    orientation = new Quaternion(),
    toyRotation = new Quaternion();
  function point(joint, child, goal) {
    joint.getWorldPosition(dir);
    axis.copy(goal).sub(dir).normalize();
    child.getWorldPosition(bend).sub(dir).normalize();
    turn.setFromUnitVectors(bend, axis);
    joint.parent.getWorldQuaternion(parent);
    turn.multiply(parent).premultiply(parent.invert());
    joint.quaternion.premultiply(turn);
    joint.updateWorldMatrix(false, false);
  }
  return function carry() {
    toy.getWorldQuaternion(toyRotation);
    for (const {
      upper,
      lower,
      hand,
      side,
      palm,
      offset,
      anchor,
      middle,
      fingers,
    } of hands) {
      for (const { node, rest, curled } of fingers)
        node.quaternion.copy(toy.visible ? curled : rest);
      if (!toy.visible) continue;
      upper.getWorldPosition(shoulder);
      lower.getWorldPosition(elbow);
      hand.getWorldPosition(wrist);
      const a = shoulder.distanceTo(elbow),
        b = elbow.distanceTo(wrist);
      const scale = hand.getWorldScale(dir).y;
      orientation.copy(toyRotation).multiply(palm);
      goal
        .copy(anchor)
        .add(offset)
        .applyMatrix4(toy.matrixWorld)
        .sub(
          dir
            .copy(middle.position)
            .multiplyScalar(scale)
            .applyQuaternion(orientation),
        );
      dir.subVectors(goal, shoulder);
      const reach = MathUtils.clamp(
        dir.length(),
        Math.abs(a - b) + 0.001,
        a + b - 0.001,
      );
      dir.normalize();
      // Preserve arm lengths and bend the elbows down and out.
      const along = (a * a - b * b + reach * reach) / (2 * reach);

      pole
        .set(side * 0.68, -1, -0.4)
        .applyQuaternion(upper.parent.parent.getWorldQuaternion(parent));
      pole.addScaledVector(dir, -pole.dot(dir)).normalize();
      elbow
        .copy(shoulder)
        .addScaledVector(dir, along)
        .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
      wrist.copy(shoulder).addScaledVector(dir, reach);
      point(upper, lower, elbow);
      point(lower, hand, wrist);
      hand.quaternion
        .copy(lower.getWorldQuaternion(parent).invert())
        .multiply(orientation);
      hand.updateWorldMatrix(false, true);
    }
  };
}
