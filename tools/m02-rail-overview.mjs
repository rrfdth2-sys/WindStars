/** Export the evidence ledger and SVG using the same Forge survey and map modules as the world host.
 * node tools/m02-rail-overview.mjs <exact district JSON> <output stem> [additional-entry JSON] [published lift geometry JSON] [manual-lift proof manifest] [mobile diagram source manifest]
 * Run in the exact M02 dual-production checkout; additional-entry JSON is an array of
 * {label, status:"BUILT_ONLY"|"PLANNED"|"DRIVEN", files:[{path,sha256}], rideProof?, note} entries.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "vite";
import { renderPhoneRailAtlas } from "./m02-rail-phone.mjs";
const [districtPath, out, extras, liftPath, manualLiftPath, phonePath] =
  process.argv.slice(2);
assert(districtPath && out, "pass pinned district JSON and output stem");
const D = "studio/examples/m02/",
  E = "checks/m02/";
const file = (name, sha256) => ({ path: D + name, sha256 });
const legacy = file(
  "creekwind-south.route.json",
  "01af9ed62078c029e11bfd8a07ad72c369e1d1c43675b3fe5d9fff90faa91c0f",
);
const extension = file(
  "village-south-extension.route.json",
  "38688031419c1266e03eb84ab7a70798e562a23efe082bebdae180f27cfdde1e",
);
const jade = file(
  "jade-south.route.json",
  "237d6e3c65f05d909bd05c1368dfd6e29682e9cdbc2180e6f21c576946f86f9a",
);
const entries = [
  { label: "东草甸—溪风村—村南", status: "DRIVEN", files: [legacy, extension] },
  { label: "玉谷南线", status: "DRIVEN", files: [jade] },
  {
    label: "贴坡工坊样段",
    status: "SAMPLE",
    files: [
      file(
        "hillside.ride.json",
        "5f40195c599da3bdb993248c944141f831619f76d9b8b018733a18dc7825ce7b",
      ),
    ],
  },
  {
    label: "双岸跨溪工坊样段",
    status: "SAMPLE",
    files: [
      file(
        "shore-span.ride.json",
        "1f2a175020adacd175be909d71db90c20d90b584addbfad1e3d0831aa5e12feb",
      ),
    ],
  },
];
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
function read({ path, sha256, source, logicalPath }) {
  let b;
  try {
    b = readFileSync(path);
  } catch (err) {
    if (err.code !== "ENOENT" || !/^[0-9a-f]{40}$/.test(source ?? ""))
      throw err;
    const name = logicalPath ?? path;
    assert(
      /^[a-zA-Z0-9_/.-]+$/.test(name) &&
        !name.includes("..") &&
        !name.startsWith("/"),
    );
    b = execFileSync("git", ["show", source + ":" + name]);
  }
  assert.equal(hash(b), sha256, "SHA-256 mismatch: " + path);
  return JSON.parse(b);
}
const addons = extras ? JSON.parse(readFileSync(extras)) : [];
assert(
  Array.isArray(addons) &&
    addons.every(
      (a) =>
        (["BUILT_ONLY", "PLANNED"].includes(a.status) ||
          (a.status === "DRIVEN" &&
            a.rideProof &&
            a.files?.length >= 1 &&
            a.files.length <= 2)) &&
        typeof a.label === "string" &&
        a.files?.length,
    ),
);
entries.push(...addons);
const liftFile = liftPath && {
  path: liftPath,
  logicalPath: "studio/examples/m02/meadow-jade-lift.geometry.json",
  source: "3b64e773737e9a921d35b6c9a8f1cc0547e029fc",
  sha256: "855bdc1f1ab92851ec12696c6cce466111e628f85b4bc2c8eb363c727dc0881d",
};
const lift = liftFile && read(liftFile);
const manualLift = manualLiftPath
  ? JSON.parse(readFileSync(manualLiftPath))
  : null;
if (manualLift) {
  assert(lift && Array.isArray(manualLift) && manualLift.length === 5);
  const [shaft, high, pin, relay] = manualLift.map(read);
  assert.equal(pin.schema, "windstars.m02.loaded-lift.pin-order.v1");
  assert.equal(pin.U01DefaultMount, "CLOSED");
  assert.equal(pin.productionHostRecheck.status, "PASS");
  assert.equal(pin.productionHostRecheck.movingTicksWithExtendedPin, 0);
  assert.equal(pin.productionHostRecheck.pageErrors, 0);
  assert.equal(relay.schema, "windstars.m02.z-relay.proof.v1");
  assert.equal(relay.status, "PASS isolated, HOLD route admission");
  assert.equal(shaft.schema, "windstars.m02.loaded-lift-world-touch.v1");
  assert.equal(shaft.geometryDigest, liftFile.sha256);
  assert.equal(shaft.shaft.mechanicalStrokeM, lift.lift.verticalTravelM);
  assert.deepEqual(shaft.shaft.collisions, []);
  assert.match(shaft.inputInTransit, /^PASS/);
  assert.equal(shaft.automaticRouting, "NOT IMPLEMENTED / CLOSED");
  assert.equal(high.schema, "windstars.m02.loaded-lift-east-meadow-through.v1");
  assert.equal(
    high.status,
    "PASS physical candidate full high viaduct both ways",
  );
  assert.equal(high.automatic, "CLOSED");
  assert.deepEqual(high.rawTest.errors, []);
  assert.equal(high.upperApproach.actualStop, "m02.east-meadow");
}
if (lift) {
  assert.equal(lift.stage, "RAPIER_STATIC_SITE_GEOMETRY");
  assert.equal(lift.runtime, "NOT RUN");
  entries.push({
    label: "东草甸—玉谷升降两端引轨",
    status: "BUILT_ONLY",
    files: [liftFile],
    note: "L1 静态碰撞；实际宿主未装载。19.73 m 升程独立记，不算路轨或站。",
  });
}
function liftView(raw, side) {
  const q = raw[side],
    id = "m02.meadow-jade.atlas." + side;
  const edge = q.edges;
  const startId = side === "upper" ? id + ".from-meadow" : id + ".from-jade";
  const endId =
    side === "upper" ? raw.lift.stableUpperPort : raw.lift.stableLowerPort;
  const liftEnd = "end";
  return {
    schema: "windstars.rail.region.v1",
    id,
    revision: 1,
    world: "windstars",
    units: "m",
    north: "-Z",
    runs: [
      {
        id,
        layer: "L0",
        gaugeM: raw.lift.gaugeM,
        direction: "both",
        maxGrade: 0.18,
        minRadiusM: 2.5,
        edges: edge,
      },
    ],
    lines: [{ id, title: "升降引轨地形候选", runs: [id] }],
    stops: [],
    devices: [],
    links: [],
    resources: [],
    ports: [
      { id: startId, runId: id, end: "start" },
      { id: endId, runId: id, end: "end" },
    ],
    atlasOnly: {
      liftEnd,
      liftId: endId,
      xyz:
        side === "upper"
          ? raw.lift.upperOutsidePort
          : raw.lift.lowerOutsidePort,
      lengthM: q.lengthM,
    },
  };
}
const districts = read({
  path: districtPath,
  sha256: "5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4",
});
const water = read({
  path: "src/cartography/water/network.json",
  sha256: "dca81a69fa45d53a88fb84bbce6f513057aa1eafb0f8aecf7403854f577c8811",
}).bodies.filter((b) => b.layer === "L0" && b.kind === "river");
const landmarkSource = readFileSync("src/land.ts", "utf8");
const sitesBlock = landmarkSource.match(
  /export const sites = \[([\s\S]*?)\] as const;/,
)?.[1];
assert(sitesBlock, "site list missing");
const siteLabels = [
  ...sitesBlock.matchAll(
    /\["([^"]+)", (-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?)\]/g,
  ),
].map(([, title, x, z]) => ({ title, x: Number(x), z: Number(z) }));
assert(
  siteLabels.some((p) => p.title === "镜月湖泊"),
  "missing verified lake label",
);
const dual = read({
  path: E + "dual-world-production-touch.json",
  sha256: "9d7905465f396890b167081b3029cf0f3784413e192ed6967eabbe76f01b1b97",
});
assert.match(dual.result, /^PASS/);
assert.deepEqual(
  [
    dual.build.source.originalRoute,
    dual.build.source.route,
    dual.build.source.jadeRoute,
  ],
  [legacy.sha256, extension.sha256, jade.sha256],
);
const samples = [
  read({
    path: E + "hillside-drive.json",
    sha256: "5c9c9b11e6305c68615debe9d49568c50295924f140986c9c9306f65c334675c",
  }),
  read({
    path: E + "shore-span-drive.json",
    sha256: "37f52bec87910e98e5bfba97738017943ed5a5a9008f79b9dd2e244de7fb03c3",
  }),
];
assert(
  samples.every(
    (s, i) =>
      s.result.startsWith("PASS") &&
      s.source.route === entries[i + 2].files[0].sha256,
  ),
);
const server = await createServer({
  root: resolve("."),
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { project, legalEdge } = await server.ssrLoadModule(
    "/src/cartography/surface-chart.ts",
  );
  const {
    emptyRailRegions,
    registerRailRegion,
    railPortPin,
    surveyRailRegion,
  } = await server.ssrLoadModule("/src/cartography/rail-region.ts");
  const { projectRailAtlas } = await server.ssrLoadModule(
    "/src/cartography/rail-atlas.ts",
  );
  const { composeRailServiceAtlas } = await server.ssrLoadModule(
    "/src/cartography/rail-service-atlas.ts",
  );
  let index = await emptyRailRegions("world");
  const seenEdges = new Set(),
    seenStops = new Set(),
    seenGeometry = new Set();
  let joint = null;
  const records = [],
    charts = [];
  for (const entry of entries) {
    for (const receipt of entry.proof ?? []) read(receipt);
    const publishPath = ({ path, logicalPath, ...p }) => {
      const stablePath = logicalPath ?? path;
      assert(
        !stablePath.startsWith("/") && !stablePath.includes(".."),
        "Use repository path as logicalPath instead of publishing workspace paths",
      );
      return { ...p, path: stablePath };
    };
    if (entry.rideProof) {
      assert.equal(entry.status, "DRIVEN");
      const publishedRide = read(entry.rideProof);
      const ride = publishedRide.context ?? publishedRide;
      const recipe = read(entry.files[0]);
      const regionId = recipe.map.id;
      if (publishedRide.schema === "windstars.u01.north-singlecar/1") {
        assert.deepEqual(entry.runOrder, [
          "m02.north-ring.feeder",
          "m02.mirror-lake.shore",
        ]);
        assert.deepEqual(
          entry.files.map((f) => f.sha256),
          ["mirror-lake", "north-ring"].map(
            (n) =>
              publishedRide.builder.source.regional.find((g) => g.name === n)
                .route,
          ),
        );
        assert.equal(
          publishedRide.status,
          "PASS changed-service touch ride and shore access",
        );
        assert.equal(publishedRide.returnOnJointHost, "NOT RUN");
        assert.equal(publishedRide.services, 5);
        joint = {
          receipt: publishPath(entry.rideProof),
          totalM: publishedRide.totalM,
          stations: Object.values(publishedRide.layerCounts).reduce(
            (n, l) => n + l.stops,
            0,
          ),
          throughM: publishedRide.firstToLastStopM,
          serviceM: publishedRide.newArcProof.rails,
          returnOnJointHost: publishedRide.returnOnJointHost,
          release: publishedRide.release,
          layerCounts: publishedRide.layerCounts,
        };
        assert.equal(publishedRide.newArcProof.join.gapM, 0);
        assert.equal(publishedRide.newArcProof.join.dot, 1);
        assert.match(
          publishedRide.traces.at(-1).result,
          /^PASS L2 north ring non-stop/,
        );
        assert.deepEqual(publishedRide.traces.at(-1).faults, []);
        assert.equal(
          publishedRide.builder.source.world,
          "5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4",
        );
      } else {
        assert.equal(entry.files.length, 1);
        assert.equal(ride.schema, "windstars.m02.world-touch.v1");
        const lake = regionId === "m02.mirror-lake";
        const expected = lake
          ? "PASS L2 production Web touch, lake ring trail to both berths, dry east bank and back"
          : "PASS production Web branch touch out and back: " +
            regionId +
            "; no cross-branch operating grant";
        assert.equal(ride.result, expected);
        assert.equal(
          ride.source.branchRoute ??
            ride.source.localRoute ??
            ride.source.route,
          entry.files[0].sha256,
        );
        assert.equal(
          ride.source.terrain,
          "5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4",
        );
        assert.match(ride.source.web, /^[0-9a-f]{64}$/);
        assert.match(ride.saveIsolation, /^PASS/);
        assert.deepEqual(ride.faults, []);
      }
    }
    const order = [];
    for (const input of entry.files) {
      const raw = read(input);
      const specs =
        input === liftFile
          ? ["upper", "lower"].map((s) => liftView(raw, s))
          : [raw.map];
      for (const spec of specs) {
        assert(spec, "Missing Forge region .map");
        if (input.path === legacy.path) {
          spec.runs = spec.runs.map((r) => ({ ...r, direction: "both" }));
          spec.lines = [
            {
              id: spec.runs[0].id,
              title: "东草甸—溪风村",
              runs: [spec.runs[0].id],
            },
          ];
          spec.devices = [];
          spec.resources = [];
        }
        const atlasOnly = spec.atlasOnly;
        delete spec.atlasOnly;
        index = await registerRailRegion(index, spec, index.fingerprint);
        if (atlasOnly) {
          const r = index.regions.find((r) => r.id === spec.id);
          assert(Math.abs(r.runs[0].lengthM - atlasOnly.lengthM) < 1e-7);
          const p = r.ports.find((p) => p.portId === atlasOnly.liftId);
          assert.equal(p.end, atlasOnly.liftEnd);
          assert(
            Math.hypot(...p.position.map((n, i) => n - atlasOnly.xyz[i])) <
              1e-7,
            "lift port drift",
          );
        }
        for (const r of spec.runs)
          order.push({ regionId: spec.id, runId: r.id });
      }
    }
    // One chart per disconnected approach. Do not invent a traversable lift seam.
    if (entry.runOrder) {
      assert.equal(order.length, entry.runOrder.length);
      assert.equal(new Set(entry.runOrder).size, order.length);
      assert(order.every((o) => entry.runOrder.includes(o.runId)));
      order.sort(
        (a, b) =>
          entry.runOrder.indexOf(a.runId) - entry.runOrder.indexOf(b.runId),
      );
    }
    const services =
      entry.files[0] === liftFile
        ? order.map((o) => composeRailServiceAtlas(index, [o]))
        : [composeRailServiceAtlas(index, order)];
    const regions = index.regions.filter((r) =>
      order.some((o) => o.regionId === r.id),
    );
    for (const run of services.flatMap((s) => s.atlas.runs))
      for (const span of run.spans) {
        assert(!seenEdges.has(span.id), "duplicate edge " + span.id);
        seenEdges.add(span.id);
        const points = span.samples.map((p) =>
          [p.x, p.z].map((n) => Number(n.toFixed(4))).join(","),
        );
        const key =
          span.layer +
          ":" +
          [points.join(";"), [...points].reverse().join(";")].sort()[0];
        assert(!seenGeometry.has(key), "duplicate rail silhouette: " + span.id);
        seenGeometry.add(key);
      }
    for (const stop of services.flatMap((s) => s.stops)) {
      assert(!seenStops.has(stop.id), "duplicate stop " + stop.id);
      seenStops.add(stop.id);
    }
    const pending = regions
      .flatMap((r) => r.ports)
      .map((p) => ({
        ...railPortPin(p),
        layer: p.layer,
        xyz: p.position,
        state: p.regionId.startsWith("m02.meadow-jade.atlas.")
          ? "ATLAS_ONLY_NO_AUTHORITY"
          : "CLOSED_UNLINKED",
      }));
    for (const service of services)
      charts.push({
        atlas: service.atlas,
        pending: pending.filter((p) =>
          service.legs.some((l) => l.regionId === p.regionId),
        ),
        status: entry.status,
      });
    records.push({
      ...entry,
      files: entry.files.map(publishPath),
      ...(entry.proof ? { proof: entry.proof.map(publishPath) } : {}),
      ...(entry.rideProof ? { rideProof: publishPath(entry.rideProof) } : {}),
      lengthM: services.reduce((n, s) => n + s.lengthM, 0),
      stops: services
        .flatMap((s) => s.stops)
        .map((s) => ({
          id: s.id,
          title: s.marker.title,
          layer: s.marker.layer,
          x: s.marker.x,
          z: s.marker.z,
        })),
      pending,
    });
  }
  const bound = new Set(
    index.links.flatMap((l) =>
      [l.from, l.to].map((p) => p.regionId + ":" + p.portId),
    ),
  );
  for (const row of [...records, ...charts])
    row.pending = row.pending.filter(
      (p) => !bound.has(p.regionId + ":" + p.portId),
    );
  const totals = Object.fromEntries(
    ["DRIVEN", "BUILT_ONLY", "SAMPLE", "PLANNED"].map((status) => {
      const rs = records.filter((r) => r.status === status);
      return [
        status,
        {
          lines: rs.length,
          lengthM: rs.reduce((n, r) => n + r.lengthM, 0),
          stops: rs.reduce((n, r) => n + r.stops.length, 0),
        },
      ];
    }),
  );
  if (records.some((r) => r.runOrder)) {
    assert.equal(totals.DRIVEN.stops, 12);
    assert.equal(totals.DRIVEN.lines, 5);
    assert(Math.abs(totals.DRIVEN.lengthM - 251.57393736751547) < 1e-9);
  }
  const stable = records.slice(0, 2);
  assert.equal(stable.flatMap((r) => r.stops).length, 5);
  assert(
    Math.abs(stable.reduce((n, r) => n + r.lengthM, 0) - 122.8809343795015) <
      1e-9,
  );
  const backlog = [
    ["地表干线跨区接续", "北环已接镜月湖岸，外侧端口仍关闭"],
    ["山地接地下矿区", "银月北岭与潮汐南廊已单列，尚无跨层通道"],
    ["分段载车升降", "三段约 8 m 方案，折形布局待实地核验"],
    ["区域环线与 DLC", "待定接点；继续复用版本化端口"],
  ];
  const layers = [
    ...new Set(
      charts.flatMap((c) =>
        c.atlas.runs.flatMap((r) => r.spans.map((s) => s.layer)),
      ),
    ),
  ].sort();
  if (phonePath) {
    assert(
      joint && lift && manualLift,
      "Mobile snapshot requires exact joint and lift pins",
    );
    const plan = JSON.parse(readFileSync(phonePath));
    const proof = Object.fromEntries(
      Object.entries(plan).map(([k, v]) => [k, read(v)]),
    );
    const refs = Object.fromEntries(
      Object.entries(plan).map(([k, { path, logicalPath, ...v }]) => [
        k,
        { ...v, path: logicalPath ?? path },
      ]),
    );
    const sr = proof.silverRide.context;
    assert.equal(
      sr.result,
      "PASS L2 new foothill route to original North Ring and back, both unmodified hillside walks, re-board and cold restore",
    );
    assert.equal(sr.source.foothillRoute, refs.silverGeometry.sha256);
    assert.equal(
      sr.source.northRoute,
      "5e08e8a45c119bc504e4bc6337ba77643cb8bb231f7d53931d77a137e4874095",
    );
    assert.deepEqual(sr.faults, []);
    assert.match(sr.saveIsolation, /^PASS/);
    const ext = proof.silverGeometry.map;
    const extIndex = await registerRailRegion(index, ext, index.fingerprint);
    const through = composeRailServiceAtlas(extIndex, [
      { regionId: ext.id, runId: ext.runs[0].id },
      { regionId: "m02.north-ring", runId: "m02.north-ring.feeder" },
      { regionId: "m02.mirror-lake", runId: "m02.mirror-lake.shore" },
    ]);
    const silverRegion = extIndex.regions.find((r) => r.id === ext.id);
    const silverLen = silverRegion.runs[0].lengthM;
    assert(Math.abs(silverLen - 41.08334595) < 1e-7);
    assert.equal(through.stops.length, 4);
    const closedPort = (p) => ({
      ...railPortPin(p),
      xyz: p.position,
      layer: p.layer,
    });
    const silver = {
      addedM: silverLen,
      throughM: through.lengthM,
      stop: silverRegion.atlas.stops[0],
      defaultMounted: false,
      noSilverRidgeJoin: true,
      chart: {
        atlas: silverRegion.atlas,
        status: "DRIVEN_ISOLATED",
        pending: silverRegion.ports
          .filter((p) => p.end === "start")
          .map(closedPort),
      },
    };
    const w = proof.westRide;
    assert.equal(
      w.result,
      "PASS isolated native Web touch both directions, west bank access and rejected midline exit; no full network loop",
    );
    assert.equal(w.source.addition, refs.westGeometry.sha256);
    assert.deepEqual(w.faults, []);
    assert.match(w.saveIsolation, /^PASS/);
    const bridge = proof.westGeometry.map;
    assert.equal(bridge.links.length, 0); // only accepted physical trial; not a live registration
    const v = bridge.runs[0].id;
    const bridgeRegion = await surveyRailRegion(
      {
        ...bridge,
        lines: [{ id: v, title: "玉谷西跨桥", runs: [v] }],
        devices: [],
        resources: [],
      },
      "world",
    );
    const jadeLength = bridgeRegion.runs[0].lengthM;
    assert(Math.abs(jadeLength - 31.1090361025) < 1e-7);
    const jadeWest = {
      status: "DRIVEN_ISOLATED",
      lengthM: jadeLength,
      stop: bridgeRegion.atlas.stops[0],
      defaultMounted: false,
      chart: {
        atlas: bridgeRegion.atlas,
        status: "DRIVEN_ISOLATED",
        pending: bridgeRegion.ports
          .filter(
            (p) =>
              p.id?.endsWith("future-west") || p.portId.endsWith("future-west"),
          )
          .map(closedPort),
      },
    };
    assert.equal(jadeWest.chart.pending.length, 1);
    const l = proof.liftRide;
    assert.equal(
      l.status,
      "PASS exact U01 optional full original high-side service, same cart into South Field and through seam again",
    );
    assert.equal(l.defaultInstall, false);
    assert.equal(l.autoAcrossShaft, false);
    assert.equal(l.realStops.nativeSouthField.station, "m02.village-south");
    assert.equal(
      l.realStops.nativeCreekwindSouthWestReturn.station,
      "m02.creekwind-sw",
    );
    const liftInfo = {
      approachM: lift.upper.lengthM + lift.lower.lengthM,
      strokeM: lift.lift.verticalTravelM,
      defaultMounted: false,
      autoAcrossShaft: false,
    };
    const additiveM = totals.DRIVEN.lengthM + silverLen + jadeLength;
    assert(Math.abs(additiveM - 323.76631942) < 1e-7);
    const defaultClosed = records
      .filter((r) => r.status === "DRIVEN")
      .flatMap((r) => r.pending);
    assert.equal(defaultClosed.length, 10);
    let g = null;
    if (proof.gProof) {
      const gmain = proof.gProof,
        gscope = proof.gScope.railway,
        liftRide = proof.gLift,
        trial = proof.gTrial;
      assert.match(gmain.status, /^PASS scoped Web joint candidate/);
      assert.equal(gmain.scopeSHA, refs.gScope.sha256);
      assert.equal(gmain.world.lengthM, gscope.totalM);
      assert(Math.abs(gscope.totalM - additiveM) < 1e-8);
      assert.equal(gmain.world.stations, totals.DRIVEN.stops + 2);
      assert.deepEqual(gmain.world.layers, gscope.layers);
      assert.equal(gscope.services, 5);
      assert.equal(gmain.world.loops, 0);
      assert.equal(gmain.world.lift, false);
      assert.equal(gmain.world.interlineTransfer, false);
      const projections = [
        ...charts.filter((q) => q.status === "DRIVEN").map((q) => q.atlas),
        silver.chart.atlas,
        jadeWest.chart.atlas,
      ];
      const stations = projections.flatMap((q) => q.stops);
      assert.equal(stations.length, gmain.world.stations);
      for (const [id, title, xyz] of gscope.regions.flatMap((r) => r.stops)) {
        const p = stations.find((s) => s.id.endsWith("/" + id));
        assert.equal(p.title, title);
        assert(Math.hypot(p.x - xyz[0], p.z - xyz[2]) < 1e-8);
      }
      assert.equal(liftRide.baseG, refs.gProof.source);
      assert.match(liftRide.result, /^PASS focused production shaft/);
      assert.equal(liftRide.usage.globalLiftRouting, false);
      assert.equal(liftRide.usage.candidateOnly, true);
      assert(
        liftRide.motion.some(
          (r) =>
            r.station === "m02.jade-west-return.bank" &&
            r.vehicle === "m02.meadow-jade.loaded.cart" &&
            r.vMps === 0,
        ),
      );
      assert(
        liftRide.motion.some(
          (r) => r.travelM === 19.73 && r.movingWithPin === 0,
        ),
      );
      assert.match(trial.status, /^PASS actual G production touch/);
      assert.equal(trial.registeredNewStation, false);
      assert.equal(trial.registeredNewConnection, false);
      assert.equal(trial.claimedRouteLengthIncreaseM, 0);
      assert.equal(trial.stockGChanged, false);
      assert.equal(trial.conditions.exitDenied, "closed-test");
      assert.equal(trial.conditions.closedEndAfterExitTap.speedMps, 0);
      assert(
        Math.abs(
          trial.conditions.distanceAlongIsolatedBranchM - 8.020658313654081,
        ) < 1e-8,
      );
      g = {
        lengthM: gscope.totalM,
        lines: gscope.services,
        stops: gmain.world.stations,
        layers: gmain.world.layers,
        closedLoops: gmain.world.loops,
        closedPorts: gmain.world.closed,
        oneProductionWeb: true,
        liveLift: false,
        android: gmain.android,
        optionalLift: {
          ...liftInfo,
          physicalWestBankStop: "m02.jade-west-return.bank",
        },
        trial: {
          riddenM: trial.conditions.distanceAlongIsolatedBranchM,
          stationCount: 0,
          addedRouteM: 0,
          exitDenied: true,
          navigationEdge: false,
        },
      };
    }
    writeFileSync(
      out + ".phone.svg",
      renderPhoneRailAtlas({
        project,
        projectRailAtlas,
        legalEdge,
        districts,
        water,
        charts,
        records,
        totals,
        silver,
        jadeWest,
        lift: liftInfo,
        g,
      }),
    );
    const { chart: _s, ...silverData } = silver,
      { chart: _j, ...westData } = jadeWest;
    writeFileSync(
      out + ".phone.json",
      JSON.stringify(
        {
          schema: g
            ? "windstars.m02.rail-overview.mobile.g.v1"
            : "windstars.m02.rail-overview.mobile.v1",
          ...(g ? { defaultG: g } : {}),
          defaultF: {
            ...totals.DRIVEN,
            closedPorts: defaultClosed,
            joint,
            includesOptionalLift: false,
          },
          ...(!g
            ? {
                verifiedAcrossDifferentBuilds: {
                  lengthM: additiveM,
                  stops: totals.DRIVEN.stops + 2,
                  oneBuild: false,
                },
              }
            : {}),
          physicalClosedLoops: 0,
          silver: silverData,
          jadeWest: westData,
          lift: liftInfo,
          auxiliarySamples: totals.SAMPLE,
          sources: refs,
        },
        null,
        2,
      ) + "\n",
    );
  }
  const svg = render({
    project,
    legalEdge,
    projectRailAtlas,
    districts,
    water,
    siteLabels,
    charts,
    records,
    totals,
    backlog,
    layers,
    lift,
    manualLift,
    joint,
  });
  writeFileSync(out + ".svg", svg);
  writeFileSync(
    out + ".json",
    JSON.stringify(
      {
        schema: "windstars.m02.rail-overview.v1",
        productionReceiptSHA256:
          "9d7905465f396890b167081b3029cf0f3784413e192ed6967eabbe76f01b1b97",
        scope:
          "private surveyed routes and Web touch evidence; not APK/Android; schematic outline not game screenshot",
        totals,
        joint,
        records,
        backlog,
        lift: lift
          ? {
              shaftTravelM: lift.lift.verticalTravelM,
              upperLengthM: lift.upper.lengthM,
              lowerLengthM: lift.lower.lengthM,
              siteStage: lift.stage,
              routeAuthority: "NONE",
              manualRide: manualLift ? "PASS isolated only" : "NOT INCLUDED",
              mechanicalProof: manualLift?.map(
                ({ path, logicalPath, ...p }) => ({
                  ...p,
                  path: logicalPath ?? path,
                }),
              ),
              u01DefaultMounted: false,
              finalPhysicalPinWorldRegression:
                "PASS isolated world; not mounted in U01",
              reserveB:
                "isolated rig PASS, no surveyed world placement, no route admission",
              stablePorts: [
                lift.lift.stableUpperPort,
                lift.lift.stableLowerPort,
              ],
            }
          : null,
        links: index.links.map((l) => ({
          id: l.id,
          from: railPortPin(l.from),
          to: railPortPin(l.to),
        })),
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  await server.close();
}

function render({
  project,
  legalEdge,
  projectRailAtlas,
  districts,
  water,
  siteLabels,
  charts,
  records,
  totals,
  backlog,
  layers,
  lift,
  manualLift,
  joint,
}) {
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&apos;",
        })[c],
    );
  const col = {
    DRIVEN: "#007966",
    SAMPLE: "#7448a3",
    BUILT_ONLY: "#a45d0d",
    PLANNED: "#637281",
  };
  const name = {
    DRIVEN: "已实驾（隔离 Web）",
    SAMPLE: "独立实驾样段（不计正线）",
    BUILT_ONLY: manualLift ? "独立手测／未开放" : "施工候选／未实驾",
    PLANNED: "待建",
  };
  const stride = 207,
    width = 1260,
    height =
      821 +
      Math.max(0, layers.length - 1) * stride +
      Math.max(0, records.length - 4) * 35;
  const text = (x, y, s, k = "", extra = "") =>
    `<text x="${x}" y="${y}" class="${k}" ${extra}>${esc(s)}</text>`;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>WindStars 全图铁路计划与施工台账</title><style>text{font-family:'Noto Sans CJK SC','Microsoft YaHei',sans-serif;font-size:16px;fill:#142b3a}.sub{fill:#344f62}.title{font-weight:700;font-size:36px}.head{font-weight:700;font-size:20px}.small{font-size:13px}.pin{font-weight:700;paint-order:stroke;stroke:#fafdfa;stroke-width:3px;stroke-linejoin:round}.mono{font-size:11px}</style><rect width="100%" height="100%" fill="#f7f8f4"/>`,
    text(38, 52, "WindStars · 全图铁路与施工台账", "title"),
    text(
      40,
      85,
      `已实驾 ${totals.DRIVEN.lengthM.toFixed(2)} 米 · ${totals.DRIVEN.stops} 站 · ${totals.DRIVEN.lines} 条已验线彼此未接轨`,
      "head",
    ),
    text(
      40,
      113,
      `另有 ${totals.SAMPLE.lengthM.toFixed(2)} 米独立样段；不计入正线。线路按 Forge 同一坐标投影，U01 五线同包 Web；北环新测单程，未签发且五线不互通。`,
      "sub",
    ),
  ];
  const fitLayer = (layer, w, h, limit = 2.7) => {
    const pts = charts.flatMap((c) =>
      c.atlas.runs.flatMap((r) =>
        r.spans.filter((s) => s.layer === layer).flatMap((s) => s.samples),
      ),
    );
    assert(pts.length);
    const x = pts.map((p) => p.x),
      z = pts.map((p) => p.z);
    const x0 = Math.min(...x),
      x1 = Math.max(...x),
      z0 = Math.min(...z),
      z1 = Math.max(...z);
    return {
      ox: (x0 + x1) / 2,
      oz: (z0 + z1) / 2,
      zoom: Math.min(
        limit,
        (w - 104) / Math.max(1, x1 - x0),
        (h - 89) / Math.max(1, z1 - z0),
      ),
    };
  };
  const curve = (xy) =>
    xy.map(([x, y]) => x.toFixed(2) + "," + y.toFixed(2)).join(" ");
  const view = (frame, x0, y0, w, h, layer, label, labels) => {
    const map = (x, z) => project(frame, x, z),
      pos = (x, z) => {
        const [u, v] = map(x, z);
        return [u + w / 2, v + h / 2];
      };
    const rect = [
      [-legalEdge, -legalEdge],
      [legalEdge, -legalEdge],
      [legalEdge, legalEdge],
      [-legalEdge, legalEdge],
    ];
    const id = "clip-" + parts.length;
    parts.push(
      `<g transform="translate(${x0},${y0})"><defs><clipPath id="${id}"><rect width="${w}" height="${h}" rx="10"/></clipPath></defs><rect width="${w}" height="${h}" rx="10" fill="#dae8ed"/><g clip-path="url(#${id})">`,
    );
    if (layer === "L0")
      for (const ring of [
        rect,
        ...districts
          .filter((d) => d.exterior?.ring)
          .map((d) => d.exterior.ring),
      ])
        parts.push(
          `<polygon points="${curve(ring.map((p) => pos(...p)))}" fill="#edf2e8" stroke="#9baf9d" stroke-width="1.3"/>`,
        );
    if (layer === "L0")
      for (const body of water) {
        const points = body.points.map(([x, , z]) => pos(x, z));
        parts.push(
          `<polyline points="${curve(points)}" fill="none" stroke="#7aabba" stroke-width="1.7"/>`,
        );
        if (!labels) {
          const [x, y] = points[Math.floor(points.length / 2)];
          parts.push(text(x, y - 6, body.title, "small sub"));
        }
      }
    if (layer === "L0" && !labels)
      for (const site of siteLabels) {
        const [x, y] = pos(site.x, site.z);
        parts.push(
          text(x, y - 5, site.title, "small sub", 'text-anchor="middle"'),
        );
      }
    if (lift && labels && layer === "L0") {
      const [x, y] = pos(...lift.lift.axisXZ);
      parts.push(text(x + 8, y - 9, "升降井候选 · 19.73 m", "small pin"));
    }
    if (layer === "L0")
      for (const d of districts.filter((d) => d.start?.[3] === layer)) {
        const [x, y] = pos(d.start[0], d.start[2]);
        if (x > 55 && x < w - 8 && y > 35 && y < h - 8)
          parts.push(
            text(x - 7, y - 12, d.title, "small sub", 'text-anchor="end"'),
          );
      }
    for (const { atlas, status, pending } of charts) {
      const p = projectRailAtlas(atlas, {
        scope: "world",
        layer,
        w,
        h,
        project: map,
      });
      for (const n of p.network)
        parts.push(
          `<polyline points="${curve(n.points.map(([u, v]) => [u + w / 2, v + h / 2]))}" fill="none" stroke="${col[status]}" stroke-width="${status === "DRIVEN" ? 5 : 3.5}" ${status === "DRIVEN" ? "" : 'stroke-dasharray="6 4"'} stroke-linecap="round"/>`,
        );
      for (const s of p.stops) {
        const [u, v] = s.at,
          [x, y] = [u + w / 2, v + h / 2],
          i =
            records
              .flatMap((r) => r.stops)
              .findIndex((q) => s.id.endsWith("/" + q.id)) + 1;
        parts.push(
          `<circle cx="${x}" cy="${y}" r="${labels ? 6 : 3.8}" fill="white" stroke="${col[status]}" stroke-width="2"/>`,
        );
        if (labels) {
          const offsets = [
            [-9, 19],
            [-11, 23],
            [10, 19],
            [-6, 20],
            [8, 19],
            [-6, -10],
            [8, -10],
            [-7, 18],
            [-7, -10],
          ];
          const [dx, dy] = offsets[i - 1] ?? [9, -9];
          parts.push(text(x + dx, y + dy, i, "pin"));
        }
      }
      for (const p of pending.filter((p) => p.layer === layer)) {
        const [x, y] = pos(p.xyz[0], p.xyz[2]);
        parts.push(
          `<rect x="${x - 2.8}" y="${y - 2.8}" width="5.6" height="5.6" fill="#fff5d5" stroke="#965918" transform="rotate(45,${x},${y})"/>`,
        );
      }
    }
    parts.push(
      "</g>",
      text(12, 24, label, "head pin"),
      text(w - 45, 26, "↑ 北", "small pin"),
    );
    const scale = labels
        ? frame.zoom >= 7
          ? 5
          : frame.zoom >= 2
            ? 25
            : frame.zoom >= 0.9
              ? 50
              : 100
        : 100,
      y = h - 17;
    parts.push(
      `<path d="M14 ${y}h${scale * frame.zoom}" stroke="#142b3a" stroke-width="2"/>`,
      text(15, y - 5, scale + " m", "small pin"),
      "</g>",
    );
  };
  view(
    { ox: 65, oz: 0, zoom: 0.74 },
    40,
    146,
    520,
    390,
    "L0",
    "全图 · L0",
    false,
  );
  view(
    fitLayer("L0", 642, 390),
    575,
    146,
    642,
    390,
    "L0",
    "线路范围放大 · L0",
    true,
  );
  for (const [i, layer] of layers.filter((l) => l !== "L0").entries())
    view(
      fitLayer(layer, 1177, 185, 10),
      40,
      550 + i * stride,
      1177,
      185,
      layer,
      "地下铁路 · " + layer + "（仅绘线路，不画洞体）",
      true,
    );
  let y = 574 + (layers.length - 1) * stride;
  for (const [i, row] of records.entries()) {
    const yy = y + i * 31;
    parts.push(
      `<circle cx="47" cy="${yy - 5}" r="5" fill="${col[row.status]}"/>`,
      text(
        60,
        yy,
        `${row.label}　${row.lengthM.toFixed(2)} m · ${row.stops.length} 站　${name[row.status]}`,
        "small",
      ),
    );
    const count = records.slice(0, i).flatMap((r) => r.stops).length;
    parts.push(
      text(
        615,
        yy,
        row.stops.map((s, j) => `${count + j + 1} ${s.title}`).join("　"),
        "small",
      ),
    );
  }
  const uy = y + records.length * 31 + 8;
  parts.push(
    text(
      40,
      uy,
      "◇ 关闭端口：仍未接入其他线路；接轨以同版本端口与宿主联锁验收为准。",
      "small sub",
    ),
  );
  parts.push(
    text(
      40,
      uy + 23,
      "原两线待接：东草甸西端、南田东端、玉谷南西端、玉谷南东端（4 个，均未放行）。",
      "small sub",
    ),
  );
  parts.push(
    text(
      40,
      uy + 46,
      "待建／待接： " +
        backlog.map((row) => row[0]).join(" · ") +
        "（未定线不画实线，也不计里程）",
      "small sub",
    ),
  );
  parts.push(
    text(
      40,
      uy + 68,
      lift
        ? manualLift
          ? "橙线：升降独立手动已验，锁销回归通过，U01 未放行；19.73 m 升程不计轨长。"
          : "橙线：升降施工候选。井升程 19.73 m 不计轨长。"
        : "已施工未实驾：目前无已收录证据的正线。样段的实驾不等于区域接通。",
      "small sub",
    ),
  );
  if (joint)
    parts.push(
      text(
        40,
        uy + 88,
        "北环望湖→浮岛湾同一趟实驶 " +
          joint.throughM.toFixed(2) +
          " m；84.69 m 为北环—镜月整条轨长。联合宿主回程未测。",
        "small sub",
      ),
    );
  if (manualLift)
    parts.push(
      text(
        40,
        uy + 109,
        "三级 Z 形升降为独立过验储备样件，尚无选址，不在世界图上绘轨。",
        "small sub",
      ),
    );
  return parts.join("\n") + "</svg>\n";
}
