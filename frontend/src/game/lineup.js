import { loadSkin } from "./characters.js";
import { isMobilePortrait } from "./landscape.js";
import { DirectionalLight } from "three";
import { avatar, stage } from "./models.js";
import { showPose } from "./rig.js";

// Share lighting, pose and framing so the poster and first live frame agree.
function portraitStage(canvas, look) {
  const { scene, cam, sun, renderer, dispose } = stage(canvas);
  try {
    const model = avatar(scene, look);
    model.g.rotation.y = -0.2;
    showPose(model, "Idle", 0.8);
    const rim = new DirectionalLight(0xffdda3, 3);
    rim.position.set(3, 4, -4);
    scene.add(rim);
    sun.position.set(-3, 6, 5);
    cam.fov = 33;
    cam.position.set(0, 1.42, 4.28);
    cam.lookAt(0, 1.09, 0);
    cam.updateProjectionMatrix();
    return { model, renderer, scene, cam, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}

export function lineup(look) {
  const canvas = document.createElement("canvas");
  canvas.className = "preview";
  canvas.style.cssText = "position:fixed;left:-600px;width:512px;height:832px";
  document.body.append(canvas);
  try {
    const { scene, cam, renderer, dispose } = portraitStage(canvas, look);
    try {
      renderer.setPixelRatio(1);
      renderer.setSize(512, 832);
      renderer.render(scene, cam);
      return canvas.toDataURL("image/webp", 0.9);
    } finally {
      dispose();
    }
  } finally {
    canvas.remove();
  }
}

export async function animatePortrait(canvas, look, signal) {
  if (signal.aborted) return;
  await loadSkin(look.skin, look.gun);
  if (signal.aborted) return;
  const { scene, cam, renderer, model, dispose } = portraitStage(canvas, look);
  let elapsed = 0,
    last = 0,
    turn = 0,
    drag = null;
  const options = { signal };
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary) return;
      canvas.setPointerCapture(e.pointerId);
      drag = e.clientX;
    },
    options,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (drag === null || !canvas.hasPointerCapture(e.pointerId)) return;
      turn += (e.clientX - drag) * 0.012;
      drag = e.clientX;
    },
    options,
  );
  canvas.addEventListener(
    "lostpointercapture",
    () => {
      drag = null;
    },
    options,
  );
  function frame(ms) {
    if (document.hidden || isMobilePortrait()) {
      last = 0;
      return;
    }
    elapsed += last ? Math.min(0.06, (ms - last) / 1000) : 0;
    last = ms;
    // Fit the same 512:832 portrait even on narrow screens.
    cam.fov =
      (2 *
        Math.atan(
          Math.tan((33 * Math.PI) / 360) * Math.max(1, 512 / 832 / cam.aspect),
        ) *
        180) /
      Math.PI;
    cam.updateProjectionMatrix();
    model.g.rotation.y = -0.2 + turn + 0.085 * Math.sin(elapsed * 0.86);
    showPose(model, "Idle", 0.8 + elapsed);
    renderer.render(scene, cam);
    canvas.classList.add("live");
  }
  signal.addEventListener(
    "abort",
    () => {
      canvas.classList.remove("live");
      dispose();
    },
    { once: true },
  );
  renderer.setAnimationLoop(frame);
}
