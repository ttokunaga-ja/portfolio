import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const checkScript = fileURLToPath(new URL("../scripts/check-blog-updates.mjs", import.meta.url));

test("blog smoke check rejects missing listing links and wrong pages even with HTTP 200", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "blog-smoke-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "content/ja/blog"), { recursive: true });
  await writeFile(
    join(root, "content/ja/blog/2026-09-30-example.md"),
    '---\ncanonicalUrl: "https://zenn.dev/user/articles/example?first=1&second=\\\"quoted\\\""\n---\nBody'
  );
  let listing = '<a href="/blog/2026-09-30-example/">Article</a>';
  let detail =
    '<link rel="canonical" href="https://zenn.dev/user/articles/example?first=1&amp;second=&quot;quoted&quot;">';
  const server = createServer((req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end(req.url === "/blog/" ? listing : detail);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const run = () => promisify(execFile)(process.execPath, [checkScript, "--origin", origin], { cwd: root });
  assert.match((await run()).stdout, /1 articles verified/);
  detail = '<link rel="canonical" href="https://zenn.dev/user/articles/example?first=1&second="quoted"">';
  await assert.rejects(run(), (error) => error.code === 1 && /Wrong blog page/.test(error.stderr));
  detail = '<link rel="canonical" href="https://zenn.dev/user/articles/example?first=1&amp;second=&quot;quoted&quot;">';
  listing = "<p>Old blog listing</p>";
  await assert.rejects(run(), (error) => error.code === 1 && /listing is missing/.test(error.stderr));
  listing = '<a href="/blog/2026-09-30-example/">Article</a>';
  detail = '<title>404</title><link rel="canonical" href="https://example.com/404/">';
  await assert.rejects(run(), (error) => error.code === 1 && /Wrong blog page/.test(error.stderr));
});

test("production checks older articles even when the latest page is correct", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "blog-older-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "content/ja/blog"), { recursive: true });
  for (const slug of ["2025-old", "2026-new"]) {
    await writeFile(
      join(root, "content/ja/blog", slug + ".md"),
      `---\ncanonicalUrl: "https://zenn.dev/user/articles/${slug}"\n---\nBody`
    );
  }
  const server = createServer((req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end(
      req.url === "/blog/"
        ? '<a href="/blog/2025-old/">Old</a><a href="/blog/2026-new/">New</a>'
        : '<link rel="canonical" href="https://zenn.dev/user/articles/2026-new">'
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await assert.rejects(
    promisify(execFile)(process.execPath, [checkScript, "--origin", `http://127.0.0.1:${server.address().port}`], {
      cwd: root
    }),
    /Wrong blog page for 2025-old/
  );
});

test("a first-party article must point to its own public URL", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "native-blog-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "content/ja/blog"), { recursive: true });
  await mkdir(join(root, "content/ja/notes"), { recursive: true });
  await mkdir(join(root, "dist/blog/note"), { recursive: true });
  await writeFile(join(root, "content/ja/notes/note.md"), '---\ntitle: "Note"\n---\nBody');
  await writeFile(join(root, "dist/blog/index.html"), '<a href="/blog/note/">Note</a>');
  const page = join(root, "dist/blog/note/index.html");
  const run = () => promisify(execFile)(process.execPath, [checkScript], { cwd: root });
  await writeFile(page, '<link rel="canonical" href="https://takumi-tokunaga.com/blog/note/">');
  await run();
  await writeFile(page, '<link rel="canonical" href="https://takumi-tokunaga.com/">');
  await assert.rejects(run(), /Wrong blog page/);
});
