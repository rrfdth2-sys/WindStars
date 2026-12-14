// v1: a straight three-bay crossing, not a general structural solver.
// Clearances in metres. Recheck after editing an abutment or hydrology.
// The design bankfull region is wider than today's S4 wet pixels.
import {
  bankTimber,
  spanAxes,
  memberDepth,
} from "../../src/cartography/bank-span";
import type { Way } from "../../src/cartography/region";
import type { Terrain } from "./terrain";
import type { Channel } from "./exterior";
import { bankDistance } from "./exterior-siting";
import type { Finding } from "./spec";

export function checkBankSpan(
  w: Way,
  t: Terrain,
  channel: Channel,
  findings: Finding[],
) {
  const { ends, xy, project, y, length } = spanAxes(w);
  const data = bankTimber(w, t.y);
  let minSetback = Infinity,
    head = Infinity,
    hits = 0,
    toeLip = 0,
    bearingProbes = 0,
    buried = 0,
    outerMargin = Infinity;
  const radius = w.width / 2;
  const reject = (code: string, msg: string, s: number, u = 0) => {
    if (!findings.some((o) => o.item === w.id && o.code === code)) {
      const [x, z] = xy(s, u);
      findings.push({
        code,
        level: "error",
        msg,
        item: w.id,
        at: [x, y(s), z, "L0"],
      });
    }
  };
  // Straight centreline and load-bearing joints are defined by the authored
  // nodes; a bend or too-long bay needs another profile, not a bypass.
  for (const [x, h, z] of w.points) {
    const [s, u] = project(x, z);
    if (Math.abs(u) > 0.001 || Math.abs(y(s) - h) > 0.001)
      reject("SPAN_AXIS", "桁架只支持直线分跨，请按支承分段", s);
  }
  for (let i = 1; i < 4; i++) {
    const L = ends[i] - ends[i - 1];
    if (
      L < (i === 2 ? 3 : 1.8) ||
      L > (i === 2 ? Math.min(18, w.support) : 7) ||
      Math.abs(y(ends[i]) - y(ends[i - 1])) > (i === 2 ? 0.04 : 0.22) * L
    )
      reject("SPAN_BAY", "跨度或坡度超过此规格的实验范围", ends[i]);
  }
  for (const f of data.pierBases) {
    for (let i = -6; i <= 6; i++)
      for (let j = -6; j <= 6; j++) {
        const s = f.s + (f.ds * i) / 6,
          u = f.u + (f.du * j) / 6,
          [x, z] = xy(s, u);
        const dt = bankDistance(channel, x, z).outside;
        ++bearingProbes;
        minSetback = Math.min(minSetback, dt);
        if (!t.inside(x, z) || dt < 0.25)
          reject(
            "SPAN_FLOODWAY",
            "完整基础及桥台必须退出设计满岸线 0.25 m",
            s,
            u,
          );
        const g = t.y(x, z);
        if (
          !Number.isFinite(g) ||
          g - f.bottom < 0.12 ||
          (f.role === "foot" && f.top - g < 0.02)
        )
          reject("SPAN_FOOT", "基础悬空或支承高度不足", s, u);
      }
  }
  const n = Math.ceil(length / 0.1);
  for (let i = 0; i <= n; i++) {
    const s = (i * length) / n,
      samples = i === 0 || i === n ? 32 : 8;
    for (let j = -samples; j <= samples; j++) {
      const u = (radius * j) / samples,
        [x, z] = xy(s, u),
        h = y(s),
        g = t.y(x, z),
        v = bankDistance(channel, x, z);
      if (!t.inside(x, z, 0.1))
        reject("SPAN_OUTSIDE", "桥面越出有效地形", s, u);
      if (v.outside <= 0) {
        ++hits;
        // Conservative lowest continuous member over the entire swept width,
        // not a single centreline ray. Crossheads and feet are outside the span.
        head = Math.min(
          head,
          h - memberDepth.board - memberDepth.chord - v.level,
        );
        if (h - memberDepth.board - memberDepth.chord - v.level < 0.65)
          reject("SPAN_HEAD", "满岸水位以上梁底净空不足", s, u);
      }
      if (i === 0 || i === n) {
        // The entire terminal plank must overlap ground vertically and the
        // five measured walking lanes must not hit a step at the landing.
        outerMargin = Math.min(outerMargin, g - (h - memberDepth.board));
        if (Math.abs(u) <= 0.78) toeLip = Math.max(toeLip, Math.abs(h - g));
      } else if (s > 1 && length - s > 1) buried = Math.max(buried, g - h);
    }
  }
  if (!hits) reject("SPAN_NO_FLOW", "桥身未跨越设计水道", 0);
  // Pier section must straddle an actual centreline, not skim one bank.
  const banks = channel.points.slice(1).some((q, i) => {
    const p = channel.points[i],
      a = project(p[0], p[2]),
      b = project(q[0], q[2]);
    const t = -a[1] / (b[1] - a[1]),
      s = a[0] + t * (b[0] - a[0]);
    return t >= 0 && t <= 1 && s > ends[1] && s < ends[2];
  });
  if (!banks) reject("SPAN_WRONG_SIDE", "两座基础未分处河道两侧", ends[1]);
  if (toeLip > 0.05 || outerMargin < 0.025 || buried > 0.02)
    reject("SPAN_LANDING", "桥头错台或中段被地形掩盖", 0);
  if (data.indices.length / 3 > 4200)
    reject("SPAN_COST", "单座隔离样桥超过 4200 三角面", 0);
  const seats = inspectSeats(w, t, data);
  if (seats.missed.length || seats.maxGap > 0.002)
    reject("SPAN_SEAT", "实测三角网格缺失支座或支座接缝超过 2 mm", ends[1]);
  return {
    seats,
    minSetback,
    bearingProbes,
    head,
    wetProbes: hits,
    toeLip,
    outerMargin,
    buried,
    spans: ends.slice(1).map((v, i) => v - ends[i]),
    triangles: data.indices.length / 3,
  };
}

