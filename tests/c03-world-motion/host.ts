import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Adventure } from './src/game';
import { Character } from './src/character';
import { Physics, initPhysics, step } from './src/physics';
import { Resources } from './src/assets';
import { gain, followHeading, StandardPad } from './src/controls';
import { ground, cos, sin, clamp, hypot, height } from './src/land';
import { V } from './src/art';
import { depthRegion } from './src/world/strata';
import { exteriors } from './src/cartography/active';
import { allowedStep, LEGACY_EDGE } from './src/cartography/exterior';
import { androidPreviewScope } from './src/cartography/m02-android-preview-scope';
import { dockedPassenger } from './src/cartography/m02-docked-passenger.local';
import { beats, charges } from './src/animation/beats';

import { prepareV2Copy, copyPrefix } from './src/core/u01-v2-copy';
import { OLD, ORIGINAL, RESTORE, SLOT, migrate } from './src/core/save';
const report = { ...JSON.parse(process.argv[3]), cases: [], state: 'HOLD' };
const noop = () => {};
const pack = (n) => +n.toFixed(6);
const sequence = (a, value) => {
  if (a.at(-1) !== value) a.push(value);
};
await initPhysics();
assert.equal(step, 1 / 60);
const buf = readFileSync(process.argv[2]);
const loader = new Resources().gltf;
// Load the original mesh, skin and clips. Do not decode or render the atlas in Node.
loader.register(() => ({ name: 'TEST_HEADLESS_TEXTURE', loadTexture: async () => new T.Texture() }));
const file = await loader.parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
const scene = new T.Scene(),
  hero = new Character(scene, file, new T.DirectionalLight());
