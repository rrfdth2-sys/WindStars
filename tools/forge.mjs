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
const output = (file, data) => writeFileSync(file, fmt(data));
const help = `npm run forge -- <command>
  inspect                           current immutable base survey
  assets [query.json]               Chinese / structured asset filter
  select query.json                 deterministic approved selection
  new area.json output.json         create region from {id,title,bounds,start}
  edit project.json actions.json output.json
  export project.json tour.json new-directory   fresh in-game trial + E09 subset
  patch project.json id delta.json output.json
  validate [project.json]           static review, nonzero on error
  generate [project.json] [dir]     preview & isolated core data (NOT a pack)
  trial [project.json] [tour.json] [dir]  isolated Chromium + real physics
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
  if (command === "trial") {
    const { runTrial } = await import("../tests/forge-trial.mjs");
    await runTrial(...args);
    return;
  }
  const forge = await loadForge();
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
  if (command === "export") {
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
