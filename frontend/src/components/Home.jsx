import { useEffect, useRef } from "react";
import { Backpack, Play } from "lucide-react";
import { names, designs, portraitKey, hasCustomRig } from "../game/catalog.js";
import "./Home.css";

export default function Home({ look, play, loadout }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let controller;
    function sync() {
      controller?.abort();
      if (motion.matches) return;
      controller = new AbortController();
      const { signal } = controller;
      import("../game/lineup.js")
        .then(({ animatePortrait }) => animatePortrait(el, look, signal))
        .catch((error) => {
          if (!signal.aborted)
            console.warn("Using still player preview", error);
        });
    }
    motion.addEventListener("change", sync);
    sync();
    return () => {
      motion.removeEventListener("change", sync);
      controller?.abort();
    };
  }, [look]);
  const name = names[look.skin];
  const portrait =
    localStorage.warPortraitKey === portraitKey(look) &&
    localStorage.warPortrait;
  return (
    <section className="home" aria-label="Lobby">
      <div className="podium">
        <canvas ref={canvas} className="preview" aria-hidden="true" />
        <img
          src={
            portrait ||
            "/lineup/" +
              look.skin +
              "-" +
              look.gun +
              ".webp" +
              (hasCustomRig(look.skin) ? "?grip=2" : "")
          }
          alt={name + " with " + designs[look.gun].name}
          draggable="false"
        />
      </div>
      <div className="home-kit">
        <h1>{name}</h1>
        <span>{designs[look.gun].name}</span>
        <button onClick={loadout}>
          <Backpack /> Loadout
        </button>
      </div>
      <div className="ready">
        <button onClick={play}>
          Start <Play fill="currentColor" />
        </button>
      </div>
    </section>
  );
}