const rig = hero.actor.getObjectByName('Liora').skeleton.bones;
report.rig = { bones: rig.length, clips: hero.clips.size, atlasRendered: false };
assert.equal(rig.length, 65);
assert.equal(hero.clips.size, 28);
const checkPose = (g) => {
  const p = g.p.clone();
  hero.root.position.copy(p);
  hero.root.rotation.y = g.yaw;
  hero.update(step, g.time, g.anim, Math.hypot(g.v.x, g.v.z), g.phys, !g.air, g.traversalAnim, g.motion, 1);
  assert(p.equals(g.p), 'pose changed game position');
  hero.root.updateMatrixWorld(true);
  for (const b of rig) {
    assert(b.matrixWorld.elements.every(Number.isFinite), 'nonfinite transform ' + b.name);
    assert(Math.abs(b.quaternion.length() - 1) < 1e-4, 'invalid orientation ' + b.name);
  }
  if (g.motion.draw === 1) {
    const edge = hero.bone('blade').getWorldPosition(new V());
    const palm = hero.bone('hand1').localToWorld(new V(0.002, -0.046, -0.017));
    assert(edge.distanceTo(palm) < 1e-5, 'palm attachment');
  }
};
class Control {
  captures = new Set();
  firstElementChild = {
    style: {},
    removeAttribute: () => {
      this.firstElementChild.style = {};
    },
  };
  firstChild = this.firstElementChild;
  dataset = {};
  setAttribute(k, v) {
    this[k] = v;
  }
  setPointerCapture(id) {
    this.captures.add(id);
  }
  hasPointerCapture(id) {
    return this.captures.has(id);
  }
  getBoundingClientRect() {
    return { left: 10, top: 30, width: 120, height: 120 };
  }
  dispatch(type, pointerId = 1, x = 70, y = 90, pointerType = 'touch') {
    const f = this['on' + type];
    f?.({ type, pointerId, clientX: x, clientY: y, pointerType, button: 0, preventDefault: noop });
    if ((type === 'pointerup' || type === 'pointercancel') && this.captures.has(pointerId))
      this.dispatch('lostpointercapture', pointerId, x, y, pointerType);
    if (type === 'lostpointercapture') this.captures.delete(pointerId);
  }
}
function trainKeys(rail) {
  const busy = rail.busy,
    mounted = rail.mounted,
    o = { uiAvailable: () => true };
  const cancelAutomatic = noop,
    halt = noop,
    stopControl = { hand: noop },
    intent = rail.intent;
  let chooseOpen = false,
    note = '';
  const key = () => ({ click: rail.exit });
  /* TRAIN_KEYS */
  return keyEvent;
}
function combine(services, dispatch) {
  /* OCCUPIED */
  const state = {
    busy: () => !!occupied(),
    mounted: () => !!occupied()?.mounted(),
    tick: (dt) => occupied()?.tick(dt) ?? false,
    /* KEYS */
    draw: noop,
    restoreHero: noop,
  };
  /* MERGE */
}
function controls(game, rail) {
  const phys = game.phys,
    p = game.p;
  const nodes = new Map(),
    el = (id) => {
      if (!nodes.has(id)) nodes.set(id, new Control());
      return nodes.get(id);
    };
  const dialog = { open: false },
    canvas = el('world'),
    camera = new T.PerspectiveCamera(53, 16 / 9, 0.1, 500);
  const window = { addEventListener: noop },
    document = { body: { classList: { contains: () => false, toggle: noop } } };
  const world = { inside: () => false },
    lod = { clearance: (_from, _dir, room) => room },
    input = () => ({ checked: false });
  const start = noop,
    hide = noop,
    showMap = noop,
    settings = noop;
  const KeyboardEvent = class {
    constructor(type, e) {
      Object.assign(this, { type, ...e });
    }
  };
  let onkeydown,
    onkeyup,
    onblur,
    stickX = 0,
    stickY = 0,
    yaw = 0,
    pitch = 0.115,
    up = false,
    down = false,
    distance = 6.25,
    lens = false,
    t = 0;
  const free = new V(),
    keys = new Set();
  const previewDenied = noop;
  /* PHOTO */
  /* INPUT */
  /* CAMERA */
  return {
    el,
    canvas,
    camera,
    simulate,
    follow,
    releaseControls,
    dialog,
    pad,
    /* CLEAR */
    keyboard: (code, pressed, repeat = false) =>
      (pressed ? onkeydown : onkeyup)({ code, repeat, preventDefault: noop }),
    blur: () => onblur(),
    read: () => ({ stickX, stickY, up, down, yaw, pitch, heading, keys: [...keys], lens, attackOwner }),
    tap: (id, pointer = 2) => {
      el(id).dispatch('pointerdown', pointer);
      el(id).dispatch('pointerup', pointer);
    },
    stick: (x, y = 0, type = 'pointerdown', id = 1) =>
      el('stick').dispatch(type, id, 70 + 120 * 0.355 * x, 90 - 120 * 0.355 * y),
  };
}
function fixture({ floor = true, worldStart = false } = {}) {
  const phys = new Physics(),
    cues = [],
    impacts = [],
    poses = [],
    anims = [];
  const game = new Adventure(
    new T.Scene(),
    phys,
    { gate: { position: new V(0, -300, 0) }, unlock: noop },
    noop,
    (cue) => cues.push(cue),
  );
  game.courtSkills = true;
  if (floor && !worldStart) phys.box(0, 99.5, 0, 72, 1, 90);
  if (!worldStart) game.warp(0, 100, 12, 0);
  const service = {
    active: false,
    busy: () => service.active,
    mounted: () => service.active,
    exit: noop,
    intent: { press: noop, release: noop },
    tick: () => service.active,
  };
  service.keyEvent = trainKeys(service);
  const stand = new V(0, 100.012, 12),
    bench = {
      benchSupported: true,
      standSupported: true,
      standingClear: true,
      torsoClear: true,
      stand: stand.toArray(),
      surface: [0, 100.512, 11.57],
    };
  const seat = dockedPassenger(
    {
      game,
      phys,
      hero,
      save: noop,
      toast: noop,
      clearFootInput: () => io.clearFootInput(),
      seatedPhysics: (p, t) => phys.tickSeatedRail(p, t),
      releasePhysics: (p) => phys.finishSeatedRail(p),
    },
    () => bench,
    () => 0,
    () => true,
  );
  const rail = combine([service], seat),
    io = controls(game, rail);
  const impact = game.impact.bind(game);
  game.impact = (...args) => {
    impacts.push({ anim: game.action, at: pack(game.time), power: game.motion.power, grounded: phys.grounded });
    return impact(...args);
  };
  const tick = (n = 1, { pose = true, observe = noop } = {}) => {
    for (let j = 0; j < n; j++) {
      io.simulate(step);
      if (pose) {
        rail.restoreHero();
        checkPose(game);
        rail.draw(1);
        sequence(poses, hero.poseState);
      }
      sequence(anims, game.anim);
      observe(j);
    }
  };
  tick(32, { pose: false });
  tick();
  anims.length = poses.length = 0;
  assert(phys.grounded && !game.air, 'unsupported start');
  return { g: game, phys, io, service, seat, rail, bench, tick, cues, impacts, anims, poses };
}
async function run(name, fn, opts) {
  let f;
  const record = { name, ok: false };
  try {
    f = fixture(opts);
    const result = await fn(f, record);
    if (result) record.result = result;
    record.ok = true;
  } catch (e) {
    record.failure = String(e.message).slice(0, 240);
    console.error('FAIL', name, record.failure, e.stack?.split('\n').find((s) => s.includes('eval')) ?? '');
  } finally {
    f?.rail.restoreHero();
    f?.phys.world.free();
    report.cases.push(record);
  }
}
function finish() {
  report.pass = report.cases.filter((x) => x.ok).length;
  report.total = report.cases.length;
  if (report.pass === report.total && report.total) report.state = 'PASS_NATIVE';
  else process.exitCode = 1;
  console.log(JSON.stringify(report, null, 2));
}
