export const portraitQuery =
  "(any-pointer: coarse) and (orientation: portrait)";

export function isMobilePortrait() {
  return (
    typeof window !== "undefined" && window.matchMedia(portraitQuery).matches
  );
}

// Fullscreen and orientation locking both depend on browser/device support.
// A rejected request leaves the rotate screen available as the fallback.
export async function requestLandscape() {
  try {
    if (document.fullscreenEnabled && !document.fullscreenElement)
      await document.documentElement.requestFullscreen();
  } catch {
    // A browser can disallow fullscreen even when it exposes the API.
  }
  try {
    if (window.matchMedia("(any-pointer: coarse)").matches)
      await window.screen.orientation?.lock?.("landscape");
  } catch {
    // Physical rotation remains available when orientation locking is denied.
  }
}

// Keep gameplay deadlines and animation time on the same clock while paused.
export function createActiveClock(paused, readTime = () => performance.now()) {
  let pausedAt = null;
  let skipped = 0;
  return () => {
    const realTime = readTime();
    if (paused()) {
      pausedAt ??= realTime;
      return pausedAt - skipped;
    }
    if (pausedAt !== null) {
      skipped += realTime - pausedAt;
      pausedAt = null;
    }
    return realTime - skipped;
  };
}
