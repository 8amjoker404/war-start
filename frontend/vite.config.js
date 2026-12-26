import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig, loadEnv } from "vite";

// Render metadata into the HTML so link preview crawlers never need WebGL or JS.
function discovery(env) {
  const host =
    env.VITE_SITE_URL ||
    env.VERCEL_PROJECT_PRODUCTION_URL ||
    env.URL ||
    env.CF_PAGES_URL;
  const origin = host
    ? new URL(host.includes("://") ? host : "https://" + host).origin
    : "";
  return {
    name: "war-start-discovery",
    transformIndexHtml(html) {
      return html.replaceAll("__SITE_ORIGIN__", origin);
    },
    generateBundle() {
      let rules = "User-agent: *\nAllow: /\n";
      if (origin) {
        rules += "Sitemap: " + origin + "/sitemap.xml\n";
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source:
            '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
            origin +
            "/</loc></url></urlset>\n",
        });
      }
      this.emitFile({ type: "asset", fileName: "robots.txt", source: rules });
    },
  };
}
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    discovery(loadEnv(mode, process.cwd(), "")),
  ],
}));
