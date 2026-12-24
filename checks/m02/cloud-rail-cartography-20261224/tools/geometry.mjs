// Measurements use the game's 192-chord stationing per cubic, not a plan-view length.
import assert from 'node:assert/strict'
import { dist, near } from './source.mjs'

export const round = (n, k = 6) => (Number.isFinite(n) ? Number(n.toFixed(k)) : null)
export const xyz = (p) => p.map((v) => round(v, 8))
export const sum = (xs, select = (x) => x) => xs.reduce((n, x) => n + select(x), 0)
export const reverse = (edges) =>
  edges.toReversed().map((e) => {
    assert(!e.bankDeg && !e.undulationM, 'Need an explicit reversal of bank and grade waves')
    return { ...e, points: e.points.toReversed() }
  })

// The -18 m convention is an engineering index from c610305, never a player-layer query.
export const band = (p) => (p.position[1] >= -18 ? 'L-1' : 'L-2')
export function splitLevels(lane) {
  const n = Math.ceil(lane.lengthM / 0.02),
    cuts = []
  for (let i = 0; i < n; i++) {
    let a = (lane.lengthM * i) / n,
      b = (lane.lengthM * (i + 1)) / n,
      original = band(lane.at(a))
    if (original === band(lane.at(b))) continue
    for (let j = 0; j < 43; j++) {
      const m = (a + b) / 2
      if (band(lane.at(m)) === original) a = m
      else b = m
    }
    const s = (a + b) / 2
    near(lane.at(s).position[1], -18)
    cuts.push(s)
  }
  return cuts
}

export function measure(lane, from, to, step = 0.02) {
  let lo = Infinity,
    hi = -Infinity,
    rPlan = Infinity,
    rSpace = Infinity,
    rVertical = Infinity
  let grade = 0,
    bank = 0,
    bankS = from,
    planM = 0,
    gradeS = from,
    rPlanS = null,
    gradeMin = Infinity,
    gradeMax = -Infinity
  const ends = [from, ...lane.edges.map((e) => e.s1).filter((s) => s > from && s < to), to]
  let count = 0
  for (let i = 1; i < ends.length; i++) {
    const a = ends[i - 1],
      b = ends[i],
      n = Math.ceil((b - a) / step)
    let last = null
    for (let j = 0; j <= n; j++) {
      const s = a + ((b - a) * j) / n,
        { position: p, tangent: t, bankRad } = lane.at(s)
      const g = (100 * t[1]) / Math.hypot(t[0], t[2]),
        roll = (bankRad * 180) / Math.PI
      count++
      lo = Math.min(lo, p[1])
      hi = Math.max(hi, p[1])
      if (Math.abs(g) > grade) {
        grade = Math.abs(g)
        gradeS = s
      }
      gradeMin = Math.min(gradeMin, g)
      gradeMax = Math.max(gradeMax, g)
      if (Math.abs(roll) > Math.abs(bank)) {
        bank = roll
        bankS = s
      }
      if (last) {
        const { p: v, t: u } = last,
          ds = dist(p, v),
          dxz = Math.hypot(p[0] - v[0], p[2] - v[2])
        const yaw = Math.abs(Math.atan2(u[0] * t[2] - u[2] * t[0], u[0] * t[0] + u[2] * t[2]))
        const pitch = Math.abs(Math.asin(u[1]) - Math.asin(t[1]))
        const rot = 2 * Math.asin(Math.min(1, dist(t, u) / 2))
        if (yaw > 1e-9 && dxz / yaw < rPlan) {
          rPlan = dxz / yaw
          rPlanS = s - (b - a) / n / 2
        }
        if (pitch > 1e-9) rVertical = Math.min(rVertical, ds / pitch)
        if (rot > 1e-9) rSpace = Math.min(rSpace, ds / rot)
        planM += dxz
      }
      last = { p, t }
    }
  }
  return {
    samples: count,
    planM: round(planM),
    minY: round(lo),
    maxY: round(hi),
    gradePct: round(grade),
    signedGradeRange: [round(gradeMin), round(gradeMax)],
    gradeS: round(gradeS),
    planRadiusM: round(rPlan),
    planRadiusS: round(rPlanS),
    verticalRadiusM: round(rVertical),
    spatialRadiusM: round(rSpace),
    signedBankDeg: round(bank),
    bankS: round(bankS),
  }
}

