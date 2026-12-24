// Independent canvas only. The game and the atlas never receive this context.
import { dim, station, isChartTarget, activeStops, healthyPoint } from './model.mjs'
const paper = '#f6faf7',
  ink = '#163548',
  muted = '#4e6875',
  red = '#b23633',
  work = '#7852a0',
  gold = '#ba6a01'
export const palette = ['#007971', '#1b58a8', '#b45417']
export function paint(canvas, model, view, camera) {
  const { layer, frame: f, engineering, selected } = view
  const c = canvas.getContext('2d'),
    half = dim / 2
  const textScale = Math.min(1.52, Math.max(1, dim / (canvas.clientWidth || dim)))
  const project = (x, z) => camera.project(f, x, z)
  const seen = ([x, z], pad = 12) => Math.max(Math.abs(x), Math.abs(z)) < half - pad
  c.save()
  c.setTransform(canvas.width / dim, 0, 0, canvas.height / dim, 0, 0)
  c.fillStyle = paper
  c.fillRect(0, 0, dim, dim)
  c.translate(half, half)
  c.lineCap = c.lineJoin = 'round'
  function poly(pts, col, width, dash = []) {
    if (pts.length < 2) return
    c.beginPath()
    for (const [i, p] of pts.entries()) i ? c.lineTo(...p) : c.moveTo(...p)
    c.lineCap = width >= 4 ? 'butt' : 'round'
    c.setLineDash(dash)
    c.strokeStyle = col
    c.lineWidth = width
    c.stroke()
    c.setLineDash([])
  }
  const dot = (x, y, r, bg, edge, w = 2) => {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = bg
    c.fill()
    if (w) {
      c.strokeStyle = edge
      c.lineWidth = w
      c.stroke()
    }
  }
  function label(t, x, y, sz = 14, col = ink, align = 'left', bg = paper) {
    c.font = '600 ' + sz * textScale + 'px "Noto Sans CJK SC",system-ui,sans-serif'
    c.textAlign = align
    c.textBaseline = 'middle'
    if (bg) {
      c.strokeStyle = bg
      c.lineWidth = 4
      c.strokeText(t, x, y)
    }
    c.fillStyle = col
    c.fillText(t, x, y)
  }
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200].find((n) => n * f.zoom >= 43) || 200
  for (let j = 0; j < 2; j++) {
    const min = camera.unproject(f, -half, -half)[j],
      max = camera.unproject(f, half, half)[j]
    for (let a = Math.ceil(min / step) * step; a <= max; a += step) {
      const t = project(a, a)[j]
      poly(
        j
          ? [
              [-half, t],
              [half, t],
            ]
          : [
              [t, -half],
              [t, half],
            ],
        a === 0 ? '#bdd1d1' : '#dae6e2',
        a === 0 ? 1.4 : 1,
      )
    }
  }
  // Place captions away from track where possible. A white text halo across
  // the edge of the yard can otherwise be mistaken for another physical break.
  const occupied = [],
    projected = new Map()
  function wirePoints(p) {
    if (projected.has(p)) return projected.get(p)
    const pts = p.points.map((pt) => project(...pt))
    projected.set(p, pts)
    for (let j = 1; j < pts.length; j++) {
      const [x, z] = pts[j - 1],
        [a, b] = pts[j]
      if (Math.min(x, a) > half || Math.max(x, a) < -half || Math.min(z, b) > half || Math.max(z, b) < -half)
        continue
      const steps = Math.max(1, Math.ceil(Math.hypot(a - x, b - z) / 5))
      for (let k = 0; k < steps; k++) occupied.push([x + ((a - x) * k) / steps, z + ((b - z) * k) / steps])
    }
    return pts
  }
  function strokes(wires, colour, width, dash = []) {
    for (const p of wires) {
      if (p.layer !== layer) continue
      poly(wirePoints(p), typeof colour === 'function' ? colour(p) : colour, width, dash)
    }
  }
  if (engineering)
    strokes(
      model.works,
      (p) => (p.id.startsWith('F') ? work : p.id.startsWith('Y') ? red : '#837095'),
      2.7,
      [6, 4],
    )
  strokes(model.walking, '#c3a117', 2.5, [4, 5])
  strokes(model.network, '#ffffff', 7.6)
  strokes(model.network, (p) => palette[p.owner], 4.3)
  strokes(model.route, ink, 7)
  strokes(model.route, '#f7be46', 4.1)
  for (const p of model.route) {
    if (p.layer !== layer || ![-1, 1].includes(p.direction)) continue
    const pts = wirePoints(p)
    let space = 10
    for (let j = 1; j < pts.length; j++) {
      const [a, b] = pts[j - 1],
        [x, z] = pts[j],
        u = (a + x) / 2,
        v = (b + z) / 2
      const len = Math.hypot(x - a, z - b)
      space += len
      if (space < 32 || len < 0.2 || !seen([u, v])) continue
      space = 0
      const e = ((x - a) * p.direction) / len,
        n = ((z - b) * p.direction) / len
      poly(
        [
          [u - 3 * e - 3 * n, v - 3 * n + 3 * e],
          [u + 2 * e, v + 2 * n],
          [u - 3 * e + 3 * n, v - 3 * n - 3 * e],
        ],
        ink,
        2,
      )
    }
  }
  const any =
    model.network.some((k) => k.layer === layer) || (engineering && model.works.some((k) => k.layer === layer))
  const lifted = layer === 'L-1'
  if (!any && !lifted) {
    label(model.names[layer] + '  ·  ' + layer, 0, -55, 22, ink, 'center')
    label('本层无已登记铁路', 0, 41, 16, muted, 'center')
  }
  const obstacles = [
    [-250, -250, -83, -208],
    [197, -250, 250, -188],
    [-250, 196, -55, 250],
  ]
  const box = (u, v, w, h) => [u - w, v - h, u + w, v + h]
  const hits = (b) =>
    b[0] < -248 ||
    b[1] < -248 ||
    b[2] > 248 ||
    b[3] > 248 ||
    obstacles.some((p) => !(b[0] > p[2] || b[2] < p[0] || b[1] > p[3] || b[3] < p[1]))
  const symbols = model.symbols.filter(
    (s) => s.layer === layer && (engineering || (lifted && s.type === 'lift')),
  )
  for (const s of symbols) {
    const [x, y] = project(s.x, s.z)
    if (!seen([x, y])) continue
    if (s.node === selected) dot(x, y, 14, '#fbe8bd', '#ae6509', 2)
    if (s.type === 'buffer') {
      dot(x, y, 6, '#fff', red, 2)
      poly(
        [
          [x - 3.5, y],
          [x + 3.5, y],
        ],
        red,
        2,
      )
    } else if (s.type === 'switch')
      poly(
        [
          [x - 5, y],
          [x, y - 5],
          [x + 5, y],
          [x, y + 5],
          [x - 5, y],
        ],
        gold,
        2,
      )
    else {
      dot(x, y, 8, '#fff', work)
      dot(x, y, 3, work, work, 0)
    }
    obstacles.push(box(x, y, s.node === selected ? 15 : 7, s.node === selected ? 15 : 7))
  }
  if (lifted) {
    const [x, y] = project(...model.shaft)
    if (seen([x, y], 125) && !engineering) label('井轴位置 · 无固定站', x, y + 35, 15, work, 'center')
  }
  const stops = activeStops(model, layer, engineering)
  const pins = stops
    .map((t) => {
      const [u, v] = project(t.x, t.z)
      return { code: t.code, u, v }
    })
    .filter((t) => seen([t.u, t.v], 9))
  for (const p of pins) {
    const t = station(model, p.code),
      chosen = t.code === selected
    const edge = t.kind === 'atlas-disabled' ? red : !t.marker ? work : ink
    if (chosen) dot(p.u, p.v, 13, '#fbe8bd', '#ae6509', 2)
    if (!t.marker) {
      c.strokeStyle = work
      c.fillStyle = 'white'
      c.lineWidth = 2
      c.fillRect(p.u - 5, p.v - 5, 10, 10)
      c.strokeRect(p.u - 5, p.v - 5, 10, 10)
    } else dot(p.u, p.v, chosen ? 7 : 5.4, 'white', edge, 2.4)
    if (t.kind === 'atlas-disabled')
      poly(
        [
          [p.u - 3, p.v],
          [p.u + 3, p.v],
        ],
        red,
        2.7,
      )
    obstacles.push(box(p.u, p.v, chosen ? 14 : 8, chosen ? 14 : 8))
  }
  for (const s of model.vehicles.filter((s) => s.layer === layer)) {
    const [x, y] = project(s.x, s.z)
    if (!seen([x, y])) continue
    dot(x, y, 8, ink, '#fff', 2)
    if (Number.isFinite(s.heading))
      poly(
        [
          [x, y],
          [x + 11 * Math.cos(s.heading), y + 11 * Math.sin(s.heading)],
        ],
        '#f2b442',
        3,
      )
    else dot(x, y, 3.5, '#f2b442', ink, 0)
    obstacles.push(box(x, y, 11, 11))
  }
  const player = model.player
  if (healthyPoint(player) && player.layer === layer) {
    const [x, y] = project(player.x, player.z)
    if (seen([x, y])) {
      dot(x, y, 11, '#fff', ink, 2)
      dot(x, y, 6, '#e45847', ink, 0)
      obstacles.push(box(x, y, 13, 13))
    }
  }
  function caption(x, y, name, col, sz = 14) {
    c.font = '600 ' + sz * textScale + 'px "Noto Sans CJK SC",system-ui,sans-serif'
    const w = c.measureText(name).width / 2 + 4,
      h = sz * textScale * 0.57 + 3,
      offset = h + 18
    let best = null
    for (const [dx, dy] of [
      [w + 17, 0],
      [-w - 17, 0],
      [0, -offset],
      [0, offset],
      [w + 10, -offset],
      [-w - 10, -offset],
      [w + 10, offset],
      [-w - 10, offset],
    ]) {
      const b = box(x + dx, y + dy, w, h)
      if (hits(b)) continue
      const touches = occupied.some(([u, v]) => u >= b[0] && u <= b[2] && v >= b[1] && v <= b[3])
      if (!best || !touches) best = { b, dx, dy }
      if (!touches) break
    }
    if (best) {
      obstacles.push(best.b)
      label(name, x + best.dx, y + best.dy, sz, col, 'center')
    }
  }
  const equipmentName = (s) => {
    const [x, y] = project(s.x, s.z)
    if (seen([x, y], 16))
      caption(
        x,
        y,
        s.title,
        s.type === 'buffer' ? red : s.type === 'switch' ? gold : work,
        s.node === selected ? 16 : 13,
      )
  }
  for (const s of symbols) if (s.node === selected) equipmentName(s)
  for (const p of [...pins].sort((a, b) => Number(b.code === selected) - Number(a.code === selected))) {
    const t = station(model, p.code)
    const name = t.title + (t.kind === 'atlas-disabled' ? ' · 停用' : '')
    caption(p.u, p.v, name, !isChartTarget(t) ? (t.marker ? red : work) : ink, t.code === selected ? 16 : 14)
  }
  if (engineering && f.zoom > 2) for (const s of symbols) if (s.node !== selected) equipmentName(s)
  label(layer + '   ' + model.names[layer], -235, -230, 16, ink)
  label('N', 223, -234, 12, ink, 'center')
  c.beginPath()
  c.moveTo(223, -221)
  c.lineTo(216, -201)
  c.lineTo(223, -205)
  c.lineTo(230, -201)
  c.closePath()
  c.fillStyle = ink
  c.fill()
  const scale = step * f.zoom
  poly(
    [
      [-234, 229],
      [-234, 235],
      [-234 + scale, 235],
      [-234 + scale, 229],
    ],
    ink,
    2.3,
  )
  label(step + ' m', -234, 213, 13, ink)
  c.restore()
  return pins
}
