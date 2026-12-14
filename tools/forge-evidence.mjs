// Local, disposable QA memo only. No promotion, signing, save import or package install.
// A registry row owns its exact existing test command; never execute a project string.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { contract } from "./creekwind-private.mjs";
import { runtimeId } from "./forge-runtime.mjs";

const schema = "windstars.forge.evidence/1";
const cache = ".studio-build/forge11-evidence";
const sha = (b) => createHash("sha256").update(b).digest("hex");
const digest = (value) => sha(JSON.stringify(value));
const ms = (n) => Math.round(n * 1000) / 1000;
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const write = (p, v) => fs.writeFileSync(p, JSON.stringify(v) + "\n", { flag: "wx", mode: 0o600 });
const forge = ["engine", "world", "steps", "assets"];
const game = [...forge, "browser"];
const areas = ["windstars.base.network.creekwind", "cw-home", "cw-loft", "garden"];
const levels = ["L0", "L1", "L2", "L3"];
const rows = [
  // Existing archive verifiers assert receipt integrity; they don't replay a game.
  ["syntax", 0, [], [], ["--check", "tools/forge.mjs"], "CLI syntax only"],
  [
    "types",
    0,
    ["syntax"],
    ["engine", "world", "steps"],
    ["node_modules/typescript/bin/tsc", "--noEmit"],
    "Project TS strict/no emit",
  ],
  [
    "field-record",
    0,
    [],
    ["fieldRecord"],
    ["tests/v01-f-decode-verify.mjs"],
    "F04f archived decode/reference checks only",
  ],
  [
    "stairs-record",
    0,
    [],
    ["stepRecord"],
    ["tests/v01-f-threshold.mjs"],
    "Archived camera/50 mm cold threshold only",
  ],
  [
    "private-inputs",
    0,
    [],
    ["papers", "homes", "field"],
    ["tests/v01-f-private-closure.mjs"],
    "38 private candidate files; no admission",
  ],
  ["terrain", 1, ["types"], forge, ["tests/forge-terrain.mjs"], "Forge terrain brush fixtures"],
  ["roads", 1, ["terrain"], forge, ["tests/forge-roads.mjs"], "Forge road/gauge fixtures"],
  ["compile", 1, ["roads"], forge, ["tests/forge-compile.mjs"], "Forge compile/determinism/tile cache"],
  ["objects", 1, ["compile"], forge, ["tests/forge-objects.mjs"], "Forge placement and overrides"],
  [
    "journal",
    1,
    ["types"],
    game,
    ["tests/journal.mjs"],
    "Offline journal migration/rollback, fixed test fixtures",
  ],
  [
    "motion",
    1,
    ["types"],
    ["engine", "steps", "homes", "world"],
    ["tests/c03-math.mjs"],
    "Traversal math, not Rapier",
  ],
  [
    "stairs",
    1,
    ["motion"],
    [...game, "homes"],
    ["tests/f01-stairs.mjs"],
    "Browser Rapier fixture, original timber stairs only",
  ],
  [
    "save-codec",
    1,
    ["types"],
    [...game, "homes"],
    ["tests/saves.mjs"],
    "Browser component / synthetic originals and save v2",
  ],
  [
    "loft-restore",
    2,
    ["stairs", "save-codec", "journal"],
    game,
    ["tests/f01-loft-save.mjs"],
    "Real browser old inn restore, not village",
  ],
  [
    "creek-walk",
    2,
    ["objects", "journal", "field-record", "stairs-record", "private-inputs", "stairs", "save-codec"],
    [...game, "village", "field", "homes"],
    ["tests/v01-f-settlement.mjs"],
    "F04d real WebGL walk + two cold rooms, not release",
  ],
  [
    "production",
    3,
    ["loft-restore", "creek-walk"],
    [...game, "village", "field", "homes", "papers"],
    null,
    "Owner gate: tools/creekwind-build.mjs + tests/v01-f-production.mjs joint play; never cached",
  ],
  [
    "android",
    3,
    ["production"],
    game,
    null,
    "Owner gate: Android real device + update approval; never cached",
  ],
];
export const registry = rows.map(([id, level, needs, groups, cmd, scope]) => ({
  id,
  level,
  needs,
  groups: cmd && cmd[0].startsWith("tests/") ? [...groups, "script:" + id] : groups,
  cmd,
  scope,
  areas: ["field-record", "stairs-record", "private-inputs", "creek-walk"].includes(id) ? areas : [],
  private: id === "private-inputs" || id === "creek-walk",
}));