// Probe the actual indexed triangles, not just proposed support centres.
// Cast vertical lines in both girder seats, on each side of a grade change.
// A missing, hollow, lifted or sunken part cannot pass on the nominal data.
export function inspectSeats(
  w: Way,
  t: Terrain,
  data: ReturnType<typeof bankTimber>,
) {
  const { ends, length, y, xy } = spanAxes(w);
  const v = data.positions,
    k = data.indices;
  let count = 0,
    maxGap = 0;
  const missed: { s: number; u: number; role: string }[] = [];
  const run = (s: number, u: number, landing: boolean) => {
    ++count;
    const [x, z] = xy(s, u);
    let from = y(s);
    for (const type of [
      "deck",
      "stringer",
      ...(landing ? ["sill"] : ["crosshead", "pier", "foot"]),
    ]) {
      let top = -Infinity,
        low = Infinity;
      for (const part of data.parts) {
        if (part.role !== type) continue;
        for (let i = part.first; i < part.last; i += 3) {
          const a = 3 * k[i],
            b = 3 * k[i + 1],
            c = 3 * k[i + 2],
            bx = v[b] - v[a],
            bz = v[b + 2] - v[a + 2],
            cx = v[c] - v[a],
            cz = v[c + 2] - v[a + 2],
            dx = x - v[a],
            dz = z - v[a + 2],
            det = bx * cz - bz * cx;
          if (Math.abs(det) < 1e-10) continue;
          const r = (dx * cz - dz * cx) / det,
            q = (dz * bx - dx * bz) / det;
          if (r < -1e-9 || q < -1e-9 || r + q > 1 + 1e-9) continue;
          const h =
            v[a + 1] + r * (v[b + 1] - v[a + 1]) + q * (v[c + 1] - v[a + 1]);
          low = Math.min(low, h);
          top = Math.max(top, h);
        }
      }
      if (!Number.isFinite(top) || !Number.isFinite(low) || top - low < 0.08) {
        missed.push({ s, u, role: type });
        return;
      }
      maxGap = Math.max(maxGap, Math.abs(top - from));
      from = low;
    }
    if (!Number.isFinite(t.y(x, z)) || t.y(x, z) - from < 0.12)
      missed.push({ s, u, role: "terrain" });
  };
  for (const sign of [-1, 1])
    for (const offset of [-0.06, 0, 0.06]) {
      const u = sign * (w.width / 2 - 0.12 + offset);
      for (const s of [0.22, 0.71, length - 0.71, length - 0.22])
        run(s, u, true);
      for (const s of ends.slice(1, 3))
        for (const ds of [-0.2, -0.06, 0.06, 0.2]) run(s + ds, u, false);
    }
  return { count, maxGap, missed };
}
