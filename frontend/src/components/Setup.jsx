import { hasCustomRig } from "../game/catalog";
import { names, shirts, shorts } from "../game/characters";
import { useState } from "react";
import { poses } from "../game/rig";
import {
  Download,
  ChevronLeft,
  ChevronRight,
  Check,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { outfits, level } from "../game/career";
import Preview from "./Preview";
import "./Setup.css";

const styles = {
  body: ["#e9ad44", "#ca3224", "#ffdda0", "#267e69"],
  legs: ["#25465a", "#a52721", "#e9d7b9", "#353f72"],
};
export default function Setup({ look, change, play }) {
  const [closeUp, setCloseUp] = useState(false);
  const [pose, setPose] = useState("Idle");
  const [saving, save] = useState(false);
  const [error, setError] = useState(false);
  async function download() {
    save(true);
    setError(false);
    try {
      const { characterFile } = await import("../game/export");
      const data = await characterFile(look);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([data], { type: "model/gltf-binary" }),
      );
      link.download = names[look.skin] + ".glb";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      setError(true);
    } finally {
      save(false);
    }
  }
  const xp = Number(localStorage.warStartXP || 0);
  const rank = level(xp);
  function cycle(key, n) {
    const count = styles[key].length;
    change({
      ...look,
      [key]: (look[key] + count + n) % count,
      outfit: 0,
    });
  }
  return (
    <section className="setup">
      <Preview look={look} pose={pose} closeUp={closeUp} />
      <button className="portraitZoom" onClick={() => setCloseUp((v) => !v)}>
        {closeUp ? <ZoomOut size={17} /> : <ZoomIn size={17} />}
        {closeUp ? "Full body" : "Close-up"}
      </button>
      <div className="inspect">
        <select
          aria-label="Preview animation"
          value={pose}
          onChange={(e) => setPose(e.target.value)}
        >
          {poses.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <button disabled={saving} onClick={download}>
          <Download size={16} /> {saving ? "Saving…" : error ? "Retry" : "GLB"}
        </button>
      </div>
      <div className="customize">
        <small>PICK YOUR PLAYER</small>
        <h1>
          CHOOSE <b>PLAYER</b>
        </h1>
        <div className="sex">
          {names.map((name, i) => (
            <button
              key={name}
              aria-pressed={look.skin === i}
              onClick={() => change({ ...look, skin: i, body: 0, legs: 0 })}
            >
              {name}
            </button>
          ))}
        </div>
        {hasCustomRig(look.skin) && <p>{names[look.skin]}’s original outfit</p>}
        {!hasCustomRig(look.skin) &&
          Object.entries(styles).map(([key, colors]) => (
            <div className="customRow" key={key}>
              <button
                aria-label={"Previous " + key}
                onClick={() => cycle(key, -1)}
              >
                <ChevronLeft />
              </button>
              <i
                style={{
                  background: look.outfit
                    ? outfits[look.outfit][key === "body" ? "base" : "legs"]
                    : !look[key]
                      ? (key === "body" ? shirts : shorts)[look.skin]
                      : colors[look[key]],
                }}
              />
              {key === "body" ? "Shirt" : "Shorts"}
              <button aria-label={"Next " + key} onClick={() => cycle(key, 1)}>
                <ChevronRight />
              </button>
            </div>
          ))}
      </div>
      <div className="kits">
        <div>
          Level {rank} <span>{xp % 100} / 100 XP</span>
        </div>
        <progress max="100" value={xp % 100} />
        {!hasCustomRig(look.skin) &&
          outfits.map((kit, i) => (
            <button
              key={kit.name}
              disabled={rank < kit.level}
              aria-pressed={i === look.outfit}
              onClick={() => change({ ...look, outfit: i, body: 0, legs: 0 })}
            >
              <i style={{ background: kit.trim || "#ff5935" }} />
              {kit.name}
              {rank < kit.level && <span>Lv {kit.level}</span>}
            </button>
          ))}
      </div>
      <div className="ready">
        <button onClick={play}>
          Done <Check strokeWidth={3.5} />
        </button>
      </div>
    </section>
  );
}