// Conservative transitive over-approximation. Hash complete target subtrees, not
// just import statements: Vite loaders, JSON, textures and late-bound paths count.
// Unclassified project inputs fall into 'shared' and force a broad rerun on edit.
export function family(p) {
  // A fixture edit is not a terrain edit. Helpers with multiple importers
  // stay in a broad family; this is only for executable test entrypoints.
  const own = registry.find((r) => r.cmd?.[0] === p);
  if (own) return "script:" + own.id;
  if (/^\.studio-build\/f04-private\//.test(p)) return "field";
  if (/^\.studio-build\/v01b-private\//.test(p)) return "homes";
  if (/^\.studio-build\/f04-inputs-|^proof:|^checks\/v01-f\/lots\/private-set\.json/.test(p)) return "papers";
  if (/^checks\/v01-f\/lots\/(decode|garden-layout)\.json$|^tests\/v01-f-decode-verify\.mjs$/.test(p))
    return "fieldRecord";
  if (/^checks\/v01-f\/lots\/threshold\.json$|^tests\/v01-f-threshold\.mjs$/.test(p)) return "stepRecord";
  if (/^(?:studio\/forge\/rustic-|src\/world\/timber\.ts|tests\/f01-)/.test(p)) return "steps";
  if (/^\.studio-build\/(f\/roads|production-probe)\//.test(p)) return "village";
  if (/^(public|studio\/approved-west|updates)\//.test(p)) return "assets";
  if (/^(src\/physics\.ts|src\/core\/|src\/traversal\/config\.ts)/.test(p)) return "shared";
  if (/^(src\/traversal\/|src\/animation\/|tests\/(c03-|traversal-math))/.test(p)) return "engine";
  if (/^(src\/|studio\/forge\/|studio\/examples\/)/.test(p)) return "world";
  if (/^tests\/browser\.mjs$/.test(p)) return "browser";
  return "shared";
}

function listed() {
  // Never overlook an untracked source or a deletion. Generated objects and
  // linked node_modules are enumerated separately, not through Git metadata.
  return execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    encoding: "utf8",
  })
    .split("\0")
    .filter((p) => p && !/^(docs\/|verification\/|checks\/forge-v11\/)|\.md$/i.test(p));
}
function regular(file) {
  return fs.lstatSync(file).isFile() && fs.realpathSync(file) === path.resolve(file);
}
function tree(dir) {
  const files = [];
  function walk(d) {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = d + "/" + entry.name;
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) files.push(p);
      else throw Error("non-regular dependency");
    }
  }
  walk(dir);
  return files;
}
function fileHash(file, checked = false) {
  if (!checked && !regular(file)) throw Error("missing or linked input");
  const hash = createHash("sha256");
  if (fs.statSync(file).size < 4 * 1024 * 1024) return sha(fs.readFileSync(file));
  const fd = fs.openSync(file, "r"),
    chunk = Buffer.allocUnsafe(1024 * 1024);
  try {
    for (let n; (n = fs.readSync(fd, chunk)) > 0;) hash.update(chunk.subarray(0, n));
    return hash.digest("hex");
  } finally {
    fs.closeSync(fd);
  }
}
const envNames = [
  "PATH",
  "SystemRoot",
  "TEMP",
  "TMP",
  "TMPDIR",
  "HOME",
  "USERPROFILE",
  "LANG",
  "LC_ALL",
  "TZ",
  "CHROMIUM",
  "WS_BROWSER_SANDBOX",
  "WS_GPU",
  "WS_NAV_TIMEOUT",
];
function childEnv() {
  return Object.fromEntries(
    envNames.filter((k) => process.env[k] !== undefined).map((k) => [k, process.env[k]]),
  );
}

