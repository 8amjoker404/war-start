import { WebSocketServer } from "ws";
import { attach } from "../backend/server.js";
const setup = (server) => {
  if (server.httpServer) attach(server.httpServer, WebSocketServer);
};
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    {
      name: "war-start",
      configureServer: setup,
      configurePreviewServer: setup,
    },
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
});
