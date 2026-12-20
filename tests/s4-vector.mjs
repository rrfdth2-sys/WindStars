// Evidence only: plot the actual game sampler, not a vision mock-up or a
// runtime/debug feature. Position Y=-0.25m, time=0, 20 cm centres.
import { createServer } from "vite";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const out = process.env.OUT || "v03-shots/s4";
mkdirSync(out, { recursive: true });
const server = await createServer({
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, watch: null },
  logLevel: "error",
});
let browser;
try {
  const { waters } = await server.ssrLoadModule(
    "/src/cartography/water/map.ts",
  );
  const panels = [];
  for (const [x, z, title] of [
    [26.8, 8.55, "01   星雨悬瀑 · 冲击与扩散"],
    [107, 16.97, "02   碧峡河 · 桥墩绕流"],
  ]) {
    const samples = [];
    for (let j = 0; j < 120; j++)
      for (let i = 0; i < 120; i++) {
        const a = x + (i - 59.5) / 5,
          c = z + (j - 59.5) / 5;
        const col = waters.sample({ x: a, y: -0.25, z: c }, 0);
        if (!col) {
          samples.push(null);
          continue;
        }
        const v = col.current;
        samples.push([
          +v.x.toFixed(3),
          +v.z.toFixed(3),
          +v.y.toFixed(3),
          col.body.obstacles?.some(([u, w, r]) => Math.hypot(a - u, c - w) < r),
        ]);
      }
    panels.push({ x, z, title, samples });
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 1420, height: 1020 },
  });
  await page.setContent(
    '<style>html,body,canvas{margin:0;display:block}</style><canvas width="1420" height="1020"></canvas>',
  );
  await page.evaluate((panels) => {
    const c = document.querySelector("canvas").getContext("2d");
    const label = (text, x, y, size = 19, col = "#c9deed", weight = 400) => {
      c.font = weight + " " + size + "px 'Noto Sans CJK SC', sans-serif";
      c.fillStyle = col;
      c.fillText(text, x, y);
    };
    c.fillStyle = "#0b1f31";
    c.fillRect(0, 0, 1420, 1020);
    label("WINDSTARS   /   S4-W   /   FLOW FIELD", 64, 50, 18, "#66dcc8", 600);
    label("水平流向与流速", 62, 106, 42, "#f4fcff", 700);
    label(
      "采样水深 0.25 m    ·    时间 0 s    ·    每格 0.2 m    ·    北向上",
      710,
      101,
      22,
    );
    for (const [n, panel] of panels.entries()) {
      const { x, z, title, samples } = panel,
        ox = 66 + 692 * n,
        oy = 195;
      label(title, ox, 161, 25, "#f4fcff", 600);
      samples.forEach((v, j) => {
        c.fillStyle = !v
          ? "#192b3e"
          : v[3]
            ? "#c5a274"
            : color(Math.hypot(v[0], v[1]));
        c.fillRect(ox + (j % 120) * 5, oy + Math.floor(j / 120) * 5, 5, 5);
      });
      function color(speed) {
        const t = Math.min(1, speed / 1.7),
          u = Math.min(1, t * 1.5),
          b = Math.max(0, t * 3 - 2);
        return (
          "rgb(" +
          [19 + u * 7 + b * 218, 56 + u * 116 + b * 49, 86 + u * 84 - b * 76]
            .map(Math.round)
            .join(",") +
          ")"
        );
      }
      c.strokeStyle = "#d0ebfa38";
      c.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        c.beginPath();
        c.moveTo(ox + i * 150, oy);
        c.lineTo(ox + i * 150, oy + 600);
        c.stroke();
        c.beginPath();
        c.moveTo(ox, oy + i * 150);
        c.lineTo(ox + 600, oy + i * 150);
        c.stroke();
        label((x + i * 6 - 12).toFixed(1), ox + i * 150 - 15, oy + 625, 16);
        label((z + i * 6 - 12).toFixed(1), ox - 46, oy + i * 150 + 4, 16);
      }
      for (let i = 3; i < 120; i += 6)
        for (let j = 3; j < 120; j += 6) {
          const v = samples[j * 120 + i];
          if (!v || v[3]) continue;
          const [a, b] = v,
            s = Math.hypot(a, b);
          if (s < 0.065) continue;
          c.save();
          c.translate(ox + i * 5 + 2.5, oy + j * 5 + 2.5);
          c.rotate(Math.atan2(b, a));
          c.strokeStyle = s > 1.05 ? "#062f43" : "#fbfffa";
          c.lineWidth = 1.8;
          const l = 3 + s * 4;
          c.beginPath();
          c.moveTo(-l, 0);
          c.lineTo(l, 0);
          c.lineTo(l - 4, -3);
          c.moveTo(l, 0);
          c.lineTo(l - 4, 3);
          c.stroke();
          c.restore();
        }
      if (!n) {
        c.lineWidth = 2;
        c.strokeStyle = "#ffedb2";
        c.beginPath();
        c.arc(ox + 300, oy + 300, 8, 0, Math.PI * 2);
        c.stroke();
        label(
          "落点 (26.8, 8.55)   ·   垂向冲击限幅 −0.72 m/s",
          ox,
          863,
          20,
          "#d6f8ee",
        );
        for (let k = 0; k < 300; k++) {
          c.fillStyle = color((k * 1.7) / 299);
          c.fillRect(68 + k, 920, 1, 17);
        }
      } else
        label(
          "棕色为游戏中桥墩截面   ·   主流由东向西",
          ox,
          863,
          20,
          "#d6f8ee",
        );
    }
    label("0", 66, 964, 18);
    label("0.85", 198, 964, 18);
    label("1.70+ m/s", 332, 964, 18);
    label(
      "箭头按局部水平速度绘制；低于 0.065 m/s 不标箭头。深灰为干岸。",
      474,
      937,
      20,
    );
    label(
      "坐标：横轴 X / 纵轴 Z（米）     ·     取自游戏场采样，不是游戏截图或离线 CFD。",
      474,
      973,
      18,
      "#92b6ca",
    );
  }, panels);
  await page.screenshot({ path: out + "/flow-debug.png" });
  console.log("PASS flow sampler plot, two 120 x 120 panels");
} finally {
  await browser?.close();
  await server.close();
}
