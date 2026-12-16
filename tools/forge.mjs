import { loadForge } from "./forge-loader.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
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
  cave                                     show reusable cave presets\n  cave base-project.json study.json output.json  append isolated cave overlay\n  water [water-plan.json|project.json]   S4 survey; editor preview only
  assets [query.json]               Chinese / structured asset filter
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
  scene-list                             eight native G04 scene templates
  z-relay [recipe.json]                survey staged lift ports (isolated, no routing)
  cottage                               list three versioned exterior grammars
  cottage build archive.zip new-dir      repeatable CC0 Forge/V01-B shells, not admission
  cottage site project.json generated.json [sites.json]   dry placement screening
  continuous-plan project.json recipes.json review-id [previous-recipes.json]
  scene-plan project.json|- recipes.json review-id [previous-recipes.json]
  scene-review project.json review-id   isolated G03 static candidate only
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
  if (command === "z-relay") {
    if (args.length > 1) throw Error("z-relay [recipe.json]");
    const {compileZRelay} = await loadForge("/studio/forge/m02-z-lift.ts");
    const p = await compileZRelay(read(args[0] ?? "studio/examples/m02/z-relay.json"));
    print({scope:"preview", worldGrant:false, fingerprint:p.region.fingerprint,
      landings:p.landings, devices:p.stages, pairs:p.portPairs, map:p.spec});
    return;
  }
  if (command === "cottage") {
    if (!args.length) { print(read("studio/forge/rustic-cottages.json")); return; }
    if (args[0] === "build" && args.length === 3) {
      const { execFileSync } = await import("node:child_process");
      execFileSync("python3", ["-B", "tools/creekwind-generate-cottages.py", args[1], args[2]], {stdio:"inherit"});
      return;
    }
    if (args[0] === "site" && (args.length === 3 || args.length === 4)) {
      const generated = read(args[2]);
      const recipe = createHash("sha256").update(readFileSync("studio/forge/rustic-cottages.json")).digest("hex");
      if (generated.recipe !== recipe || !Array.isArray(generated.rows) || generated.rows.length !== 3)
        throw Error("cottage site requires the current three-preset build receipt");
      for (const r of generated.rows) {
        if (!/^ws_v01b_[a-z_0-9]+_s[0-9]{3}_lod1\.glb$/.test(r.file)) throw Error("unexpected cottage asset path");
        const b = readFileSync(join(dirname(args[2]),r.file));
        if (b.length !== r.bytes || b.length > 330000 || createHash("sha256").update(b).digest("hex") !== r.sha256)
          throw Error("cottage asset changed; rebuild the three presets");
      }
      const { reviewCottages } = await loadForge("/studio/forge/cottage-siting.ts");
      const sites = reviewCottages(read(args[1]), generated,args[3] ? read(args[3]):undefined);
      print(sites);
      if (sites.some(s=>s.decision==="HOLD")) process.exitCode=2;
      return;
    }
    throw Error("cottage | cottage build archive.zip new-dir | cottage site project.json generated.json");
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
  if(command==="scene-list"){
    if(args.length)throw Error("scene-list takes no arguments");
    const {sceneKinds}=await loadForge("/studio/forge/scenes.ts");
    print(sceneKinds);return;
  }
  if(command==="scene-plan"){
    if(args.length!==3&&args.length!==4)throw Error("scene-plan needs base, recipes, a review id, and optionally previous recipes");
    const {scenePlan}=await import("./studio-review.mjs");
    const result=await scenePlan(...args);
    print(result);
    if(result.report.state==="REJECTED")process.exitCode=2;
    return;
  }
  if(command==="continuous-plan"){
    if(args.length!==3&&args.length!==4)throw Error("continuous-plan needs base, recipes, a review id, and optionally previous recipes");
    const {continuousPlan}=await import("./studio-review.mjs");
    const result=await continuousPlan(...args); print(result);
    if(result.report.state==="REJECTED")process.exitCode=2;
    return;
  }
  if(command==="scene-review"){
    if(args.length!==2)throw Error("scene-review only accepts project.json and a review id");
    const {sceneReview}=await import("./studio-review.mjs");
    print(await sceneReview(args[0],args[1]));
    return;
  }
  if (command === "trial") {
    const { runTrial } = await import("../tests/forge-trial.mjs");
    await runTrial(...args);
    return;
  }
  const forge = await loadForge();
  if(command==="cave"){
    const {strata}=await loadForge("/studio/forge/geology.ts");
    if(!args.length){print(strata);return;}
    if(args.length!==3)throw Error("需要工坊原工程、试样配方和新文件");
    const input=forge.parseProject(read(args[0])),study=read(args[1]);
    if(!study?.caveStudy)throw Error("只接收洞穴试样配方");
    const work=forge.compiler()({...input,areas:[...input.areas,study]});
    forge.assertReady(work);
    output(args[2],work.project);
    print({summary:work.summary,studies:work.districts.filter(d=>d.caveStudy).map(d=>d.caveStudy),input:digest(input),output:digest(work.project)});
    return;
  }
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
