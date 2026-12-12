import type { Pilgrimage } from "./exploration/pilgrimage";
import { courtIsles } from "./world/starCourt";
import { height, path, sites, PI, islands } from "./land";
export const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const map = document.createElement("canvas");
map.width = map.height = 510;
const g = map.getContext("2d")!;
for (let i = 0; i < 510; i++)
  for (let j = 0; j < 510; j++) {
    let x = i - 255,
      z = j - 255,
      h = height(x, z);
    g.fillStyle =
      h < 0
        ? h < -5
          ? "#45a3c7"
          : "#81d6dd"
        : path(x, z) < 1.9
          ? "#fff0b7"
          : h < 2
            ? "#ebdca5"
            : h > 51
              ? "#e0d6c1"
              : h > 27
                ? "#9da37a"
                : x < -87 && z < 87
                  ? "#39826a"
                  : h > 11
                    ? "#85b665"
                    : "#add27b";
    g.fillRect(i, j, 1, 1);
  }
for (const [x, z, , r] of [...islands, ...courtIsles]) {
  g.beginPath();
  g.arc(255 + x, 255 + z, r, 0, 2 * PI);
  g.fillStyle = "#91b471";
  g.fill();
  g.strokeStyle = "#f1ebc2";
  g.stroke();
}
g.fillStyle = "#c59561";
g.fillRect(360, 255, 5, 32);
for (let [x, z] of [
  [30, 71],
  [43, 68],
  [49, 79],
  [29, 84],
])
  g.fillRect(x + 251, z + 251, 8, 8);
const r = el<HTMLCanvasElement>("radar").getContext("2d")!;
export function radar(
  x: number,
  z: number,
  yaw: number,
  stars: (number[] | null)[],
  open: number[],
  route: Pilgrimage,
) {
  r.fillStyle = "#a7c9b9";
  r.fillRect(0, 0, 280, 280);
  r.drawImage(map, x + 175, z + 175, 160, 160, 0, 0, 280, 280);
  r.save();
  r.translate(140, 140);
  function icon(a: number, b: number, c: string, s: number) {
    let u = (a - x) * 1.75,
      v = (b - z) * 1.75;
    let f = Math.max(1, Math.hypot(u, v) / 124);
    if (f > 1 && s < 10) return;
    r.save();
    r.translate(u / f, v / f);
    r.rotate(PI / 4);
    r.fillStyle = c;
    r.strokeStyle = "#314965";
    r.lineWidth = 2;
    r.fillRect(-s / 2, -s / 2, s, s);
    r.strokeRect(-s / 2, -s / 2, s, s);
    r.restore();
  }
  stars.forEach((p) => p && icon(p[0], p[1], "#ffe380", 7));
  sites.forEach(([, a, b], i) =>
    icon(i ? a + 3 : 6.3, b, open.includes(i) ? "#87ffff" : "white", 14),
  );
  const target = route.next;
  if (target) icon(target.x, target.z, "#ff9870", 19);
  r.rotate(yaw);
  r.fillStyle = "#244566";
  r.strokeStyle = "white";
  r.lineWidth = 4;
  r.beginPath();
  r.moveTo(0, -23);
  r.lineTo(15, 15);
  r.lineTo(0, 9);
  r.lineTo(-15, 15);
  r.closePath();
  r.fill();
  r.stroke();
  r.restore();
}
export function atlas(
  x: number,
  z: number,
  stars: (number[] | null)[],
  open: number[],
  route: Pilgrimage,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1020;
  canvas.id = "atlas";
  canvas.setAttribute("aria-label", "全境地图，点击已点亮的观景点传送");
  let ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.drawImage(map, 0, 0);
  ctx.translate(255, 255);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#ffffff40";
  for (let i = -200; i <= 200; i += 50) {
    ctx.beginPath();
    ctx.moveTo(-255, i);
    ctx.lineTo(255, i);
    ctx.moveTo(i, -255);
    ctx.lineTo(i, 255);
    ctx.stroke();
  }
  function dot(a: number, b: number, r: number, c: string) {
    ctx.beginPath();
    ctx.arc(a, b, r, 0, PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.strokeStyle = "#203951";
    ctx.stroke();
  }
  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = "#713951c9";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (const s of route.sites) ctx.lineTo(s.x, s.z);
  ctx.stroke();
  ctx.restore();
  stars.forEach((p) => p && dot(p[0], p[1], 3.5, "#ffe57c"));
  ctx.textAlign = "center";
  ctx.font = "bold 15px serif";
  ctx.lineJoin = "round";
  sites.forEach(([name, a, b], i) => {
    dot(a, b, 9, open.includes(i) ? "#79f6fc" : "white");
    let offs = [
      [-52, 18],
      [-48, -9],
      [0, -17],
      [0, -17],
      [0, -18],
      [48, 13],
      [34, 24],
    ][i];
    ctx.fillStyle = "#fff";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#28404c";
    ctx.strokeText(name, a + offs[0], b + offs[1]);
    ctx.fillText(name, a + offs[0], b + offs[1]);
    ctx.lineWidth = 2;
  });
  for (const s of route.sites)
    dot(
      s.x,
      s.z,
      s === route.next ? 7 : 4,
      route.seen(s) ? "#74fff6" : "#ff9870",
    );
  ctx.strokeStyle = "#28404c";
  ctx.lineWidth = 4;
  ctx.fillStyle = "#fff";
  ctx.strokeText("天弦星庭", 73, -228);
  ctx.fillText("天弦星庭", 73, -228);
  ctx.lineWidth = 1;
  dot(x, z, 6, "#fb684f");
  ctx.fillStyle = "white";
  ctx.strokeStyle = "#183447";
  ctx.lineWidth = 3;
  ctx.strokeText("N", 222, -223);
  ctx.fillText("N", 222, -223);
  canvas.onclick = (e) => {
    let b = canvas.getBoundingClientRect(),
      a = ((e.clientX - b.x) * 510) / b.width - 255,
      c = ((e.clientY - b.y) * 510) / b.height - 255;
    if (Math.hypot(130 - a, -233 - c) < 18) {
      document.getElementById("toCourt")?.click();
      return;
    }
    const i = sites.findIndex(([, u, v]) => Math.hypot(u - a, v - c) < 21);
    if (i >= 0) el("journey").querySelectorAll("button")[i].click();
  };
  return canvas;
}
