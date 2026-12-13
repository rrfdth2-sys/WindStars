// Reuse the existing Studio test server and one WebGL renderer per fixture.
import { withBrowser } from "../tests/browser.mjs";
export async function inStudio(run) {
  await withBrowser(
    async (page, context, origin) => {
      await page.route("**/*", (route) => {
        const url = new URL(route.request().url());
        return url.origin === origin ||
          url.protocol === "blob:" ||
          url.protocol === "data:"
          ? route.continue()
          : route.abort();
      });
      await page.goto("/__blank");
      await page.evaluate(async () => {
        window.fixture = await import("/tests/e09-fixture.ts");
      });
      await run(page);
    },
    { isMobile: false, hasTouch: false, viewport: { width: 900, height: 940 } },
  );
}
