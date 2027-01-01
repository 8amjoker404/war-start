import Loader from "./Loader";
import { useRef, useEffect, useState } from "react";
import * as T from "three";
import { showPose } from "../game/rig";
import { stage, avatar, part } from "../game/models";
import { isMobilePortrait } from "../game/landscape.js";

export default function Preview({ look, pose, closeUp }) {
  const [ready, setReady] = useState(false);
  const ref = useRef();
  const current = useRef(pose);
  const zoom = useRef(closeUp);
  useEffect(() => {
    zoom.current = closeUp;
  }, [closeUp]);
  useEffect(() => {
    current.current = pose;
  }, [pose]);
  useEffect(() => {
    const el = ref.current;
    const { renderer, scene, cam, dispose, sun } = stage(el);
    const model = avatar(scene, look);
    const headPosition = new T.Vector3();
    const disc = new T.CylinderGeometry(0.5, 0.5, 1, 12);
    for (const [y, r, h, c] of [
      [-0.21, 2.19, 0.18, "#102826"],
      [-0.105, 2.21, 0.06, "#ffd55b"],
      [-0.051, 2.14, 0.095, "#296055"],
      [0.006, 1.49, 0.037, "#19463d"],
    ]) {
      const base = part(scene, c, 0, y, 0, r, h, r, disc);
      if (c === "#ffd55b")
        base.material = new T.MeshBasicMaterial({ color: c });
    }
    const shade = new T.Mesh(
      new T.CircleGeometry(0.47, 48),
      new T.MeshBasicMaterial({
        color: 0x170f05,
        transparent: true,
        opacity: 0.28,
      }),
    );
    shade.rotation.x = -Math.PI / 2;
    shade.scale.y = 0.58;
    shade.position.y = 0.026;
    scene.add(shade);
    const rim = new T.DirectionalLight(0xffdda3, 3);
    rim.position.set(3, 4, -4);
    scene.add(rim);
    sun.position.set(-3, 6, 5);
    cam.fov = 33;
    cam.updateProjectionMatrix();
    let turn = -0.08,
      prev = 0;
    el.onpointerdown = (e) => {
      prev = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (el.hasPointerCapture(e.pointerId)) {
        turn += (e.clientX - prev) * 0.014;
        prev = e.clientX;
      }
    };
    el.onkeydown = (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        turn += e.key === "ArrowLeft" ? -0.32 : 0.32;
      }
    };
    let first = true;
    renderer.setAnimationLoop((ms) => {
      if (isMobilePortrait()) return;
      const jumping = current.current === "Jump" || current.current === "Win";
      cam.position.set(
        0,
        current.current === "Prone" ? 3.65 : 2.05,
        Math.max(jumping ? 5.85 : 5.05, 4.25 / cam.aspect),
      );
      cam.lookAt(0, jumping ? 1.26 : 1.03, 0);
      model.g.rotation.y = turn + Math.sin(ms * 0.00086) * 0.055;
      model.g.position.y = 0.035;
      showPose(model, current.current, ms / 1000);
      if (zoom.current) {
        model.rig.head.getWorldPosition(headPosition);
        cam.position.copy(headPosition);
        cam.position.y += 0.12;
        cam.position.z += Math.max(2.25, 2.35 / cam.aspect);
        cam.lookAt(headPosition.x, headPosition.y - 0.065, headPosition.z);
      }
      renderer.render(scene, cam);
      if (first) {
        first = false;
        setReady(true);
      }
    });
    return () => {
      el.onpointerdown = el.onpointermove = el.onkeydown = null;
      dispose();
    };
  }, [look]);
  return (
    <>
      {!ready && <Loader />}
      <canvas
        ref={ref}
        tabIndex={0}
        className="preview"
        aria-label="Rotate character by dragging or using the arrow keys"
      />
    </>
  );
}