export function snapshot(village) {
  const inputs = {},
    missing = {},
    versions = {};
  const issue = (g, p) => (missing[g] ??= []).push(p);
  const put = (g, p, h) => ((inputs[g] ??= {})[p] = h);
  const add = (p, file = p) => {
    const g = family(p);
    try {
      put(g, p, fileHash(file));
    } catch {
      issue(g, p);
    }
  };
  const files = new Set([
    ...listed(),
    ...registry.flatMap((row) => row.cmd?.filter((p) => p.endsWith(".mjs")) ?? []),
    "tools/forge-evidence.mjs",
    "package-lock.json",
    "tsconfig.json",
    "vite.config.ts",
  ]);
  for (const p of tree("public")) files.add(p);
  for (const p of [...files].sort()) add(p);
  // Vite env files can alter resolution; don't store their contents or export them.
  if (fs.readdirSync(".").some((p) => /^\.env($|\.)/.test(p) && p !== ".env.example"))
    issue("shared", "unregistered .env input");
  const packages = new Set([
    "vite",
    "esbuild",
    "three",
    "typescript",
    "@dimforge/rapier3d-compat",
    "playwright",
    "playwright-core",
    "rollup",
  ]);
  for (const prefix of ["@esbuild", "@rollup", "@types"]) {
    try {
      const variants = fs.readdirSync("node_modules/" + prefix);
      if (!variants.length) issue("shared", "missing " + prefix + " native package");
      for (const dir of variants.sort()) packages.add(prefix + "/" + dir);
    } catch {
      issue("shared", "missing " + prefix + " native package");
    }
  }
  for (const name of packages) {
    try {
      const root = fs.realpathSync("node_modules/" + name);
      const pkg = read(root + "/package.json");
      for (const dep of Object.keys(pkg.dependencies ?? {})) packages.add(dep);
      versions[name] = pkg.version;
      put(
        "shared",
        "package:" + name,
        digest(
          tree(root)
            .sort()
            .map((p) => [p.slice(root.length), fileHash(p, true)]),
        ),
      );
    } catch {
      issue("shared", "package:" + name);
    }
  }
  const env = childEnv();
  const machine = {
    node: process.version,
    os: process.platform,
    release: os.release(),
    arch: process.arch,
    versions,
  };
  try {
    put("shared", "node-binary", fileHash(fs.realpathSync(process.execPath)));
  } catch {
    issue("shared", "node binary UNKNOWN");
  }
  put("shared", "environment", digest([machine, env]));
  try {
    const bin = env.CHROMIUM || "/usr/bin/chromium";
    const version = execFileSync(bin, ["--version"], {
      encoding: "utf8",
      timeout: 5000,
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
    if (!version) throw Error();
    machine.browser = version;
    put("browser", "chromium", digest([version, fileHash(fs.realpathSync(bin))]));
    if (env.WS_GPU) issue("browser", "GPU/driver fingerprint UNKNOWN");
  } catch {
    issue("browser", "Chromium version UNKNOWN");
  }
  try {
    put("assets", "runtimeId", runtimeId());
  } catch {
    issue("assets", "unknown runtimeId");
  }
  if (village) {
    for (const k of ["WS_B_PROOF", "WS_G_PROOF"]) add("proof:" + k, process.env[k]);
    const ledger = ".studio-build/f04-inputs-" + contract.manifest + ".json";
    add(ledger);
    // No path traversal or consumption of arbitrary paths from an unverified ledger.
    if (inputs.papers?.[ledger] === contract.manifest) {
      for (const f of read(ledger)) add(".studio-build/" + f.path);
    } else issue("papers", "unverified private ledger");
    for (const p of [".studio-build/f/roads/project.json", ".studio-build/production-probe/districts.json"])
      add(p);
  }
  return { inputs, missing, machine };
}

// A numbered intent is durable *before* a command starts. Only seal attempts
// after a second input scan. Failed, abandoned or damaged latest attempts block
// reuse: no lookup by key that could silently pick an older successful run.
function folder(dir, create = false) {
  if (create && !fs.existsSync(dir)) {
    const parent = path.dirname(path.resolve(dir));
    assert(parent !== path.resolve(dir) && folder(parent, true));
    fs.mkdirSync(dir, { mode: 0o700 });
  }
  if (!fs.existsSync(dir)) return false;
  assert(
    fs.lstatSync(dir).isDirectory() && path.resolve(dir) === fs.realpathSync(dir),
    "non-local evidence directory",
  );
  return true;
}
function last(root, id) {
  const dir = path.join(root, id),
    ledger = path.join(root, "attempts", id);
  if (!folder(root)) return { seq: 0, reason: "NO_EVIDENCE" };
  // The compact intent ledger survives losing a complete output directory.
  // A high-water mark must never be inferred from only the surviving PASSes.
  const names = [dir, ledger].flatMap((d) => (folder(d) ? fs.readdirSync(d) : []));
  assert(
    names.every((n) => /^\d{9}$/.test(n)),
    "Unexpected evidence files",
  );
  if (!names.length) return { seq: 0, reason: "NO_EVIDENCE" };
  const leaf = names.sort().at(-1),
    seq = Number(leaf),
    p = path.join(dir, leaf);
  try {
    const intent = path.join(ledger, leaf);
    if (!folder(p) || !fs.existsSync(p + "/result.json") || !fs.existsSync(intent))
      return { seq, reason: "INTERRUPTED" };
    assert(regular(intent));
    const claim = read(intent);
    assert(claim.schema === schema && claim.id === id && claim.seq === seq);
    assert(regular(p + "/result.json"));
    const { receipt, hash } = read(p + "/result.json");
    assert(digest(receipt) === hash && receipt.schema === schema && receipt.seq === seq && receipt.id === id);
    assert(fileHash(p + "/start.json") === receipt.start && receipt.start === claim.start);
    assert(fileHash(p + "/transcript") === receipt.log);
    const input = read(p + "/start.json");
    assert(input.id === id && input.seq === seq && input.key === receipt.key && input.inputs);
    assert(typeof receipt.elapsedMs === "number" && receipt.elapsedMs >= 0);
    const index = path.join(root, "indices", input.index + ".json");
    assert(/^[0-9a-f]{64}$/.test(input.index) && fileHash(index) === input.index);
    const before = read(index);
    for (const [g, value] of Object.entries(input.inputs)) assert(digest(before.inputs[g] ?? {}) === value);
    input.previous = before.inputs;
    if (receipt.status !== "PASS" || receipt.exit !== 0) {
      assert(["FAIL", "UNSTABLE_INPUTS"].includes(receipt.status));
      return { seq, reason: "LATEST_" + receipt.status };
    }
    return { seq, reason: "MATCH", hash, input, elapsedMs: receipt.elapsedMs };
  } catch {
    return { seq, reason: "CORRUPT_EVIDENCE" };
  }
}
function saveIndex(root, snap) {
  const dir = path.join(root, "indices"),
    text = JSON.stringify(snap) + "\n",
    id = sha(text);
  folder(root, true);
  folder(dir, true);
  const p = path.join(dir, id + ".json");
  if (!fs.existsSync(p)) fs.writeFileSync(p, text, { flag: "wx", mode: 0o600 });
  // Do not overwrite a damaged historical manifest. Quarantine it, keeping
  // its contents, before writing an exact replacement from the new scan.
  else if (fileHash(p) !== id) {
    fs.renameSync(p, p + ".damaged-" + process.pid + "-" + process.hrtime.bigint());
    fs.writeFileSync(p, text, { flag: "wx", mode: 0o600 });
  }
  return id;
}
function begin(root, id, seq, input) {
  folder(root, true);
  const parent = path.join(root, id);
  folder(parent, true);
  const ledger = path.join(root, "attempts", id),
    leaf = String(seq).padStart(9, "0");
  const dir = path.join(parent, leaf),
    start = { id, seq, ...input };
  folder(ledger, true);
  // Reserve before executing. Neither a racing writer nor a lost result
  // folder can overwrite a prior attempt or make an old receipt current.
  write(path.join(ledger, leaf), { schema, id, seq, start: sha(JSON.stringify(start) + "\n") });
  fs.mkdirSync(dir, { mode: 0o700 });
  write(dir + "/start.json", start);
  return dir;
}

function runExisting(row, dir) {
  const env = childEnv();
  if (row.id === "private-inputs") {
    for (const k of ["WS_B_PROOF", "WS_G_PROOF"]) if (process.env[k]) env[k] = process.env[k];
  }
  if (row.id === "creek-walk") {
    env.V01_OUTPUT = path.resolve(dir, "scene");
    env.V01_ARM = "1";
  }
  const child = spawnSync(process.execPath, row.cmd, {
    env,
    stdio: ["ignore", "pipe", "pipe"],
    timeout: row.level === 2 ? 1_200_000 : 180_000,
    maxBuffer: 16 * 1024 * 1024,
  });
  const log = Buffer.concat([
    child.stdout ?? Buffer.alloc(0),
    Buffer.from("\n--- stderr ---\n"),
    child.stderr ?? Buffer.alloc(0),
    Buffer.from(child.error?.code ?? ""),
  ]);
  return { exit: child.error ? null : child.status, signal: child.signal, log };
}

function contractFor(row, snap, parentKeys, village) {
  const groups = ["shared", ...row.groups].filter(
    (g) => village || !["field", "homes", "village", "papers"].includes(g),
  );
  const missing = groups.flatMap((g) => [
    ...(snap.missing[g] ?? []),
    ...(!Object.keys(snap.inputs[g] ?? {}).length ? ["missing group:" + g] : []),
  ]);
  const inputs = Object.fromEntries(groups.map((g) => [g, digest(snap.inputs[g] ?? {})]));
  const key = digest([schema, row, inputs, parentKeys]);
  return { key, inputs, missing };
}
const changed = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((g) => a[g] !== b[g]);
const okay = (t) => t.status === "PASS" || t.status === "HIT";

// Separate injectable runner for isolated scheduler tests. The CLI registers
// fixed repository commands only; user input cannot supply scripts or paths.
export function schedule({
  run = false,
  max = 1,
  village = false,
  fresh = false,
  root = cache,
  scan = snapshot,
  execute = runExisting,
} = {}) {
  assert(Number.isInteger(max) && max >= 0 && max <= 3);
  const injected = scan !== snapshot || execute !== runExisting;
  if (injected) assert(path.resolve(root) !== path.resolve(cache), "fixtures must not use the project cache");
  const started = performance.now(),
    snap = scan(village),
    tasks = [],
    pending = [];
  const byId = new Map();
  let index;
  for (const row of registry) {
    const { id, level, needs, scope, areas } = row;
    assert(!byId.has(id) && needs.every((k) => byId.has(k)), "duplicate, missing or cyclic gate");
    const parents = needs.map((k) => byId.get(k));
    const input = contractFor(
      row,
      snap,
      [injected ? "fixture" : "real", ...parents.map((t) => [t.key, t.attempt ?? t.lastAttempt])],
      village,
    );
    const { key, inputs, missing } = input;
    const task = {
      id,
      level: levels[level],
      scope,
      areas,
      needs,
      command: row.cmd,
      key,
      inputs,
      status: "NOT RUN",
    };
    tasks.push(task);
    byId.set(id, task);
    if (row.private && !village) {
      task.reason = "VILLAGE_OPT_IN_REQUIRED";
      continue;
    }
    if (level === 3) {
      task.reason = "MANUAL_FINAL_GATE_NEVER_CACHED";
      continue;
    }
    const previous = last(root, id);
    task.lastAttempt = previous.seq;
    task.lastResult = previous.reason;
    task.changed = previous.input ? changed(inputs, previous.input.inputs) : [];
    task.affected = task.changed.flatMap((g) =>
      changed(snap.inputs[g] ?? {}, previous.input.previous[g] ?? {}),
    );
    task.reason = previous.reason;
    if (previous.input && previous.input.key !== key)
      task.reason = task.changed.length ? "INPUT_CHANGED" : "CONTRACT_OR_DEPENDENCY_CHANGED";
    if (missing.length) {
      task.reason = "UNKNOWN_DEPENDENCY";
      task.missing = missing;
    }
    const blocked = parents.filter((t) => !okay(t));
    const refresh = parents.some((t) => t.status === "PASS");
    if (blocked.length) {
      task.blockedBy = blocked.map((t) => t.id);
      if (level <= max) task.status = "BLOCKED";
      continue;
    }
    if (missing.length) {
      if (level <= max) task.status = "HOLD";
      continue;
    }
    if (level === 2) task.reason = "LIVE_GAME_ALWAYS_RUN";
    else if (fresh) task.reason = "FORCE_FRESH";
    else if (refresh) task.reason = "DEPENDENCY_REEXECUTED";
    if (level > max) continue;
    if (task.reason === "MATCH") {
      Object.assign(task, { status: "HIT", receipt: previous.hash, priorMs: previous.elapsedMs });
      continue;
    }
    task.status = "RETEST";
    if (!run) continue;
    index ??= saveIndex(root, snap);
    const seq = previous.seq + 1,
      dir = begin(root, id, seq, {
        ...input,
        index,
        level,
        scope,
        cmd: row.cmd,
        at: new Date().toISOString(),
      });
    const t = performance.now();
    let result;
    try {
      result = execute(row, dir);
    } catch (e) {
      result = { exit: null, log: Buffer.from(String(e)) };
    }
    const elapsedMs = ms(performance.now() - t);
    fs.writeFileSync(dir + "/transcript", result.log, { flag: "wx", mode: 0o600 });
    Object.assign(task, { attempt: seq, elapsedMs, status: result.exit === 0 ? "PASS" : "FAIL" });
    pending.push({ task, dir, seq, exit: result.exit, signal: result.signal ?? null });
  }
  // No PASS is published while a tool is active. A crash leaves an unsealed
  // attempt; evidence is never inferred from a partial test transcript.
  const drift = pending.length > 0 && digest(scan(village)) !== digest(snap);
  for (const { task, dir, seq, exit, signal } of pending) {
    if (drift && task.status === "PASS") task.status = "UNSTABLE_INPUTS";
    const receipt = {
      schema,
      id: task.id,
      seq,
      key: task.key,
      status: task.status,
      exit,
      signal,
      elapsedMs: task.elapsedMs,
      start: fileHash(dir + "/start.json"),
      log: fileHash(dir + "/transcript"),
    };
    task.receipt = digest(receipt);
    write(dir + "/result.json", { receipt, hash: task.receipt });
  }
  const selected = tasks.filter(
    (t) => levels.indexOf(t.level) <= max && t.reason !== "VILLAGE_OPT_IN_REQUIRED",
  );
  const hits = selected.filter((t) => t.status === "HIT");
  const elapsedMs = ms(performance.now() - started);
  const totals = {
    elapsedMs,
    runs: pending.length,
    hits: hits.length,
    invalidations: selected.filter(
      (t) =>
        t.lastAttempt &&
        !["HIT", "BLOCKED"].includes(t.status) &&
        !["FORCE_FRESH", "LIVE_GAME_ALWAYS_RUN"].includes(t.reason),
    ).length,
    forced: selected.filter((t) => t.reason === "FORCE_FRESH").length,
    estimatedAvoidedTestMs: ms(hits.reduce((sum, t) => sum + t.priorMs, 0)),
    levels: Object.fromEntries(
      levels.map((level) => [
        level,
        ms(tasks.filter((t) => t.level === level).reduce((s, t) => s + (t.elapsedMs ?? 0), 0)),
      ]),
    ),
    coordinatorPeakRSSKiB: process.resourceUsage().maxRSS,
    writtenBytes: pending.reduce(
      (sum, { dir }) => sum + tree(dir).reduce((s, p) => s + fs.statSync(p).size, 0),
      0,
    ),
    tokens: "UNKNOWN",
    gpu: "UNKNOWN",
    android: "NOT RUN",
  };
  return {
    schema,
    sourceIndex: sha(JSON.stringify(snap) + "\n"),
    mode: run ? "run" : "plan",
    through: levels[max],
    village,
    environment: snap.machine,
    status: run ? (selected.every(okay) && !drift ? "PASS scoped only" : "HOLD") : "PLAN",
    admission: "HOLD",
    tasks,
    totals,
  };
}

export function evidence([action, level, ...options]) {
  assert(
    ["plan", "run"].includes(action) &&
      levels.includes(level) &&
      options.every((x) => x === "--village" || x === "--fresh"),
    "npm run forge -- evidence plan|run L0|L1|L2|L3 [--village] [--fresh]",
  );
  const report = schedule({
    run: action === "run",
    max: levels.indexOf(level),
    village: options.includes("--village"),
    fresh: options.includes("--fresh"),
  });
  console.log(JSON.stringify(report, null, 2));
  if (report.status === "HOLD") process.exitCode = 1;
}
