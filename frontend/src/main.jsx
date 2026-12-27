import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./fonts.js";
import App from "./App.jsx";
import { loadCharacters } from "./game/characters.js";
import MobileFrame from "./components/MobileFrame.jsx";

const root = createRoot(document.getElementById("root"));
function render(content) {
  root.render(
    <StrictMode>
      <MobileFrame>{content}</MobileFrame>
    </StrictMode>,
  );
}
render(
  <div className="loading-screen" role="status">
    <strong>WAR START</strong>
    <span>Getting the street ready…</span>
    <progress aria-label="Loading War Start" />
  </div>,
);
loadCharacters()
  .then(() => render(<App />))
  .catch((error) => {
    console.error(error);
    render(
      <article>
        <h2>Characters unavailable</h2>
        <button onClick={() => location.reload()}>Retry</button>
      </article>,
    );
  });
