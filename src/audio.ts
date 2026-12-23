import type { AudioFrame, Surface } from "./sound/types";
import { Footsteps } from "./sound/footsteps";
import { valleyMix } from "./sound/valley";
const cadence = new Footsteps();
const steps: Record<Surface, [number, number, number]> = {
  grass: [640, 0.36, 0.14],
  wood: [345, 0.48, 0.17],
  stone: [1150, 0.25, 0.105],
  "shallow-water": [2100, 0.18, 0.23],
};
let footFilter: BiquadFilterNode, sprayFilter: BiquadFilterNode;

let lastDrip = -1;
let ctx: AudioContext,
  out: GainNode,
  streams: GainNode[] = [],
  next = 0,
  index = 0,
  bird = 0,
  bell = 0;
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
  for (let f of [310, 930, 3200, 460, 4950]) {
    let src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      g = ctx.createGain();
    g.gain.value = 0;
    filter.frequency.value = f;
    if (f === 3200) sprayFilter=filter;
    if (f === 460) footFilter = filter;
    if (f === 4950) filter.type = "bandpass";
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
// Reuse the filtered noise voice; no external samples or extra audio clock.
export function splash(strength:number){
  if(!ctx)return;
  const t=ctx.currentTime;
  const gain=streams[3].gain;
  footFilter.frequency.setTargetAtTime(1050+strength*870,t,.012);
  gain.cancelScheduledValues(t);
  gain.setValueAtTime(.0001,t);
  gain.exponentialRampToValueAtTime(.046+.16*strength,t+.034);
  gain.exponentialRampToValueAtTime(.0001,t+.21+.22*strength);
}
function contact(frequency: number, gain: number, duration: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  footFilter.frequency.setTargetAtTime(frequency, t, 0.008);
  const envelope = streams[3].gain;
  envelope.cancelScheduledValues(t);
  envelope.setValueAtTime(0.0001, t);
  envelope.exponentialRampToValueAtTime(gain, t + 0.009);
  envelope.exponentialRampToValueAtTime(0.0001, t + duration);
}
// A short scuff and a lower boot plant use the existing footstep voice.
export function wallContact(kind: "grip" | "boot") {
  if (kind === "boot") contact(720, 0.21, 0.13);
  else contact(1630, 0.095, 0.085);
}
export function sound(frame: AudioFrame, volume: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const { wind, water, forest, rain, lake, village } = valleyMix(frame);
  out.gain.setTargetAtTime(volume, t, 0.1);
  sprayFilter.frequency.setTargetAtTime(frame.waterfall?.cutoff??3200,t,.12);
  const targets = [
    wind * (0.86 + 0.14 * Math.sin(t)),
    lake * (0.093 + 0.042 * Math.sin(t * 2)),
    water * 0.54 * (frame.waterfall?.gain??1),
    0,
    rain * 0.22,
  ];
  targets.forEach((gain, i) => {
    if (i !== 3) streams[i].gain.setTargetAtTime(gain, t, 0.31);
  });
  // Two short filtered-sounding pitches from the existing audio graph.
  // Impact is host-driven; the cooldown prevents coincident drips stacking.
  if (volume>0 && frame.drip && frame.drip>.04 && t-lastDrip>.46){
    lastDrip=t;
    const k=Math.min(1,frame.drip);
    note(690+80*k,.105,.041*k,1.56);
    note(1140,.24,.016*k,.89,.079);
  }
  const step = cadence.update(frame);
  if (step) contact(...steps[step]);
  if (t > bell && village > 0.02) {
    bell = t + 6 + Math.random() * 4;
    note(784, 1.6, 0.13 * village);
    note(1176, 1.25, 0.11 * village, 1, 0.19);
  }
  if (t > bird && forest > 0) {
    bird = t + 2 + Math.random() * 5;
    note(1560, 0.24, 0.19 * forest, 1.56);
    note(2370, 0.19, 0.13 * forest, 0.72, 0.22);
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
