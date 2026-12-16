// M02-B. Local metres (+X right, Y up, north −Z). No unsurveyed world anchor.
// The only chartable rails are the fixed landings. Hoists are devices, never
// zero-length edges between runs. All bends in this profile are reversals at rest.
import { WORLD } from "../../src/core/protocol";
import { surveyRailRegion, type RailRegionSpec } from "../../src/cartography/rail-region";
import { checkLoadedLiftPortPair, type LoadedLiftConfig } from "../../src/cartography/rail-lift";
import { compileFixedRailLane, type RailVec } from "../../src/cartography/rail-line";
import { railCartPreset } from "../../src/cartography/rail-cart";

export type RelayRecipe = {
  schema: "windstars.forge.rail.z-relay.v1";
  id: string;
  revision: number;
  risesM: readonly number[];
  deckLengthM: number;
  deckWidthM: number;
  spanM: number;
  leadM: number;
  gaugeM: number;
};
const bounded = (v: number, min: number, max: number) => Number.isFinite(v) && v >= min && v <= max;
export async function compileZRelay(input: RelayRecipe) {
  const { id, revision, deckLengthM, deckWidthM, gaugeM, spanM, leadM } = input;
  const h = deckLengthM / 2,
    pitch = spanM + deckLengthM;
  if (
    input.schema !== "windstars.forge.rail.z-relay.v1" ||
    !Array.isArray(input.risesM) ||
    !bounded(input.risesM.length, 2, 12) ||
    !bounded(deckLengthM, 4.6, 5.55) ||
    !bounded(deckWidthM, 2.5, 3) ||
    gaugeM !== 1.06 ||
    !bounded(spanM, 4.2, 9) ||
    !bounded(leadM, 5.8, 9)
  )
    throw Error("Z: invalid recipe, gauge, landing or dimensions");
  const rises = [...input.risesM],
    n = rises.length;
  const x = (i: number) => (i % 2 ? -pitch : 0),
    levels = [0];
  const stages = rises.map((rise, i) => {
    // Shared end needs room both for the raised gate and for a second
    // column's base above the previous top beam.
    const middle = i !== 0 && i !== n - 1;
    if (!bounded(rise, middle ? 4.5 : 1.6, 8)) throw Error("Z: stage rise or overhead clearance");
    const center: RailVec = [x(i), levels[i], 0],
      sign = i === 0 || i % 2 ? -1 : 1;
    const forward: RailVec = [sign, 0, 0],
      highEnd = middle ? ("rear" as const) : ("front" as const);
    levels.push(levels[i] + rise);
    const low = { position: [center[0] - sign * h, levels[i], 0] as RailVec, tangent: forward, gaugeM };
    const high = {
      position: [center[0] + (middle ? -sign : sign) * h, levels[i + 1], 0] as RailVec,
      tangent: forward,
      gaugeM,
    };
    const config: LoadedLiftConfig = {
      id: id + ".lift." + i,
      measuredRiseM: rise,
      deckLengthM,
      deckWidthM,
      sweptHeadroomM: 2.8,
      maxSpeedMps: 1.2,
      accelerationMps2: 0.65,
      emergencyDecelMps2: 1.05,
    };
    checkLoadedLiftPortPair(config, center, forward, low, high, highEnd);
    return { config, geometry: { center, forward, low, high, highEnd } };
  });
  const inset = railCartPreset.occupiedHalfM;
  const landings = levels.map((y, i) => {
    const a = i === 0 ? h + leadM : stages[i - 1].geometry.high.position[0];
    const b = i === n ? a + Math.sign(a - x(n - 1)) * leadM : stages[i].geometry.low.position[0];
    const left = Math.min(a, b),
      right = Math.max(a, b),
      width = right - left;
    if (Math.abs(width - (i === 0 || i === n ? leadM : spanM)) > 1e-7)
      throw Error("Z: fixed rail is not a landing span");
    const from = i === 0 ? a - inset : x(i - 1),
      to = i === n ? b - Math.sign(b - a) * inset : x(i);
    return { id: id + ".landing." + i, y, from, to, left, right, width };
  });
  const resources = ["m02.loaded-lift", "m02.fixed-track"];
  const runs: RailRegionSpec["runs"] = landings.map(({ id, left, right, y, width }) => ({
    id,
    layer: "L0",
    direction: "both",
    gaugeM,
    maxGrade: 0.16,
    minRadiusM: 6,
    edges: [
      {
        id: id + ".steel",
        points: [
          [left, y, 0],
          [left + width / 3, y, 0],
          [right - width / 3, y, 0],
          [right, y, 0],
        ],
      },
    ],
  }));
  const spec: RailRegionSpec = {
    schema: "windstars.rail.region.v1",
    id,
    revision,
    world: WORLD,
    units: "m",
    north: "-Z",
    runs,
    devices: stages.map(({ config, geometry }, i) => ({
      id: config.id,
      kind: "lift",
      runId: landings[i].id,
      sM:
        Math.abs(geometry.low.position[0] - landings[i].left) < 0.001
          ? 0
          : compileFixedRailLane("main", runs[i].edges, 0.16, 6, 0).lengthM,
      resources,
    })),
    ports: landings.flatMap((l) =>
      (["start", "end"] as const).map((end) => ({ id: l.id + "." + end, runId: l.id, end })),
    ),
    stops: [0, n].map((i) => ({
      id: id + ".stop." + i,
      runId: landings[i].id,
      title: i ? "上层试验台" : "下层试验台",
      sM: (i ? landings[i].to : landings[i].from) - landings[i].left,
    })),
    lines: [],
    resources,
    links: [],
  };
  const region = await surveyRailRegion(spec, "preview");
  const portPairs = stages.map(({ geometry }, i) =>
    [geometry.low, geometry.high].map(({ position }, k) => {
      const runId = landings[i + k].id;
      const port = region.ports.find(
        (p) => p.runId === runId && Math.hypot(...p.position.map((u, j) => u - position[j])) < 0.001,
      );
      if (!port || port.gaugeM !== gaugeM) throw Error("Z: no registered steel at mechanical port");
      return port;
    }),
  );
  return { stages, landings, spec, region, portPairs, halfM: h, pitch, levels };
}
export type RelayAssembly = Awaited<ReturnType<typeof compileZRelay>>;
