import {
  realpathSync,
  mkdirSync,
  writeFileSync,
  mkdtempSync,
  renameSync,
  rmSync,
  existsSync,
} from "node:fs";
import { join, resolve, dirname } from "node:path";
import { loadForge } from "./forge-loader.mjs";
import { digest } from "./forge.mjs";
import { runTrial } from "../tests/forge-trial.mjs";
import { buildPack } from "./e09-pack.mjs";

// Always run the game on the exact snapshot staged for export.
export async function produce(doc, tour, destination) {
  const { compile, assertReady, layout } = await loadForge();
  const work = compile(doc),
    data = assertReady(work);
  if (
    !Array.isArray(tour?.steps) ||
    tour.steps.length > 200 ||
    !tour.steps.some((s) => s.go) ||
    !tour.steps.some((s) => s.checkpoint)
  )
    throw Error("试走需包含移动和恢复检查点");
  if (!destination || existsSync(destination)) throw Error("请指定新目录");
  for (const s of tour.steps)
    if (s.go && (!Array.isArray(s.go) || s.go.length < 2 || s.go.length > 4))
      throw Error("试走目标无效");
  const parent = dirname(resolve(destination));
  mkdirSync(parent, { recursive: true });
  const actual = realpathSync(parent);
  for (const name of ["public", "android", "dist", "src", "studio"]) {
    const root = resolve(name);
    if (actual === root || actual.startsWith(root + "/"))
      throw Error("导出目录必须在游戏、工具和构建目录之外");
  }
  const stage = mkdtempSync(join(parent, ".trial-"));
  const save = (name, value) => {
    const path = join(stage, name + ".json");
    writeFileSync(path, JSON.stringify(value) + "\n");
    return path;
  };
  try {
    const project = save("project", doc),
      itinerary = save("tour", tour);
    save("districts", data);
    const water = doc.areas
      .filter((a) => a.previewWater)
      .map((a) => ({ id: a.id, previewWater: a.previewWater }));
    if (water.length) save("preview-only", water);
    const assets = work.summary.some((s) => s.models)
      ? buildPack(data, join(stage, "scenery"))
      : null;
    const receipt = await runTrial(project, itinerary, stage);
    if (
      !receipt.stats.walk ||
      !receipt.stats.saves.length ||
      receipt.project !== digest(doc) ||
      receipt.districts !== digest(data) ||
      receipt.base !== digest(layout) ||
      receipt.itinerary !== digest(tour)
    )
      throw Error("试走与导出不一致");
    const report = {
      kind: "studio-core-review",
      testedArea: receipt.area,
      untested: data.map((d) => d.id).filter((id) => id !== receipt.area),
      project: receipt.project,
      districts: receipt.districts,
      summary: work.summary,
      findings: work.findings,
      frames: receipt.stats.frames,
      models: assets?.models ?? [],
      bytes: assets?.deltaBytes ?? 0,
    };
    save("review", report);
    renameSync(stage, destination);
    return report;
  } finally {
    if (existsSync(stage)) rmSync(stage, { recursive: true });
  }
}
