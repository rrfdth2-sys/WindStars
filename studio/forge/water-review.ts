import { aquaticPresets, aquaticPresentationSchema, moonPresentation, ravinePilot, ravinePresentation } from "../../src/water/presentation-profile";
import { contactProfile } from "../../src/water/contact-profile";
// Read-only survey shared by Studio and the CLI. No second flow, asset or physics runtime.
import { basin, readWater, type XYZ } from "./water-api1";
import { createField, dropAt } from "../../src/cartography/water/field";
import { surveyedBed } from "../../src/cartography/water/map";
import { stock } from "../../src/cartography/water/habitat";
import { bedBrushes } from "../../src/cartography/water/bed";

export function waterReview(
  input: unknown,
  land?: (x: number, z: number) => number,
) {
  const plan = readWater(input);
  const cut = bedBrushes(plan);
  const field = createField(plan, (b, x, z) => {
    if (!land) return surveyedBed(b, x, z);
    if (b.bed === "terrain") return cut(x, z, land(x, z));
    if (b.bed === "gallery") return Infinity; // A draft has no surveyed tunnel yet.
    return undefined;
  });
  const warnings: string[] = [];
  const at = ([x, y, z]: XYZ) => field.sample({ x, y, z }, 0, 0.01);
  const paths = plan.bodies.map((b) => {
    if (land && b.bed === "gallery")
      warnings.push(b.id + "：草稿缺少真实洞室测绘，需在核心中验证");
    const points =
      b.kind === "waterfall"
        ? Array.from({ length: 13 }, (_, i) => {
            const { x, y, z } = dropAt(b, i / 12);
            return [x, y, z] as XYZ;
          })
        : basin(b)
          ? b.points.concat([b.points[0]])
          : b.points;
    // Sample interiors too: gallery endpoints can both be dry ramps.
    const candidates: XYZ[] = [];
    if (!basin(b) && b.kind !== "waterfall") {
      for (let i = 1; i < b.points.length; i++) {
        const [x, y, z] = b.points[i - 1],
          [u, v, w] = b.points[i];
        candidates.push([(x + u) / 2, (y + v) / 2, (z + w) / 2]);
      }
    }
    const probes =
      b.kind === "waterfall"
        ? []
        : candidates
            .concat(b.points)
            .slice(0, 24)
            .flatMap((p) => {
              const wet = at(p);
              return wet?.body === b
                ? [{ at: p, current: wet.current, depth: wet.depth }]
                : [];
            });
    if (!basin(b) && b.kind !== "waterfall" && !probes.length)
      warnings.push(b.id + "：中心线未命中可用水柱，请核对河床或重叠区");
    return {
      id: b.id,
      title: b.title,
      layer: b.layer,
      kind: b.kind,
      points,
      probes,
      surfaceContact: contactProfile(b),
    };
  });
  const falls = field.falls.map((b) => {
    const end = dropAt(b, 1),
      start = b.points[0];
    const source = plan.bodies.find(
      (o) =>
        o.next === b.id &&
        o.kind !== "waterfall" &&
        Math.hypot(...o.points.at(-1)!.map((n, i) => n - start[i])) <=
          Math.max(0.25, b.width / 2),
    );
    if (!source) warnings.push(b.id + "：未找到相接的上游河口");
    const hit = at(b.points[1]);
    if (!hit || hit.body.id !== b.next || Math.abs(hit.surfaceY - end.y) > 0.15)
      warnings.push(b.id + "：落点与受水面不符");
    return {
      id: b.id,
      upstream: source?.id ?? null,
      target: b.next,
      actual: hit?.body.id ?? null,
      seconds: end.duration,
      velocity: end.velocity,
      impact: hit?.impact ?? 0,
    };
  });
  const habitats = (plan.habitats ?? []).map((h) => {
    const s = stock(field, h);
    if ((!s.fish.length && h.fish) || (!s.plants.length && h.plants))
      warnings.push(h.id + "：未生成有效鱼群或水草，核查水深与河床");
    return {
      id: h.id,
      at: h.at,
      layer: s.b.layer,
      fish: s.fish.length,
      plants: s.plants.length,
      luminous: s.luminous,
    };
  });
  for (const p of plan.landmarks ?? [])
    if (at(p.at)?.body.id !== p.body)
      warnings.push(p.id + "：水下地标未命中指定水柱，需试走核验");
  return {
    previewOnly: true,
    aquaticPresentation: {
      schema: aquaticPresentationSchema,
      presets: aquaticPresets,
      trialBindings: plan.bodies.flatMap(b => {
        const preset=moonPresentation(b);
        return preset?[{body:b.id,layer:b.layer,preset}]:[];
      }),
      boundedRiverTrials: plan.bodies.flatMap(b=>{
        const preset=ravinePresentation(b);
        return preset?[{body:b.id,layer:b.layer,preset,reachX:[ravinePilot.fromX,ravinePilot.toX]}]:[];
      }),
    },
    seed: plan.seed,
    paths,
    falls,
    habitats,
    warnings,
    manual: [
      "Rapier 河床、洞顶净空、跨层水路和真实存档仍需独立游戏试走；此预览不授予内容包水域权限。",
    ],
  };
}
