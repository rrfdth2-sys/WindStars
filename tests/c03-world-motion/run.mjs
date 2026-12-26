// Run from a trusted local R8 source tree. No network, asset copies or disk output.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[2] || '.');
if (!process.argv[3]) throw Error('usage: node run.mjs <R8-source> <R8-web>');
const web = resolve(process.argv[3]);
const suites = { core: 'cases.ts', contact: 'contact.ts', gait: 'gait.ts', pose: 'pose.ts', legacy: 'legacy.ts', spiral: 'spiral.ts', camera: 'camera.ts', sole: 'sole.ts', transfer: 'transfer.ts', transitions: 'transitions.ts', entry: 'entry.ts', turn: 'turn-entry.ts' };
const suite = process.argv[4] ?? 'core';
assert(Object.hasOwn(suites, suite), 'unknown native suite');
const req = createRequire(join(root, 'package.json'));
const { buildSync } = req('esbuild');
const hash = (b) => createHash('sha256').update(b).digest('hex');
const read = (p) => readFileSync(join(root, p), 'utf8');
const here = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const files = readdirSync(web, { recursive: true })
  .sort()
  .flatMap((name) => {
    const p = join(web, name),
      s = statSync(p);
    return s.isFile() ? [{ name, bytes: s.size, sha256: hash(readFileSync(p)) }] : [];
  });
const manifest = hash(JSON.stringify(files));
const model = files.find((x) => x.name === 'liora.glb');
assert.equal(manifest, '72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d', 'R8 web drift');
assert.equal(files.length, 95);
assert.equal(model?.sha256, 'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588', 'R20 asset drift');
const shaftPin = suite === 'camera' ? files.find((x) => x.name === 'v01f/ridge-tide-site.json')?.sha256 : undefined;
if (suite === 'camera') assert.equal(shaftPin, '4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40');
const main = read('src/main.ts');
const combined = read('src/cartography/m02-dual-entry.ts');
const trains = read('src/cartography/m02-jade-mirror-entry.ts');
function segment(src, start, end) {
  const i = src.indexOf(start),
    j = src.indexOf(end, i + start.length);
  assert(i >= 0 && j > i && src.indexOf(start, i + start.length) < 0, 'entry changed, review ' + start);
  return src.slice(i, j);
}
// Transpile exact input and camera bodies; never duplicate their arithmetic.
const photo = segment(main, 'function photo()', '  const guides =');
const input = segment(main, 'const commands: Record<string, string>', '    world.tick(p);');
const camera = segment(main, 'const shaftLayer=', '  let acc = 0,');
const occupied = segment(trains, 'const occupied=()=>', 'const candidate=()=>');
const keys = segment(trains, 'keyEvent:(e:KeyboardEvent,down:boolean)=>', '\n    draw:');
const merge = segment(combined, 'return {...state,busy:()=>dispatch.busy()', '\n    }');
const clear = segment(main, 'clearFootInput:()=>', '      seatedPhysics:');
const gate = segment(
  read('src/cartography/m02-world-ride.ts'),
  'function keyEvent(e:KeyboardEvent,down:boolean)',
  '  const lap=o.lap;',
);
let host = here('host.ts');
const presentation = suite === 'entry' || suite === 'turn';
if (presentation) {
  const { install } = await import('./entry-loader.mjs');
  host = install({ host, main, segment });
}
const projection = 'new T.PerspectiveCamera(53, 16 / 9, 0.1, 500)';
const initial = (suite === 'camera' || presentation) ? segment(main, 'new T.PerspectiveCamera(', ',\n    scene = new T.Scene();') : projection;
if (suite === 'camera') assert.equal(initial, 'new T.PerspectiveCamera(56, 1, 0.07, 950)');
const assembly = host.replace(projection, () => initial)
  .replace('/* INPUT */', () => input + '\n }')
  .replace('/* PHOTO */', () => photo)
  .replace('/* CAMERA */', () => camera)
  .replace('/* OCCUPIED */', () => occupied)
  .replace('/* KEYS */', () => keys)
  .replace('/* MERGE */', () => merge)
  .replace('/* CLEAR */', () => clear)
  .replace('/* TRAIN_KEYS */', () => gate);
let cases = here(suites[suite]);
let originals;
if (suite === 'legacy') {
  const { prepare } = await import('./legacy-loader.mjs');
  ({ cases, originals } = prepare({ cases, read, segment, main, hash }));
}
const code = assembly + '\n' + cases;
const bundle = buildSync({
  absWorkingDir: root,
  stdin: { contents: code, resolveDir: root, loader: 'ts', sourcefile: 'c03-contracts.ts' },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  metafile: true,
  external: ['three', '@dimforge/rapier3d-compat'],
  alias: { '@dimforge/rapier3d-compat': '@dimforge/rapier3d-compat/rapier.es.js' },
  define: {
    'import.meta.env': JSON.stringify({
      DEV: false,
      PROD: false,
      VITE_WS_M02_SHAFT_PIN: shaftPin,
      VITE_WS_M02_UNIFIED: '1',
      VITE_WS_M02_UNIFIED_YARD: '1',
    }),
    __WS_PRIVATE_CREEK__: 'false',
    __WS_PRIVATE_FACADES__: 'false',
  },
  banner: {
    js: suite === 'legacy'
      ? `import {createRequire as requireFrom} from 'node:module';
         const painter = requireFrom(process.cwd() + '/package.json')('@napi-rs/canvas');
         globalThis.document={ createElement(k) { if(k!=="canvas")throw Error(k); return painter.createCanvas(256,256); } };`
      : 'globalThis.document={createElement(k){if(k!=="canvas")throw Error(k);return {getContext(){return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}}}}}};',
  },
});
const linked = [
  ...new Set([
    ...Object.keys(bundle.metafile.inputs).filter((p) => p.startsWith('src/') || p.startsWith('studio/')),
    'src/main.ts',
    'src/cartography/m02-dual-entry.ts',
    'src/cartography/m02-jade-mirror-entry.ts',
    'src/cartography/m02-world-ride.ts',
  ]),
].sort();
const audit = {
  scope:
    'L1 native R8 source, real Rapier, R20 rig, synthetic input and fixtures. No rendered WebGL, Android or player saves.',
  webManifest: manifest,
  ...(shaftPin && { shaftPin }),
  webFiles: files.length,
  model: model.sha256,
  sourceFiles: linked.length,
  sourceTree: hash(JSON.stringify(linked.map((p) => [p, hash(read(p))]))),
  entry: hash(main),
  game: hash(read('src/game.ts')),
  physics: hash(read('src/physics.ts')),
  suite,
  ...(originals && { originals }),
  tests: hash((presentation ? here('entry-loader.mjs') : '') + (originals ? here('legacy-loader.mjs') : '') + here('run.mjs') + here('host.ts') + cases),
  node: process.versions.node,
  versions: Object.fromEntries(
    ['three', '@dimforge/rapier3d-compat', 'esbuild', 'typescript'].map((p) => [
      p,
      req('./node_modules/' + p + '/package.json').version,
    ]),
  ),
};
const child = spawnSync(
  process.execPath,
  ['--input-type=module', '-', join(web, 'liora.glb'), JSON.stringify(audit)],
  {
    input: bundle.outputFiles[0].contents,
    cwd: root,
    stdio: ['pipe', 'inherit', 'inherit'],
  },
);
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;
