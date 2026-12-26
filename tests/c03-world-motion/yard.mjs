// Start a trusted, isolated R8 source copy with the original surveyed yard and all three rail owners.
// The real fixed-step, model, controls and rail callbacks are used. No renderer or network.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync as read, readdirSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';

const [root, web, disk, flora, seedFile] = process.argv.slice(2, 7).map((x) => resolve(x));
const mode = process.argv[7] ?? 'yard';
assert(['yard', 'field', 'turn'].includes(mode) && process.argv.length <= 8, 'unknown world lane');
const field = mode !== 'yard';
const fieldFile = mode === 'turn' ? 'turn-world.mjs' : 'field.mjs';
assert(seedFile, 'usage: node yard.mjs <R8-source> <R8-web> <districts.json> <flora.json> <synthetic fixture>');
const req = createRequire(join(root, 'package.json'));
const here = (p) => read(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const expected = {
  world: '5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
  flora: '6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c',
  seed: 'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0',
  cold: '33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868',
  shaft: '4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40',
  model: 'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588',
  manifest: '72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d',
};
assert.equal(sha(read(disk)), expected.world);
assert.equal(sha(read(flora)), expected.flora);
assert.equal(sha(read(seedFile)), expected.seed, 'only the known synthetic seed may be used');
const inventory = readdirSync(web, { recursive: true })
  .sort()
  .flatMap((name) => {
    const p = join(web, name),
      s = statSync(p);
    return s.isFile() ? [{ name, bytes: s.size, sha256: sha(read(p)) }] : [];
  });
assert.equal(sha(JSON.stringify(inventory)), expected.manifest);
const model = read(join(web, 'liora.glb'));
assert.equal(sha(model), expected.model);
const main = read(join(root, 'src/main.ts'), 'utf8');
const source = here('host.ts'),
  transform = req('esbuild').transformSync;
const report = {
  scope: field
    ? 'Native R8 world, original districts and rail, real scenery camera clearance, simulated controls, memory saves. No GPU/device/browser.'
    : 'L1 R8 native, original rail owners and stationary yard; simulated DOM. No browser, GPU, audio, screen, device or real saves.',
  state: 'HOLD',
  main: sha(main),
  ...(field && { characterSources: Object.fromEntries([
    'src/game.ts','src/character.ts','src/effects.ts','src/controls.ts','src/physics.ts',
    'src/animation/motion.ts','src/animation/ground.ts','src/animation/tail.ts','src/animation/sword.ts',
  ].map(p=>[p,sha(read(join(root,p)))])) }),
  test: sha(here('yard.mjs') + source + (field ? here(fieldFile) : '')),
  inputs: expected,
  events: [],
  ticks: 0,
  contacts: [],
};
const note = (s, details = {}) => {
  console.error('milestone', s);
  report.events.push({ s, tick: report.ticks, ...details });
};
const round = (n) => +n.toFixed(6);
const horizontal = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const noop = () => {};
const renderer = req('@napi-rs/canvas');
class Element {
  dataset = {};
  style = {};
  hidden = false;
  disabled = false;
  children = new Map();
  classList = { add: noop, remove: noop, toggle: noop, contains: () => false };
  setAttribute() {}
  removeAttribute() {}
  addEventListener() {}
  append() {}
  prepend() {}
  before() {}
  after() {}
  replaceChildren() {}
  insertAdjacentHTML() {}
  querySelector(k) {
    if (!this.children.has(k)) this.children.set(k, new Element());
    return this.children.get(k);
  }
  getContext() {
    this.surface ??= renderer.createCanvas(this.width || 512, this.height || 512);
    return this.surface.getContext('2d');
  }
  click() {
    if (!this.disabled) this.onclick?.();
  }
}
class Mem {
  data = new Map();
  writes = [];
  get length() {
    return this.data.size;
  }
  key(i) {
    return [...this.data.keys()][i] ?? null;
  }
  getItem(k) {
    return this.data.get(k) ?? null;
  }
  setItem(k, v) {
    this.data.set(k, String(v));
    this.writes.push(k);
  }
  removeItem(k) {
    this.data.delete(k);
    this.writes.push(k);
  }
  clear() {
    assert.fail('unexpected clear');
  }
}
const origin = 'https://appassets.androidplatform.net/index.html';
const elements = new Map();
globalThis.document = Object.assign(new Element(), {
  createElement() {
    const q = new Element();
    Object.defineProperty(q, 'id', {
      get() {
        return this.key;
      },
      set(id) {
        this.key = id;
        elements.set(id, q);
      },
    });
    return q;
  },
  getElementById(k) {
    return elements.get(k) ?? this.querySelector(k);
  },
  body: new Element(),
});
globalThis.window = new EventTarget();
globalThis.Path2D = renderer.Path2D;
globalThis.location = new URL(origin);
globalThis.sessionStorage = new Mem();
globalThis.localStorage = new Mem();
globalThis.self = globalThis;
globalThis.ProgressEvent ??= class extends Event {
  constructor(name, init) {
    super(name);
    Object.assign(this, init);
  }
};
globalThis.createImageBitmap = async (blob) => renderer.loadImage(Buffer.from(await blob.arrayBuffer()));
const readBlob = globalThis.fetch;
globalThis.fetch = async (u) => {
  const s = String(u?.url ?? u);
  if (s.startsWith('blob:nodedata:')) return readBlob(u);
  const address = new URL(s, origin);
  if (
    address.origin === location.origin &&
    /^\/e10b-assets\/objects\/[a-f0-9]{64}\.(bin|png|jpg|gltf)$/.test(address.pathname)
  ) {
    const data = read(join(web, address.pathname));
    assert.equal(sha(data), address.pathname.split('/').at(-1).split('.')[0]);
    return new Response(data);
  }
  const pin = { './v01f/return-closed.json': expected.cold, './v01f/ridge-tide-site.json': expected.shaft }[s];
  assert(pin, 'unlisted fetch');
  const b = read(join(web, s));
  assert.equal(sha(b), pin);
  return new Response(b);
};
process.env.NODE_ENV = 'production';
const { createServer } = await import(
  pathToFileURL(join(dirname(req.resolve('vite/package.json')), 'dist/node/index.js')).href
);
const T = await import(pathToFileURL(join(dirname(req.resolve('three')), 'three.module.js')).href);
const es = join(dirname(req.resolve('@dimforge/rapier3d-compat')), 'rapier.es.js');
const flags = {
  M02_UNIFIED: '1',
  M02_WORLD: '1',
  M02_DUAL: '1',
  M02_THROUGH: '1',
  U01_JOINT: '1',
  U01_G: '1',
  U01_REGIONAL: '1',
  U01_NORTH: '1',
  U01_SIGHT: '1',
  U01_V2_COPY: '1',
  U01_G_MANUAL_LIFT: '1',
  U01_G_S43: '1',
  U01_RETURN_MOUTH_PILOT: 'lap',
  U01_RETURN_COLD: expected.cold,
  M02_SHAFT_PIN: expected.shaft,
  M02_JADE_RETURN: '1',
  M02_UPLAND: '1',
  RECOVERY_SEALED_FORGE: '1',
  M02_UNIFIED_YARD: '1',
  M02_UNIFIED_YARD_DOCK: '1',
  M02_UNIFIED_YARD_BENCH: '1',
  M02_UNIFIED_YARD_SEAT: '1',
  M02_YARD_SHAFT_CLOSED_RECEIVER: '1',
  M02_YARD_SAFE_RELOAD: '1',
  PRIVATE_YARD_TRACK_REGIONS: '1',
  PRIVATE_TURNOUT_INSTANCES: '1',
  PRIVATE_YARD_OCCUPANCY_BROAD: '1',
  PRIVATE_FORGE_COLD_COHORT: '1',
  PRIVATE_FORGE_VISUAL_TILES: '1',
  PRIVATE_FORGE_GUARD_PROFILE: '1',
};
const v = await createServer({
  root,
  configFile: false,
  envFile: false,
  mode: 'production',
  logLevel: 'error',
  resolve: { alias: { '@dimforge/rapier3d-compat': es } },
  plugins: [
    {
      name: 'pinned-r8-world',
      enforce: 'pre',
      resolveId(id, src) {
        if (!src?.endsWith('/cartography/active.ts')) return null;
        return id === './districts.json' ? disk : id === './surface-flora-compiled.json' ? flora : null;
      },
    },
  ],
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  define: {
    __WS_PRIVATE_CREEK__: 'true',
    __WS_PRIVATE_FACADES__: 'true',
    ...Object.fromEntries(
      Object.entries(flags).map(([k, value]) => ['import.meta.env.VITE_WS_' + k, JSON.stringify(value)]),
    ),
  },
});
function segment(text, start, end) {
  const i = text.indexOf(start),
    j = text.indexOf(end, i + start.length);
  assert(i >= 0 && j > i && text.indexOf(start, i + start.length) < 0, 'entry changed: ' + start);
  return text.slice(i, j);
}
function connect(deps) {
  const base = field ? source
    .replace(segment(source, 'const world = { inside:', '    input = () => ({ checked: false });'),
      () => 'const world = activeWorld, lod = activeLod,\n')
    .replace('new T.PerspectiveCamera(53, 16 / 9, 0.1, 500)', () =>
      segment(main, 'new T.PerspectiveCamera(', ',\n    scene = new T.Scene();')) : source;
  const body = (
    segment(source, 'const checkPose =', 'function trainKeys(') +
    segment(base, 'function controls(game, rail)', 'function fixture(')
  )
    .replace('/* PHOTO */', () => segment(main, 'function photo()', '  const guides ='))
    .replace(
      '/* INPUT */',
      () => segment(main, 'const commands: Record<string, string>', '    world.tick(p);') + '\n}',
    )
    .replace('/* CAMERA */', () => segment(main, 'const shaftLayer=', '  let acc = 0,'))
    .replace('/* CLEAR */', () => segment(main, 'clearFootInput:()=>', '      seatedPhysics:'));
  const { code } = transform(body, {
    loader: 'ts',
    target: 'node22',
    define: {
      'import.meta.env': JSON.stringify(
        Object.fromEntries(Object.entries(flags).map(([k, value]) => ['VITE_WS_' + k, value])),
      ),
    },
  });
  return compileFunction(code + '\nreturn {controls,checkPose}', Object.keys(deps), {
    filename: 'native-controllers.js',
  })(...Object.values(deps));
}
let phys;
try {
  const mod = (n) => v.ssrLoadModule('/src/' + n + '.ts');
  const { Physics, initPhysics, step } = await mod('physics'),
    { Adventure } = await mod('game'),
    { Character } = await mod('character'),
    { Resources } = await mod('assets');
  const { WorldCore } = await mod('world/world'),
    { valley } = await mod('valley'),
    { mountM02Landscape, openM02WorldRail } = await mod('cartography/m02-dual-entry');
  const { gain, followHeading, StandardPad } = await mod('controls'),
    { V } = await mod('art'),
    { depthRegion } = await mod('world/strata'),
    { cos, sin, clamp, hypot, height } = await mod('land'),
    { exteriors } = await mod('cartography/active'),
    { allowedStep, LEGACY_EDGE } = await mod('cartography/exterior');
  const { prepareV2Copy, copyPrefix } = await mod('core/u01-v2-copy'),
    { OLD, ORIGINAL, RESTORE, SLOT } = await mod('core/save');
  const seed = read(seedFile, 'utf8').trim();
  for (const [k, val] of [
    [SLOT, seed],
    [OLD, '{"open":[0,1],"found":[5,20]}'],
    [ORIGINAL, '{"open":[0],"found":[5]}'],
    [RESTORE, seed],
    ['windstars.u01-g-copy-v2.' + SLOT, seed],
    ['windstars.u01-g-ridge-link-copy-v2.' + SLOT, seed],
  ])
    localStorage.data.set(k, val);
  const old = [...localStorage.data],
    copy = prepareV2Copy(localStorage, origin),
    initial = copy.book.data.position;
  assert(initial && initial.yaw === 0);
  assert.equal(step, 1 / 60);
  await mountM02Landscape();
  await initPhysics();
  phys = new Physics();
  const scene = new T.Scene(),
    sky = (await mod('sky')).atmosphere(scene);
  (await mod('land')).beginLandmarks();
  (await mod('nature')).meadow(scene);
  (await mod('art')).monuments(scene);
  const { starCourt } = await mod('world/starCourt'),
    { scenery } = await mod('world/scenery'),
    { falls } = await mod('water/falls'),
    { expedition } = await mod('water/expedition'),
    { reef } = await mod('water/reef');
  const loader = new Resources().gltf;
  loader.register(() => ({ name: 'TEST_RIG_ONLY', loadTexture: async () => new T.Texture() }));
  const file = await loader.parseAsync(
    model.buffer.slice(model.byteOffset, model.byteOffset + model.byteLength),
    '',
  );
  const staticModel = async (name) => {
    const data = read(join(web, name));
    return (await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), '')).scene;
  };
  const hall = await staticModel('pavilion.glb'),
    far = await staticModel('pavilion-far.glb'),
    collection = await staticModel('scenery.glb');
  const zone = valley(scene, phys, hall, far, collection);
  const world = new WorldCore(scene, phys, hall, collection, [], copy.book.data, noop, noop);
  // As in main.ts, register the old solid scenery synchronously before the
  // dry-nook protection probes run. Do not bypass their canStand/ray checks.
  starCourt(scene, phys);
  if (copy.book.data.visits.includes('windstars.base.moon.open')) zone.unlock();
  const lod = scenery(scene, phys, collection);
  falls(scene, phys, collection);
  expedition(scene, phys, collection);
  const school = reef(scene, phys, collection);
  await world.cavern.artsReady;
  const hero = new Character(scene, file, sky.sun),
    rig = hero.actor.getObjectByName('Liora').skeleton.bones;
  assert.equal(rig.length, 65);
  assert.equal(hero.clips.size, 28);
  const game = new Adventure(scene, phys, zone, noop);
  game.courtSkills = true;
  const { controls, checkPose } = connect({
    T,
    assert,
    hero,
    rig,
    step,
    V,
    noop,
    gain,
    followHeading,
    StandardPad,
    cos,
    sin,
    clamp,
    hypot,
    height,
    depthRegion,
    exteriors,
    allowedStep,
    LEGACY_EDGE,
    androidPreviewScope: undefined,
    activeWorld: world,
    activeLod: lod,
  });
  const canvas = new Element();
  let io,
    rail,
    saves = 0;
  const save = () => {
    const q = rail?.yardTransferSaveTarget?.();
    if (q) copy.book.data.position = world.locate(q, io.read().yaw);
    assert(copy.book.persist());
    saves++;
  };
  rail = await openM02WorldRail({
    scene,
    phys,
    canvas,
    game,
    hero,
    save,
    uiAvailable: () => true,
    dryRail: () => true,
    toast: noop,
    clearFootInput: () => io.clearFootInput(),
    seatedPhysics: (p, t) => phys.tickSeatedRail(p, t),
    releasePhysics: (p) => phys.finishSeatedRail(p),
  });
  io = controls(game, rail);
  const readout = (k) => JSON.parse(canvas.dataset[k] ?? 'null');
  const owners = readout('m02Unified'),
    shaft = readout('m02TideShaft'),
    forge = readout('m02RecoveredForge');
  assert.equal(owners.owners.length, 3);
  assert(shaft.noPublicRouting && forge.routable === false);
  assert(!rail.busy() && !rail.mounted());
  assert.equal(shaft.site, expected.shaft);
  const panel = elements.get('m02-unified-yard-controls');
  assert(panel);
  const status = () => readout('m02UnifiedYard');
  const button = (key) => panel.querySelector('[data-yard="' + key + '"]');
  const click = (key) => {
    const b = button(key);
    assert(!b.disabled && typeof b.onclick === 'function', 'disabled ' + key);
    b.click();
  };
  note('mounted', {
    owners: owners.owners.length,
    bones: rig.length,
    clips: hero.clips.size,
    colliders: phys.world.colliders.len(),
    closedShaft: shaft.noPublicRouting,
    closedForge: !forge.routable,
  });
  const start = world.restore(initial);
  assert(start && phys.canStand(start), 'world restore rejected synthetic platform');
  game.warp(start.x, start.y, start.z, -initial.yaw);
  copy.confirm(true, [], world.locate(game.p, initial.yaw));
  (await mod('cartography/m02-forge-cold-cohort.local')).armColdForge(phys, canvas);
  note('world-restored', { valid: true });
  const handle = phys.capsule.handle;
  const impact = game.impact.bind(game);
  game.impact = (...args) => {
    report.contacts.push(game.action);
    return impact(...args);
  };
  const tick = (n = 1, poseEvery = 1) => {
    for (let i = 0; i < n; i++) {
      io.simulate(step);
      world.tick(game.p);
      school.tick(step, game.p, 1);
      report.ticks++;
      assert.equal(phys.capsule.handle, handle);
      assert(game.p.toArray().every(Number.isFinite));
      if (report.ticks % poseEvery === 0) {
        rail.restoreHero();
        checkPose(game);
        rail.draw(1);
        hero.root.updateMatrixWorld(true);
        assert(rig.every((b) => b.matrixWorld.elements.every(Number.isFinite)));
      }
      const a = status();
      if (a) {
        assert(
          !a.routeGrant &&
            a.receiver.closed &&
            a.receiver.bufferEnabled &&
            a.receiver.bufferSolid &&
            !a.receiver.authority,
        );
        assert(!a.receiver.donorMounted);
      }
    }
  };
  const until = (name, pred, limit, frequency = 1) => {
    for (let i = 0; i < limit; i++) {
      tick(1, frequency);
      if (pred(status())) return i + 1;
    }
    throw Error('timeout ' + name);
  };
  tick(22);
  assert(status().grounded && phys.grounded && !game.air);
  if (field) {
    const { runField } = await import('./' + fieldFile);
    const { ground } = await mod('land');
    await runField({ io, tick, game, hero, phys, rail, report, note, V, T, step, ground,
      localStorage, old, copy, copyPrefix, origin, prepareV2Copy, world, initial, round, horizontal, status });
  } else {
  const fixedPassenger = status().passenger,
    cart = status().mine.id;
  assert(status().recovery.landing?.dry);
  const originS = status().s;
  click('call');
  until('summon', (a) => a.status === 'rider-confirmation' && !a.mine.moving && a.v === 0, 1900, 6);
  assert.equal(status().mine.id, cart);
  assert(Math.abs(status().s - originS) > 16);
  assert.deepEqual(status().passenger, fixedPassenger);
  note('arrived', { metres: round(Math.abs(status().s - originS)) });
  click('deploy');
  tick(3);
  const dock = status().dock;
  note('ramp-open', { bench: dock.bench?.benchSupported, physical: dock.physicalPlate });
  assert(
    dock.open && dock.bodyFixed && dock.physicalPlate && dock.bench.benchSupported && dock.bench.standingClear,
  );
  const edge = new V(...dock.edge),
    sill = new V(...dock.sill),
    inward = sill.clone().sub(edge);
  inward.y = 0;
  const length = inward.length();
  inward.normalize();
  const along = () => game.p.clone().sub(edge).dot(inward);
  const walk = (direction, amount) => io.stick(direction.x * amount, -direction.z * amount);
  const stop = () => io.stick(0, 0, 'pointerup');
  walk(inward, 0.41);
  until('inbound', (a) => a.dock.cabinFooting && along() > length + 0.22, 390);
  stop();
  tick(18);
  assert(status().dock.cabinFooting && phys.grounded);
  const target = new V(...status().dock.bench.stand),
    gap = () => horizontal(target, game.p);
  if (gap() > 0.22) {
    const motion = target.clone().sub(game.p);
    motion.y = 0;
    walk(motion.normalize(), 0.34);
    until('bench', () => gap() < 0.16, 120);
    stop();
    tick(16);
  }
  assert(gap() <= 0.37 && status().dock.cabinFooting && phys.grounded);
  note('walked-in', { rampM: round(length), standOffsetM: round(gap()) });
  const actor = game.p.clone();
  io.el('attack').dispatch('pointerdown', 11);
  tick(31);
  assert.equal(game.chargeStage, 1);
  click('sit');
  io.el('attack').dispatch('pointerup', 11);
  until('seat', (a) => a.dock.seat.phase === 'seated', 38);
  assert(rail.busy() && rail.mounted() && !phys.capsule.isEnabled());
  assert.equal(game.hold, -1);
  assert.equal(game.queue.length, 0);
  assert.equal(game.motion.draw, 0);
  const atSeat = rail.yardTransferSaveTarget();
  assert(atSeat && phys.canStand(atSeat));
  note('seated', { chargeCleared: true, capsuleDisabled: true, safeAnchor: true });
  for (const code of ['KeyE', 'KeyQ', 'KeyZ', 'KeyR', 'Space', 'KeyX']) {
    io.keyboard(code, true);
    io.keyboard(code, false);
  }
  io.tap('Q');
  io.tap('attack');
  io.stick(0, 1);
  tick(4);
  const blocked = game.queue.map((q) => q.code);
  click('stand');
  tick(10);
  io.keyboard('KeyW', true);
  io.keyboard('KeyQ', true);
  io.keyboard('KeyQ', false);
  until('stand', (a) => a.dock.seat.phase === 'walk' && !rail.busy(), 28);
  const p = game.p.clone();
  tick(40);
  io.keyboard('KeyW', false);
  const drift = horizontal(p, game.p);
  note('stood', {
    seatQueue: blocked,
    movedM: round(drift),
    contacts: [...report.contacts],
    grounded: phys.grounded,
    actorOffsetM: round(horizontal(actor, game.p)),
  });
  assert.deepEqual(blocked, [], 'passenger accepted foot commands');
  assert(
    drift < 0.005 && phys.grounded && phys.capsule.isEnabled() && status().dock.cabinFooting,
    'foot input escaped transfer',
  );
  assert.deepEqual(report.contacts, []);
  assert.equal(game.hold, -1);
  walk(inward.clone().negate(), 0.41);
  until('outbound', (a) => a.grounded && along() < -0.34, 320);
  stop();
  tick(21);
  assert(status().grounded && phys.grounded && !rail.busy());
  assert.deepEqual(status().passenger, fixedPassenger);
  click('retract');
  tick(3);
  assert(!status().dock.open);
  note('walked-out', { physicalPlateClosed: true });
  io.tap('attack');
  tick(64);
  assert.deepEqual(report.contacts, ['slash1']);
  assert.equal(game.anim, 'idle');
  for (const [k, val] of old) assert.equal(localStorage.getItem(k), val);
  assert(localStorage.writes.every((k) => k.startsWith(copyPrefix)));
  const reopened = prepareV2Copy(localStorage, origin);
  assert(reopened.book.data.position);
  const restored = world.restore(reopened.book.data.position);
  assert(restored && horizontal(restored, atSeat) < 0.01 && phys.canStand(restored));
  note('fresh-attack-and-copy', {
    saves,
    protectedKeys: old.length,
    unchanged: true,
    copyReopened: true,
    publicRoute: false,
  });
  report.state = 'PASS_NATIVE_YARD';
  }
} catch (e) {
  console.error(e.stack?.slice(0, 1200));
  report.error = String(e.message).replaceAll(root, '<source>').slice(0, 220);
  process.exitCode = 1;
} finally {
  phys?.world.free();
  await v.close();
  console.log('C03_REPORT ' + JSON.stringify(report));
}
