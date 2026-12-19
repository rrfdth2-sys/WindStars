import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync as read, writeFileSync as write, mkdirSync, readdirSync, statSync } from "node:fs";
import { resolve, join, extname } from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const [rawApk, rawReceipt, rawOut] = process.argv.slice(2);
assert(rawApk && rawReceipt && rawOut, "APK RECEIPT NEW_OUTPUT_DIR");
const [apk, receipt, out] = [rawApk, rawReceipt, rawOut].map(p => resolve(p));
const sha = b => createHash("sha256").update(b).digest("hex");
const preflight = JSON.parse(read(receipt)), origin = "https://appassets.androidplatform.net";
assert.equal(preflight.status, "STATIC_ANDROID_QA_ONLY");
assert.equal(preflight.signing, "UNSIGNED");
assert.equal(sha(read(apk)), preflight.apkSha256);
mkdirSync(out, { mode: 0o700 });
const result = { status: "HOLD", scope: "Browser only; exact assets unpacked from the unsigned M02 QA APK. No installation, Android picker, real user save, or rail test.", web: preflight.web, apkSha256: preflight.apkSha256, android: "NOT RUN", steps: [] };
const flush = () => write(join(out, "receipt.json"), JSON.stringify(result, null, 2) + "\n", { mode: 0o600 });
const mark = (step, data = {}) => { result.steps.push({step, ...data}); flush(); };
flush();
execFileSync("unzip", ["-q", apk, "assets/*", "-d", out]);
const assets = join(out, "assets");
const rows = readdirSync(assets, { recursive: true }).sort().flatMap(name => {
  const p = join(assets, name), s = statSync(p);
  return s.isFile() ? [{ name, bytes: s.size, sha256: sha(read(p)) }] : [];
});
assert.deepEqual({files: rows.length, bytes: rows.reduce((a,r) => a+r.bytes, 0),
  sha256: sha(JSON.stringify(rows))}, preflight.web);
