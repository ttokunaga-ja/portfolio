import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
const originIndex = process.argv.indexOf("--origin");
const origin = originIndex < 0 ? null : process.argv[originIndex + 1];
if (originIndex >= 0 && !origin) throw new Error("--origin requires a URL");
const articlesDir = join(root, "content/ja/blog");
const siteOrigin = (process.env.PORTFOLIO_SITE_ORIGIN ?? "https://takumi-tokunaga.com").replace(/\/+$/, "");
// Git does not keep the folder when every article is published on Zenn instead.
const files = (
  await readdir(articlesDir).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  })
)
  .filter((file) => file.endsWith(".md"))
  .sort()
  .reverse();

async function htmlFor(route) {
  if (!origin) return readFile(join(root, "dist", route, "index.html"), "utf8");
  const response = await fetch(new URL(route, origin), { signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, `Blog route ${route} returned ${response.status}`);
  assert.match(response.headers.get("content-type") ?? "", /text\/html/, route);
  return response.text();
}

const listing = await htmlFor("/blog/");
const listed = new Set([...listing.matchAll(/href="\/blog\/([^"/]+)\/"/g)].map((match) => match[1]));
for (const slug of listed) assert.ok(files.includes(`${slug}.md`), `Blog listing has an unknown article ${slug}`);
async function verifyArticle(file) {
  const slug = file.slice(0, -3);
  const route = `/blog/${slug}/`;
  assert.ok(listing.includes(`href="${route}"`), `Blog listing is missing ${slug}`);
  const html = await htmlFor(route);
  assert.ok(html.includes(`<link rel="canonical" href="${siteOrigin}${route}"`), `Wrong blog page for ${slug}`);
}
// A title, body or image edit does not change the date in an older slug.
const batchSize = 4;
for (let i = 0; i < files.length; i += batchSize) {
  await Promise.all(files.slice(i, i + batchSize).map(verifyArticle));
}
console.log(`Blog update check: ${files.length} articles verified (${origin ?? "local dist"}).`);
