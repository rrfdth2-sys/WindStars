import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { explore } from "./network-stages.mjs";
await withBrowser(async (page) => explore(await pilot(page)), {
  viewport: { width: 960, height: 540 },
});
