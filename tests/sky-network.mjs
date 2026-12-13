import { withBrowser } from "./browser.mjs";
import { transport } from "./network-stages.mjs";
await withBrowser((page) => transport(page, process.env.MINE ? "ore" : "sky"), {
  viewport: { width: 960, height: 540 },
});
