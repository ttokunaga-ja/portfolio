import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";

// Blog articles can leave this site at any synchronization. Render Markdown with
// the real content build and show it in the layout of a page that always exists.
export async function showFixtureArticle(page: Page, markdown: string) {
  const root = mkdtempSync(join(tmpdir(), "portfolio-fixture-article-"));
  let html: string;
  try {
    mkdirSync(join(root, "content/ja/blog"), { recursive: true });
    writeFileSync(join(root, "content/ja/blog/fixture.md"), `---\ntitle: "Fixture"\n---\n\n${markdown}\n`);
    execFileSync(process.execPath, [join(process.cwd(), "scripts/build-content.mjs")], { cwd: root, stdio: "pipe" });
    const source = readFileSync(join(root, "src/generated/content-details/ja/blog/fixture.ts"), "utf8");
    html = JSON.parse(source.match(/"bodyHtml": ("(?:[^"\\]|\\.)*")/)![1]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  await page.goto("/research/seated-hand-tapping-locomotion/", { waitUntil: "networkidle" });
  const article = page.locator(".markdown-article");
  await article.evaluate((element, body) => {
    element.innerHTML = body;
  }, html);
  await expect(article).toBeVisible();
  return article;
}
