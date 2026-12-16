import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "takumi-tokunaga",
    compatibilityDate: "2026-12-10",
    entrypoint: "./entry.js",
    workersDev: false,
    previewUrls: false,
    triggers: [triggers.fetch({ pattern: "takumi-tokunaga.com/*" })],
    assets: { notFoundHandling: "404-page", runWorkerFirst: ["/*", "!/assets/*"] },
    env: { ASSETS: bindings.assets() }
  }
});
