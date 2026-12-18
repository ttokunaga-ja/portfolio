import { expect, test } from "@playwright/test";
import { build } from "vite";

test("the original article unit waits for CMP data and exposes consent controls", async ({ page }) => {
  // Compile only the component. Block every network request, including the real SDK.
  const input = process.cwd() + "/consent-fixture.tsx";
  const result = await build({
    configFile: false,
    define: {
      "import.meta.env.VITE_ADSENSE_ENABLED": '"true"',
      "import.meta.env.VITE_ADSENSE_SLOT": '"1234567890"',
      "process.env.NODE_ENV": '"production"'
    },
    plugins: [
      {
        name: "consent-fixture",
        resolveId(id) {
          if (id === input) return id;
        },
        load(id) {
          if (id === input)
            return 'import {createRoot} from "react-dom/client"; import {AdSlot} from "./src/AdSlot"; createRoot(document.body).render(<AdSlot/>);';
        }
      }
    ],
    build: { write: false, rolldownOptions: { input, output: { format: "iife" } } }
  });
  if (!("output" in result)) throw new Error("Expected a single bundle");
  await page.route("**/*", (route) => route.abort());
  await page.addScriptTag({ content: result.output[0].code });
  await page.waitForFunction("window.googlefc?.callbackQueue.length >= 3");
  const count = () => page.evaluate("window.adsbygoogle?.length || 0");
  expect(await count()).toBe(0);
  await page.evaluate(`(() => {
    const fc = window.googlefc;
    fc.showRevocationMessage = () => window.settings = true;
    fc.usstatesoptout = {
      InitialUsStatesOptOutStatusEnum: {NOT_OPTED_OUT:2},
      getInitialUsStatesOptOutStatus: () => 2,
      openConfirmationDialog: done => { window.dialogOpened = true; done(false); }
    };
    for(const callback of fc.callbackQueue) {
      callback.CONSENT_API_READY?.();
      callback.INITIAL_US_STATES_OPT_OUT_DATA_READY?.();
    }
  })()`);
  await page.getByRole("button", { name: /Cookie/ }).click();
  await page.getByRole("button", { name: /拒否/ }).click();
  expect(await page.evaluate("window.settings && window.dialogOpened")).toBe(true);
  expect(await count()).toBe(0);
  await page.evaluate(
    "window.googlefc.callbackQueue.forEach(c => { c.CONSENT_DATA_READY?.(); c.CONSENT_DATA_READY?.(); })"
  );
  expect(await count()).toBe(1);
  await expect(page.locator("ins")).toHaveAttribute("data-restrict-data-processing", "1");
});
