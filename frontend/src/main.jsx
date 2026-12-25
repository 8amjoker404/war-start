import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./fonts.js";
import App from "./App.jsx";
import { loadCharacters } from "./game/characters.js";

const root = createRoot(document.getElementById("root"));
loadCharacters()
  .then(() =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
  .catch((error) => {
    console.error(error);
    root.render(
      <article>
        <h2>Characters unavailable</h2>
        <button onClick={() => location.reload()}>Retry</button>
      </article>,
    );
  });
