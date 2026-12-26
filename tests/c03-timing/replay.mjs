// Reuse the exact host and simulation bodies from the touch branch. Keep the
// original tests immutable. Only the case module in a fresh temporary dir varies.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
const [mode, root, rec, seed] = process.argv.slice(2);
assert(['walk', 'windows', 'world', 'onset', 'tails'].includes(mode) && root && rec, 'usage: replay.mjs walk|windows|world|onset|tails SOURCE REC [SEED]');
const web = resolve(rec, 'c03-composite-r8-on');
const dir = mkdtempSync(join(tmpdir(), 'c03-timing-'));
const previous = path => readFileSync(new URL('../c03-world-motion/' + path, import.meta.url));
const here = path => readFileSync(new URL(path, import.meta.url));
const put = (name, bytes) => writeFileSync(join(dir, name), bytes, {mode:0o600});
try {
  const world = mode === 'world';
  const onset = mode === 'onset';
  const driver = world ? 'yard.mjs' : onset ? 'run.mjs' : 'release-input.mjs';
  const helpers = onset ? ['entry-loader.mjs'] : world ? [] : ['cases.ts', 'contact.ts'];
  for (const name of [driver, 'host.ts', ...helpers])
    put(name, previous(name));
  put(world ? 'field.mjs' : onset ? 'entry.ts' : 'release-input.ts', here(world ? 'world.mjs' : mode + '.ts'));
  const input = world
    ? [web, resolve(rec, 'field-habitat-v1/districts.json'), resolve(rec, 'flora.json'), resolve(seed), 'field']
    : onset ? [web,'entry'] : [join(web, 'liora.glb')];
  const child = spawnSync(process.execPath, [join(dir,driver), resolve(root), ...input], {stdio:'inherit'});
  if (child.error) throw child.error;
  process.exitCode = child.status ?? 1;
} finally {
  rmSync(dir, {recursive:true,force:true});
}
