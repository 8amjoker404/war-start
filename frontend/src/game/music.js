import { useEffect } from "react";

let context, track, gain;
export function soundContext() {
  context ??= new AudioContext();
  if (context.state !== "running") context.resume().catch(() => {});
  return context;
}

// Keep the playhead between the wardrobe, workbench and movie. Use Web Audio
// for volume because some phone browsers ignore HTMLMediaElement.volume.
function adjust(level) {
  if (!level) {
    if (track) {
      gain.gain.cancelScheduledValues(context.currentTime);
      gain.gain.value = 0;
      track.pause();
    }
    return;
  }
  const ctx = soundContext();
  if (!track) {
    track = new Audio("/make_your_own_mark.mp3");
    track.loop = true;
    gain = ctx.createGain();
    gain.gain.value = 0;
    ctx.createMediaElementSource(track).connect(gain).connect(ctx.destination);
  }
  gain.gain.setTargetAtTime(level, ctx.currentTime, 0.12);
  if (track.paused) track.play().catch(() => {}); // Retry on the next user gesture.
}

export function useMusic(screen, sound) {
  const movie = screen === "story" || screen === "replay" || !!screen.epilogue;
  const menu =
    screen === "home" || screen === "workshop" || screen === "player";
  const level = !sound ? 0 : movie ? 0.095 : menu ? 0.35 : 0;
  useEffect(() => {
    const sync = () => adjust(document.hidden ? 0 : level);
    const activate = () => {
      if (!track || track.paused || context.state !== "running") sync();
    };
    const events = new AbortController();
    const options = { capture: true, signal: events.signal };
    if (level) {
      window.addEventListener("pointerdown", activate, options);
      window.addEventListener("keydown", activate, options);
      window.addEventListener("click", activate, options);
      document.addEventListener("visibilitychange", sync, options);
    }
    if (track || !level || navigator.userActivation?.hasBeenActive) sync();
    return () => events.abort();
  }, [level]);
  useEffect(() => () => adjust(0), []);
}