mark("Exact embedded asset inventory checked", {files:rows.length});

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN ?? "/tmp/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"] });
try {
  const cx = await browser.newContext({ viewport: { width: 850, height: 470 },
    deviceScaleFactor: .42, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const bodies = new Map(rows.map(({name}) => ["/" + name, read(join(assets, name))]));
  const mime = {".html":"text/html",".js":"text/javascript",".css":"text/css",
    ".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json"};
  await cx.route("**/*", async route => {
    const u = new URL(route.request().url());
    if (u.origin !== origin) { await route.abort(); return; }
    const b = bodies.get(decodeURIComponent(u.pathname));
    if (!b) { await route.fulfill({status: 404}); return; }
    await route.fulfill({status: 200, body: b, contentType: mime[extname(u.pathname)] ?? "application/octet-stream"});
  });
  const errors = [];
  const newPage = async () => {
    const page = await cx.newPage();
    page.on("pageerror", e => errors.push(String(e)));
    return page;
  };
  const ready = async page => {
    const state = await (await page.waitForFunction(() => {
      const loading = document.querySelector("#loading")?.textContent;
      if (document.body?.dataset.ready === "1") return {ready: true};
      if (loading?.includes("加载失败")) return {ready: false, loading};
    }, null, {timeout: 240000})).jsonValue();
    assert(state.ready, JSON.stringify(state));
    assert.deepEqual(errors, []);
  };
  const slot = "windstars.u01-g-m02-unified-copy-v2.windstars.save.2";
  const berth = {region:"windstars.base.site.meadow",layer:"L0",
    xyz:[-39.017463767587934,-12.284182575062147,-184.82076650547555],yaw:0};
  const qaDestination = {worldId:"windstars",saveSchemaVersion:2,
    unlocked:["windstars.base.site.meadow"],stars:[],quests:[],visits:[],items:[],enabled:[],
    position:berth,clock:{hour:10.35,elapsed:0,seed:73491,mode:0,wet:0,snow:0,flow:false},
    prefs:{quality:0,adaptive:false,volume:0,fps:0,shake:false,blur:false,flash:false}};
  await cx.addInitScript(({origin,slot,qaDestination}) => {
    if (location.origin===origin && localStorage.getItem(slot)===null)
      localStorage.setItem(slot,JSON.stringify(qaDestination));
  },{origin,slot,qaDestination});
  const checked = [slot, "windstars.save.2", "wind-stars-v1", "windstars.backup.pre2", "windstars.backup.import"];
  const snapshots = page => page.evaluate(keys => keys.map(k=>localStorage.getItem(k)), checked);
  let page = await newPage();
  await page.goto(origin+"/index.html", {waitUntil:"domcontentloaded"}); await ready(page);
  const initial = await snapshots(page);
  assert(initial[0]); assert(initial.slice(1).every(x=>x===null));
  mark("Independent profile booted with one synthetic destination save and no source-app keys");
  const pick = async (name, data) => {
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator("#importSave").tap()]);
    await chooser.setFiles({name, mimeType:"application/json", buffer:Buffer.from(data)});
  };
  await page.locator("#settings").tap();
  if (!(await page.locator("#content").evaluate(x=>x.open))) await page.locator("#content>summary").tap();
  const baseline = JSON.parse(initial[0]);
  // Stock legacy schema export: use initial v2 IDs for defaults, add recognizable
  // fields to verify import, and do not copy any of the user's data.
  const fixture = { ...baseline, stars: ["windstars.base.star.006", "windstars.base.star.021"],
    unlocked: ["windstars.base.site.meadow", "windstars.base.site.mirror"], visits: ["m02.test.export-copy"],
    clock: {...baseline.clock, hour: 10.5, mode: 0, flow: false},
    prefs: {...baseline.prefs, quality: 0, volume: 0, adaptive: false},
    enabled: [], position: berth };
  const payload = JSON.stringify(fixture), hash = sha(payload);
  const exportFile = JSON.stringify({kind:"windstars-save", payload, sha256:hash});
  await pick("bad-checksum.json", JSON.stringify({kind:"windstars-save", payload, sha256:"0".repeat(64)}));
  await page.locator("#packStatus", {hasText:/存档校验失败/}).waitFor({timeout:20000});
  assert.equal(await page.locator('#previewPack [data-action="confirm"]').count(), 0);
  assert.deepEqual(await snapshots(page), initial);
  mark("Bad checksum rejected without writing any store key");

  const simple = JSON.stringify({open:[0,1], found:[5,20]});
  await pick("legacy-synthetic.json", simple);
  const preview = page.locator("#previewPack");
  await preview.getByText(/2 个观景点.*2 枚星光/).waitFor({timeout:20000});
  await preview.locator('[data-action="cancel"]').tap();
  assert.deepEqual(await snapshots(page), initial);
  mark("Original legacy save preview counts and cancel verified");
  await pick("b25-compatible-synthetic-export.json", exportFile);
  await preview.getByText(/当前进度将先备份/).waitFor({timeout:20000});
  const confirm = preview.locator('[data-action="confirm"]');
  assert.equal(await confirm.innerText(), "恢复并重启");
  await Promise.all([page.waitForEvent("domcontentloaded",{timeout:60000}), confirm.tap()]);
  await ready(page);
  const keysAfterImport = await snapshots(page);
  const imported = JSON.parse(keysAfterImport[0]);
  assert.deepEqual(keysAfterImport.slice(1), initial.slice(1));
  assert.deepEqual(imported.visits, fixture.visits); assert.deepEqual(imported.unlocked, fixture.unlocked);
  assert.deepEqual(imported.stars, fixture.stars); assert.equal(imported.clock.hour, fixture.clock.hour);
  assert.equal(imported.prefs.volume, 0);
  const backupKey = "windstars.u01-g-m02-unified-copy-v2.windstars.backup.import";
  const backup = await page.evaluate(k=>localStorage.getItem(k), backupKey);
  assert(backup && sha(backup)!==sha(keysAfterImport[0]));
  mark("Explicit v2 file import reloaded and backed up the prior candidate", {syntheticPayloadSha256: hash, legacyKeysUnchanged:true});

  await page.close();
  page = await newPage();
  await page.goto(origin+"/index.html", {waitUntil:"domcontentloaded"}); await ready(page);
  const cold = await snapshots(page), saved = JSON.parse(cold[0]);
  assert.deepEqual(saved.visits, imported.visits); assert.deepEqual(saved.stars, imported.stars);
  assert.deepEqual(saved.unlocked, imported.unlocked); assert.equal(saved.clock.hour, imported.clock.hour);
  assert.deepEqual(cold.slice(1), initial.slice(1));
  assert.equal(await page.evaluate(k=>localStorage.getItem(k), backupKey), backup);
  mark("New browser page cold reopen retained imported progress and backup");
  result.status = "PASS_PACKAGED_ASSETS_BROWSER_SAVE_IMPORT_ONLY";
} catch (e) {
  result.failure = String(e.stack ?? e); throw e;
} finally {
  flush(); await browser.close();
}
