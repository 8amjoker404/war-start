import Loader from "./Loader";
import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { playStory } from "../game/story";
import { storyAudio } from "../game/round";
import "./Story.css";

export default function Story({ look, epilogue, finish, sound, mute }) {
  const canvas = useRef();
  const [ready, setReady] = useState(false);
  const [line, setLine] = useState();
  useEffect(() => {
    const stop = playStory(
      canvas.current,
      look,
      epilogue,
      storyAudio,
      setLine,
      finish,
      () => setReady(true),
    );
    const skip = (e) => {
      if (e.code === "Escape") finish();
    };
    window.addEventListener("keydown", skip);
    return () => {
      window.removeEventListener("keydown", skip);
      stop();
    };
  }, [look, epilogue, finish]);
  return (
    <section className="street-film">
      <canvas ref={canvas} />
      {!ready && <Loader />}
      {line &&
        (line[0] > 91 ? (
          <h1>
            WAR <span>START</span>
          </h1>
        ) : line.length === 4 ? (
          <p key={line[0]}>
            {line[2] && <b>{line[2]} </b>}
            {line[3]}
          </p>
        ) : (
          <h2 key={line[0]}>{line[2]}</h2>
        ))}
      <button
        className="film-sound"
        aria-label={sound ? "Mute" : "Enable sound"}
        onClick={mute}
      >
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
      <button onClick={finish}>Skip ››</button>
    </section>
  );
}
