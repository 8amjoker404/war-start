import Loader from "./Loader";
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import * as T from "three";
import { stage, wooden, group, part, batch } from "../game/models";
import { designs, finishes } from "../game/toys";
import { names } from "../game/characters";
import { isMobilePortrait } from "../game/landscape.js";

function Bench({ gun, finish, setReady }) {
  const canvas = useRef();
  const selection = useRef();
  useEffect(() => {
    selection.current = { gun, finish };
  }, [gun, finish]);
  const spin = useRef({ yaw: -0.22, tilt: 0.14 });
  useEffect(() => {
    const el = canvas.current;
    const { scene, cam, sun, renderer, dispose } = stage(el);
    sun.position.set(-1, 2, 2);
    sun.intensity = 2.7;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -1.6,
      right: 1.6,
      top: 1.6,
      bottom: -1.6,
      near: 0.1,
      far: 10,
    });
    sun.shadow.normalBias = 0.002;
    sun.shadow.camera.updateProjectionMatrix();
    const rim = new T.DirectionalLight(0xffdb91, 1.9);
    rim.position.set(1, 1, -1);
    scene.add(rim);
    const frame = group(scene);
    const board = part(scene, "#256059", 0, 0, -0.84, 6, 4, 0.06);
    board.receiveShadow = true;
    const peg = new T.CylinderGeometry(0.5, 0.5, 1, 10);
    for (let x = -18; x <= 18; x++)
      for (let y = -11; y <= 11; y++) {
        part(
          frame,
          "#0b3533",
          x * 0.098,
          y * 0.098,
          -0.808,
          0.018,
          0.004,
          0.018,
          peg,
        ).rotation.x = Math.PI / 2;
      }
    for (const s of [-1, 1]) {
      part(frame, "#a45e30", s * 1.12, 0, -0.72, 0.138, 2.4, 0.16);
      part(frame, "#e49d57", s * 1.12, 0, -0.637, 0.107, 2.4, 0.012);
      for (const y of [-0.51, 0.49])
        part(
          frame,
          "#534234",
          s * 1.12,
          y,
          -0.62,
          0.033,
          0.015,
          0.033,
          peg,
        ).rotation.x = Math.PI / 2;
    }
    // Timber bench, a ruler and spare bindings.
    for (let i = 0; i < 11; i++) {
      part(
        frame,
        ["#a25a31", "#af6635", "#c07e49"][i % 3],
        0,
        -0.434,
        -0.7 + i * 0.18,
        5,
        0.09,
        0.175,
      );
      for (let k = 0; k < 7; k++)
        part(
          frame,
          "#925228",
          Math.sin(i + k) * 0.89,
          -0.388,
          -0.78 + i * 0.18 + k * 0.025,
          0.33 + 0.15 * Math.cos(k),
          0.001,
          0.0016,
        );
    }
    part(frame, "#efb04d", -0.63, -0.372, -0.24, 0.73, 0.023, 0.084);
    for (let i = 0; i < 28; i++)
      part(
        frame,
        "#543321",
        -0.95 + i * 0.024,
        -0.359,
        -0.225,
        0.003,
        0.002,
        i % 4 ? 0.022 : 0.047,
      );
    for (let i = 0; i < 3; i++)
      part(
        frame,
        i === 1 ? "#d7a14c" : "#925025",
        0.78,
        -0.36 + i * 0.095,
        -0.42,
        i === 1 ? 0.144 : 0.195,
        i === 1 ? 0.158 : 0.035,
        i === 1 ? 0.144 : 0.195,
        peg,
      );
    batch(frame);
    const pivot = group(scene, 0, 0.058, 0);
    // Keep the room and camera alive when changing the wrap or design.
    const variants = new Map();
    let active;
    function display({ gun, finish }) {
      const key = gun + "-" + finish;
      if (active === key) return;
      if (active) variants.get(active).visible = false;
      if (!variants.has(key)) {
        const toy = wooden(pivot, { gun, finish });
        toy.rotation.y = Math.PI / 2;
        toy.position.x = -0.135;
        toy.traverse((o) => {
          if (o.isMesh) o.castShadow = true;
        });
        variants.set(key, toy);
      }
      active = key;
      variants.get(key).visible = true;
    }
    const s = spin.current;
    let prev;
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      prev = e;
    };
    el.onpointermove = (e) => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      s.yaw += (e.clientX - prev.clientX) * 0.014;
      s.tilt = T.MathUtils.clamp(
        s.tilt + (e.clientY - prev.clientY) * 0.012,
        -1.3,
        1.3,
      );
      prev = e;
    };
    el.onkeydown = (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        s.yaw += e.key === "ArrowLeft" ? -0.26 : 0.26;
      }
    };
    cam.fov = 32;
    cam.updateProjectionMatrix();
    let first = true;
    renderer.setAnimationLoop((ms) => {
      if (isMobilePortrait()) return;
      display(selection.current);
      cam.position.set(0, 0.255, Math.max(1.64, 2.68 / cam.aspect));
      cam.lookAt(0, 0, 0);
      pivot.rotation.set(
        s.tilt,
        s.yaw + 0.065 * Math.sin(ms * 0.001),
        -0.1,
        "YXZ",
      );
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
  }, [setReady]);
  return (
    <canvas
      ref={canvas}
      tabIndex={0}
      aria-label="Rotate the wooden toy with the pointer or arrow keys"
    />
  );
}
export default function Workshop({ look, change, play }) {
  const [ready, setReady] = useState(false);
  const { gun, finish, skin } = look;
  return (
    <section className="workshop">
      {!ready && <Loader />}
      <div className="customize">
        <small>LOADOUT</small>
        <h1>
          PICK YOUR <b>TOY GUN</b>
        </h1>
        <div className="designs">
          {designs.map(({ name }, i) => (
            <button
              key={name}
              aria-pressed={gun === i}
              onClick={() => change({ ...look, gun: i })}
            >
              <span>0{i + 1}</span>
              {name}
              {gun === i && <Check />}
            </button>
          ))}
        </div>
        <div className="binding">
          Binding <span>{finishes[finish].name}</span>
        </div>
        <div className="swatches">
          {finishes.map(({ name, color }, i) => (
            <button
              key={name}
              aria-label={name}
              title={name}
              style={{ background: color }}
              aria-pressed={finish === i}
              onClick={() => change({ ...look, finish: i })}
            >
              {i === finish && <Check />}
            </button>
          ))}
        </div>
      </div>
      <div className="display">
        <Bench gun={gun} finish={finish} setReady={setReady} />
        <div className="benchName">
          {names[skin]}’s {designs[gun].name}
        </div>
      </div>
      <div className="ready">
        <button onClick={play}>
          Done <Check strokeWidth={3.5} />
        </button>
      </div>
      <p>{designs[gun].description}</p>
    </section>
  );
}
