import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { Traversal, TraversalInput, RapierProbe, vec, defaultConfig as cfg } from '../src/index';

before(async () => { await RAPIER.init(); });

const HALF = 0.55, RADIUS = 0.3, FOOT = HALF + RADIUS;
const input = (o: Partial<TraversalInput>): TraversalInput => ({
  moveX: 0, moveY: 0, ascend: 0, pitch: 0, turn: 0, yaw: 0, boost: false,
  wantsGlide: false, wantsFly: false, ...o,
});

/** 仅测试用的最小宿主；游戏内请使用现有角色控制器 */
function rig(y: number) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.createCollider(RAPIER.ColliderDesc.cuboid(200, 0.5, 200).setTranslation(0, -0.5, 0));
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, y + FOOT, 0));
  const collider = world.createCollider(RAPIER.ColliderDesc.capsule(HALF, RADIUS), body);
  const kcc = world.createCharacterController(0.01);
  const probe = new RapierProbe(RAPIER, world, collider);
  const t = new Traversal();
  world.timestep = 1 / 60;
  world.step();
  let time = 0, grounded = false;
  const feet = () => { const p = body.translation(); return vec(p.x, p.y - FOOT, p.z); };
  const tick = (i: TraversalInput) => {
    time += 1 / 60;
    const cmd = t.step(1 / 60, i, probe.sample(feet(), time));
    let move = cmd.displacement;
    if (!cmd.takeover) {
      const v = t.getVelocity(), vy = grounded ? -0.5 : v.y - 9.81 / 60;
      move = vec(0, vy / 60, 0);
      t.observe(vec(0, vy, 0), grounded);
    }
    kcc.computeColliderMovement(collider, move);
    const m = kcc.computedMovement();
    grounded = kcc.computedGrounded();
    const p = body.translation();
    body.setNextKinematicTranslation({ x: p.x + m.x, y: p.y + m.y, z: p.z + m.z });
    world.step();
    return cmd.takeover ? t.commit(m, grounded) : undefined;
  };
  return { world, t, tick, feet, probe, grounded: () => grounded };
}

test('射线离地距离', () => {
  const r = rig(10);
  assert.ok(Math.abs(r.probe.sample(r.feet(), 0).groundDistance - 10) < 0.02);
  r.world.free();
});

test('飞行撞墙不穿透', () => {
  const r = rig(5);
  r.world.createCollider(RAPIER.ColliderDesc.cuboid(10, 10, 0.5).setTranslation(0, 5, -8));
  r.world.step();
  for (let n = 0; n < 240; n++) r.tick(input({ wantsFly: true, moveY: 1, boost: true }));
  assert.ok(r.feet().z > -7.5 + RADIUS - 0.02, `z=${r.feet().z}`);
  r.world.free();
});

test('滑翔着陆后交还控制器', () => {
  const r = rig(6);
  r.t.observe(vec(0, -1, -10), false);
  let used = false;
  for (let n = 0; n < 900; n++) if (r.tick(input({ wantsGlide: true }))?.mode === 'glide') used = true;
  assert.ok(used); assert.ok(r.grounded()); assert.equal(r.t.mode, 'ground');
  assert.ok(r.feet().y > -0.02);
  r.world.free();
});

test('深水中漂浮', () => {
  const r = rig(2);
  r.probe.water.push({ surfaceY: 4, floorY: 0, min: { x: -50, z: -50 }, max: { x: 50, z: 50 } });
  for (let n = 0; n < 900; n++) r.tick(input({}));
  assert.equal(r.t.mode, 'swim');
  assert.ok(Math.abs(r.feet().y - (4 - cfg.swim.floatSubmersion * cfg.characterHeight)) < 0.05);
  r.world.free();
});
