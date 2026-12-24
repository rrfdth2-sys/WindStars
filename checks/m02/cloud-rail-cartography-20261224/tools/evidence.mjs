// One R8 evidence sheet. The current map, closed engineering and two separate
// receipts have different ink. A projection crossing is never a graph edge.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { decode } from './geometry.mjs'
import { manifest, sha } from './source.mjs'
const at = (p) => new URL('../' + p, import.meta.url)
const read = (p) => JSON.parse(readFileSync(at(p + '.json')))
const q = read('data/survey'),
  audit = read('data/map-audit'),
  chart = read('navigation/chart')
for (const key of [q.build.sha256, audit.manifest, chart.manifest]) assert.equal(key, manifest)
const wire = { ...read('data/surface'), ...read('data/below') }
const pts = (e) => decode(wire[e.id]).map(([, x, y, z]) => [x, y, z])
const node = (id) => q.nodes.find((n) => n.id === id)
const station = (id) => q.stations.find((s) => s.code === id)
const supplemental = new Set(chart.works.map((e) => e[1]))
const ink = '#153449',
  muted = '#486472',
  paper = '#f2f5f3',
  white = '#ffffff'
const slate = '#506a7b',
  violet = '#725397',
  blue = '#1056c0',
  teal = '#087c74',
  light = '#67a59e',
  orange = '#b95a0d',
  red = '#b22e32',
  grid = '#d8e3e2'
const mode = (e) =>
  e.device === 'm02.ridge-tide.switch'
    ? 'omitted'
    : e.kind === 'quarantined'
      ? 'quarantined'
      : e.line === 'F'
        ? 'forge'
        : supplemental.has(e.id)
          ? 'engineering'
          : 'registered'
const events = new Map([
  ['H01', 'shaft'],
  ['K01', 'yard'],
  ['K02', 'yard'],
  ['P02', 'yard'],
])
const sum = (ids) => q.edges.filter((e) => ids.includes(e.id)).reduce((n, e) => n + e.lengthM, 0)
assert(Math.abs(sum(['H01']) - q.evidence.shaft.reportedFixedHighM) < 1e-6)
assert(Math.abs(sum(['K01', 'K02', 'P02']) - q.evidence.yard.travelM) < 1e-6)
assert.equal(q.evidence.noCombinedRun, true)
assert.equal(q.gap.newRailM, 0)
const fmt = (n, k = 3) => n.toFixed(k).replace(/\B(?=(\d{3})+\.)/g, ',')
const buf = [],
  add = (s) => buf.push(s)
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const n = (x) => +x.toFixed(4),
  pair = ([x, y]) => n(x) + ',' + n(y)
const box = (x, y, w, h, c = white, stroke = 'none', r = 0) =>
  add(
    '<rect x="' +
      n(x) +
      '" y="' +
      n(y) +
      '" width="' +
      n(w) +
      '" height="' +
      n(h) +
      '" fill="' +
      c +
      '" stroke="' +
      stroke +
      '" rx="' +
      r +
      '"/>',
  )
const type = (x, y, s, size = 19, col = ink, bold = 500, align = 'start', halo = false) =>
  add(
    '<text x="' +
      n(x) +
      '" y="' +
      n(y) +
      '" font-size="' +
      size +
      '" font-weight="' +
      bold +
      '" fill="' +
      col +
      '" text-anchor="' +
      align +
      '"' +
      (halo ? ' stroke="#ffffff" stroke-width="5" paint-order="stroke"' : '') +
      '>' +
      esc(s) +
      '</text>',
  )
const path = (ps, c = grid, w = 1, dash = '', attr = '') =>
  add(
    '<path d="M' +
      ps.map(pair).join(' ') +
      '" fill="none" stroke="' +
      c +
      '" stroke-width="' +
      w +
      '"' +
      (dash ? ' stroke-dasharray="' + dash + '"' : '') +
      ' ' +
      attr +
      '/>',
  )
const dot = ([a, b], r, col = ink, bg = white, w = 2.5) =>
  add(
    '<circle cx="' +
      n(a) +
      '" cy="' +
      n(b) +
      '" r="' +
      r +
      '" stroke="' +
      col +
      '" stroke-width="' +
      w +
      '" fill="' +
      bg +
      '"/>',
  )
const cap = ([a, b], r = 7) => {
  dot([a, b], r, red, white, 2.5)
  path(
    [
      [a - r * 0.5, b],
      [a + r * 0.5, b],
    ],
    red,
    3,
  )
}
const label = ([a, b], s, dx, dy, col = ink, size = 17, align = dx < 0 ? 'end' : 'start') =>
  type(a + dx, b + dy, s, size, col, 600, align, true)
