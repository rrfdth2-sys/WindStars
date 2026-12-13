import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Traversal, TraversalInput, Environment, WindField, defaultConfig as cfg, vec, add } from '../src/traversal/index';

const input = (o: Partial<TraversalInput> = {}): TraversalInput => ({
  moveX: 0, moveY: 0, ascend: 0, pitch: 0, turn: 0, yaw: 0, boost: false,
  wantsGlide: false, wantsFly: false, ...o,
});

/** 无碰撞的积分循环（仅验证数学模型，不是 Rapier 测试） */
function run(t: Traversal, sec: number, i: TraversalInput, start = vec(0, 500, 0), opts: Partial<Environment> = {}, dt = 1 / 60) {
  let p = start, a;
  for (let n = 0; n < Math.round(sec / dt); n++) {
    const c = t.step(dt, i, { position: p, wind: vec(), water: null, groundDistance: Infinity, ...opts });
    p = add(p, c.displacement);
    a = t.commit(c.displacement, false);
  }
  return { p, a: a! };
}
const gliding = (speed = 14) => { const t = new Traversal(); t.observe(vec(0, 0, -speed), false); return t; };
const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b} ±${tol}`);

test('滑翔稳态：空速和滑翔比接近配置', () => {
  const t = gliding(), i = input({ wantsGlide: true });
  const s = run(t, 30, i), e = run(t, 10, i, s.p);
  near(e.a.airspeed, cfg.glide.bestSpeed, 0.5);
  near((s.p.z - e.p.z) / (s.p.y - e.p.y), cfg.glide.glideRatio, 0.7);
});

test('俯冲加速，拉起不会凭空增加能量', () => {
  const t = gliding();
  const dive = run(t, 3, input({ wantsGlide: true, pitch: -1 }));
  assert.ok(dive.a.airspeed > 20);
  let p = dive.p, v = t.getVelocity();
  const energy = () => cfg.gravity * p.y + (v.x ** 2 + v.y ** 2 + v.z ** 2) / 2;
  const before = energy();
  for (let n = 0; n < 120; n++) {
    p = run(t, 1 / 60, input({ wantsGlide: true, pitch: 1 }), p).p; v = t.getVelocity();
    assert.ok(energy() <= before * 1.002);
  }
  assert.ok(p.y > dive.p.y, '应能用速度换高度');
});

test('持续抬头会失速下沉，且数值稳定', () => {
  const t = gliding(); let p = vec(0, 500, 0), maxStall = 0;
  for (let n = 0; n < 1200; n++) {
    const r = run(t, 1 / 60, input({ wantsGlide: true, pitch: 1 }), p);
    p = r.p; maxStall = Math.max(maxStall, r.a.stall);
    assert.ok(Number.isFinite(p.y));
  }
  assert.ok(maxStall > 0.5); assert.ok(p.y < 500);
});

test('右转向 +X，坡度受限', () => {
  const r = run(gliding(), 1.5, input({ wantsGlide: true, turn: 1 }));
  assert.ok(r.p.x > 1); assert.ok(r.a.bank <= cfg.glide.maxBank + 1e-6);
});

test('上升气流使滑翔爬升', () => {
  const r = run(gliding(), 8, input({ wantsGlide: true }), vec(0, 100, 0), { wind: vec(0, 4, 0) });
  assert.ok(r.p.y > 110);
});

test('飞行：达到巡航速度，松手后平滑减速', () => {
  const t = new Traversal(); t.observe(vec(),false);
  const a = run(t, 3, input({ wantsFly: true, moveY: 1 }));
  near(a.a.horizontalSpeed, cfg.flight.speed, 0.2);
  const b = run(t, 0.2, input({ wantsFly: true }), a.p);
  assert.ok(b.a.horizontalSpeed > 5 && b.a.horizontalSpeed < 11);
  near(run(t, 5, input({ wantsFly: true }), b.p).a.horizontalSpeed, 0, 0.05);
});

test('帧率无关：30Hz 与 120Hz 结果接近', () => {
  const go = (dt: number) => run(gliding(), 5, input({ wantsGlide: true, turn: 0.5, pitch: -0.3 }), vec(0, 500, 0), {}, dt).p;
  const a = go(1 / 30), b = go(1 / 120);
  near(a.x, b.x, 0.2); near(a.y, b.y, 0.2); near(a.z, b.z, 0.2);
});

const pool = { surfaceY: 0 };
const float = -cfg.swim.floatSubmersion * cfg.characterHeight;

test('浮力：高处入水后稳定漂浮在设定浸没深度', () => {
  const t = new Traversal(); t.observe(vec(0, -8, 0), false);
  const r = run(t, 12, input(), vec(0, -1.3, 0), { water: pool });
  assert.equal(r.a.mode, 'swim');
  near(r.p.y, float, 0.03); near(r.a.verticalSpeed, 0, 0.03);
});

test('游泳：稳态速度、下潜、上浮不飞出水面', () => {
  const t = new Traversal();
  const a = run(t, 6, input({ moveY: 1 }), vec(0, float, 0), { water: pool });
  near(a.a.horizontalSpeed, cfg.swim.speed, 0.15);
  const d = run(t, 3, input({ ascend: -1 }), a.p, { water: pool });
  assert.ok(d.p.y < float - 2);
  const u = run(t, 10, input({ ascend: 1 }), d.p, { water: pool });
  assert.equal(u.a.mode, 'swim'); assert.ok(u.p.y < float + 0.3);
});

test('水流带动角色', () => {
  const r = run(new Traversal(), 8, input(), vec(0, float, 0), { water: { surfaceY: 0, current: vec(1.5, 0, 0) } });
  near(r.a.horizontalSpeed, 1.5, 0.1);
});

test('碰撞反馈清除撞墙速度；触地退出滑翔', () => {
  const t = gliding();
  const env = { position: vec(0, 50, 0), wind: vec(), water: null, groundDistance: 50 };
  t.step(1 / 60, input({ wantsGlide: true }), env);
  const hit = t.commit(vec(), false);
  assert.ok(hit.horizontalSpeed < 0.1);
  const c = t.step(1 / 60, input({ wantsGlide: true }), env);
  const landed = t.commit(c.displacement, true);
  assert.equal(landed.mode, 'ground');
});

test('离地过近或在地面时不接管', () => {
  const t = new Traversal(); t.observe(vec(0, -1, 0), false);
  const c = t.step(1 / 60, input({ wantsGlide: true }), { position: vec(), wind: vec(), water: null, groundDistance: 0.5 });
  assert.equal(c.takeover, false);
});

test('异常输入不产生 NaN', () => {
  const r = run(gliding(), 2, input({ wantsGlide: true, pitch: NaN, turn: Infinity, yaw: NaN }));
  assert.ok(Number.isFinite(r.p.x + r.p.y + r.p.z));
});

test('风场：区域外无影响，边缘平滑', () => {
  const w = new WindField(vec(), [{ center: vec(), halfExtents: vec(10, 10, 10), velocity: vec(0, 6, 0), falloff: 4 }]);
  assert.equal(w.sample(vec(11, 0, 0), 0).y, 0);
  near(w.sample(vec(8, 0, 0), 0).y, 3, 1e-9);
  assert.equal(w.sample(vec(), 0).y, 6);
});

test('ground cannot fly without an explicit launch',()=>{const t=new Traversal(); const e={position:vec(),wind:vec(),water:null,groundDistance:0};assert.equal(t.step(1/60,input({wantsFly:true}),e).takeover,false);assert.equal(t.step(1/60,input({wantsFly:true,launch:true}),e).mode,'fly');});
test('nonfinite wind/current and invalid config',()=>{const t=new Traversal();t.observe(vec(NaN,Infinity,0),false);const e={position:vec(0,20,0),wind:vec(NaN,Infinity,0),water:null,groundDistance:20};let c=t.step(1/60,input({wantsFly:true}),e);assert.ok(Number.isFinite(c.displacement.x+c.displacement.y+c.displacement.z));assert.throws(()=>new Traversal({...cfg,maxSubstep:0}));assert.throws(()=>new Traversal({...cfg,glide:{...cfg.glide,glideRatio:0}}));});
test('reset clears motion and animation; no commit crash',()=>{const t=gliding();run(t,1,input({wantsGlide:true}));t.reset();assert.deepEqual(t.getVelocity(),vec());assert.equal(t.commit(vec(),true).mode,'ground');assert.equal(t.commit(vec(),true).strokePhase,0);});
test('invalid water current stays finite',()=>{const t=new Traversal();const r=run(t,1,input(),vec(0,-1.3,0),{water:{surfaceY:0,current:vec(NaN,Infinity,0)}});assert.ok(Number.isFinite(r.p.x+r.p.y+r.p.z));});
test('host explicit mode does not replace energy and ability authority',()=>{const t=new Traversal();const e={position:vec(0,10,0),wind:vec(),water:null,groundDistance:10};assert.equal(t.step(1/60,input(),e,'fly').mode,'fly');assert.equal(t.step(1/60,input(),e,'ground').takeover,false);});
