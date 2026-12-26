import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { expect, test } from "@playwright/test";
import axe from "axe-core";
import { showFixtureArticle } from "./fixture-article";

declare global {
  interface Window {
    axe: typeof axe;
  }
}

const siteOrigin = (process.env.PORTFOLIO_SITE_ORIGIN ?? "https://takumi-tokunaga.com").replace(/\/+$/, "");

function expectedCanonical(path: string) {
  return `${siteOrigin}${path}`;
}

function collectPrerenderedPaths() {
  const distDir = join(process.cwd(), "dist");
  const paths = new Set<string>();

  if (!existsSync(distDir)) {
    return ["/"];
  }

  const visit = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const absolutePath = join(directory, entry.name);

      if (entry.isDirectory()) {
        visit(absolutePath);
      }

      if (entry.isFile() && entry.name === "index.html") {
        const routePath = relative(distDir, directory).split(sep).join("/");
        paths.add(routePath ? `/${routePath}/` : "/");
      }
    }
  };

  visit(distDir);
  paths.add("/404.html");

  return Array.from(paths).sort((left, right) => {
    if (left === right) return 0;
    if (left === "/") return -1;
    if (right === "/") return 1;
    return left.localeCompare(right);
  });
}

const markdownDetailPathPattern = /^\/(research|awards|projects|experience|blog)\/[^/]+\/$/;
const contentGutterViewports = [
  { name: "mobile", width: 390, height: 844 },
  { name: "laptop", width: 1024, height: 900 }
];

