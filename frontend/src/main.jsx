import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./fonts.js";
import App from "./App.jsx";

import MobileFrame from "./components/MobileFrame.jsx";

const root = createRoot(document.getElementById("root"));
root.render(
  <StrictMode>
    <MobileFrame>
      <App />
    </MobileFrame>
  </StrictMode>,
);
