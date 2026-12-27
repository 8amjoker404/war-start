import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { RotateCw, Smartphone, Maximize } from "lucide-react";
import {
  isMobilePortrait,
  portraitQuery,
  requestLandscape,
} from "../game/landscape.js";
import "./MobileFrame.css";

function subscribe(listener) {
  const query = window.matchMedia(portraitQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export default function MobileFrame({ children }) {
  const portrait = useSyncExternalStore(
    subscribe,
    isMobilePortrait,
    () => false,
  );
  const [requesting, setRequesting] = useState(false);
  const heading = useRef();
  useEffect(() => {
    if (!portrait) return;
    const previous = document.activeElement;
    if (document.pointerLockElement) document.exitPointerLock();
    heading.current?.focus({ preventScroll: true });
    return () => {
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [portrait]);
  async function rotate() {
    setRequesting(true);
    await requestLandscape();
    setRequesting(false);
  }
  const canRequest =
    document.fullscreenEnabled ||
    typeof window.screen.orientation?.lock === "function";
  return (
    <div className="game-viewport">
      <div
        className="game-content"
        inert={portrait}
        aria-hidden={portrait || undefined}
      >
        {children}
      </div>
      {portrait && (
        <section
          className="rotate-screen"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="rotate-title"
          aria-describedby="rotate-description"
        >
          <span className="rotate-brand">
            WAR START <span>WARRI, NIGERIA</span>
          </span>
          <div className="rotate-device" aria-hidden="true">
            <Smartphone strokeWidth={1.5} />
            <RotateCw className="rotate-arrow" />
          </div>
          <span className="rotate-eyebrow">GET READY TO PLAY</span>
          <h1 id="rotate-title" ref={heading} tabIndex={-1}>
            Turn your phone
            <br />
            <span>sideways.</span>
          </h1>
          <p id="rotate-description">
            War Start plays in landscape.
            <br />
            Rotate your device to continue.
          </p>
          {canRequest && (
            <button
              className="rotate-button"
              onClick={rotate}
              disabled={requesting}
            >
              <Maximize size={20} />
              {requesting ? "Opening…" : "Go landscape"}
            </button>
          )}
          <p className="rotate-tip">
            Still upright? Turn off your device’s rotation lock.
          </p>
        </section>
      )}
    </div>
  );
}
