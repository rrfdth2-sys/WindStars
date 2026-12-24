// node checks/c03-liyue-r23/plot.mjs <tour.csv> <tour.svg> [revision]
// All plotted values come from the actual world test. No invented terrain.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const [input, output, revision = "R23.3"] = process.argv.slice(2);
assert(/^R[0-9]+(?:\.[0-9]+)?$/.test(revision));
const [header, ...lines] = readFileSync(input, "utf8").trim().split(/\r?\n/);
assert.equal(header, "tick,x,y,z,wing,stamina,mode");
const samples = lines.map((line) => {
  const [tick, x, y, z, w, stamina, mode] = line.split(",");
  assert(["ground", "powered", "glide", "fold"].includes(mode));
  return {
    t: +tick / 60,
    x: +x,
    y: +y,
    z: +z,
    w: 100 * w,
    stamina: 100 * stamina,
    mode,
  };
});
assert(samples.length > 100 && samples[0].t === 0);
const ink = "#113247",
  sub = "#436375",
  rule = "#D7E4EA";
const colors = {
  powered: "#007F98",
  glide: "#B76317",
  fold: "#7953AB",
  ground: sub,
};
const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="1260" height="736" viewBox="0 0 1260 736">',
  "<title>璃月在五层世界上空的连续飞行记录</title>",
  "<desc>左为触屏试飞记录的东西和南北坐标，右为随时间变化的高度和翼力。数字标注每次恢复动力的时刻。</desc>",
  '<rect width="1260" height="736" fill="#FAFCFD"/>',
  '<g font-family="Noto Sans CJK SC, PingFang SC, Microsoft YaHei, sans-serif" fill="' +
    ink +
    '">',
];
function text(
  x,
  y,
  content,
  font = 17,
  fill = ink,
  anchor = "start",
  weight = 400,
) {
  svg.push(
    '<text x="' +
      x +
      '" y="' +
      y +
      '" text-anchor="' +
      anchor +
      '" fill="' +
      fill +
      '" font-size="' +
      font +
      '" font-weight="' +
      weight +
      '">' +
      content +
      "</text>",
  );
}
function line(x, y, a, b, c = rule, width = 1) {
  svg.push(
    '<path d="M' +
      x +
      " " +
      y +
      "L" +
      a +
      " " +
      b +
      '" fill="none" stroke="' +
      c +
      '" stroke-width="' +
      width +
      '" stroke-linecap="round"/>',
  );
}
function dot(x, y, r, c, outline = "white") {
  svg.push(
    '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      r +
      '" fill="' +
      c +
      '" stroke="' +
      outline +
      '" stroke-width="2"/>',
  );
}
const end = samples.at(-1),
  xmax = Math.ceil(end.t / 10) * 10;
const mapX = (p) => 322 + p.x,
  mapZ = (p) => 399 + p.z;
const time = (p) => 715 + (496 * p.t) / xmax,
  alt = (p) => 348 - p.y * 1.25,
  wing = (p) => 615 - p.w * 1.67;
