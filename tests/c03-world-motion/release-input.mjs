// Native input replay. Does not boot the Web app or render a screen.
// Pass a local R20 source copy with the pinned yard adapter files or an integrated copy.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';


assert.equal(process.argv.length,4,'usage: node release-input.mjs <source copy> <local liora.glb>');
const root=resolve(process.argv[2]), asset=resolve(process.argv[3]);
const req=createRequire(join(root,'package.json'));
const {buildSync}=req('esbuild');
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>readFileSync(join(root,p),'utf8');
const here=p=>readFileSync(fileURLToPath(new URL(p,import.meta.url)),'utf8');
const model=hash(readFileSync(asset));
assert.equal(model,'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588');
const original=here('host.ts');
const main = read('src/main.ts');
const combined = read('src/cartography/m02-dual-entry.ts');
const trains = read('src/cartography/m02-jade-mirror-entry.ts');
function segment(src, start, end) {
  const i = src.indexOf(start),
    j = src.indexOf(end, i + start.length);
  assert(i >= 0 && j > i && src.indexOf(start, i + start.length) < 0, 'entry changed, review ' + start);
  return src.slice(i, j);
}
// Use the exact input and simulation bodies. This replay does not invoke the camera.
const photo = segment(main, 'function photo()', '  const guides =');
const input = segment(main, 'const commands: Record<string, string>', '    world.tick(p);');
const camera = 'const follow=noop;';
const occupied = segment(trains, 'const occupied=()=>', 'const candidate=()=>');
const keys = segment(trains, 'keyEvent:(e:KeyboardEvent,down:boolean)=>', '\n    draw:');
const merge = segment(combined, 'return {...state,busy:()=>dispatch.busy()', '\n    }');
const clear = segment(main, 'clearFootInput:()=>', '      seatedPhysics:');
const gate = segment(
  read('src/cartography/m02-world-ride.ts'),
  'function keyEvent(e:KeyboardEvent,down:boolean)',
  '  const lap=o.lap;',
);

const courtEntry=hash(main)==='50f540b2ee807ba01c4ac9196331249bd4ed1c4ea9e2a303b71eff478aa9369e';
if(!courtEntry)assert(main.includes('androidPreviewScope') && main.includes('refreshSwordMode('),'unexpected entry');
let host=original;
if(courtEntry) {
  // Original R20 has no Android rail preview gate. Keep the actual input
  // functions unchanged, and supply their ordinary non-arena environment.
  host=host.replace("import { androidPreviewScope } from './src/cartography/m02-android-preview-scope';",
    "const practiceModule=undefined, training=false;");
}
const assembly = host
  .replace('/* INPUT */', () => input + '\n }')
  .replace('/* PHOTO */', () => photo)
  .replace('/* CAMERA */', () => camera)
  .replace('/* OCCUPIED */', () => occupied)
  .replace('/* KEYS */', () => keys)
  .replace('/* MERGE */', () => merge)
  .replace('/* CLEAR */', () => clear)
  .replace('/* TRAIN_KEYS */', () => gate);

const common=here('cases.ts'), contact=here('contact.ts');
const checks=segment(common,'const horizontal =','await run(') + '\n' +
  segment(contact,'const hits =','const combo =')+'\n'+here('release-input.ts');
const code=assembly+'\n'+checks;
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
      VITE_WS_M02_UNIFIED: '1',
      VITE_WS_M02_UNIFIED_YARD: '1',
    }),
    __WS_PRIVATE_CREEK__: 'false',
    __WS_PRIVATE_FACADES__: 'false',
  },
  banner: {
    js: 'globalThis.document={createElement(k){if(k!=="canvas")throw Error(k);return {getContext(){return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}}}}}};',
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

const source=Object.fromEntries(linked.map(p=>[p,hash(read(p))]));
const audit={
  scope:'Native fixed-step replay. Simulated DOM, pad and bench. Original R20 character, Rapier, combat and rail callbacks. No browser, GPU or device.',
  profile:courtEntry?'R20 + yard adapters':'integrated source',
  model,entry:hash(main),game:hash(read('src/game.ts')),
  physics:hash(read('src/physics.ts')),controls:hash(read('src/controls.ts')),
  linkedFiles:linked.length,
  otherSources:hash(JSON.stringify(Object.entries(source).filter(([p])=>p!=='src/game.ts'))),
  tests:hash(here('release-input.mjs')+original+checks),
  versions:Object.fromEntries(['three','@dimforge/rapier3d-compat','esbuild','typescript'].map(
    p=>[p,req('./node_modules/'+p+'/package.json').version])),
  node:process.versions.node,
};
const child=spawnSync(process.execPath,['--input-type=module','-',asset,JSON.stringify(audit)],
  {input:bundle.outputFiles[0].contents,cwd:root,stdio:['pipe','inherit','inherit']});
if(child.error)throw child.error;
process.exitCode=child.status??1;
