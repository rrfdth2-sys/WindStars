import { approvedVite,fromStage,planApproved } from "./e10b-build.mjs";
import { strict as assert } from "node:assert";
import {
  readFileSync,
  writeFileSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  existsSync,
  realpathSync,
  statSync,
} from "node:fs";
import { dirname, basename, isAbsolute, join, resolve, relative, sep } from "node:path";
import { execFileSync } from "node:child_process";
import { build } from "vite";
import { createHash } from "node:crypto";
import { runtimeId } from "./forge-runtime.mjs";
import { loadForge } from "./forge-loader.mjs";
import { example, digest } from "./forge.mjs";
import { auditCore } from "./e09-pack.mjs";
import { build as pack } from "./release.mjs";
import { inspect, registry, CORE, CONTENT_ABI } from "../src/core/protocol.ts";

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const put = (p, o) =>
  writeFileSync(p, JSON.stringify(o, null, 2) + "\n", { flag: "wx" });
const fileSha = (p) =>
  createHash("sha256").update(readFileSync(p)).digest("hex");
const joinSlash = (p) => p.replaceAll("\\", "/");
export function checkOutput(dir) {
  let ancestor = resolve(dir);
  const tail = [];
  while (!existsSync(ancestor)) {
    if (ancestor === dirname(ancestor)) throw Error("输出路径不存在");
    tail.unshift(basename(ancestor));
    ancestor = dirname(ancestor);
  }
  const dest = resolve(realpathSync(ancestor), ...tail);
  for (const forbidden of [
    "public",
    "src",
    "studio",
    "dist",
    "android",
    "node_modules",
    ".git",
  ]) {
    const here = relative(resolve(forbidden), dest);
    if (!isAbsolute(here) && here !== ".." && !here.startsWith(".." + sep))
      throw Error("不能把交付区写入受保护目录 " + forbidden);
  }
  return dest;
}
function stage(dir, stem) {
  const dest = checkOutput(dir);
  mkdirSync(dest, { recursive: true });
  return mkdtempSync(join(dest, stem + "-"));
}
// This guards against accidental stale/partial local tests, not dishonest
// authorship: repeat the real game trial independently before publication.
export function gate(district, ticket, tour, keys) {
  const id = district.id,
    s = ticket?.stats;
  assert(
    ticket?.kind === "windstars.studio.trial.2" &&
      ticket.area === id &&
      tour?.area === id,
    "没有本区域试走记录 " + id,
  );
  for (const [k, value] of Object.entries(keys))
    assert.equal(
      ticket[k],
      value,
      "试走与本次 " + k + " 不一致，请重新试走 " + id,
    );
  assert.equal(ticket.itinerary, digest(tour), "试走步骤已改变 " + id);
  assert(
    s?.frames > 0 &&
      s.walk > 0 &&
      s.walk === tour.steps.filter((step) => !!step.go).length,
    "未完成实走 " + id,
  );
  assert(
    s?.saves?.length &&
      s.saves.every(
        (x) =>
          x.grounded === true &&
          x.flight === false &&
          x.distance >= 0 &&
          x.distance < 0.2,
      ),
    "缺少安全存档点 " + id,
  );
  assert(s.reload >= 0 && s.reload < 0.36, "缺少重载校验 " + id);
  assert(
    s.registry &&
      ["misses", "marks", "lines"].every((k) => s.registry[k]?.length === 0),
    "模型/标记/交通缺失 " + id,
  );
  assert(
    s.terrain?.mismatched?.length === 0 &&
      s.terrain.aligned === s.terrain.samples,
    "地形碰撞不一致 " + id,
  );
  if (district.field.heights.some((v) => v !== null))
    assert(s.terrain.samples > 0, "没有地形碰撞样本 " + id);
  for (const f of district.features.filter((f) =>
    ["lift", "cable", "boat"].includes(f.kind),
  )) {
    const samples = s.lines.filter((l) => l.id === f.id && l.midSave === true);
    assert(
      samples.some((l) => !l.passenger && l.from !== l.to),
      "缺少召回 " + f.id,
    );
    for (let i = 0; i < f.points.length; i++)
      assert(
        samples.some((l) => l.passenger && l.to === i && l.from !== i),
        "未试乘到达 " + f.id + " 站 " + (i + 1),
      );
  }
  return {
    id,
    route: ticket.itinerary,
    walk: s.walk,
    frames: s.frames,
    rides: s.ride,
    recalls: s.recall,
    saves: s.saves.length,
    terrain: s.terrain,
    reload: s.reload,
    ranAt: ticket.ranAt,
  };
}
export async function verify(file = example, dir = ".studio-build") {
  const forge = await loadForge(),
    doc = forge.parseProject(json(file)),
    work = forge.compiler()(doc),
    districts = forge.assertReady(work);
  const keys = {
    base: digest(forge.layout),
    project: digest(doc),
    districts: digest(districts),
    engine: runtimeId(),
  };
  assert.deepEqual(
    json(join(dir, "districts.json")),
    districts,
    "本地编译数据与待交付区域不符，请重新 generate",
  );
  const report = json(join(dir, "report.json"));
  assert(
    report.ok &&
      report.kind === "core-review" &&
      ["base", "districts", "project"].every((k) => report[k] === keys[k]),
    "过期的生成检查报告",
  );
  const records = districts.map((d) => {
    const ticket = json(join(dir, "trial-" + d.id + ".json")),
      tour = json(join(dir, "tour-" + d.id + ".json"));
    return { ticket, tour, result: gate(d, ticket, tour, keys) };
  });
  return { keys, doc, districts, work, records };
}
export async function promote(
  file = example,
  dir = ".studio-build",
  web = false,
) {
  const { keys, doc, districts, work, records } = await verify(file, dir);
  const root = stage(
    dir,
    (web ? "core" : "review") + "-" + keys.districts.slice(0, 12),
  );
  // Never overwrite the base districts.json, world.json, a previous receipt or
  // the production dist. All writes are isolated under a fresh delivery root.
  put(join(root, "project.studio.json"), doc);
  put(join(root, "districts.json"), districts);
  for (const { ticket, tour } of records) {
    put(join(root, "trial-" + ticket.area + ".json"), ticket);
    put(join(root, "tour-" + ticket.area + ".json"), tour);
  }
  const receipt = {
    kind: web ? "standalone-core-web" : "verified-core-input",
    core: CORE,
    contentABI: CONTENT_ABI,
    ...keys,
    summary: work.summary,
    warnings: work.findings,
    tests: records.map((x) => x.result),
    note: "局部抽样和实际路线，不代表所有碰撞均已检查。不能安装为内容包。",
    showcase: districts.map((d) => ({
      id: d.id,
      title: d.title,
      hash: "#showcase=" + d.id,
      ...(d.caveStudy ? {study: true}:{}),
    })),
  };
  if (web) {
    const e10b=planApproved(districts.map(d=>{
      const w=d.caveStudy?.westDress;
      const decor=(d.caveStudy?.dryNooks??[]).map(n=>({id:n.id,kind:"model",model:n.asset,solid:false,scale:1,points:[n.at]}));
      if(w)decor.push({id:"west-high-torch",kind:"model",model:w.asset,solid:false,scale:w.scale,points:[[-144,0,-w.depth,"L-1"]]});
      return decor.length?{...d,features:[...d.features,...decor]}:d;
    }));
    const outDir = join(root, "web"),
      target = joinSlash(resolve("src/cartography/districts.json"));
    let loads = 0;
    // Vite's SSR compiler above initializes NODE_ENV=development. Reset for
    // the build and fail closed if a plugin leaves development hooks enabled.
    const previous = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = "production";
      await build({
        mode: "production",
        logLevel: "error",
        build: { outDir, emptyOutDir: false },
        plugins: [
          approvedVite(e10b),
          {
            name: "windstars-reviewed-core-input",
            enforce: "pre",
            configResolved(config) {
              assert(
                config.isProduction &&
                  config.mode === "production" &&
                  config.env.PROD === true &&
                  config.env.DEV === false,
                "阻止把开发构建当作核心发布",
              );
            },
            load(id) {
              if (joinSlash(id) === target) {
                loads++;
                return JSON.stringify(districts);
              }
            },
          },
        ],
      });
    } finally {
      if (previous === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previous;
    }
    assert.equal(loads, 1, "未读入已验收区域");
    const decor=fromStage(e10b,resolve("studio/approved-west"),outDir);
    execFileSync(process.execPath, ["tools/offline.mjs", outDir], {
      stdio: "inherit",
    });
    const assets = auditCore(outDir,decor);
    const tree = {};
    for (const name of readdirSync(outDir, { recursive: true }).sort()) {
      const path = join(outDir, name);
      if (statSync(path).isFile()) tree[joinSlash(name)] = fileSha(path);
      if (name.endsWith(".js")) {
        const code = readFileSync(path, "utf8");
        for (const flag of [
          "windstars.studio.trial.2",
          "windstars.studio.1",
          "windstars.studio.project.2",
          "missing-local-preview",
          "window.debug=",
        ])
          assert(!code.includes(flag), "发布版残留开发入口: " + flag);
      }
    }
    assert(
      Object.keys(tree).includes("sw.js") &&
        Object.keys(tree).includes("index.html"),
    );
    receipt.compiled = { tree, assets, ...(Object.keys(decor).length?{approvedDecor:decor}:{} ) };
  }
  assert.equal(keys.engine, runtimeId(), "构建时引擎发生变化");
  put(join(root, "delivery.json"), receipt);
  console.log(
    "PASS",
    receipt.kind,
    "base",
    keys.base,
    "districts",
    keys.districts,
  );
  console.log("DELIVERY", joinSlash(relative(process.cwd(), root)));
  return { root, receipt };
}
// Protocol 1 is intentionally much smaller than a Studio project. Never
// silently discard unsupported fields or convert a whole region to a pack.
export async function compatible(
  file = "studio/examples/lantern-terrace.json",
  dir = ".studio-build",
) {
  const config = json(file);
  assert(
    config?.regions?.length &&
      Array.isArray(config.regions) &&
      Object.keys(config).every((k) =>
        "id version name notes requiresCore requires baseVersion conflicts regions"
          .split(" ")
          .includes(k),
      ),
    "请使用原协议的独立内容配置；工程数据需要核心构建",
  );
  for (const r of config.regions) {
    assert(
      Object.keys(r).sort().join(",") === "body,id,name" &&
        ["sky-terrace", "timber-inn"].includes(r.body?.kind),
      "当前内容协议不支持这一组件",
    );
  }
  const checked = await pack(config);
  registry([checked]);
  const root = stage(dir, "compatible"),
    path = join(
      root,
      checked.manifest.packId + "-" + checked.manifest.version + ".wind.json",
    );
  writeFileSync(path, checked.raw, { flag: "wx" });
  const roundtrip = await inspect(readFileSync(path, "utf8"));
  assert.equal(roundtrip.hash, checked.hash);
  const receipt = {
    kind: "declarative-content",
    protocol: checked.manifest.protocolVersion,
    pack: checked.manifest.packId,
    version: checked.manifest.version,
    sha256: checked.hash,
    size: checked.size,
    notice:
      "仅旧协议可声明的组件，不包含示范地图、运行时代码或编辑器；尚未在任何设备安装。",
  };
  put(join(root, "delivery.json"), receipt);
  console.log("PASS", receipt.kind, receipt.sha256);
  console.log("CONTENT", joinSlash(relative(process.cwd(), path)));
  return { path, root, receipt };
}