const cell = (x, y, t, v, w = 290, col = ink) => {
  type(x, y, t, 17, muted)
  type(x + w, y, v, 19, col, 700, 'end')
}
const bounds = { world: [-250, -270, 370, 250], yard: [-110, -232, -42, -151], gap: [-77, -182, -64, -170] }
const frames = { world: [94, 234, 855, 717], yard: [1078, 228, 330, 393], gap: [1448, 228, 286, 264] }
function plane(id, step, labels) {
  const [x0, z0, x1, z1] = bounds[id],
    [x, y, w, h] = frames[id]
  const k = Math.min(w / (x1 - x0), h / (z1 - z0)),
    u = x + (w - k * (x1 - x0)) / 2,
    v = y + (h - k * (z1 - z0)) / 2
  const p = ([a, , b]) => [u + (a - x0) * k, v + (b - z0) * k]
  p.k = k
  box(u, v, k * (x1 - x0), k * (z1 - z0), '#f9fbfa', '#b6caca')
  for (let a = Math.ceil((x0 + 0.001) / step) * step; a < x1; a += step) {
    const [t] = p([a, 0, 0])
    path(
      [
        [t, v],
        [t, v + (z1 - z0) * k],
      ],
      a === 0 ? '#afc6c9' : grid,
      a === 0 ? 1.8 : 1,
    )
    if (labels) type(t, v + (z1 - z0) * k + 21, a, 14, muted, 500, 'middle')
  }
  for (let b = Math.ceil((z0 + 0.001) / step) * step; b < z1; b += step) {
    const [, t] = p([0, 0, b])
    path(
      [
        [u, t],
        [u + (x1 - x0) * k, t],
      ],
      b === 0 ? '#afc6c9' : grid,
      b === 0 ? 1.8 : 1,
    )
    if (labels) type(u - 9, t + 5, b, 14, muted, 500, 'end')
  }
  if (labels) {
    type(u - 17, v - 9, 'Z', 16, ink, 700)
    type(u + (x1 - x0) * k + 10, v + (z1 - z0) * k + 6, 'X', 16, ink, 700)
  }
  return p
}
function draw(id, p) {
  const [x0, z0, x1, z1] = bounds[id]
  // A one-metre guard exceeds the maximum sample spacing. Clip exact
  // remaining strokes in SVG space without adding a connector at the cut.
  const near = (e) =>
    id === 'world' || pts(e).some(([x, , z]) => x >= x0 - 1 && x <= x1 + 1 && z >= z0 - 1 && z <= z1 + 1)
  const accepted = q.edges.filter(
    (e) =>
      mode(e) !== 'omitted' &&
      near(e) &&
      (id === 'world' ||
        (id === 'yard' && ['T', 'B', 'H', 'M', 'P', 'K', 'Y', 'E', 'D'].includes(e.line)) ||
        (id === 'gap' && ['Y', 'H', 'D'].includes(e.line))),
  )
  add('<g clip-path="url(#' + id + ')" data-viewport="' + id + '">')
  const emit = (e, role, c, width, dash = '') =>
    path(pts(e).map(p), c, width, dash, 'data-survey="' + e.id + '" data-status="' + role + '"')
  for (const [role, layer] of [
    ['forge'],
    ['engineering'],
    ['registered', 'L-2'],
    ['registered', 'L0'],
    ['quarantined'],
  ]) {
    const group = accepted.filter((e) => mode(e) === role && (!layer || e.layer === layer))
    const w = id === 'world' ? (role === 'forge' ? 3.6 : 4.5) : id === 'yard' ? 4 : 5
    for (const e of group) emit(e, 'halo', white, w + 3.2)
    for (const e of group) {
      const col =
        role === 'registered'
          ? layer === 'L-2'
            ? violet
            : slate
          : role === 'engineering'
            ? orange
            : role === 'quarantined'
              ? red
              : e.layer === 'L-1'
                ? light
                : teal
      emit(e, role, col, w, role === 'engineering' ? '9 6' : role === 'forge' && e.layer === 'L-1' ? '5 5' : '')
    }
  }
  for (const e of accepted) if (events.has(e.id)) emit(e, events.get(e.id), blue, id === 'world' ? 7 : 6.5)
  add('</g>')
}
const scale = (x, y, k, m) => {
  for (let j = 0; j < 4; j++) box(x + (k * m * j) / 4, y, (k * m) / 4, 6, j % 2 ? white : ink, ink)
  type(x, y - 7, '0', 13, ink, 600, 'middle')
  type(x + k * m, y - 7, m + ' m', 13, ink, 600, 'middle')
}
const title = '铁路工程与实测范围'
add(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1200" viewBox="0 0 1800 1200" font-family="Noto Sans CJK SC,Microsoft YaHei,sans-serif" stroke-linejoin="round" stroke-linecap="round">',
)
add(
  '<title>M02 · ' +
    title +
    '</title><desc>R8 ON 地表及地下实测总图。车场空载召车与原井载车上升记录各自独立。0–5.8 m 禁接。无全网通车证明。</desc><metadata>' +
    manifest +
    '</metadata>',
)
add('<defs>')
for (const [id, [x, y, w, h]] of Object.entries(frames)) {
  add('<clipPath id="' + id + '">')
  box(x, y, w, h)
  add('</clipPath>')
}
add('</defs>')
box(0, 0, 1800, 1200, paper)
box(0, 0, 1800, 136, ink)
type(45, 43, 'WINDSTARS    /    M02    /    WEB R8 ON    /    2026.12.24', 19, '#a1dcd5', 600)
type(44, 104, title, 47, white, 700)
type(632, 48, '工程轴线含封闭区段', 18, '#a1dcd5', 500)
type(630, 101, fmt(q.tally.singleSlotAxisM, 6) + ' m', 35, white, 700)
type(1050, 48, '原图站标   /   工程站位合计', 18, '#a1dcd5', 500)
type(1049, 101, q.tally.markers + '    /    ' + q.tally.stations, 35, white, 700)
type(1462, 48, '全网连续通车', 18, '#a1dcd5', 500)
type(1460, 101, 'HOLD', 36, '#ffcc9a', 700)
box(28, 156, 964, 968, white, '#c9d9d8', 13)
type(57, 199, 'A    全世界平面投影', 25, ink, 700)
type(950, 198, '世界坐标 m    /    +X 向东，−Z 向北', 17, muted, 500, 'end')
const p = plane('world', 50, true)
draw('world', p)
const north = [909, 290]
type(north[0], north[1] - 20, 'N', 17, ink, 700, 'middle')
add('<polygon points="909,279 900,305 909,300 918,305" fill="' + ink + '" stroke="none"/>')
scale(133, 906, p.k, 100)
for (const s of q.stations) {
  const pt = p(s.xyz)
  if (s.code === 'S11') cap(pt, 4.6)
  else if (!s.visibility.startsWith('atlas')) box(pt[0] - 4, pt[1] - 4, 8, 8, white, orange)
  else dot(pt, 4.5, ink, white, 2.4)
}
for (const [code, dx, dy, caption] of [
  ['S15', -12, -12, '岭西'],
  ['S16', -12, 21, '南鞍林场'],
  ['S17', 32, -22, '银岭车场  B'],
  ['S01', -12, 8, '银月南麓'],
  ['S02', 0, -19, '北环望湖'],
  ['S04', 12, 8, '浮岛湾'],
  ['S05', 10, -15, '栖月西岸'],
  ['S08', -10, -17, '东草甸'],
  ['S10', 14, 14, '南田'],
])
  label(p(station(code).xyz), caption, dx, dy, ink, 17, dx === 0 ? 'middle' : undefined)
