// Native substitutes for the boot, page, canvas and pointer transport only.
// Application code, R20 clips, obstacle lanes, carrier interactions and assertion bodies are live.
import { connections } from './src/cartography/traffic';
import { WorldCore } from './src/world/world';
import { waters as field } from './src/cartography/water/map';
const newFile = () => loader.parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
await run('c03.mjs', (f) => {
  const game = f.g, phys = f.phys, rail = undefined, previewDenied = noop;
  connections(scene, phys);
  const world = Object.assign(Object.create(WorldCore.prototype), { phys, structures: [] });
  /* USE */
  const debug = { hero, game, phys, p: game.p };
  const lines = (() => {
    /* MOTION */
  })();
  return { checks: lines.length, lines };
}, { worldStart: true });
await run('c03-obstacles.mjs', async () => {
  const file = await newFile();
  const result = (() => {
    const phys = new Physics();
    /* OBSTACLES */
  })();
  /* CHECKS */
  return { checks: 2, lanes: result };
});
await run('c06.mjs', async (_, record) => {
  const phys = new Physics(), file = await newFile(), lines = [];
  const impact = Adventure.prototype.impact;
  record.contacts = [];
  record.accepted = lines;
  Adventure.prototype.impact = function (...args) {
    record.contacts.push({ action: this.action, planted: this.motion.spiral.planted,
      ground: this.phys.grounded, power: args[1] });
    return impact.apply(this, args);
  };
  const pass = (key, details) => lines.push([key, JSON.parse(details)]);
  try {
    /* COMBAT */
    return { checks: lines.length };
  } finally {
    Adventure.prototype.impact = impact;
    phys.world.free();
  }
});
// The legacy C06 airborne counter can stop the script early. Also run its
// remaining guards in a fresh lane with the same setup and no changed verdicts.
await run('c06.mjs / independent post-flight guards', async () => {
  const phys = new Physics(), file = await newFile(), lines = [];
  const pass = (key, details) => lines.push([key, JSON.parse(details)]);
  try {
    /* SETUP */
    /* GATES */
    return { checks: lines.length, lines };
  } finally {
    phys.world.free();
  }
});
await run('c03-neutral-dive.mjs', async ({ g, io }, record) => {
  record.afterFrame = [];
  const debug = { game: g, p: g.p, waters: field };
  const tick = (n) => {
    for (let i = 0; i < n; i++) io.simulate(step);
    // The browser test invokes window.tick() once after its explicit physics steps.
    // Use one deterministic 60 Hz frame here. Zero-time pointer-up has no holdY yet.
    io.simulate(step);
    checkPose(g);
    record.afterFrame.push({ n, swim: g.swim, y: g.p.y, holdY: g.traversal.holdY });
    /* DEPTH */
  };
  const down = [io.el('run'), 1], up = [io.el('jump'), 2];
  const touch = (type, points) => {
    if (type === 'touchStart') {
      for (const [el, id] of points) el.dispatch('pointerdown', id);
    } else {
      assert.equal(type, 'touchEnd');
      assert.equal(points.length, 0);
      for (const [el, id] of [down, up]) if (el.hasPointerCapture(id)) el.dispatch('pointerup', id);
    }
  };
  g.warp(-84, -27.69, -176, 0);
  /* WATER */
  return { checks: 7, drift, downError: Math.abs(hold.y - released.holdY),
    bothError: Math.abs(both.y - hold.y), upError: Math.abs(holdUp.y - relUp.holdY) };
}, { worldStart: true });
finish();
