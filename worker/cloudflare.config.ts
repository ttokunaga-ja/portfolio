import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "takumi-tokunaga",
    compatibilityDate: "2026-12-10",
    entrypoint: "./entry.js",
    workersDev: false,
    previewUrls: false,
    triggers: [triggers.fetch({ pattern: "takumi-tokunaga.com/*" })],
    assets: {
      notFoundHandling: "404-page",
      runWorkerFirst: [
        "/*",
        "!/assets/*",
        // Only the trailing-slash HTML routes qualify. Article .md URLs need Worker headers.
        ...[
          "about",
          "awards",
          "blog",
          "contact",
          "en",
          "experience",
          "privacy",
          "projects",
          "research",
          "skills"
        ].flatMap((section) => [`!/${section}/`, `!/${section}/*/`]),
        // Experience images stay behind the Worker so retired URLs still return 410.
        "!/images/blog/*",
        "!/images/projects/*",
        "!/images/research/*",
        "!/images/profile.webp",
        "!/404.html",
        "!/ads.txt",
        "!/llms.txt",
        "!/robots.txt",
        "!/sitemap.xml"
      ]
    },
    env: { ASSETS: bindings.assets() }
  }
});
