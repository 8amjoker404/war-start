import Loader from "./components/Loader";
import { lazy, Suspense } from "react";
import Home from "./components/Home";
import "./components/Setup.css";
import "./components/Workshop.css";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  Clapperboard,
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
  View,
  Crosshair,
  ArrowDown,
  MoveDown,
} from "lucide-react";
import { soundContext, useMusic } from "./game/music";

import "@fontsource/anton/400.css";
import "./App.css";

import { names, designs, finishes, portraitKey } from "./game/catalog";
const FeelSettings = lazy(() => import("./components/FeelSettings"));
import { requestLandscape } from "./game/landscape.js";
function Match({ startRound, look, finish, menu, help }) {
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
  }, [look, finish, startRound]);
  return (
    <section ref={controls} className="match">
      <canvas ref={canvas} />
      {hud.wait == null ? (
        <Loader />
      ) : hud.ending ? (
        <div className={"final-shot " + hud.ending} role="status">
          <div>
            <small>
              {hud.ending === "win"
                ? "LAST PLAYER STANDING"
                : "TAGGED BY " + hud.attacker}
            </small>
            <h2>{hud.ending === "win" ? "You win!" : "Tagged out!"}</h2>
          </div>
        </div>
      ) : (
        <>
          <div className="stats">
            <Users />
            {hud.count || 1} / 8 <span />{" "}
            {Array.from({ length: 3 }, (_, i) => (
              <Heart size={19} key={i} fill={i < hud.hp ? "#ffbf28" : "none"} />
            ))}
            <span />
            <Crosshair size={17} />
            {hud.tags || 0}
          </div>
          <button className="icon menu" aria-label="Match menu" onClick={menu}>
            <Menu />
          </button>
          {hud.metrics && <div className="metrics">{hud.metrics}</div>}
          <div
            key={hud.lastShot}
            aria-hidden="true"
            className={[
              "sight",
              hud.focus && "focused",
              hud.hit && "hit",
              hud.lastShot && "fired",
              hud.sprint && "running",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <i />
            <i />
            <i />
            <i />
          </div>
          {hud.wait !== 0 ? (
            hud.wait > 0 && hud.wait <= 3 ? (
              <div key={hud.wait} className="count-in">
                {hud.wait}
              </div>
            ) : (
              <div className="wait">
                <small>THE COMPOUND · WARRI, NIGERIA</small>
                <h2>Starting in {hud.wait}</h2>
                {hud.wait > 0 && (
                  <p>Explore the compound · Tagging starts at zero</p>
                )}
              </div>
            )
          ) : (
            <>
              {hud.incoming?.map(({ id, angle }) => (
                <div
                  key={id}
                  className="bearing"
                  style={{
                    transform: "translate(-50%,-50%) rotate(" + angle + "deg)",
                  }}
                />
              ))}
              {hud.hurt && <div key={"hurt" + hud.lastHurt} className="hurt" />}
              {hud.message && (
                <strong key={"notice" + hud.lastHit} className="notice">
                  {hud.message}
                </strong>
              )}
              <div
                className={
                  "hint" + (hud.lock && !hud.vault ? " transient" : "")
                }
              >
                {hud.vault
                  ? "Space · Vault window"
                  : hud.lock
                    ? "Right click · Aim   /   Q · Shoulder   /   V · View"
                    : "Click to capture mouse · Left click to fire"}
              </div>
            </>
          )}
          <div className={"mobile" + (hud.sprint ? " sprint" : "")}>
            <div className="stick" data-key="stick">
              <i />
            </div>
            <button data-key="fire" disabled={hud.wait !== 0}>
              POW
            </button>
            <button
              className="aim-toggle"
              data-key="focus"
              aria-label="Focus aim"
              aria-pressed={!!hud.focus}
            >
              <Crosshair />
            </button>
            {hud.third && (
              <button
                className="swap"
                data-key="KeyQ"
                aria-label="Switch shoulder"
              >
                {hud.shoulder === 1 ? "R" : "L"}
              </button>
            )}
            <button aria-label={hud.vault ? "Vault" : "Jump"} data-key="Space">
              {hud.vault ? <b>Vault</b> : <ArrowUp />}
            </button>
            <button aria-label="Crouch" data-key="KeyC">
              <ArrowDown />
            </button>
            <button aria-label="Lie down" data-key="KeyZ">
              <MoveDown />
            </button>
            <button aria-label="Switch camera" data-key="KeyV">
              <View />
            </button>
          </div>
        </>
      )}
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
  const [game, loaded] = useState(null);
  const [loading, status] = useState(null);
  const request = useRef(0);
  const editing = screen === "player" || screen === "workshop";
  useMusic(screen, sound);
  async function prepare(destination, selection = look) {
    const id = ++request.current;
    const menu = destination === "player" || destination === "workshop";
    if (!menu) soundContext();
    status({ destination, selection });
    try {
      const runtime = game || (await import("./game/runtime.js"));
      if (id !== request.current) return;
      if (menu) await runtime.loadSkin(selection.skin, selection.gun);
      else {
        runtime.unlock();
        await runtime.loadCharacters();
      }
      if (id !== request.current) return;
      if (destination === "story" || destination === "match")
        next((n) => n + 1);
      loaded(runtime);
      if (selection !== look) change(selection);
      status(null);
      set(destination);
    } catch (error) {
      console.error(error);
      if (id === request.current)
        status({ destination, selection, error: true });
    }
  }
  function done() {
    if (look.body || look.legs || look.outfit || look.finish) {
      try {
        localStorage.setItem("warPortrait", game.lineup(look));
        localStorage.setItem("warPortraitKey", portraitKey(look));
      } catch (error) {
        console.warn("Using default player preview", error);
      }
    }
    leave();
  }
  const playing = screen === "match";
  const finishMatch = useCallback((result) => {
    if (
      result.rank === 1 &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      set({ epilogue: result });
    else set(result);
    open(false);
  }, []);
  const finishStory = useCallback(() => {
    set((current) =>
      current === "story"
        ? "match"
        : current === "replay"
          ? "home"
          : current.epilogue || current,
    );
  }, []);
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
    if (window.matchMedia("(any-pointer: coarse)").matches)
      void requestLandscape();

    const showStory =
      round === 0 &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    prepare(showStory ? "story" : "match");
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
  if (screen === "story" || screen === "replay" || screen.epilogue) {
    return (
      <main>
        <game.Story
          sound={sound}
          mute={mute}
          look={look}
          epilogue={!!screen.epilogue}
          finish={finishStory}
        />
      </main>
    );
  }
  return (
    <main className={screen === "home" || editing ? "studio" : ""}>
      <div inert={!!loading} style={{ display: "contents" }}>
        {playing ? (
          <Match
            startRound={game.startRound}
            key={round}
            look={look}
            finish={finishMatch}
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
                {screen === "home" && (
                  <button
                    className="icon"
                    aria-label="Watch street story"
                    title="Watch street story"
                    onClick={() => {
                      prepare("replay");
                    }}
                  >
                    <Clapperboard />
                  </button>
                )}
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
                        ? document.exitFullscreen().catch(() => {})
                        : requestLandscape()
                    }
                    aria-label="Fullscreen"
                  >
                    {full ? <Minimize /> : <Maximize />}
                  </button>
                )}
              </nav>
            </header>
            {screen === "home" ? (
              <Home look={look} loadout={() => prepare("player")} play={play} />
            ) : editing ? (
              <>
                <div className="loadout-tabs" role="group" aria-label="Loadout">
                  <button
                    aria-pressed={screen === "player"}
                    onClick={() => set("player")}
                  >
                    Character
                  </button>
                  <button
                    aria-pressed={screen === "workshop"}
                    onClick={() => set("workshop")}
                  >
                    Toy guns
                  </button>
                </div>
                {screen === "player" ? (
                  <game.Setup
                    look={look}
                    change={(value) =>
                      value.skin === look.skin
                        ? change(value)
                        : prepare("player", value)
                    }
                    play={done}
                  />
                ) : (
                  <game.Workshop
                    look={look}
                    change={(value) =>
                      value.gun === 2 && look.gun !== 2
                        ? prepare("workshop", value)
                        : change(value)
                    }
                    play={done}
                  />
                )}
              </>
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
                <button onClick={() => prepare("player")}>Loadout</button>
                <button onClick={leave}>Back to lobby</button>
              </article>
            )}
          </>
        )}
      </div>
      {loading && (
        <Loader
          retry={
            loading.error
              ? () => prepare(loading.destination, loading.selection)
              : undefined
          }
        />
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
            <Suspense fallback={<Loader compact />}>
              <FeelSettings />
            </Suspense>
            <p>
              Open Loadout to choose a player, wooden toy and binding color.
              Select Done, then Start. Drag to inspect it. All toys play the
              same.
            </p>
            <p>
              Explore for 30 seconds, then face seven bots in a local round.
              Three hits and you’re out. Last player standing wins.
            </p>
            <p>
              Move with WASD or arrows. Hold Shift to run. Click the scene to
              capture the mouse. Hold right click to aim and left click to fire.
              Q switches shoulders. Esc releases the mouse.
            </p>
            <p>
              C crouches, Z lies down and V changes view. Stand and face a
              nearby window to vault with Space, or use Space to jump.
            </p>
            <p>
              On touch, push the stick farther to sprint. Swipe to look or drag
              POW to aim while firing. Tap the crosshair to focus and L/R to
              switch shoulders. The red arrows show where hits came from.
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
