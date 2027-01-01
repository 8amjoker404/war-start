import { useState } from "react";
import { defaults, preferences } from "../game/gameFeel.js";

export default function FeelSettings() {
  const [values, set] = useState(preferences);
  function save(next) {
    localStorage.setItem("warFeel", JSON.stringify(next));
    set(next);
    window.dispatchEvent(new Event("war-feel"));
  }
  return (
    <fieldset className="feel-settings">
      <legend>Camera & controls</legend>
      {Object.entries({
        mouse: "Mouse",
        touch: "Touch",
        focus: "Aim speed",
        fov: "Field of view",
      }).map(([key, label]) => (
        <label key={key}>
          {label}
          <input
            aria-label={label}
            type="range"
            min={key === "fov" ? 60 : 20}
            max={key === "fov" ? 85 : key === "focus" ? 100 : 200}
            step={key === "fov" ? 1 : 5}
            value={values[key]}
            onChange={(e) => save({ ...values, [key]: Number(e.target.value) })}
          />
          <output>
            {values[key]}
            {key === "fov" ? "°" : "%"}
          </output>
        </label>
      ))}
      <label>
        <input
          type="checkbox"
          checked={values.metrics}
          onChange={(e) => save({ ...values, metrics: e.target.checked })}
        />{" "}
        Show performance
      </label>
      <button onClick={() => save(defaults)}>Reset controls</button>
    </fieldset>
  );
}
