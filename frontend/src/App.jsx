import { useState, useEffect, useRef } from "react";
import {
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  CircleHelp,
  Skull,
  Users,
  X,
  Menu,
  Heart,
  ArrowUp,
  Footprints,
  ArrowDown,
  MoveDown,
} from "lucide-react";
import { startRound, unlock } from "./game/round";
import "@fontsource/anton/400.css";
import "./App.css";

import Setup from "./components/Setup";
import Workshop from "./components/Workshop";
import { names } from "./game/characters";
import { designs, finishes } from "./game/toys";
function Match({ look, finish, menu, help }) {
  const canvas = useRef(),
    controls = useRef();
  const [hud, update] = useState({});
  useEffect(() => {
    let stop;
    const frame = requestAnimationFrame(() => {
      stop = startRound(canvas.current, controls.current, look, update, finish);
    });
    return () => {
      cancelAnimationFrame(frame);
      stop?.();
    };
  }, [look, finish]);
  return (
    <section ref={controls} className="match">
      <canvas ref={canvas} />
      <div className="stats">
        <Users />
        {hud.count || 1} / 8 <span />{" "}
        {Array.from({ length: 3 }, (_, i) => (
          <Heart size={19} key={i} fill={i < hud.hp ? "#ffbf28" : "none"} />
        ))}
      </div>
      <button className="icon menu" aria-label="Match menu" onClick={menu}>
        <Menu />
      </button>
      {hud.wait !== 0 ? (
        <div className="wait">
          <small>THE COMPOUND · WARRI, NIGERIA</small>
          <h2>{hud.wait ? "Starting in " + hud.wait : "Getting ready…"}</h2>
          {hud.wait > 0 && <p>Explore the compound · Tagging starts at zero</p>}
        </div>
      ) : (
        <>
          <div className={"sight " + (hud.hit ? "hit" : "")}>+</div>
          {hud.hurt && <div className="hurt" />}
          {hud.message && <strong className="notice">{hud.message}</strong>}
          <div className="hint">
            {hud.vault
              ? "Space · Vault window"
              : hud.lock
                ? "WASD Move   /   Shift Run   /   Space Jump   /   C Crouch   /   Z Prone   /   V View"
                : "Click to aim · Click again to fire"}
          </div>
        </>
      )}
      <div className="mobile">
        <div className="stick" data-key="stick">
          <i />
        </div>
        <button data-key="fire" disabled={hud.wait !== 0}>
          POW
        </button>
        <button data-key="Space">
          <ArrowUp />
        </button>
        <button data-key="KeyC">
          <ArrowDown />
        </button>
        <button data-key="KeyZ">
          <MoveDown />
        </button>
        <button data-key="KeyV">
          <Footprints />
        </button>
      </div>
      {help && <div className="cover" />}
    </section>
  );
}
export default function App() {
  const [look, pick] = useState(() => {
      const {
        skin = 1,
        body = 0,
        legs = 0,
        outfit = 0,
        gun = 1,
        finish = 0,
      } = JSON.parse(localStorage.warLook || "null") || {};
      return {
        skin: names[skin] ? skin : 1,
        body,
        legs,
        outfit,
        gun: designs[gun] ? gun : 1,
        finish: finishes[finish] ? finish : 0,
      };
    }),
    [sound, toggle] = useState(() => localStorage.muted !== "yes"),
    [screen, set] = useState("home"),
    [help, open] = useState(false),
    [full, expand] = useState(false),
    [round, next] = useState(0);
  const playing = screen === "match";
  useEffect(() => {
    function change() {
      expand(!!document.fullscreenElement);
    }
    function key(e) {
      if (e.key === "Escape") open(false);
    }
    document.addEventListener("fullscreenchange", change);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("fullscreenchange", change);
      document.removeEventListener("keydown", key);
    };
  }, []);
  function change(value) {
    pick(value);
    localStorage.warLook = JSON.stringify(value);
  }
  function play() {
    unlock();
    next((n) => n + 1);
    set("match");
    open(false);
  }
  function leave() {
    open(false);
    set("home");
  }
  function mute() {
    localStorage.muted = sound ? "yes" : "no";
    toggle(!sound);
  }
  return (
    <main
      className={screen === "home" || screen === "workshop" ? "studio" : ""}
    >
      {playing ? (
        <Match
          key={round}
          look={look}
          finish={set}
          menu={() => open(true)}
          help={help}
        />
      ) : (
        <>
          <header>
            <div className="location">
              <i>
                <Skull strokeWidth={3} />
              </i>{" "}
              WAR START <span className="city">Warri, Nigeria</span>
            </div>
            <nav>
              <button
                className="icon"
                onClick={mute}
                aria-label={sound ? "Mute" : "Enable sound"}
              >
                {sound ? <Volume2 /> : <VolumeX />}
              </button>
              <button
                className="icon"
                onClick={() => open(true)}
                aria-label="How to play"
              >
                <CircleHelp />
              </button>
              {document.fullscreenEnabled && (
                <button
                  className="icon"
                  onClick={() =>
                    full
                      ? document.exitFullscreen()
                      : document.documentElement.requestFullscreen()
                  }
                  aria-label="Fullscreen"
                >
                  {full ? <Minimize /> : <Maximize />}
                </button>
              )}
            </nav>
          </header>
          {screen === "home" ? (
            <Setup look={look} change={change} play={() => set("workshop")} />
          ) : screen === "workshop" ? (
            <Workshop look={look} change={change} back={leave} play={play} />
          ) : (
            <article>
              <h2>{screen.rank === 1 ? "You won!" : "Tagged out"}</h2>
              <p>
                #{screen.rank} of 8 · {screen.tags} tagged out · +
                {screen.gained} XP
              </p>
              <button className="play" onClick={play}>
                Play again
              </button>
              <button onClick={() => set("workshop")}>Change toy</button>
              <button onClick={leave}>Back to lobby</button>
            </article>
          )}
        </>
      )}
      {help && (
        <div className="modal">
          <article role="dialog">
            <button
              className="close"
              aria-label="Close"
              onClick={() => open(false)}
            >
              <X />
            </button>
            <h2>How to play</h2>
            <p>
              Pick a player, then choose a wooden toy and binding color in the
              workshop. Drag to inspect it. Both designs play the same.
            </p>
            <p>
              Explore for 30 seconds, then face seven bots in a local round.
              Three hits and you’re out. Last player standing wins.
            </p>
            <p>
              Move with WASD or arrows. Hold Shift to run. Click the scene to
              aim with the mouse, then click to fire. Esc releases the mouse.
            </p>
            <p>
              C crouches, Z lies down and V changes view. Stand and face a
              nearby window to vault with Space, or use Space to jump.
            </p>
            <p>
              On touch, drag the stick to move, swipe to look and hold POW to
              fire. Play in landscape.
            </p>
            {playing && (
              <p>
                The round keeps running.{" "}
                <button onClick={mute}>
                  {sound ? "Mute" : "Enable sound"}
                </button>
              </p>
            )}
            <button className="play" onClick={() => open(false)}>
              {playing ? "Resume" : "Got it"}
            </button>
            {playing && <button onClick={leave}>Leave match</button>}
          </article>
        </div>
      )}
    </main>
  );
}