// Per-edge station and XYZ deltas in tenths of a millimetre. Never export private inputs.
const scale = 1e4
export function encode(lane, a, b) {
  assert(b > a && a >= 0 && b <= lane.lengthM + 1e-8)
  const coords = [],
    knots = [a, ...lane.edges.map((e) => e.s1).filter((s) => s > a + 1e-6 && s < b - 1e-6), b]
  let prev = [0, 0, 0, 0],
    maxError = 0,
    checks = 0
  function push(m, p) {
    const current = [m, ...p].map((n) => Math.round(n * scale))
    if (coords.length && current[0] === prev[0]) return
    coords.push(...current.map((n, i) => n - prev[i]))
    prev = current
  }
  function segment(s, p, t, q, depth) {
    const ds = t - s
    let error = 0
    if (ds <= 0.75) {
      for (let j = 1; j < 8; j++) {
        const f = j / 8,
          exact = lane.at(s + ds * f).position,
          linear = p.map((v, k) => v + f * (q[k] - v))
        error = Math.max(error, dist(exact, linear))
      }
    }
    if (ds > 0.75 || error > 0.00072) {
      assert(depth < 16, 'unexpected port gap or non-continuous curve')
      const m = (s + t) / 2,
        r = lane.at(m).position
      segment(s, p, m, r, depth + 1)
      segment(m, r, t, q, depth + 1)
    } else {
      push(t, q)
      maxError = Math.max(maxError, error)
      checks += 7
    }
  }
  push(a, lane.at(a).position)
  for (let k = 1; k < knots.length; k++)
    segment(knots[k - 1], lane.at(knots[k - 1]).position, knots[k], lane.at(knots[k]).position, 0)
  const back = decode(coords)
  // Check the delivered quantised representation independently of the subdivision.
  let observed = 0
  for (let k = 0; k < back.length; k++) {
    const [s, ...p] = back[k]
    if (k === 0) observed = Math.max(observed, dist(lane.at(s).position, p))
    else {
      const [prevM, ...q] = back[k - 1]
      assert(s > prevM)
      for (let j = 1; j <= 11; j++) {
        const m = prevM + ((s - prevM) * j) / 11
        observed = Math.max(
          observed,
          dist(
            lane.at(m).position,
            q.map((v, i) => v + ((p[i] - v) * j) / 11),
          ),
        )
      }
    }
  }
  assert(observed < 0.001, 'delivered geometry drift ' + observed)
  return { coords, observed, samples: 1 + (back.length - 1) * 11, maxError, checks }
}
export function decode(coords) {
  assert(Array.isArray(coords) && coords.length >= 8 && coords.length % 4 === 0)
  const prev = [0, 0, 0, 0],
    r = []
  for (let i = 0; i < coords.length; i += 4) {
    for (let j = 0; j < 4; j++) {
      assert(Number.isSafeInteger(coords[i + j]))
      prev[j] += coords[i + j]
    }
    r.push(prev.map((n) => n / scale))
  }
  return r
}
export function summarize(lines) {
  const values = lines.map((x) => x.metrics)
  const radius = (k) => Math.min(...values.map((x) => x[k] ?? Infinity))
  const worst = (k) => Math.max(...values.map((x) => Math.abs(x[k])))
  return {
    planRadiusM: round(radius('planRadiusM')),
    spatialRadiusM: round(radius('spatialRadiusM')),
    verticalRadiusM: round(radius('verticalRadiusM')),
    absBankDeg: worst('signedBankDeg'),
    absGradePct: worst('gradePct'),
    minY: Math.min(...values.map((x) => x.minY)),
    maxY: Math.max(...values.map((x) => x.maxY)),
  }
}
