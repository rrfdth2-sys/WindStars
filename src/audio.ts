import { clamp, hypot, dist } from "./land";
let ctx: AudioContext,
  out: GainNode,
  streams: GainNode[] = [],
  next = 0,
  index = 0,
  bird = 0,
  step = 0;
export function start() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  ctx = new AudioContext();
  out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);
  let buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
    d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (let f of [310, 930, 3200, 460]) {
    let src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      g = ctx.createGain();
    g.gain.value = 0;
    filter.frequency.value = f;
    src.buffer = buf;
    src.loop = true;
    src.connect(filter).connect(g).connect(out);
    src.start();
    streams.push(g);
  }
}
function note(f: number, d: number, v: number, k = 1, delay = 0) {
  let osc = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + delay;
  osc.frequency.value = f;
  osc.frequency.exponentialRampToValueAtTime(f * k, t + d);
  g.gain.setValueAtTime(0.00001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.028);
  g.gain.exponentialRampToValueAtTime(0.00001, t + d);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + d);
}
export function chime() {
  if (ctx) {
    note(880, 1, 0.14);
    note(1320, 1.6, 0.09, 1, 0.13);
  }
}
export function sound(
  x: number,
  z: number,
  v: number,
  volume: number,
  rain: boolean,
) {
  if (!ctx) return;
  let t = ctx.currentTime,
    lake = clamp((89 - dist(x, z)) / 25),
    falls = clamp(1 - hypot(x - 28, z - 4) / 42),
    forest = clamp((-x - 75) / 34) * clamp((117 - z) / 38);
  out.gain.setTargetAtTime(volume, t, 0.1);
  [
    0.21 + 0.05 * Math.sin(t),
    lake * (0.093 + 0.042 * Math.sin(t * 2)),
    falls * 0.29 + (rain ? 0.09 : 0),
  ].forEach((a, i) => streams[i].gain.setTargetAtTime(a, t, 0.31));
  if (v > 1 && t > step) {
    step = t + 0.72 / Math.sqrt(v);
    streams[3].gain.cancelScheduledValues(t);
    streams[3].gain.setValueAtTime(0.35, t);
    streams[3].gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  }
  if (t > bird && forest > 0) {
    bird = t + 2 + Math.random() * 5;
    note(1560, 0.24, 0.052 * forest, 1.56);
    note(2370, 0.19, 0.035 * forest, 0.72, 0.22);
  }
  if (t > next) {
    next = t + 0.67;
    let n = [
      0, 7, 14, 16, 19, 14, 7, 12, -3, 4, 9, 16, 14, 9, 4, 7, -5, 2, 7, 14, 19,
      21, 14, 7, -7, 0, 5, 12, 14, 12, 5, 0,
    ][index++ % 32];
    let f = 196 * 2 ** (n / 12);
    note(f, 3.6, 0.098);
    note(f * 2, 1.7, 0.027);
    if (index % 8 === 1) note(f / 2, 6, 0.132);
  }
}
export function spell(n: number) {
  if (!ctx) return;
  const f = [370, 420, 535, 684, 164, 244, 592, 792, 124][n];
  note(f, 0.31, 0.134, n < 4 ? 0.29 : 2.13);
  note(f * 0.5, 0.52, 0.16, 0.27, 0.057);
  if (n >= 5)
    for (let j = 0; j < 4; j++)
      note(f * 2 ** (j / 4), 1.25, 0.054, 1.01, j * 0.092);
}
