import { loadForge } from "./forge-loader.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
export const example = "studio/examples/jade-valley.json";
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const fmt = (x) => JSON.stringify(x, null, 2) + "\n";
const print = (x) => console.log(fmt(x));
export const digest = (x) =>
  createHash("sha256").update(JSON.stringify(x)).digest("hex");
const output = (file, data) => writeFileSync(file, fmt(data), { flag: "wx" });
const help = `npm run forge -- <command>
  inspect                           current immutable base survey
  water [water-plan.json|project.json]   S4 survey; editor preview only
  assets [query.json]               Chinese / structured asset filter
  asset-batch plan.json external-dir  E10-B candidate queue; never promotes
  select query.json                 deterministic approved selection
  new area.json output.json         create region from {id,title,bounds,start}
  edit project.json actions.json output.json
  produce project.json tour.json new-directory  fresh trial + E09 subset (old 3-arg export)
  patch project.json id delta.json output.json
  validate [project.json]           static review, nonzero on error
  generate [project.json] [dir]     preview & isolated core data (NOT a pack)
  trial [project.json] [tour.json] [dir]  isolated Chromium + real physics
  export [project.json] [dir]      verified core input only, NOT a pack
  build [project.json] [dir]       web game + reviewed data; base untouched
  pack [config.json] [dir]         separate protocol-1 inn / terrace only
  diff before.json after.json       stable-ID and lattice change report`;
export async function run([command, ...args]) {
  if (
    !command ||
    command === "help" ||
    command === "--help" ||
    args.includes("--help")
  ) {
    console.log(help);
    return;
  }
  const argLimit = { water: 1, generate: 2, trial: 3, build: 2, export: 3, pack: 2 };
  if (Object.hasOwn(argLimit, command) && args.length > argLimit[command])
    throw Error("参数过多，请检查帮助");
  if (["generate", "trial", "build", "export", "pack"].includes(command)) {
    const { checkOutput } = await import("./forge-export.mjs");
    // Either a new review folder, or an existing set of generated inputs.
    const target = command === "trial" || (command === "export" && args.length === 3)
      ? args[2] : args[1];
    if (target) checkOutput(target);
  }
  if (command === "edit" && args.length !== 3)
    throw Error("edit 需要工程、增量指令和新的输出文件");
  // Keep both established CLI forms. Three arguments always mean a fresh
  // isolated review; only a complete verified receipt set may publish a core.
  if (command === "export" && args.length === 3) command = "produce";
  if (command === "produce" && args.length !== 3)
    throw Error("produce 需要工程、试走脚本和新的导出目录");
  if (["export", "build", "pack"].includes(command)) {
    const { promote, compatible } = await import("./forge-export.mjs");
    if (command === "pack") await compatible(...args);
    else await promote(args[0], args[1], command === "build");
    return;
  }
  if (command === "trial") {
    const { runTrial } = await import("../tests/forge-trial.mjs");
    await runTrial(...args);
    return;
  }
  if (command === "asset-batch") {
    if (args.length !== 2) throw Error("asset-batch requires a plan JSON and an external cache");
    const { spawnSync } = await import("node:child_process");
    const { fileURLToPath } = await import("node:url");
    const script = fileURLToPath(new URL("./e10b-batch.py", import.meta.url));
    const r = spawnSync(process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3"),
      ["-B", script, ...args], { stdio: "inherit", shell: false });
    if (r.error) throw r.error;
    if (r.status !== 0) process.exitCode = r.status ?? 1;
    return;
  }
  const forge = await loadForge();
  if (command === "water") {
    const data=read(args[0]??"src/cartography/water/network.json");
    if(data?.schema===2) {
      const {results}=forge.compile(data);
      print(results.filter(r=>r.water).map(r=>({id:r.district.id,review:r.water})));
    } else {
      const {waterReview}=await loadForge("/studio/forge/water-review.ts");
      print(waterReview(data));
    }
    return;
  }
  if (command === "inspect") {
    print(forge.layout);
    return;
  }
  if (command === "assets" || command === "select") {
    const q = args[0] ? read(args[0]) : { approvedOnly: true };
    const items =
      command === "select" ? forge.selectAssets(q) : forge.queryAssets(q);
    print(
      items.map(
        ({
          id,
          name,
          title,
          tags,
          category,
          sourcePack,
          approved,
          triangles,
          collision,
          license,
          sha256,
          art,
        }) => ({
          id,
          name,
          title,
          category,
          sourcePack,
          tags,
          approved,
          triangles,
          collision,
          license,
          sha256,
          ...(art ? { production: { role: art.role, anchor: art.anchor, dimensions: art.dimensions,
            placementScale: art.placementScale, layers:art.layers, colliders: art.colliders, lod: art.lod,
            source: art.source, fingerprint: art.fingerprint } } : {}),
        }),
      ),
    );
    return;
  }
  if (command === "new") {
    const { id, title, bounds, start } = read(args[0]);
    output(
      args[1],
      forge.parseProject({
        schema: 2,
        world: "windstars",
        areas: [forge.blank(id, title, bounds, start)],
        prefabs: [],
      }),
    );
    return;
  }
  const doc = forge.parseProject(read(args[0] ?? example));
  if (command === "edit") {
    const { area, actions } = read(args[1]);
    const { edit } = await loadForge("/studio/forge/edit.ts");
    output(args[2], edit(doc, area, actions));
    return;
  }
  if (command === "produce") {
    const { produce } = await import("./production.mjs");
    print(await produce(doc, read(args[1]), args[2]));
    return;
  }
  if (command === "patch") {
    output(
      args[3],
      forge.parseProject(forge.patch(doc, args[1], read(args[2]))),
    );
    return;
  }
  const { previewSvg, compareBuild } = await loadForge(
    "/studio/forge/report.ts",
  );
  const work = forge.compile(doc);
  if (command === "diff") {
    print(compareBuild(work, forge.compile(read(args[1]))));
    return;
  }
  const summary = {
    ok: work.ok,
    base: digest(forge.layout),
    project: digest(doc),
    districts: digest(work.districts),
    summary: work.summary,
    findings: work.findings,
    kind: "core-review",
    playtest: "NOT RUN",
  };
  if (command === "validate") {
    print(summary);
    forge.assertReady(work);
    return;
  }
  if (command === "generate") {
    const dir = args[1] ?? ".studio-build";
    mkdirSync(dir, { recursive: true });
    output(join(dir, "report.json"), summary);
    for (const [i, r] of work.results.entries()) {
      writeFileSync(join(dir, r.district.id + ".svg"), previewSvg(work, i));
      output(join(dir, r.district.id + ".assets.json"), r.audit);
    }
    print(summary);
    const data = forge.assertReady(work);
    // Failed builds cannot be promoted: downstream export recomputes the
    // project & district checksums and requires a matching in-game receipt.
    writeFileSync(join(dir, "districts.json"), JSON.stringify(data) + "\n");
    return;
  }
  throw Error(help);
}
if (import.meta.main)
  run(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
