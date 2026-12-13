// Test-only helpers using the existing browser.mjs and manage.ts interfaces.
import assert from "node:assert/strict";
import { ready, steps } from "./browser.mjs";

export const INN_ID = "windstars.cloudridge-inn";
export const HARBOR_ID = "windstars.cloud-harbor";
export const INN = `updates/${INN_ID}-0.3.1.wind.json`;
export const HARBOR = `updates/${HARBOR_ID}-0.3.2.wind.json`;
export const INN_REGION = `${INN_ID}.west`;
export const HARBOR_DAWN = `${HARBOR_ID}.dawn`;
export const HARBOR_DUSK = `${HARBOR_ID}.dusk`;

export async function menu(page) {
  if (!(await page.locator("#content").isVisible())) await page.tap("#settings");
  if (!(await page.locator("#content").evaluate(el => el.open)))
    await page.tap("#content summary");
}
export const row = (page, id) => page.locator(`[data-pack="${id}"]`);
export async function reloadAndReady(page, action) {
  await Promise.all([page.waitForEvent("load", { timeout: 120000 }), action()]);
  await ready(page);
}
export async function confirmReload(page) {
  await page.waitForSelector('[data-action="confirm"]');
  await reloadAndReady(page, () => page.tap('[data-action="confirm"]'));
}
export async function install(page, file) {
  await menu(page);
  await page.setInputFiles("#packFile", file);
  await confirmReload(page);
}
export async function travel(page, id, index = 0) {
  await menu(page);
  await row(page, id).locator('[data-action="travel"]').nth(index).tap();
  await steps(page, 60);
}
export async function walk(page, key, axis, target) {
  const sign = key === "w" || key === "a" ? -1 : 1;
  let frames;
  await page.keyboard.down(key);
  try {
    frames = await page.evaluate(([axis, target, sign]) => {
      let n = 0;
      while (n < 220 && sign * (target - debug.p[axis]) > 0.34) {
        debug.simulate(1 / 60); n++;
      }
      return n;
    }, [axis, target, sign]);
  } finally { await page.keyboard.up(key); }
  const p = await steps(page, 48);
  assert(frames < 220, `walking ${key} to ${target} timed out`);
  assert(Math.abs(p[axis] - target) < 0.45, `walking ${key} to ${target} failed: ${p[axis]}`);
  return p;
}
export async function state(page) {
  return page.evaluate(() => ({
    packs: [...debug.packs.live],
    position: debug.p.toArray(),
    site: debug.world.label(debug.p),
    region: debug.world.identify(debug.p),
    layer: debug.world.layer(debug.p),
    saved: JSON.parse(JSON.stringify(debug.book.data)),
    colliders: debug.phys.world.colliders.len(),
    origins: [...debug.world.origins.keys()],
    places: debug.world.places.map(p => ({ region: p.point.region.id,
      pack: p.point.region.packId, point: p.point.id, gemVisible: p.gem.visible })),
    points: debug.world.points.map(p => p.id),
  }));
}
export function nearPosition(actual, expected, label, horizontal = 0.12, vertical = 0.06) {
  assert(actual.every(Number.isFinite) && expected.every(Number.isFinite), `${label}: finite positions`);
  assert(Math.hypot(actual[0] - expected[0], actual[2] - expected[2]) <= horizontal,
    `${label}: horizontal drift: ${actual} vs ${expected}`);
  assert(Math.abs(actual[1] - expected[1]) <= vertical,
    `${label}: vertical drift: ${actual} vs ${expected}`);
}
export const progressKeys = ["unlocked", "stars", "quests", "items"];
export function sameProgress(a, b, label) {
  for (const key of progressKeys) {
    assert.deepEqual([...a[key]].sort(), [...b[key]].sort(), `${label}: ${key}`);
    assert.equal(new Set(a[key]).size, a[key].length, `${label}: duplicate ${key}`);
  }
}
