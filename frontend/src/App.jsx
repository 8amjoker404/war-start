import { useState, useEffect, useRef } from "react";
import {
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Gamepad2,
  Play,
  MapPin,
  Users,
  Check,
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

const cast = ["Tobi", "Ada", "Chidi", "Seyi"];
const photos = ["-t", "-g", "-yb", ""];
function Match({ skin, finish, menu, help }) {
  const canvas = useRef(),
    controls = useRef();
  const [hud, update] = useState({});
  useEffect(() => {
    let stop;
    const frame = requestAnimationFrame(() => {
      stop = startRound(canvas.current, controls.current, skin, update, finish);
    });
    return () => {
      cancelAnimationFrame(frame);
      stop?.();
    };
  }, [skin, finish]);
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
          <small>THE COMPOUND</small>
          <h2>{hud.wait ? "Starting in " + hud.wait : "Connecting…"}</h2>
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
  const [skin, pick] = useState(() => Number(localStorage.playerSkin) || 0),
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
    <main>
      {playing ? (
        <Match
          key={round}
          skin={skin}
          finish={set}
          menu={() => open(true)}
          help={help}
        />
      ) : (
        <>
          <header>
            <div className="location">
              <i /> LAGOS, NIGERIA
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
                <Gamepad2 />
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
            <section className="home">
              <h1>
                WAR<b>START</b>
              </h1>
              <div className="select">
                <small>CHOOSE YOUR PLAYER</small>
                <span>{cast[skin]}</span>
              </div>
              <div className="players">
                {cast.map((name, i) => (
                  <button
                    key={name}
                    title={name}
                    aria-label={name}
                    aria-pressed={i === skin}
                    onClick={() => {
                      pick(i);
                      localStorage.playerSkin = i;
                    }}
                  >
                    <img src={"/charater" + photos[i] + ".jpeg"} alt="" />
                    {i === skin && <Check strokeWidth={4} />}
                  </button>
                ))}
              </div>
              <button className="play" onClick={play}>
                <Play fill="currentColor" />
                PLAY NOW
              </button>
              <div className="mode">
                <MapPin />
                The Compound <i /> <Users />8 players
              </div>
            </section>
          ) : (
            <article>
              <h2>
                {screen.error
                  ? "Connection lost"
                  : screen.rank === 1
                    ? "You won!"
                    : "Tagged out"}
              </h2>
              <p>
                {screen.error
                  ? "Check your connection to the match server."
                  : "#" +
                    screen.rank +
                    " of 8 · " +
                    screen.tags +
                    " tagged out"}
              </p>
              <button className="play" onClick={play}>
                Play again
              </button>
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
              Join during the 30-second countdown. Bots fill spare spots. Three
              hits and you’re out. Last player standing wins.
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