for (const t of ['F-0', 'F-1040450733', 'M-226614936']) cap(p(node(t).xyz), 5)
label(p(node('F-0').xyz), 'Forge 起点', 15, 5, teal)
label(p(node('F-1040450733').xyz), 'Forge 终点', 15, 7, teal)
label(p(q.shafts[0].axis[0]), '玉谷升降台', 2, 34, orange, 16, 'middle')
label(p(node('I-258493038').xyz), '联络南岔', -13, 4, slate)
const [bx, by] = p([-110, 0, -232])
// Keep clipping frames independent from the geometry underneath.
path(
  [
    [bx, by],
    [bx + 68 * p.k, by],
    [bx + 68 * p.k, by + 81 * p.k],
    [bx, by + 81 * p.k],
    [bx, by],
  ],
  blue,
  1.7,
  '6 5',
)
for (const [i, [name, c, dash]] of [
  ['地表登记', slate, ''],
  ['井下登记', violet, ''],
  ['本版实测', blue, ''],
  ['工程补层', orange, '9 6'],
  ['Forge 深段', teal, ''],
  ['Forge 浅段', light, '5 5'],
].entries()) {
  const x = 54 + 156 * i
  path(
    [
      [x, 1018],
      [x + 34, 1018],
    ],
    c,
    5.3,
    dash,
  )
  type(x + 44, 1024, name, 16, ink, 600)
}
type(
  55,
  1066,
  '圆点为原图站标，方点为工程站位，红杠表示挡架或停用站。Forge 封闭，按 Y = −18 m 分带。',
  17,
  muted,
)
type(55, 1099, '按原井 open 状态留空两种活动岔位。不同高程的线条相交不代表接轨。详见图册 01–05。', 17, muted)
box(1012, 156, 760, 538, white, '#c9d9d8', 13)
type(1042, 199, 'B    原井与车场', 25, ink, 700)
type(1450, 199, 'C    未贯通处放大', 23, red, 700)
const y = plane('yard', 10, false)
draw('yard', y)
for (const [id, tag, dx, dy, c] of [
  ['K-8886921', '矿车库位', 14, 2, blue],
  ['P-8000000', '月台', 16, 6, blue],
  ['H-4392302', '高口实停', 12, 15, blue],
  ['H-0', '原井上口', 12, -7, ink],
  ['B-28308308', '下口', -13, -3, violet],
]) {
  const a = y(node(id).xyz)
  dot(a, 5, c)
  label(a, tag, dx, dy, c, 16)
}
cap(y(q.gap.bufferXYZ), 6)
label(y(q.gap.bufferXYZ), '保挡  C', 33, 7, red, 16)
scale(1325, 602, y.k, 10)
type(1078, 653, '蓝色只标两份回执覆盖的区间。', 16, blue, 600)
const z = plane('gap', 2, false)
draw('gap', z)
const tip = z(node('Y-5000000').xyz),
  barrier = z(q.gap.bufferXYZ),
  donor = z(q.gap.donorReferenceOnly.xyz)
