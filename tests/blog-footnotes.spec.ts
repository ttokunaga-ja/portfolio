import { expect, test } from "@playwright/test";
import axe from "axe-core";
import { showFixtureArticle } from "./fixture-article";

test("article footnotes are usable and accessible", async ({ page }) => {
  const filler = "本文です。\n\n".repeat(40);
  const article = await showFixtureArticle(
    page,
    `通話の記録[^call]と案内[^guide]、規約[^terms]を確認しました。\n\n${filler}` +
      "[^call]: 2026年10月の通話記録です。\n\n[^guide]: [公式の案内](https://example.com/)です。\n\n[^terms]: 規約の本文です。"
  );
  const references = article.locator("a[data-footnote-ref]");
  expect(await references.count()).toBeGreaterThanOrEqual(3);

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 1000 }
  ]) {
    await page.setViewportSize(viewport);
    const reference = references.first();
    const referenceId = await reference.getAttribute("id");
    const targetId = (await reference.getAttribute("href"))!.slice(1);
    await reference.click();
    await expect(page).toHaveURL(new RegExp(`#${targetId}$`));
    const footnote = article.locator(`[id="${targetId}"]`);
    await expect(footnote).toContainText("2026年10月");
    await footnote.locator(`a[href="#${referenceId}"]`).click();
    await expect(page).toHaveURL(new RegExp(`#${referenceId}$`));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }

  await page.addScriptTag({ content: axe.source });
  const results = await page.evaluate(() => window.axe.run(".markdown-article"));
  expect(results.violations).toEqual([]);
});
