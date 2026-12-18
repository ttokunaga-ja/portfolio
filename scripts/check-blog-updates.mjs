import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parseFrontmatter } from "./frontmatter.mjs";

const root = process.cwd();
const originIndex = process.argv.indexOf("--origin");
const origin = originIndex < 0 ? null : process.argv[originIndex + 1];
if (originIndex >= 0 && !origin) throw new Error("--origin requires a URL");
const files = [];
for (const folder of ["blog", "notes"]) {
  const dir = join(root, "content/ja", folder);
  const articles = await readdir(dir).catch((error) => {
    if (folder === "notes" && error.code === "ENOENT") return [];
    throw error;
  });
  for (const file of articles.filter((name) => name.endsWith(".md"))) files.push({ folder, file });
}
assert.ok(files.length > 0, "No blog articles to verify");

async function htmlFor(route) {
  if (!origin) return readFile(join(root, "dist", route, "index.html"), "utf8");
  const response = await fetch(new URL(route, origin), { signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, `Blog route ${route} returned ${response.status}`);
  assert.match(response.headers.get("content-type") ?? "", /text\/html/, route);
  return response.text();
}

const listing = await htmlFor("/blog/");
async function verifyArticle({ folder, file }) {
  const slug = file.slice(0, -3);
  const route = `/blog/${slug}/`;
  const { data } = parseFrontmatter(await readFile(join(root, "content/ja", folder, file), "utf8"));
  assert.ok(listing.includes(`href="${route}"`), `Blog listing is missing ${slug}`);
  const html = await htmlFor(route);
  const canonical = renderToStaticMarkup(
    createElement("link", {
      rel: "canonical",
      href: folder === "notes" ? `https://takumi-tokunaga.com${route}` : String(data.canonicalUrl)
    })
  );
  // The generated page may include whitespace before the tag's closing slash.
  assert.ok(html.includes(canonical.slice(0, -2)), `Wrong blog page for ${slug}`);
}
// A title, body or image edit does not change the date in an older slug.
const batchSize = 4;
for (let i = 0; i < files.length; i += batchSize) {
  await Promise.all(files.slice(i, i + batchSize).map(verifyArticle));
}
console.log(`Blog update check: ${files.length} articles verified (${origin ?? "local dist"}).`);
