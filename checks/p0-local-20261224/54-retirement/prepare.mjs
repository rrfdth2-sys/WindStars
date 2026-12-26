// Reconstruct the pinned P0-53 source, then apply only the P0-54 delta.
// No network, repository index, build, package install or original asset edit.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const here = dirname(fileURLToPath(import.meta.url));
const prev = resolve(here, "../53-host");
const read = (file) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const hash = (file) => createHash("sha256").update(read(file)).digest("hex");
const pins = {
  "prepare.mjs": "8903d0a5c05591b50cca1d4eb36629ae30c6151d6a17e32a42ba531941e71e78",
  "owner.patch": "bea651c2c0d5021a2932d070b48aaf8c22648796f894353c1135ec3662194b72",
  "owner.json": "7642e1586a6975cd59dafd0bfa7940e53d625d81c739f276112586278f422b57",
  "typecheck.mjs": "ad7a4dd57abc37ed36765128fbbfdb584343cf1c601d325a59a18790d810f7d3",
  "p0-53-owner.mjs": "fb87b80d3a6f3ed474ffd1e8cae06757378e9f2e48c7790c7cf64209ae7453ff"
};
if (process.argv.length !== 3) throw Error("Supply a new output directory");
const dest = resolve(process.argv[2]);
const host = resolve(dest, "host");
for (const [file, pin] of Object.entries(pins)) assert.equal(hash(resolve(prev, file)), pin, file);
const delta = resolve(here, "retirement.patch");
assert.equal(hash(delta), "67484fab9d188dfd4de328217a4dc05008b9273adeafccf32b048176a7a8ea66", "Unexpected P0-54 patch");
const test = resolve(here, "retirement.mjs");
assert.equal(hash(test), "085ac86584cabf887d3928cd49f9d65d43d568273ac2d2335ed2d95b2b975849", "Unexpected P0-54 test");
const base = JSON.parse(execFileSync(process.execPath, [resolve(prev, "prepare.mjs"), dest], { encoding: "utf8" }));

// Keep the Git search outside any parent checkout. Apply from stdin so an
// autocrlf checkout does not rewrite any of the reconstructed LF sources.
const env = { ...process.env, GIT_CEILING_DIRECTORIES: dest };
for (const k of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete env[k];
const apply = (...options) => execFileSync("git", ["-c", "core.autocrlf=false", "apply", "--whitespace=error-all", ...options, "-"],
  { cwd: host, env, input: read(delta) });
apply("--check");
apply();
apply("--check", "--reverse");
const sources = {
  "src/cartography/m02-forge-co-install-recovery.local.ts": "42e008a34ab0661e514310e33c4ab48b4734c495a1bd62a43893ac8704bfd4a2",
  "src/cartography/m02-jade-mirror-entry.ts": "d63ca5de69a135dea22eb88cda39beb2683dfa41159ad80fbea0f760ac6fc83d",
  "src/cartography/m02-loaded-lift-device.ts": "e4be37782afa67e0c2fe979c7ec7aee7eddf20598c6f31593ca72eadcff714b7",
  "src/cartography/m02-unified-yard.local.ts": "b7984619fcf8bde96dd8ee8b90facea1a4ad223671f197e70fe561c89fb7e9c2",
  "src/cartography/m02-world-ride.ts": "3151740ce9d0d658a0cfd6167c7cecb4dd54c975239cb665f53fd78c173c0936",
  "src/cartography/rail-cart.ts": "b0572d25999f3eb16e23e6451c337a330b58641b71f26d2c707b397e1eb93ce8",
  "src/cartography/rail-fixed-track.ts": "869da0038e74900a03f7063fa4ba4fba22f2fc269da37c56e3c233525ac644e9",
  "src/cartography/rail-line.ts": "05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38",
  "src/cartography/rail-volume.ts": "8b3fa6055690198327b3f0bc90c54f62239a7586bc92dd610aba3487b087d025",
  "src/world/dock-sweep.ts": "087ba0ea63ff3e3a7950f94b9c81e94c9d2b68d7518d5de0fa997852c1c4ee80",
  "src/world/local-index.ts": "628b0f8eb7a7eb4df12f877c6b5ee796cc58d2df80f76151c3c5b522a1774517",
  "src/world/p0-bend-window.ts": "57641058edf27e81c33519eecfc63c4ad920be506a23331a2664b0810b19dd8d",
  "src/world/p0-owner53.ts": "0224480ad8dfcb4eb5b8218f1f509b93313b42f4f46ed26dcd4fdee31e60942e",
  "src/world/sealed-cells.ts": "0caa9e4c27ed39f9205cbf9a81a80a7d42c3c40c23f6eecb5789006f2b47f24d",
  "src/world/solver-regions.ts": "d2b83f645f12246c8def28b962c87adb41dfb512b7497b6eec2357a194296788",
  "studio/examples/m02/bluedepth-northwest-arc.candidate.json": "0cfb5014c8e44af7772a49d1f2a21b6c12b49c39a65bf042893fccc8f9294dda",
  "studio/examples/m02/bluedepth-west-trunk.candidate.json": "e6b205d140a00e1be0ffeb0a1b33586d1aeacea6386731e51eb11afc6cf2bbd4",
  "studio/forge/m02-underground-batch.ts": "6864c39813fd1b9295ce1601e11d286a920ec8d66859586f46d6fff6ebc6359a",
  "studio/forge/p0-playable-civil.ts": "853036d90effc6756a1d47cc60f0e2dea76f149e90ef663de368f755689f3f7d",
  "studio/forge/p0-playable-forge.ts": "fb9a7ac497dd8b62e48dcc29743231fe9385aa01d90443ea8fae79e6a761d339",
  "studio/forge/p0-playable-guarded.ts": "137fd7ce41d027ea7200b0f2d6592b1591b7f54252b4e32a4a4cdff3b41421d5",
  "studio/forge/p0-playable-registry.ts": "5eee83179ee492188447ae8b1e36108896645f02a12fdda3f8cdcf320b234df5"
};
for (const [file, pin] of Object.entries(sources)) assert.equal(hash(resolve(host, file)), pin, file);
writeFileSync(resolve(host, "tests/retirement.mjs"), read(test), { flag: "wx" });
console.log(JSON.stringify({ base, verifiedModules: Object.keys(sources).length, reverseCheck: true }));