test.describe("portfolio accessibility", () => {
  test("Containers retain the shared viewport gutter without page overflow", async ({ page }) => {
    test.setTimeout(240_000);

    for (const viewport of contentGutterViewports) {
      await page.setViewportSize(viewport);

      for (const path of collectPrerenderedPaths()) {
        await test.step(`${viewport.name} ${path}`, async () => {
          await page.goto(path);
          await expect(page.locator("main")).toBeVisible();

          const containerSelector =
            (await page.locator(".MuiContainer-root").count()) > 0 ? ".MuiContainer-root" : "main > section";
          const measurements = await page.locator(containerSelector).evaluateAll((containers) => {
            const viewportWidth = window.innerWidth;
            return {
              documentScrollWidth: document.documentElement.scrollWidth,
              viewportWidth,
              containers: containers.map((container) => {
                const bounds = container.getBoundingClientRect();
                return { left: bounds.left, right: viewportWidth - bounds.right };
              })
            };
          });

          expect(measurements.containers.length).toBeGreaterThan(0);
          expect(measurements.documentScrollWidth).toBeLessThanOrEqual(measurements.viewportWidth);

          const minimumGutter = measurements.viewportWidth * 0.05 - 1;
          for (const container of measurements.containers) {
            expect(container.left).toBeGreaterThanOrEqual(minimumGutter);
            expect(container.right).toBeGreaterThanOrEqual(minimumGutter);
          }
        });
      }
    }
  });

  test("all prerendered routes have no detectable a11y violations", async ({ page }) => {
    test.setTimeout(240_000);

    for (const path of collectPrerenderedPaths()) {
      await test.step(path, async () => {
        await page.goto(path);
        await expect(page.locator("main")).toBeVisible();
        await page.addScriptTag({ content: axe.source });
        const results = await page.evaluate(async () => {
          return await window.axe.run(document, {
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"]
            },
            rules: {
              "color-contrast": { enabled: true }
            }
          });
        });

        expect(results.violations).toEqual([]);
      });
    }
  });

  test("markdown images expose intrinsic dimensions, alt text, and load successfully", async ({ page }) => {
    test.setTimeout(240_000);

    for (const path of collectPrerenderedPaths().filter((routePath) => markdownDetailPathPattern.test(routePath))) {
      await test.step(path, async () => {
        await page.goto(path);

        const images = page.locator(".markdown-article img");
        const imageCount = await images.count();
        for (let index = 0; index < imageCount; index += 1) {
          const image = images.nth(index);
          await image.scrollIntoViewIfNeeded();
          await expect
            .poll(() =>
              image.evaluate((element) => {
                const htmlImage = element as HTMLImageElement;
                return htmlImage.complete && htmlImage.naturalWidth > 0 && htmlImage.naturalHeight > 0;
              })
            )
            .toBe(true);
        }

        const imageIssues = await page.locator(".markdown-article img").evaluateAll((images) =>
          images
            .map((image) => {
              const htmlImage = image as HTMLImageElement;

              return {
                src: htmlImage.getAttribute("src") ?? "",
                alt: htmlImage.getAttribute("alt") ?? "",
                width: htmlImage.getAttribute("width") ?? "",
                height: htmlImage.getAttribute("height") ?? "",
                complete: htmlImage.complete,
                naturalWidth: htmlImage.naturalWidth,
                naturalHeight: htmlImage.naturalHeight
              };
            })
            .filter(
              (image) =>
                image.src &&
                (!image.alt.trim() ||
                  !/^\d+$/.test(image.width) ||
                  Number(image.width) <= 0 ||
                  !/^\d+$/.test(image.height) ||
                  Number(image.height) <= 0 ||
                  !image.complete ||
                  image.naturalWidth <= 0 ||
                  image.naturalHeight <= 0)
            )
        );

        expect(imageIssues).toEqual([]);
      });
    }
  });

  test("core routes hydrate without mismatch warnings", async ({ page }) => {
    const hydrationMessages: string[] = [];
    page.on("console", (message) => {
      const text = message.text();
      if (
        (message.type() === "error" || message.type() === "warning") &&
        /hydration|hydrated|did not match|server rendered/i.test(text)
      ) {
        hydrationMessages.push(text);
      }
    });
    page.on("pageerror", (error) => hydrationMessages.push(error.message));

    for (const path of ["/", "/experience/rione/", "/contact/", "/en/experience/rione/"]) {
      await test.step(path, async () => {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
      });
    }

    expect(hydrationMessages).toEqual([]);
  });

  test("unknown detail URLs hydrate their localized not-found page", async ({ page }) => {
    const hydrationMessages: string[] = [];
    page.on("console", (message) => {
      const text = message.text();
      if (
        (message.type() === "error" || message.type() === "warning") &&
        /hydration|hydrated|did not match|server rendered/i.test(text)
      ) {
        hydrationMessages.push(text);
      }
    });
    page.on("pageerror", (error) => hydrationMessages.push(error.message));

    for (const [path, heading] of [
      ["/blog/nonexistent-slug/", "ページが見つかりません"],
      ["/en/blog/nonexistent-slug/", "Page not found"]
    ] as const) {
      await test.step(path, async () => {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
      });
    }

    expect(hydrationMessages).toEqual([]);
  });

  test("detail pages retain prerendered content and navigation when their detail chunk fails", async ({ page }) => {
    await page.route(/\/assets\/rione-[^/]+\.js(?:\?.*)?$/, (route) => route.abort("failed"));
    await page.goto("/experience/rione/");

    await expect(page.getByRole("heading", { level: 1, name: "Ri-one" })).toBeVisible();
    await expect(page.locator(".markdown-article")).toContainText("RoboCupに向けたロボット開発");

    // SSR content is already visible while the failed detail import is still
    // settling. Wait for client loading before testing the interactive menu.
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "メニューを開く" }).click();
    await expect(page.getByRole("navigation", { name: "サイトナビゲーション" })).toBeVisible();
  });

  test("pre-rendered detail page exposes route-specific metadata before hydration", async ({ request }) => {
    const response = await request.get("/experience/ritsumeikan-university/");
    expect(response.ok()).toBeTruthy();

    const html = await response.text();
    expect(html).toContain("<title>立命館大学 | Takumi Tokunaga</title>");
    expect(html).toContain(
      '<meta name="description" content="立命館大学 情報理工学部 情報理工学科に在学しています。2027年3月に卒業予定です。" />'
    );
    expect(html).toContain('<meta property="og:title" content="立命館大学 | Takumi Tokunaga" />');
    expect(html).toContain('<meta property="og:type" content="article" />');
    expect(html).toContain(
      `<link rel="canonical" href="${expectedCanonical("/experience/ritsumeikan-university/")}" />`
    );
    expect(html).toMatch(/<h1 class="[^"]*">立命館大学<\/h1>/);
    expect(html).not.toContain("AI systems, XR");
    expect(html).not.toContain("Knowledge Infrastructure");
  });

  test("search metadata identifies localized research pages and publication dates", async ({ request }) => {
    for (const { prefix, locale, title } of [
      { prefix: "", locale: "ja", title: "研究・学会発表 | 徳永拓未" },
      { prefix: "/en", locale: "en", title: "Research | Takumi Tokunaga" }
    ]) {
      const listing = await request.get(`${prefix}/research/`);
      expect(listing.ok()).toBeTruthy();
      const html = await listing.text();
      expect(html).toContain(`<html lang="${locale}">`);
      expect(html).toContain(`<title>${title}</title>`);
      expect(html).toMatch(/<meta name="description" content="[^"]*ACM VRST 2026[^"]*"/);

      const detail = await request.get(`${prefix}/research/seated-hand-tapping-locomotion/`);
      expect(detail.ok()).toBeTruthy();
      const article = await detail.text();
      expect(article).toMatch(/<time datetime="2026-11-16">/i);
      expect(article).toContain('"datePublished":"2026-11-16"');
    }
  });

  test("wide article tables are focusable, labelled scroll regions", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const headers = ["モデル", "入力単価", "出力単価", "月間利用量", "換算した利用額"];
    const row = (cells: string[]) => `| ${cells.join(" | ")} |`;
    const article = await showFixtureArticle(
      page,
      [row(headers), row(headers.map(() => "---")), row(headers.map((header) => `${header}の長い値`.repeat(3)))].join(
        "\n"
      )
    );
    const region = article.getByRole("region", { name: `横にスクロール可能な表: ${headers.join(", ")}` });
    await expect(region).toHaveAttribute("tabindex", "0");
    expect(await region.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
    await region.focus();
    await expect(region).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("article table of contents remains in the side rail on laptop widths", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.goto("/research/seated-hand-tapping-locomotion/");

    const article = page.locator(".markdown-article");
    const contents = page.getByRole("navigation", { name: "目次" });
    await expect(article).toBeVisible();
    await expect(contents).toBeVisible();

    const [articleBox, contentsBox] = await Promise.all([article.boundingBox(), contents.boundingBox()]);
    expect(articleBox).not.toBeNull();
    expect(contentsBox).not.toBeNull();
    expect(contentsBox!.x).toBeGreaterThan(articleBox!.x + articleBox!.width);
    await expect(page.getByText("著者", { exact: true })).toHaveCount(0);
  });

  test("home page shows the chosen name while keeping alternate search spellings in metadata", async ({
    request,
    page
  }) => {
    const response = await request.get("/");
    expect(response.ok()).toBeTruthy();

    const html = await response.text();
    expect(html).toContain("<title>徳永拓未 | Takumi Tokunaga Portfolio</title>");
    expect(html).toContain('name="keywords"');
    expect(html).toContain("德永拓未");
    expect(html).toContain("德永");
    expect(html).toContain("拓未");
    expect(html).toContain("とくながたくみ");
    expect(html).toContain("とくなが");
    expect(html).toContain("たくみ");
    expect(html).toContain("トクナガタクミ");
    expect(html).toContain("トクナガ");
    expect(html).toContain("タクミ");
    expect(html).toContain("Tokunaga Takumi");
    expect(html).toMatch(/<h1 class="[^"]*">徳永拓未<\/h1>/);

    await page.goto("/");
    const visibleText = await page.locator("body").innerText();
    await expect(page.locator("h1")).toHaveText("徳永拓未");
    expect(visibleText).not.toContain("德永拓未");
    expect(visibleText).not.toContain("とくながたくみ");
    expect(visibleText).not.toContain("トクナガタクミ");
    expect(visibleText).not.toContain("德永");
  });

  test("head includes browser color and social metadata", async ({ page }) => {
    await page.goto("/experience/ritsumeikan-university/");

    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "light dark");
    await expect(page.locator('meta[name="theme-color"]')).toHaveCount(2);
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/images/logo.png");
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "立命館大学 | Takumi Tokunaga");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "https://takumi-tokunaga.com/images/og-image.png"
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      expectedCanonical("/experience/ritsumeikan-university/")
    );

    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
    const graph = JSON.parse(jsonLd ?? "{}")["@graph"] as Array<{ "@type": string; alternateName?: string[] }>;
    const person = graph.find((node) => node["@type"] === "Person");
    expect(person).toBeTruthy();
    expect(person?.alternateName).toEqual(expect.arrayContaining(["Tokunaga Takumi", "徳永拓未", "德永拓未"]));
    expect(graph.some((node) => node["@type"] === "BreadcrumbList")).toBe(true);
  });

  test("skip link and drawer are keyboard accessible", async ({ page }) => {
    await page.goto("/");

    const skipLink = page.getByRole("link", { name: "本文へ移動" });
    await page.keyboard.press("Tab");
    await expect(skipLink).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();

    const menuButton = page.getByRole("button", { name: "メニューを開く" });
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(menuButton).not.toHaveAttribute("aria-controls");
    await menuButton.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator('button[aria-label="メニューを開く"]')).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator('button[aria-label="メニューを開く"]')).toHaveAttribute(
      "aria-controls",
      "site-navigation"
    );
    await expect(page.getByRole("navigation", { name: "サイトナビゲーション" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Home" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menuButton).toBeFocused();
  });

  test("active navigation links expose localized landmarks and current-page semantics", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/experience/");

    const primaryNavigation = page.getByRole("navigation", { name: "主要ナビゲーション" }).first();
    await expect(primaryNavigation.getByRole("link", { name: "Experience" })).toHaveAttribute("aria-current", "page");

    await page.getByRole("button", { name: "メニューを開く" }).click();
    const drawerNavigation = page.getByRole("navigation", { name: "サイトナビゲーション" });
    await expect(drawerNavigation.getByRole("link", { name: "Experience" })).toHaveAttribute("aria-current", "page");

    await page.goto("/en/experience/");
    await expect(page.getByRole("navigation", { name: "Primary navigation" }).first()).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Primary navigation" }).first().getByRole("link", { name: "Experience" })
    ).toHaveAttribute("aria-current", "page");
  });

  test("not-found pages keep Home out of the current-page state in both locales", async ({ page }) => {
    for (const [path, menuName, navigationName] of [
      ["/not-found/", "メニューを開く", "サイトナビゲーション"],
      ["/en/not-found/", "Open Menu", "Site navigation"]
    ]) {
      await test.step(path, async () => {
        await page.goto(path);
        await page.getByRole("button", { name: menuName }).click();
        const home = page.getByRole("navigation", { name: navigationName }).getByRole("link", { name: "Home" });
        await expect(home).not.toHaveAttribute("aria-current");
      });
    }
  });

  test("mobile Contact keeps the document at its horizontal origin", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/contact/");

    const viewport = await page.evaluate(() => ({
      scrollX: window.scrollX,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth
    }));

    expect(viewport.scrollX).toBe(0);
    expect(viewport.scrollWidth).toBeLessThanOrEqual(viewport.innerWidth);
  });

  test("visible header targets meet 44px touch target", async ({ page }) => {
    await page.goto("/");

    const boxes = await page.locator("header a, header button").evaluateAll((targets) =>
      targets
        .filter((target) => {
          const rect = target.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        })
        .map((target) => {
          const rect = target.getBoundingClientRect();
          return {
            text: target.textContent?.trim() || target.getAttribute("aria-label") || target.getAttribute("href") || "",
            width: rect.width,
            height: rect.height
          };
        })
    );

    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) {
      expect(box.width, `${box.text} width`).toBeGreaterThanOrEqual(44);
      expect(box.height, `${box.text} height`).toBeGreaterThanOrEqual(44);
    }
  });
});