const marks = samples.filter(
  (p, i) => p.mode === "powered" && samples[i - 1]?.mode === "glide",
);
assert(
  samples.every(
    (v, i) =>
      [v.t, v.x, v.y, v.z, v.w, v.stamina].every(Number.isFinite) &&
      v.w >= 0 &&
      v.w <= 100 &&
      (i === 0 || v.t > samples[i - 1].t),
  ),
);
assert(end.mode === "ground" && marks.length >= 4);
text(53, 61, "WindStars", 27, colors.powered, "start", 700);
text(220, 63, "全图连续绕飞", 34, ink, "start", 700);
text(53, 98, "风语草原起降   ·   正常翼力   ·   途中未换点", 19, sub);
let lx = 782;
for (const [id, name] of [
  ["powered", "振翼飞行"],
  ["glide", "滑翔"],
  ["fold", "收翼"],
]) {
  line(lx, 73, lx + 33, 73, colors[id], 6);
  text(lx + 45, 80, name, 19);
  lx += 154;
}
line(52, 122, 1208, 122);
text(74, 166, "水平位置", 21, ink, "start", 700);
text(567, 166, "北 ↑    单位  m", 16, sub, "end");
text(655, 166, "高度  m", 21, ink, "start", 700);
text(655, 417, "翼力  %", 21, ink, "start", 700);
text(1212, 166, "按 60 Hz 物理步记时", 16, sub, "end");
for (let i = -200; i <= 200; i += 100) {
  const tone = i === 0 ? "#ADCAD4" : rule;
  line(322 + i, 199, 322 + i, 599, tone);
  line(122, 399 + i, 522, 399 + i, tone);
  text(322 + i, 625, i, 15, sub, "middle");
  text(106, 405 + i, i, 15, sub, "end");
}
text(322, 654, "东西坐标  X", 16, sub, "middle");
svg.push('<g transform="translate(54 399) rotate(-90)">');
text(0, 0, "南北坐标  Z", 16, sub, "middle");
svg.push("</g>");
for (let y = 0; y <= 120; y += 40) {
  const v = alt({ y });
  line(715, v, 1211, v);
  text(701, v + 6, y, 16, sub, "end");
}
for (let w = 0; w <= 100; w += 25) {
  const v = wing({ w });
  line(715, v, 1211, v);
  text(701, v + 6, w, 16, sub, "end");
}
for (let t = 0; t <= xmax; t += 20) {
  const u = time({ t });
  line(u, 192, u, 348);
  line(u, 448, u, 615);
  text(u, 371, t, 16, sub, "middle");
  text(u, 639, t, 16, sub, "middle");
}
text(1211, 668, "模拟时间  s", 16, sub, "end");
for (const m of marks) {
  const u = time(m);
  svg.push(
    '<path stroke="#749AAA" fill="none" stroke-dasharray="4 5" d="M' +
      u +
      " 194V350 M" +
      u +
      ' 448V615"/>',
  );
}
function trace(x, y, width) {
  let mode,
    points = [];
  function draw() {
    if (points.length < 2) return;
    svg.push(
      '<polyline fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="' +
        width +
        '" stroke="' +
        colors[mode] +
        '" points="' +
        points.join(" ") +
        '"/>',
    );
  }
  for (const p of samples) {
    const q = x(p).toFixed(2) + "," + y(p).toFixed(2);
    points.push(q);
    if (mode !== p.mode) {
      draw();
      mode = p.mode;
      points = [q];
    }
  }
  draw();
}
trace(mapX, mapZ, 5);
trace(time, alt, 3.7);
trace(time, wing, 3.7);
marks.forEach((m, i) => {
  for (const [x, y] of [
    [mapX(m), mapZ(m)],
    [time(m), wing(m)],
  ]) {
    dot(x, y, 13, ink);
    text(x, y + 5.5, i + 1, 15, "white", "middle", 700);
  }
});
// Arrow starts on the westbound departure leg. Derive its direction
// from consecutive recorded points, including any wind drift.
const k = samples.findIndex((p) => p.x <= -88);
assert(k > 0);
const here = samples[k],
  prev = samples[k - 1];
const a = (Math.atan2(here.z - prev.z, here.x - prev.x) * 180) / Math.PI;
svg.push(
  '<path transform="translate(' +
    mapX(here) +
    " " +
    mapZ(here) +
    ") rotate(" +
    a +
    ')" d="M-9 -9L11 0L-9 9Z" stroke="white" stroke-width="1.5" fill="' +
    colors[here.mode] +
    '"/>',
);
dot(mapX(samples[0]), mapZ(samples[0]), 8, ink);
text(336, 524, "草原起降", 16, ink, "start", 600);
line(52, 682, 1208, 682);
text(
  53,
  715,
  "编号为翼力恢复后重新振翼的位置。坐标与曲线每 0.25 秒采样一次，切换状态时加采。",
  17,
  sub,
);
text(1209, 715, revision + "   /   Web 触屏模拟", 17, colors.powered, "end", 600);
svg.push("</g></svg>");
writeFileSync(output, svg.join("\n") + "\n");
console.log(
  "PASS",
  samples.length,
  "samples",
  marks.length,
  "repowers",
  output,
);
