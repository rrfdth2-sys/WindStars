// Sidecar coordinate model. Has no game, DOM or storage imports.
export const token = '72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d'
export const levels = ['L+2', 'L+1', 'L0', 'L-1', 'L-2']
export const dim = 510
export const healthyPoint = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.z) && levels.includes(p.layer)
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))
const northUp = {
  project: (f, x, z) => [(x - f.ox) * f.zoom, (z - f.oz) * f.zoom],
  unproject: (f, x, z) => [x / f.zoom + f.ox, z / f.zoom + f.oz],
  fit: ([x, z, X, Z]) => ({ ox: (x + X) / 2, oz: (z + Z) / 2, zoom: (dim - 44) / Math.max(X - x, Z - z) }),
  zoomAt: (f, u, v, zoom) => ({ ox: f.ox + u / f.zoom - u / zoom, oz: f.oz + v / f.zoom - v / zoom, zoom }),
}
export const fallbackCamera = northUp
export function unpack(flat) {
  if (!Array.isArray(flat) || flat.length < 4 || flat.length % 2 || !flat.every(Number.isSafeInteger))
    throw Error('bad XZ')
  let x = 0,
    z = 0
  const out = []
  for (let i = 0; i < flat.length; i += 2) out.push([(x += flat[i]) / 1000, (z += flat[i + 1]) / 1000])
  return out
}
export function survey(data) {
  if (
    data?.schema !== 'windstars.m02.locator.v1' ||
    data.manifest !== token ||
    data.owners.length !== 3 ||
    data.stations.length !== 17 ||
    new Set(data.stations.map((p) => p.code)).size !== 17 ||
    !data.stations.every((p) => healthyPoint(p) && Number.isFinite(p.y)) ||
    !data.symbols.every(
      (p) =>
        healthyPoint(p) &&
        p.node &&
        (p.type === 'lift' ? p.heights.length === 2 && p.heights.every(Number.isFinite) : Number.isFinite(p.y)),
    )
  )
    throw Error('测绘版本不符')
  const network = data.network.map(([layer, owner, points]) => ({ owner, layer, points: unpack(points) }))
  const works = data.works.map(([layer, id, points]) => ({ layer, id, points: unpack(points) }))
  if (network.some((e) => !data.owners[e.owner] || !['L0', 'L-2'].includes(e.layer)))
    throw Error('原图分层不符')
  return {
    ...data,
    works,
    network,
    live: false,
    player: null,
    walking: [],
    route: [],
    vehicles: [],
    state: 'open',
    note: '离线测绘 · 无实时车位',
  }
}
// A quick change detector for frozen snapshots with the same name/revision. Never used for authorization.
export function inkSignature(a) {
  const raw = JSON.stringify([a.runs, a.stops])
  let code = 2166136261
  for (let j = 0; j < raw.length; j++) code = Math.imul(code ^ raw.charCodeAt(j), 16777619)
  return raw.length + '-' + (code >>> 0).toString(16)
}
export function activeStops(data, layer, works) {
  return data.stations.filter((s) => s.layer === layer && (works || !!s.marker))
}
export const station = (data, code) => data.stations.find((s) => s.code === code)
export const isChartTarget = (s) => s?.kind === 'atlas' && !!s.marker
export function distanceHint(source, target) {
  if (!target) return '选择站位可查看坐标和方向。'
  if (!isChartTarget(target))
    return target.kind === 'atlas-disabled' ? '原站标保留，井车不停靠。' : '工程站位，仅供核对。'
  if (!healthyPoint(source)) return '没有位置报告。可选参考站比较方位。'
  if (source.layer !== target.layer) return '目标在 ' + target.layer + '，跨层路线未验证。'
  const dx = target.x - source.x,
    dz = target.z - source.z
  const d = Math.hypot(dx, dz)
  const sector = (8 + Math.round((Math.atan2(dz, dx) * 4) / Math.PI)) % 8
  const heading = d < 3 ? '附近' : ['东', '东南', '南', '西南', '西', '西北', '北', '东北'][sector]
  return heading + ' · 平面直线 ' + d.toFixed(1) + ' m'
}
export function fitLayer(model, layer, engineering, camera = northUp) {
  if (!levels.includes(layer)) throw Error('未登记图层')
  // Leave room for the north arrow, scale, layer title and station halos.
  const points = model.network.filter((p) => p.layer === layer).flatMap((s) => s.points)
  if (engineering) {
    for (const e of model.works) if (e.layer === layer) points.push(...e.points)
    for (const s of model.symbols) if (s.layer === layer) points.push([s.x, s.z])
  }
  for (const s of activeStops(model, layer, engineering)) points.push([s.x, s.z])
  for (const s of model.vehicles) if (s.layer === layer) points.push([s.x, s.z])
  if (layer === 'L-1') points.push(model.shaft)
  if (!points.length) return { ox: 0, oz: 0, zoom: 1 }
  const xs = points.map((v) => v[0]),
    zs = points.map((v) => v[1])
  const f = camera.fit([Math.min(...xs) - 6, Math.min(...zs) - 6, Math.max(...xs) + 6, Math.max(...zs) + 6])
  return { ...f, zoom: Math.min(9, f.zoom * 0.86) }
}
export function gesture(frame, start, end, camera = northUp) {
  const relative = start.gap > 0 ? end.gap / start.gap : 1
  const z = clamp(frame.zoom * relative, 0.45, 30)
  const q = camera.zoomAt(frame, start.u, start.v, z)
  const f = {
    ox: clamp(q.ox - (end.u - start.u) / z, -450, 520),
    oz: clamp(q.oz - (end.v - start.v) / z, -420, 420),
    zoom: z,
  }
  return Object.values(f).every(Number.isFinite) ? f : frame
}
export function nearest(pins, u, v, radius = 18) {
  const candidates = pins
    .map((p) => ({ p, d: Math.hypot(u - p.u, v - p.v) }))
    .filter((q) => q.d <= radius)
    .sort((a, b) => a.d - b.d)
  if (candidates.length > 1 && candidates[0].d > 6 && candidates[1].d - candidates[0].d < 7)
    return { ambiguous: candidates.map((q) => q.p.code) }
  return { code: candidates[0]?.p.code }
}