cap(barrier, 7)
label(barrier, '5.44 m 挡架', -13, -7, red, 15)
dot(donor, 6, slate)
label(donor, '原井参照点', 13, 23, slate, 15)
label(tip, '既有端头', 9, 21, orange, 15)
scale(1466, 478, z.k, 2)
type(1448, 531, '0–5.8 m  禁接', 23, red, 700)
type(1448, 566, '既有端头始于 5.0 m。', 17, ink)
type(1448, 599, '不铺新轨，不移挡架。', 17, ink)
type(1448, 632, '参照点 s = 58.4 m，无连接边。', 16, muted)
type(1448, 663, '新轨 0 m   /   新通车 0 m', 17, red, 700)
box(1012, 714, 760, 410, white, '#c9d9d8', 13)
type(1042, 756, 'D    同版回执分列', 25, ink, 700)
type(1734, 756, '两次独立试验，里程不相加', 17, muted, 500, 'end')
const h = q.evidence.shaft,
  a = q.evidence.yard
box(1040, 780, 336, 138, '#edf5ff', 'none', 9)
type(1058, 812, '01    原井载车上升', 19, blue, 700)
type(1057, 857, fmt(h.reportedRiseM, 6) + ' m', 30, ink, 700)
type(1058, 893, '竖向升程，另计高口驶出 ' + fmt(h.reportedFixedHighM) + ' m', 16, muted)
box(1396, 780, 348, 138, '#edf5ff', 'none', 9)
type(1414, 812, '02    车场空载召车', 19, blue, 700)
type(1413, 857, fmt(a.travelM, 6) + ' m', 30, ink, 700)
type(1414, 893, '从矿车库至月台，未进入原井。', 16, muted)
cell(1043, 960, 'L0  工程轴线', fmt(q.tally.byLevelSingleSlotM.L0) + ' m', 325)
cell(1043, 998, 'L−1  工程轴线', fmt(q.tally.byLevelSingleSlotM['L-1']) + ' m', 325)
cell(1043, 1036, 'L−2  工程轴线', fmt(q.tally.byLevelSingleSlotM['L-2']) + ' m', 325)
cell(1404, 960, '其中封闭 Forge', fmt(q.lines.find((l) => l.id === 'F').lengthM) + ' m', 326, teal)
cell(1404, 998, '本版已验运行闭环', '0', 326, red)
cell(1404, 1036, '原井下降', '未验', 326, red)
path(
  [
    [1042, 1059],
    [1733, 1059],
  ],
  grid,
  1.4,
)
type(1043, 1094, '工程量按同一道岔的一种位置计。可动台轨、井轴升程和归档端头另列。', 17, muted)
path(
  [
    [30, 1145],
    [1768, 1145],
  ],
  '#b3c8c8',
  1.8,
)
type(
  42,
  1180,
  'R8 ON    /    95 文件    /    72eaf861…e98d    /    原井 1ac8029    /    车场 ef75f30    /    测绘 966825b',
  16,
  ink,
  600,
)
type(1755, 1180, 'M02    /    仅供测绘审查    /    无行车授权', 16, muted, 600, 'end')
add('</svg>')
const result = buf.join('\n') + '\n'
assert(!/NaN|Infinity|undefined|<image|<script/.test(result))
if (process.argv.includes('--write')) writeFileSync(at('evidence.svg'), result)
else assert.equal(sha(readFileSync(at('evidence.svg'))), sha(result))
console.log('evidence.svg', Buffer.byteLength(result), sha(result))
