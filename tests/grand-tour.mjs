import { withBrowser } from "./browser.mjs";
import { transport } from "./network-stages.mjs";
// One page, one player, no fixtures or state resets between stages.
await withBrowser((page) => transport(page, "full"), {
  viewport: { width: 960, height: 540 },
});
