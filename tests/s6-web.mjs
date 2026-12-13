// Open the extracted delivery through its actual loopback launcher. No dev
// module, trial injection, debug control, real storage or external network.
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { join, resolve } from "node:path";
import { auditCore } from "../tools/e09-pack.mjs";
import assert from "node:assert/strict";
const folder = resolve(process.argv[2]);
const report = JSON.parse(readFileSync(join(folder, "delivery.json")));
const study = report.showcase.find((s) => s.study);
assert(study);
const labels={"echo-strata":/折光大矿厅/,"selenite-west-study":/辉晶洞窟/,"windstars-underground-review":/月脉矿道/};
const title=labels[study.id];
assert(title,"add explicit expected entrance for new studies");
console.log("PASS standalone assets", auditCore(join(folder, "web"),report.compiled.approvedDecor));
const proc = spawn("python3", ["Start.py", "--no-browser", "--port", "0"], {
  cwd: folder,
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  const terminal = createInterface({ input: proc.stdout });
  let url;
  for await (const line of terminal) {
    console.log(line);
    const m = line.match(/http:\/\/127\.0\.0\.1:[0-9]+\/#showcase=[a-z0-9-]+/);
    if (m) {
      url = new URL(m[0]);
      break;
    }
  }
  assert(url && url.hash === study.hash);
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: [
      ...(process.env.WS_BROWSER_SANDBOX ? [] : ["--no-sandbox"]),
      ...(process.env.WS_GPU
        ? []
        : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 1024, height: 576 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors = [],
    calls = new Set();
  page.setDefaultTimeout(120000);
  page.on("request", (r) => calls.add(new URL(r.url()).origin));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.addInitScript(() => {
    // Guard only the first boot so a reload cannot hide an overwrite.
    if (localStorage.getItem("windstars.save.2") === null)
      localStorage.setItem("windstars.save.2", "untouched-player-marker");
    sessionStorage.setItem("windstars.studio.trial.2", "not a project");
  });
  const start = async () => {
    await page.waitForFunction(
      () =>
        document.body.dataset.ready === "1" ||
        document.getElementById("loading")?.textContent.includes("失败"),
    );
    assert.equal(
      await page.evaluate(() => document.body.dataset.ready),
      "1",
      await page
        .locator("#loading")
        .textContent({ timeout: 240 })
        .catch(() => ""),
    );
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const info = await page.evaluate(() => ({
      name: document.querySelector("#name").textContent,
      noDebug: !window.debug,
      alive: !document
        .querySelector("#world")
        .getContext("webgl2")
        .isContextLost(),
      guard: localStorage.getItem("windstars.save.2"),
      session: !!sessionStorage.getItem("windstars.save.2"),
    }));
    console.log("WebGL2", info);
    assert(info.noDebug && info.alive && info.session);
    assert.equal(info.guard, "untouched-player-marker");
    assert.match(info.name, title);
  };
  await page.goto(url.href);
  await start();
  mkdirSync("v03-shots/s6", { recursive: true });
  await page.screenshot({ path: study.id==="echo-strata" ? "v03-shots/s6/web-entry.png" : "v03-shots/s6/"+study.id+"-web-entry.png" });
  console.log(
    "PASS exact launcher / selected study; no debug; original save guard",
  );
  await context.setOffline(true);
  await page.reload();
  await start();
  assert.deepEqual(errors, []);
  assert.deepEqual(
    [...calls].filter((x) => !["null", url.origin].includes(x)),
    [],
  );
  console.log(
    "PASS offline reload; production ignores invalid editor payload; no external requests or console errors",
  );
  await context.close();
  console.log("Closed mobile context. Starting independent regular entry.");
  const normal = await browser.newPage({
    viewport: { width: 650, height: 420 },
  });
  normal.setDefaultTimeout(120000);
  normal.on("pageerror", (e) => console.error(e.message));
  normal.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await normal.goto(url.origin + "/?studio=2", {
    waitUntil: "domcontentloaded",
  });
  console.log("Regular entry document ready");
  await normal.waitForFunction(
    () =>
      document.body.dataset.ready === "1" ||
      document.getElementById("loading")?.textContent.includes("失败"),
  );
  const name = await normal.locator("#name").textContent();
  assert.match(name, /风语草原/);
  console.log("PASS no study selected, unmodified start", name);
} finally {
  await browser?.close();
  proc.kill("SIGTERM");
}
