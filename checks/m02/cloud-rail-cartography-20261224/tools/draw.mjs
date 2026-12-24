// Vector engineering plates. Zero network calls, no image assets, AI art or gameplay APIs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { decode } from './geometry.mjs'
import { manifest } from './source.mjs'
import assert from 'node:assert/strict'
const root = fileURLToPath(new URL('../', import.meta.url))
const read = (name) => JSON.parse(readFileSync(root + 'data/' + name + '.json'))
const q = read('survey'),
  ref = read('comparisons'),
  f = q.tally.components.forge
assert.equal(q.build.sha256, manifest)
const wires = { ...read('surface'), ...read('below') },
  ind = read('independent')
const pieces = q.edges.map((e) => ({ ...e, ps: decode(wires[e.id]) }))
const candidates = ref.lines.flatMap((line) =>
  line.spans.map((e) => ({ ...e, line: line.id, ps: decode(ind[e.key]) })),
)
const names = [
  'world-axon',
  'surface',
  'shallow',
  'deep',
  'forge-axon',
  'forge-profile',
  'bank-section',
  'shaft-yard',
  'profiles',
  'references',
  'stations',
  'circuit',
]
const knots = new Map(q.nodes.map((n) => [n.id, n]))
const node = (k) => knots.get(k),
  station = (k) => q.stations.find((p) => p.code === k)
const part = (k) => q.lines.find((x) => x.id === k),
  linePoints = (k, all = pieces) => all.filter((e) => e.line === k).flatMap((e) => e.ps)
const fmt = (n, d = 3) => Number(n).toFixed(d),
  fix = (n) => +n.toFixed(4),
  triple = (p, d = 3) => p.map((x) => fmt(x, d)).join('  /  ')
const axis = ([, x, y, z]) => [x, y, z]
const ink = '#173347',
  paper = '#f5f5ee',
  sheet = '#ffffff',
  grey = '#496475',
  mute = '#647d88',
  grid = '#dce5e5'
const sea = '#007d72',
  copper = '#ad5419',
  wine = '#a12e54',
  red = '#b0332c',
  plum = '#704d9a',
  blue = '#21569f',
  sun = '#b27709'
const colours = {
  N: sea,
  J: '#078477',
  C: '#147c6c',
  JL: sea,
  CH: sea,
  R: '#3d8054',
  W: '#3d8054',
  I: blue,
  H: copper,
  M: copper,
  P: wine,
  Y: wine,
  D: wine,
  K: wine,
  E: wine,
  T: copper,
  B: copper,
  Q: blue,
  Z: plum,
  X: grey,
  A: copper,
  V: sea,
  U: sun,
}
const bands = { 'L-1': '#008697', 'L-2': '#593c93' }
const color = (e) =>
  e.kind === 'quarantined' ? red : e.kind === 'switch' ? sun : e.line === 'F' ? bands[e.layer] : colours[e.line]
const markColor = (s) => (s.visibility === 'atlas-disabled' ? red : s.visibility === 'atlas' ? ink : grey)
const format = (v, d = 3) =>
  Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
const serial = (n) => String(n).padStart(2, '0')
const checkOnly = process.argv.includes('--check')
let output = '',
  index = 0
const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const put = (v) => {
  output += v + '\n'
}
function text(x, y, label, size = 20, fill = ink, weight = 400, align = 'start', extra = '') {
  put(
    '<text x="' +
      fix(x) +
      '" y="' +
      fix(y) +
      '" fill="' +
      fill +
      '" font-size="' +
      size +
      '" font-weight="' +
      weight +
      '" text-anchor="' +
      align +
      '" ' +
      extra +
      '>' +
      esc(label) +
      '</text>',
  )
}
const pair = ([x, y]) => fix(x) + ',' + fix(y)
const rect = (x, y, w, h, fill, stroke = 'none', r = 0, more = '') =>
  put(
    '<rect x="' +
      fix(x) +
      '" y="' +
      fix(y) +
      '" width="' +
      fix(w) +
      '" height="' +
      fix(h) +
      '" rx="' +
      r +
      '" fill="' +
      fill +
      '" stroke="' +
      stroke +
      '" ' +
      more +
      '/>',
  )
function path(points, c = ink, w = 2, dash = '', extra = '') {
  assert(points.length > 1 && points.every((p) => p.every(Number.isFinite)))
  put(
    '<path d="M' +
      points.map(pair).join(' ') +
      '" fill="none" stroke="' +
      c +
      '" stroke-width="' +
      w +
      '"' +
      (dash ? ' stroke-dasharray="' + dash + '"' : '') +
      ' ' +
      extra +
      '/>',
  )
}
const rule = (x, y, u, v, c = grid, w = 1.4, dash = '') =>
  path(
    [
      [x, y],
      [u, v],
    ],
    c,
    w,
    dash,
  )
const polygon = (ps, c, st = 'none', sw = 1) =>
  put(
    '<polygon points="' +
      ps.map(pair).join(' ') +
      '" fill="' +
      c +
      '" stroke="' +
      st +
      '" stroke-width="' +
      sw +
      '"/>',
  )
const disc = ([x, y], r, fill = sheet, stroke = ink, w = 2) =>
  put(
    '<circle cx="' +
      fix(x) +
      '" cy="' +
      fix(y) +
      '" r="' +
      r +
      '" fill="' +
      fill +
      '" stroke="' +
      stroke +
      '" stroke-width="' +
      w +
      '"/>',
  )
const diamond = ([x, y], r, fill = sheet, stroke = sun) =>
  polygon(
    [
      [x - r, y],
      [x, y - r],
      [x + r, y],
      [x, y + r],
    ],
    fill,
    stroke,
    2.5,
  )
function bar([x, y], w = 10) {
  disc([x, y], w + 1, sheet, red, 2.8)
  rule(x - w * 0.61, y, x + w * 0.61, y, red, 3.3)
}
function pin(p, t, dx, dy, c = ink, sz = 18) {
  const [x, y] = p,
    s = dx < 0 ? -1 : 1
  path([p, [x + dx * 0.65, y + dy], [x + dx, y + dy]], c, 1.35)
  text(
    x + dx + s * 5,
    y + dy + sz * 0.35,
    t,
    sz,
    c,
    600,
    s === 1 ? 'start' : 'end',
    'paint-order="stroke" stroke="' + sheet + '" stroke-width="5"',
  )
}
const halo = (x, y, t, size = 17, c = ink, align = 'start') =>
  text(x, y, t, size, c, 600, align, 'paint-order="stroke" stroke="' + sheet + '" stroke-width="5"')
function panel(x, y, w, h, fill = sheet) {
  rect(x, y, w, h, fill, '#cad9db', 7)
}
function note(x, y, rows, step = 30, size = 19, c = grey) {
  rows.forEach((t, k) => text(x, y + k * step, t, size, c))
}
function head(x, y, title, sub = '') {
  rect(x, y - 21, 5, 23, sea)
  text(x + 15, y, title, 23, ink, 700)
  if (sub) text(x + 15, y + 29, sub, 16, mute)
}
function chip(x, y, title, c = sea, size = 17) {
  const width = Array.from(title).reduce((w, s) => w + (/[^\x00-\x7f]/.test(s) ? size : size * 0.63), 0) + 24
  rect(x, y - 22, width, 31, c, 'none', 4)
  text(x + width / 2, y, title, size, sheet, 700, 'middle')
}
function row(x, y, label, val, w = 414, col = ink) {
  text(x, y, label, 18, grey)
  text(x + w, y, val, 20, col, 700, 'end')
  rule(x, y + 13, x + w, y + 13)
}
function badge(p, id, c) {
  disc(p, 14, c, sheet, 2.6)
  text(p[0], p[1] + 5, id, 13, sheet, 700, 'middle')
}
function start(num, title, sub, type = 'R8 ON  /  封闭工程测绘') {
  output = ''
  index = num
  put(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1200" viewBox="0 0 1800 1200" role="img" aria-labelledby="title desc">',
  )
  put(
    '<title id="title">' +
      esc('M02 · ' + title) +
      '</title><desc id="desc">' +
      esc(sub + '。' + type + '。世界 XYZ，米。') +
      '</desc>',
  )
  put(
    '<metadata>WindStars / ' +
      manifest +
      ' / independent references in data/references.json / geometry derived from source only</metadata>',
  )
  put(
    '<g font-family="Noto Sans CJK SC,Microsoft YaHei,PingFang SC,WenQuanYi Zen Hei,sans-serif" stroke-linecap="round" stroke-linejoin="round">',
  )
  rect(0, 0, 1800, 1200, paper)
  rect(0, 0, 1800, 8, sea)
  text(53, 47, 'WINDSTARS    /    M02     ·     全世界铁路工程测绘     /     2026.12.24', 18, sea, 700)
  text(53, 103, title, 43, ink, 700)
  text(54, 139, sub, 20, grey)
  text(1582, 53, type, 19, num === 10 || num === 12 ? plum : ink, 700, 'end')
  text(1582, 91, '图纸单位  m     ·     Y 向上     ·     北向 −Z', 17, grey, 500, 'end')
  text(
    1582,
    128,
    num === 10 || num === 12 ? '分构建对照  /  不并入 R8' : '本次新增 0 m    ·    全网通车 HOLD',
    18,
    red,
    600,
    'end',
  )
  rect(1614, 29, 132, 108, ink, 'none', 7)
  text(1680, 92, serial(num), 50, sheet, 700, 'middle')
  text(1680, 119, '共 ' + names.length + ' 张', 15, '#c4eae2', 500, 'middle')
}
function finish(note = '原游戏中心线  /  仅供工程审查  /  无行车授权') {
  rule(53, 1133, 1747, 1133, '#aebfc3', 1.5)
  text(
    54,
    1164,
    index === 10 || index === 12
      ? '来源  /  独立 Git 证据 · 代号见 data/references.json'
      : '依据  /  1ac8029 · 95 文件 · 72eaf861…e98d  /  测绘 966825b',
    16,
    grey,
    500,
  )
  text(1746, 1164, note, 17, ink, 500, 'end')
  put('</g></svg>')
  assert(!/undefined|NaN|Infinity/.test(output))
  const name = serial(index) + '-' + names[index - 1] + '.svg'
  if (checkOnly)
    assert.equal(readFileSync(root + 'drawings/' + name, 'utf8') === output, true, name + ' differs')
  else writeFileSync(root + 'drawings/' + name, output)
  console.log(name, Buffer.byteLength(output))
}
function legend(x, y, name, c, dash = '', shape = '') {
  if (shape === 'buffer') bar([x + 16, y - 6], 9)
  else if (shape === 'switch') diamond([x + 16, y - 6], 8)
  else if (shape === 'station') disc([x + 16, y - 6], 6, sheet, ink, 3)
  else rule(x, y - 6, x + 32, y - 6, c, 5, dash)
  text(x + 46, y, name, 18, ink, 500)
}
function project(box, bounds) {
  const [x, y, w, h] = box,
    [x0, z0, x1, z1] = bounds
  const k = Math.min(w / (x1 - x0), h / (z1 - z0)),
    u = x + (w - k * (x1 - x0)) / 2,
    v = y + (h - k * (z1 - z0)) / 2
  const f = ([a, , b]) => [u + (a - x0) * k, v + (b - z0) * k]
  f.scale = k
  f.frame = [u, v, (x1 - x0) * k, (z1 - z0) * k]
  return f
}
function plane(box, bounds, step, small = false) {
  const p = project(box, bounds),
    [l, t, w, h] = p.frame,
    [x0, z0, x1, z1] = bounds
  rect(l, t, w, h, '#fafcfb', '#c3d3d5', 0)
  for (let x = Math.ceil(x0 / step) * step; x < x1 - 1e-6; x += step) {
    const [u] = p([x, 0, 0])
    rule(u, t, u, t + h, x === 0 ? '#a3bdc0' : grid, x === 0 ? 1.7 : 1)
    text(u, t + h + (small ? 19 : 24), x, small ? 13 : 16, grey, 500, 'middle')
  }
  for (let z = Math.ceil(z0 / step) * step; z < z1 - 1e-6; z += step) {
    const [, v] = p([0, 0, z])
    rule(l, v, l + w, v, z === 0 ? '#a3bdc0' : grid, z === 0 ? 1.7 : 1)
    text(l - 9, v + 5, z, small ? 13 : 16, grey, 500, 'end')
  }
  text(l + w + 9, t + h + 4, 'X', small ? 13 : 16, ink, 700)
  text(l - 1, t - 10, 'Z', small ? 13 : 16, ink, 700)
  return p
}
function north(x, y) {
  polygon(
    [
      [x, y - 23],
      [x - 9, y + 8],
      [x, y + 3],
      [x + 9, y + 8],
    ],
    ink,
  )
  text(x, y - 32, 'N', 16, ink, 700, 'middle')
}
function scale(x, y, k, m = 50) {
  for (let j = 0; j < 4; j++) rect(x + (k * m * j) / 4, y, (k * m) / 4, 7, j % 2 ? sheet : ink, ink)
  text(x, y - 6, '0', 14, ink, 500, 'middle')
  text(x + k * m, y - 6, m + ' m', 14, ink, 500, 'middle')
}
function tracks(
  p,
  segs,
  width = 5,
  colour = color,
  dash = (e) => (e.kind === 'quarantined' ? '3 3' : ''),
  haloWidth = 2.4,
) {
  for (const lw of [width + 2 * haloWidth, width])
    for (const e of segs) {
      const ps = e.ps.map((r) => p(axis(r)))
      path(
        ps,
        lw === width ? colour(e) : sheet,
        lw,
        lw === width ? dash(e) : '',
        'data-edge="' + (e.id || e.key) + '"',
      )
    }
}
function marker(p, s, r = 6) {
  const xy = p(s.xyz)
  if (s.visibility === 'atlas-disabled') bar(xy, r + 1)
  else if (s.visibility === 'donor' || s.visibility === 'exchange-only')
    rect(xy[0] - r, xy[1] - r, 2 * r, 2 * r, sheet, markColor(s), 1, 'stroke-width="2.6"')
  else disc(xy, r, sheet, markColor(s), 2.8)
}
function pit(p, h) {
  const [a, b] = [p(node(h.low).xyz), p(node(h.high).xyz)]
  for (const pt of [a, b]) {
    disc(pt, 7, sheet, red, 2)
    disc(pt, 2.8, red, red, 0)
  }
}
function labelStations(p, config, sz = 18) {
  for (const [id, [dx, dy, word]] of Object.entries(config)) {
    const s = station(id)
    pin(p(s.xyz), word ?? s.code + '  ' + s.title, dx, dy, markColor(s), sz)
    marker(p, s)
  }
}
function heights(points, layer) {
  return points.filter((e) => e.layer === layer)
}
function axon(box, bounds, yFloor, yCeiling) {
  const [x0, z0, x1, z1] = bounds
  const screen = ([x, y, z]) => [(Math.sqrt(3) * (x + z)) / 2, 0, (z - x) / 2 - y]
  const corners = [x0, x1].flatMap((x) =>
    [z0, z1].flatMap((z) => [yFloor, yCeiling].map((y) => screen([x, y, z]))),
  )
  const xs = corners.map((c) => c[0]),
    ys = corners.map((c) => c[2])
  const view = project(box, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)])
  const p = (v) => view(screen(v)),
    floor = (x, z) => p([x, yFloor, z])
  polygon([floor(x0, z0), floor(x1, z0), floor(x1, z1), floor(x0, z1)], '#f0f6f5', '#acc5c7', 1.3)
  for (let x = x0; x <= x1; x += 50) {
    path([floor(x, z0), floor(x, z1)], x === 0 ? '#90b5bc' : '#cfdddc', x === 0 ? 1.9 : 1)
    const pt = floor(x, z1)
    if (x % 100 === 0) text(pt[0] + 4, pt[1] + 22, 'X ' + x, 15, grey, 500, 'middle')
  }
  for (let z = z0; z <= z1; z += 50) {
    path([floor(x0, z), floor(x1, z)], z === 0 ? '#90b5bc' : '#cfdddc', z === 0 ? 1.9 : 1)
    const pt = floor(x0, z)
    if (z % 100 === 0) text(pt[0] - 9, pt[1] + 18, 'Z ' + z, 15, grey, 500, 'end')
  }
  const origin = floor(x1, z0)
  path([origin, p([x1, yCeiling, z0])], grey, 1.4)
  for (let y = yFloor; y <= yCeiling; y += 20) {
    const [u, v] = p([x1, y, z0])
    rule(u - 5, v, u + 5, v, ink, 1.4)
    text(u - 10, v + 5, 'Y ' + y, 14, grey, 500, 'end')
  }
  p.scale = view.scale
  p.drop = (v) => p([v[0], yFloor, v[2]])
  return p
}
function tripod(x, y) {
  for (const [dx, dy, id, c] of [
    [54, -31, '+X', sea],
    [54, 31, '+Z', copper],
    [0, -62, '+Y', blue],
  ]) {
    rule(x, y, x + dx, y + dy, c, 3)
    disc([x + dx, y + dy], 3.5, c, c, 1)
    text(
      x + dx + (dx === 0 ? 0 : 9),
      y + dy + (dx === 0 ? -10 : 5),
      id,
      16,
      c,
      700,
      dx === 0 ? 'middle' : 'start',
    )
  }
  disc([x, y], 4, sheet, ink)
}
function drop(p, v, c = '#74999c') {
  path([p(v), p.drop(v)], c, 1.15, '4 5')
  disc(p.drop(v), 2, c, c, 1)
}
function stem(x, y, txt, amount, colour) {
  text(x, y, txt, 18, grey)
  text(x, y + 48, amount, 39, colour, 700)
}
if (!checkOnly) mkdirSync(root + 'drawings', { recursive: true })

// 01 — World, equal scales on all three axes.
{
  start(
    1,
    '全世界铁路 · 三维轴测',
    '同一 R8 构建中的中心线、转辙区与竖井。投影重叠处只有经过原接口核对的端口才计接触。',
  )
  panel(52, 166, 1207, 944)
  head(81, 210, '01A   线路与高程')
  const p = axon([104, 234, 1110, 780], [-250, -250, 350, 250], -40, 40)
  for (const s of q.stations) drop(p, s.xyz)
  for (const r of q.sections.filter((x) => x.line === 'F')) drop(p, node('F-' + Math.round(r.from * 1e6)).xyz)
  tracks(
    p,
    pieces.filter((x) => x.line === 'F'),
    5,
  )
  tracks(
    p,
    pieces.filter((x) => x.line !== 'F'),
    4.5,
  )
  for (const h of q.shafts) {
    path(h.axis.map(p), red, 3, '5 4')
    for (const v of h.axis) disc(p(v), 4, sheet, red, 2)
  }
  for (const s of q.stations) marker(p, s, 3.8)
  for (const a of q.switches) diamond(p(a.xyz), 5.5)
  for (const t of ['F-0', 'F-1040450733']) bar(p(node(t).xyz), 6)
  for (const [code, dx, dy, tag] of [
    ['S15', -24, -63, '银岭'],
    ['S17', 42, -92, '银岭换乘站'],
    ['S12', -70, 83, '潮汐廊 · 原井'],
    ['S01', -38, 102, '银月南麓'],
    ['S04', 72, -37, '镜月湖'],
    ['S05', -58, 105, '栖月西岸'],
    ['S09', 52, -78, '溪风村'],
  ]) {
    pin(p(station(code).xyz), tag, dx, dy, ink, 18)
  }
  pin(p(node('F-1040450733').xyz), 'Forge 封端', 44, 49, plum)
  pin(p(node('I-0').xyz), '玉谷联络', 97, 79, blue)
  pin(p(q.shafts[0].axis[1]), '草甸升降台', 42, 53, red)
  tripod(148, 988)
  scale(1008, 1045, p.scale, 100)
  text(
    81,
    1081,
    '等轴测 · 三轴同比例     /     底面 Y = −40 m     /     网格 50 m     /     垂线只辅助读高',
    17,
    grey,
  )
  panel(1280, 166, 468, 944)
  head(1308, 211, '01B   测量口径')
  stem(1309, 263, '固定段名义中心线（m）', format(q.tally.ledger.all.fixed), ink)
  stem(1309, 372, '岔位去重后工程轴线（m）', format(q.tally.singleSlotAxisM), sea)
  note(1309, 461, ['含封闭工程，排除升程与活动台轨。', '实际连续通车里程仍待同版验证。'], 29, 18)
  row(1309, 545, '站位   /   原图站标', '17   /   11')
  row(1309, 598, '道岔   /   升降设备', '6   /   2')
  row(1309, 651, '本版已验运行闭环', '0', 414, red)
  head(1308, 719, '01C   阅读图例')
  legend(1309, 763, '银月、玉谷、草甸与北绕回程', sea)
  legend(1309, 802, '镜月至玉谷联络独有区间', blue)
  legend(1309, 841, '银岭线及潮汐上下引线', copper)
  legend(1309, 880, '换乘站场独立轨道', wine)
  legend(1309, 919, '地下 Forge 浅带', bands['L-1'])
  legend(1309, 958, '地下 Forge 深带', bands['L-2'])
  legend(1309, 997, '转辙设备', sun, '', 'switch')
  legend(1519, 997, '井轴', red, '5 4')
  note(1309, 1050, ['地表详图见 02，地下详图见 03–05。', '车场与原井的断点见 08。'], 28, 17)
  finish()
}
// 02 — Surface.
{
  start(
    2,
    '地表 L0 · 平面与站籍',
    '正投影 X–Z。圆点为原图站标，空心方块为宿主站位或独立站场。井口只画落点，禁止按平面投影推断跨层服务。',
  )
  panel(52, 166, 1168, 944)
  const p = plane([107, 211, 1068, 852], [-240, -270, 380, 255], 50)
  tracks(p, heights(pieces, 'L0'), 5)
  for (const s of q.switches.filter((t) => t.xyz[1] > 0)) diamond(p(s.xyz), 6)
  pit(p, q.shafts[0])
  disc(p(node(q.shafts[1].high).xyz), 6, sheet, red, 3)
  bar(p(q.gap.bufferXYZ), 6)
  bar(p(node('M-226614936').xyz), 6)
  labelStations(
    p,
    {
      S15: [-22, -45, 'S15'],
      S14: [-67, -23, 'S14'],
      S13: [-66, 13, 'S13'],
      S16: [-34, 42, 'S16'],
      S17: [61, -35, 'S17  银岭换乘站'],
      S01: [-45, -48],
      S02: [-10, -86],
      S03: [48, -62],
      S04: [72, 13],
      S05: [-57, 44, 'S05  栖月西岸'],
      S06: [-19, -37, 'S06'],
      S07: [18, 54, 'S07'],
      S08: [-61, -58, 'S08'],
      S09: [-42, -83, 'S09'],
      S10: [38, 51, 'S10'],
    },
    17,
  )
  pin(p(node('H-0').xyz), 'H  银岭上口', 63, 38, red, 17)
  pin(p(node('I-0').xyz), '北岔', -72, 54, blue, 17)
  pin(p(node('I-258493038').xyz), '深谷岔', -64, -41, blue, 17)
  pin(p(node('W-0').xyz), 'S43', 32, 42, sun, 17)
  const ip = linePoints('I')[310]
  pin(p(axis(ip)), 'I  联络段  258.493 m', 55, -19, blue, 19)
  const rp = linePoints('R').find((r) => r[1] > 295 && r[3] < 82)
  pin(p(axis(rp)), 'R  北绕回程', -34, -51, colours.R, 18)
  north(1128, 284)
  scale(148, 1020, p.scale, 100)
  panel(1240, 166, 508, 944)
  head(1266, 212, '02B   站位索引')
  const L0 = q.stations.filter((s) => s.layer === 'L0')
  text(1269, 256, '编号', 16, mute, 600)
  text(1340, 256, '站位', 16, mute, 600)
  text(1590, 256, 'Y / m', 16, mute, 600, 'end')
  text(1720, 256, '地图关系', 16, mute, 600, 'end')
  L0.forEach((s, i) => {
    const y = 295 + 36 * i
    if (i % 2 === 0) rect(1263, y - 24, 462, 34, '#f2f7f7')
    text(1269, y, s.code, 18, colours[s.line], 700)
    text(1340, y, s.title, 18)
    text(1590, y, fmt(s.xyz[1]), 18, ink, 500, 'end')
    text(
      1720,
      y,
      s.visibility === 'atlas' ? '原图' : s.visibility === 'donor' ? '宿主' : '站场',
      17,
      markColor(s),
      500,
      'end',
    )
  })
  rule(1265, 839, 1724, 839)
  head(1266, 883, '02C   原图与施工边界')
  note(
    1267,
    923,
    [
      '原图 L0 有 9 个唯一站标。镜月北岸共站',
      '保留原站 ID，不增加站数或换乘权限。',
      '银岭西南的南鞍终端留挡，未接银月。',
      '车场用独立控制器，禁止从车场接井。',
    ],
    30,
    18,
  )
  chip(1266, 1078, '地表去重轴线  ' + format(q.tally.byLevelSingleSlotM.L0) + ' m')
  finish()
}
// 03 / 04 — The same viewport makes the engineering layer change explicit.
const cuts = q.nodes.filter((n) => n.tags.includes('level/Y=-18'))
const rowsF = q.sections.filter((x) => x.line === 'F')
const forgeKnots = rowsF.map((s) => node('F-' + Math.round(s.from * 1e6)))
const forgeEnds = [node('F-0'), node('F-1040450733')]
for (const [i, layer] of [
  [3, 'L-1'],
  [4, 'L-2'],
]) {
  const shallow = i === 3,
    c = bands[layer],
    entries = heights(pieces, layer)
  start(
    i,
    shallow ? '地下 L−1 · 浅层工程带' : '地下 L−2 · 深层工程带与潮汐廊',
    '两张地下图共用坐标窗。F 线按实测 Y = −18 m 切分，A–D 为同一中心线的四个跨带位置。切点均无道岔、站台或换乘权。',
  )
  panel(52, 166, 1170, 944)
  const p = plane([110, 212, 1074, 845], [-250, -240, 225, 135], 50)
  tracks(p, entries, 6)
  for (const [j, n] of forgeKnots.entries()) {
    if (j === 0 || n.xyz[1] >= -18 !== shallow) continue
    const a = p(n.xyz)
    disc(a, 6, sheet, c, 3)
    if (shallow || ![3, 6].includes(j))
      pin(a, '区' + serial(j + 1), j === 7 ? -33 : 27, j % 2 === 0 ? 31 : -34, c, 16)
  }
  for (const [j, n] of cuts.entries()) {
    const a = p(n.xyz)
    const [dx, dy] = [
      [-48, 42],
      [-45, 66],
      [26, -60],
      [-48, 47],
    ][j]
    pin(a, 'ABCD'[j], dx, dy, ink, 20)
    badge(a, 'ABCD'[j], c)
  }
  north(1130, 315)
  scale(1010, 1005, p.scale, 50)
  if (shallow) {
    const pA = p(axis(linePoints('F').find((a) => a[0] > 137))),
      pB = p(axis(linePoints('F').find((a) => a[0] > 456)))
    pin(pA, '浅带 01   /   138.564 m', -96, 114, c, 19)
    pin(pB, '浅带 02   /   68.344 m', 86, 106, c, 19)
    head(158, 424, '分层读图')
    note(
      158,
      465,
      ['A 至 B、C 至 D 是两段浅层轴线。', 'B 至 C 低于 −18 m，续见图 04。', '空白保留原图比例，未补画连接。'],
      32,
      19,
    )
    legend(158, 627, 'F  工程分带轨线', c)
    legend(158, 670, '区 03 / 06  工程分区桩', ink, '', 'station')
    note(158, 875, ['原图 L−1 无固定铁路站标。', '原井升降途中可显示动态车位。'], 32, 18)
  } else {
    for (const [k, n] of forgeEnds.entries()) {
      const a = p(n.xyz)
      pin(a, k ? 'F 终端挡架' : 'F 起端挡架', k ? 68 : -12, k ? -39 : -66, plum, 17)
      bar(a)
    }
    for (const s of q.stations.filter((x) => x.layer === 'L-2')) marker(p, s)
    diamond(p(node('B-0').xyz), 6)
    pin(p(node(q.shafts[1].low).xyz), '潮汐井下口', -55, 29, copper)
    disc(p(node(q.shafts[1].low).xyz), 7, sheet, red, 2.8)
    pin(p(station('S11').xyz), '沉星廊 · 停用', -60, -66, red, 16)
    pin(p(station('S12').xyz), '潮汐廊', 20, -64, copper, 17)
  }
  panel(1242, 166, 506, 944)
  head(1268, 211, serial(i) + 'B   工程里程')
  stem(1270, 263, 'Forge 本层中心线（m）', format(q.tally.forgeLevels[layer], 6), c)
  row(1270, 361, '原井固定段及单一岔位', shallow ? '0.000 m' : '37.308308 m', 448, copper)
  row(1270, 411, '本层去重工程轴线', format(q.tally.byLevelSingleSlotM[layer], 6) + ' m', 448, c)
  head(1268, 473, '跨带桩号与平面坐标')
  for (const [x, t] of [
    [1270, '点'],
    [1444, 's / m'],
    [1580, 'X / m'],
    [1715, 'Z / m'],
  ])
    text(x, 517, t, 16, grey, 600, x === 1270 ? 'start' : 'end')
  cuts.forEach((n, j) => {
    const y = 559 + 45 * j
    badge([1283, y - 7], 'ABCD'[j], c)
    for (const [x, t] of [
      [1444, n.sM],
      [1580, n.xyz[0]],
      [1715, n.xyz[2]],
    ])
      text(x, y, fmt(t), 18, ink, 500, 'end')
    rule(1268, y + 13, 1718, y + 13)
  })
  head(1268, 781, '边界说明')
  note(
    1270,
    824,
    shallow
      ? [
          '分层切点按原位保留，图上相距最远的',
          '两段仍可沿封闭工程中心线复查。',
          '工程分带不改玩家所在层，不给站点',
          '或列车授予路线。',
        ]
      : [
          'F 线端头与潮汐廊分属不同工程。',
          'F 线两端均保留实体挡架。',
          '沉星廊仍有原图站标，R8 原井车的',
          '五个停站中没有本站。',
        ],
    32,
    18,
  )
  chip(1269, 1005, 'Forge  /  10 区段  ·  封闭实体', c)
  text(1270, 1063, '仅核对原生资料分带  /  c610305', 17, mute, 500)
  finish()
}

// 05 — Underground only. Both engineering layers form one closed-to-service alignment.
{
  start(
    5,
    '地下 Forge · 三维轴测与分区',
    'F 线按原十个施工区段绘制，颜色随分带切换。垂线自区段起点投至同一基准面，端部挡架保留。',
  )
  panel(52, 166, 1129, 944)
  head(81, 214, '05A   封闭工程  /  1,040.450733 m')
  const p = axon([99, 270, 1010, 666], [-250, -250, 200, 150], -40, 0)
  for (const n of [...forgeKnots, forgeEnds[1]]) drop(p, n.xyz)
  tracks(
    p,
    pieces.filter((x) => x.line === 'F'),
    6,
  )
  for (const [j, n] of forgeKnots.entries()) {
    const a = p(n.xyz),
      c = bands[n.xyz[1] >= -18 ? 'L-1' : 'L-2']
    const [dx, dy] = [
      [-35, -63],
      [-45, -53],
      [-36, -59],
      [57, -62],
      [45, -47],
      [60, 60],
      [-38, 70],
      [-51, -53],
      [-70, -23],
      [32, 62],
    ][j]
    pin(a, '区 ' + serial(j + 1) + '   /   ' + fmt(n.xyz[1], 1), dx, dy, c, 17)
    if (j) disc(a, 6, sheet, c, 3)
  }
  for (const [j, n] of cuts.entries()) badge(p(n.xyz), 'ABCD'[j], ink)
  const end = p(forgeEnds[1].xyz)
  pin(end, '终端  /  −30.0', 47, 30, plum, 18)
  for (const n of forgeEnds) bar(p(n.xyz), 8)
  tripod(122, 938)
  legend(296, 971, 'L−1 浅带', bands['L-1'])
  legend(506, 971, 'L−2 深带', bands['L-2'])
  legend(716, 971, '两端挡架', red, '', 'buffer')
  badge([936, 965], 'A', ink)
  text(961, 971, '分带交点', 18, ink, 500)
  note(
    82,
    1030,
    [
      '等轴测    /    底面 Y = −40 m    /    标注为区段起点与 Y 标高。',
      '跨带点的精确桩号见图 03–04，坡度、横滚及标高变化见图 06。',
    ],
    31,
    18,
  )
  scale(929, 1052, p.scale, 100)
  panel(1202, 166, 546, 944)
  head(1230, 214, '05B   施工区段')
  for (const [x, t] of [
    [1232, '区'],
    [1414, '始桩 s / m'],
    [1560, '段长 / m'],
    [1715, '起点 Y / m'],
  ])
    text(x, 264, t, 17, grey, 600, x === 1232 ? 'start' : 'end')
  rowsF.forEach((section, j) => {
    const n = forgeKnots[j],
      y = 304 + j * 46
    if (j % 2 === 0) rect(1226, y - 29, 497, 43, '#f3f8f8')
    text(1232, y, serial(j + 1), 20, bands[n.xyz[1] >= -18 ? 'L-1' : 'L-2'], 700)
    for (const [x, v] of [
      [1414, section.from],
      [1560, section.to - section.from],
      [1715, n.xyz[1]],
    ])
      text(x, y, fmt(v), 19, ink, 500, 'end')
  })
  rule(1227, 742, 1724, 742)
  head(1231, 794, '05C   几何控制值')
  row(1230, 842, '最小平面半径', fmt(f.planRadiusM) + ' m', 486)
  row(1230, 899, '最小竖曲线半径', fmt(f.verticalRadiusM) + ' m', 486)
  row(1230, 956, '最大绝对纵坡', fmt(f.absGradePct) + ' %', 486)
  row(1230, 1013, '最大绝对横滚', fmt(f.absBankDeg, 2) + '°', 486)
  text(1231, 1072, '以上为离散估计，采样间隔 ≤ 0.02 m。', 17, grey)
  finish()
}
const forgeSamples = read('forge-profile')
const near = (series, s) => series.reduce((a, b) => (Math.abs(a[0] - s) <= Math.abs(b[0] - s) ? a : b))
function chart(box, L, yMin, yMax, ns, ny, labels = true) {
  const [u, v, w, h] = box
  const x = (s) => u + (s * w) / L,
    y = (a) => v + ((yMax - a) * h) / (yMax - yMin)
  rect(u, v, w, h, '#fafcfb', '#d0dfe1', 1)
  for (let s = 0; s < L; s += ns) {
    rule(x(s), v, x(s), v + h, grid, 1)
    if (labels && ((L - s) * w) / L > 53) text(x(s), v + h + 25, s, 16, grey, 500, 'middle')
  }
  if (labels) text(x(L), v + h + 25, fmt(L, 2), 16, ink, 600, 'middle')
  for (let z = Math.ceil(yMin / ny) * ny; z <= yMax; z += ny) {
    rule(u, y(z), u + w, y(z), z === 0 ? '#99b5be' : grid, z === 0 ? 1.8 : 1)
    text(u - 12, y(z) + 5, z, 16, grey, 500, 'end')
  }
  return {
    x,
    y,
    point: ([s, a]) => [x(s), y(a)],
    unit: (yMax - yMin) / h,
    ratio: (h * L) / (w * (yMax - yMin)),
  }
}
function alignmentY(g, segs, width = 5, colour = color) {
  for (const e of segs)
    path(
      e.ps.map(([s, , y]) => g.point([s, y])),
      colour(e),
      width,
      e.kind === 'quarantined' ? '4 4' : '',
      'data-profile="' + e.id + '"',
    )
}
// 06 — The y values are centreline elevations. There is no synthetic ground cover.
{
  start(
    6,
    'Forge · 全长纵断面',
    '纵轴为原中心线的世界 Y、切线纵坡和横滚角，三图共用弧长桩号 s。地表覆土及净空资料未纳入，图示不构成限速或安全认证。',
  )
  panel(52, 166, 1696, 944)
  head(83, 212, '06A   中心线标高 Y / m')
  const l = part('F'),
    m = l.metrics,
    L = l.lengthM,
    a = chart([146, 286, 1522, 315], L, -40, -10, 100, 5, false)
  text(463, 212, '纵向放大 ' + fmt(a.ratio, 2) + ' 倍', 17, grey, 500)
  legend(913, 212, '浅带 L−1', bands['L-1'])
  legend(1117, 212, '深带 L−2', bands['L-2'])
  legend(1318, 212, 'Y = −18 m', grey, '5 5')
  for (const [i, s] of rowsF.entries()) {
    const x = a.x(s.from),
      n = a.x(s.to)
    rect(x, 244, n - x, 28, i % 2 ? '#e3eded' : '#d2e2e4', sheet)
    text((x + n) / 2, 264, '区 ' + serial(i + 1), 16, grey, 600, 'middle')
    if (i) rule(x, 273, x, 601, '#aabfc5', 1, '4 4')
  }
  rule(a.x(0), a.y(-18), a.x(L), a.y(-18), grey, 1.5, '6 5')
  alignmentY(
    a,
    pieces.filter((e) => e.line === 'F'),
  )
  for (const [j, n] of cuts.entries()) badge(a.point([n.sM, -18]), 'ABCD'[j], ink)
  const pts = linePoints('F'),
    lo = pts.reduce((a, b) => (a[2] < b[2] ? a : b)),
    hi = pts.reduce((a, b) => (a[2] > b[2] ? a : b))
  pin(a.point([lo[0], lo[2]]), '低点  ' + fmt(m.minY) + ' m', 86, -153, bands['L-2'])
  pin(a.point([hi[0], hi[2]]), '高点  ' + fmt(m.maxY) + ' m', 13, 161, bands['L-1'])
  pin(
    a.point([m.planRadiusS, near(pts, m.planRadiusS)[2]]),
    '平曲线 Rmin  ' + fmt(m.planRadiusM) + ' m',
    46,
    171,
    blue,
    17,
  )
  const b = chart([146, 674, 1522, 136], L, -20, 20, 100, 10, false)
  const c = chart([146, 883, 1522, 126], L, -15, 15, 100, 10)
  head(83, 647, '06B   纵坡 / %')
  text(
    559,
    647,
    '沿里程增长方向     ' + fmt(m.signedGradeRange[0]) + ' 至 +' + fmt(m.signedGradeRange[1]) + ' %',
    18,
    grey,
    500,
  )
  head(83, 858, '06C   横滚 / °')
  text(303, 858, '正值表示本图局部 +R 侧下降。典型横断面见图 07。', 18, grey, 500)
  for (const [dim, g, col] of [
    [0, b, blue],
    [1, c, wine],
  ]) {
    const pts = forgeSamples.series.map((v, k) => g.point([k * forgeSamples.stationStepM, v[dim] / 100]))
    path(pts, col, 3.1)
  }
  const cp = q.crossSection
  for (const [s, v, g, col, label] of [
    [m.gradeS, m.gradePct, b, blue, 's = ' + fmt(m.gradeS) + '   /   +' + fmt(m.gradePct) + ' %'],
    [cp.sM, cp.bankDeg, c, wine, 's = ' + fmt(cp.sM) + '   /   +12°'],
  ]) {
    const [x, y] = g.point([s, v])
    rule(x, y, x, g === b ? 656 : 864, col, 1.3, '4 5')
    disc([x, y], 5, sheet, col, 2.7)
    halo(x + 16, g === b ? 662 : 868, label, 17, col)
  }
  text(1671, 1076, '中心线桩号 s / m', 17, grey, 600, 'end')
  text(
    86,
    1076,
    '纵坡 = 100 × dY / √(dX² + dZ²)     ·     曲线每 ≤ 0.5 m 取样一次     ·     极值采用 ≤ 0.02 m 精查',
    17,
    grey,
    500,
  )
  finish()
}

// 07 — Actual cuboid/plane intersections, no invented vehicle or clearance contour.
{
  const section = read('forge-section'),
    cut = q.crossSection
  start(
    7,
    'Forge · 横滚与轨头横断面',
    '区 05，s = ' +
      fmt(cut.sM, 6) +
      ' m。切平面垂直于原线切向。轨头、轨枕、道床和围护轮廓均来自原安装器输出的长方体与切平面的交线。',
  )
  panel(52, 166, 914, 944)
  head(82, 213, '07A   衬砌与轨道  /  局部正投影')
  const col = {
    roof: '#63848c',
    wall: '#799ba1',
    steel: '#195279',
    tie: '#956751',
    footing: '#aabac0',
    roadbed: '#94a9af',
    bed: '#84918a',
    fastener: '#355162',
  }
  const rot = (cut.bankDeg * Math.PI) / 180
  const r = (u, v) => [u * Math.cos(rot) + v * Math.sin(rot), v * Math.cos(rot) - u * Math.sin(rot)]
  function paint(p, big = false) {
    for (const k of ['footing', 'roadbed', 'bed', 'wall', 'roof', 'tie', 'fastener', 'steel']) {
      if (big && !['steel', 'tie', 'fastener'].includes(k)) continue
      for (const a of section.parts.filter((x) => x.kind === k))
        polygon(a.points.map(p), col[k], big ? ink : sheet, big ? 1.05 : 0.6)
    }
  }
  const p = ([x, y]) => [499 + 106 * x, 738 - 106 * y]
  paint(p)
  path([p([-3.63, 0]), p([3.8, 0])], grey, 1.4, '5 6')
  path([p(r(-3.4, 0)), p(r(3.4, 0))], wine, 2, '6 4')
  path([p(r(0, -2.0)), p(r(0, 4.1))], ink, 1.3, '4 5')
  disc(p([0, 0]), 5, sheet, ink)
  const arc = Array.from({ length: 21 }, (_, i) =>
    p([1.85 * Math.cos((i * rot) / 20), -1.85 * Math.sin((i * rot) / 20)]),
  )
  path(arc, wine, 3)
  halo(716, 767, '+12°', 21, wine)
  halo(842, 725, '水平', 17, grey)
  pin(p(r(-2.4, 1.35)), '侧墙', -71, -42, ink)
  pin(p(r(0.8, 3.58)), '顶板', 102, -54, ink)
  pin(p(r(-1.84, -1.42)), '基础', -65, 65, ink)
  pin(p(r(1.72, -0.78)), '道床下承层', 105, 96, ink)
  pin(p(r(-0.53, 0.206)), '轨头详见 07B', -47, -96, blue)
  scale(118, 324, 106, 1)
  note(
    83,
    1000,
    [
      '按安装描述测得 ' +
        format(section.registeredBoxes, 0) +
        ' 个构件盒，切平面在本地窗口内交到 ' +
        section.parts.length +
        ' 个。',
      '相邻板块留有搭接，重叠轮廓按实保留。图纸未进行净空或行车核准。',
      '局部原点与世界中心线重合，图面横轴为未滚转的水平右轴。',
    ],
    31,
    17,
  )
  panel(986, 166, 762, 944)
  head(1016, 213, '07B   双轨头  /  同一切面放大')
  text(1017, 255, '只放大钢轨、扣件与轨枕，蓝点为名义轨顶中心。', 18, grey)
  const p2 = ([x, y]) => [1367 + 373 * x, 537 - 373 * y]
  paint(p2, true)
  const tops = section.nominalHeads.map(p2)
  path(tops, blue, 1.35, '5 4')
  for (const [j, t] of tops.entries()) {
    const h = ((j ? 1 : -1) * cut.gaugeM) / 2
    path([t, p2(r(h, 0.46))], blue, 1.4)
    disc(t, 4.5, sheet, blue, 2.5)
    const a = p2(r(h, 0.42))
    path([p2(r(h - 0.012, 0.392)), p2(r(h + 0.012, 0.448))], blue, 2.8)
    if (!j) halo(t[0] - 20, t[1] - 28, '−R', 17, blue, 'end')
    else halo(t[0] + 32, t[1] - 13, '+R', 17, blue)
  }
  path([p2(r(-0.53, 0.42)), p2(r(0.53, 0.42))], blue, 1.5)
  const d = p2(r(0, 0.42))
  halo(d[0], d[1] - 14, '1.060 m', 20, blue, 'middle')
  path([p2([-0.86, 0]), p2([0.86, 0])], grey, 1.1, '6 5')
  scale(1032, 628, 373, 0.5)
  rule(1015, 660, 1718, 660)
  head(1017, 705, '07C   世界坐标 X  /  Y  /  Z')
  for (const [i, t] of ['中心线', '−R 轨顶', '+R 轨顶'].entries()) {
    const y = 750 + i * 40,
      pt = i ? cut.heads[i - 1] : cut.origin
    text(1018, y, t, 18, i ? blue : ink, 700)
    pt.forEach((v, j) => text(1320 + j * 195, y, fmt(v, 6), 19, ink, 500, 'end'))
  }
  row(1018, 887, '轨顶高差   /   世界 Y（+R 减 −R）', fmt(cut.deltaYM, 6) + ' m', 696, wine)
  row(
    1018,
    935,
    '轨顶高差   /   图面竖轴',
    fmt(section.nominalHeads[1][1] - section.nominalHeads[0][1], 6) + ' m',
    696,
    blue,
  )
  note(
    1018,
    988,
    [
      '两值的差异来自纵坡，世界高差已计入轨面俯仰。',
      '1.060 m 为两轨中心距。名义轨顶距中心线局部法向 0.206 m。',
      '原钢轨截面用三块钢件表示，搭接位置可同时切到两套。',
    ],
    32,
    18,
  )
  finish('原安装器构件描述   /   未启动物理世界   /   无净空授权')
}

// 08 — Separate panes and coordinate systems; no path between the donor and the receiver.
{
  start(
    8,
    '银岭与潮汐 · 原井和车场断点',
    '两套车辆使用独立控制器。高口外驶出属于原井车，车场仅见矿车空载召车。各图独立比例，竖井仅标轴心及停靠位。',
  )
  panel(52, 166, 680, 944)
  head(82, 213, '08A   地表 L0  /  车场与上引线')
  const p = plane([109, 257, 583, 769], [-109, -232, -42, -142], 10, true)
  north(660, 335)
  tracks(
    p,
    pieces.filter((e) => ['Y', 'P', 'D', 'K', 'E', 'H'].includes(e.line)),
    5,
  )
  for (const [k, dx, dy, t, c] of [
    ['K-8886921', -47, -22, 'K  矿车库', wine],
    ['E-10739290', 39, 18, 'E  客车线', wine],
    ['P-8000000', -56, -19, 'S17  银岭换乘站', ink],
    ['D-14117256', 53, -44, 'D  客车库', wine],
    ['P-0', 55, 13, '西岔', sun],
    ['P-16000000', 47, -11, '东岔', sun],
    ['H-0', -19, -30, '原井上口', red],
    ['H-4392302', 51, -18, '车停', copper],
    ['H-88642038', -27, -39, '接 M', copper],
    ['Y-5800000', -68, -45, 'Y  端头', wine],
  ]) {
    const a = p(node(k).xyz)
    pin(a, t, dx, dy, c, 17)
    if (k === 'P-0' || k === 'P-16000000') diamond(a, 7)
    else if (k === 'P-8000000') marker(p, station('S17'), 7)
    else disc(a, 5, sheet, c, 2.3)
  }
  pin(p(axis(near(linePoints('H'), 34))), 'H  银岭上引线', 57, 14, copper, 17)
  const target = p(q.gap.donorReferenceOnly.xyz)
  bar(p(q.gap.bufferXYZ), 7)
  disc(target, 5, sheet, red, 2)
  const [u, v] = p([-76, 0, -181])
  rect(u, v, p.scale * 10, p.scale * 10, 'none', red, 4, 'stroke-dasharray="6 4" stroke-width="2"')
  pin([u + 10 * p.scale, v + 8 * p.scale], '详见 08D', 58, 45, red)
  scale(142, 988, p.scale, 10)
  text(83, 1080, '车场空载召车由 K 经东岔至 P，净行程 16.886921 m。', 18, grey, 500)
  panel(750, 166, 460, 496)
  head(778, 213, '08B   地下 L−2  /  潮汐廊')
  const l = plane([810, 257, 365, 343], [-112, -205, -80, -168], 5, true)
  tracks(
    l,
    pieces.filter((e) => ['B', 'T'].includes(e.line)),
    5.5,
  )
  labelStations(l, { S11: [-23, -40, 'S11 停用'], S12: [26, -37, 'S12'] }, 16)
  const b = l(node('B-0').xyz)
  pin(b, '潮汐岔', 36, 40, sun, 17)
  diamond(b, 7)
  const low = l(node(q.shafts[1].low).xyz)
  pin(low, '原井下口', 47, -19, red, 17)
  disc(low, 6, sheet, red, 2.4)
  pin(l(axis(near(linePoints('B'), 15))), 'B', -42, 18, copper)
  scale(1080, 493, l.scale, 5)
  panel(750, 679, 460, 431)
  head(778, 723, '08C   原井标高  /  同一轴心')
  const h = q.shafts[1],
    rise = q.evidence.shaft
  const shaftY = (y) => 949 - (y + 25.936) * 2.38
  const [lo, hi] = h.axis.map((a) => shaftY(a[1]))
  rule(820, lo, 820, hi, red, 2.7, '5 5')
  for (const [a, yy, lab] of [
    [0, lo, '低台'],
    [1, hi, '高台'],
  ]) {
    rule(795, yy, 845, yy, copper, 6)
    disc([820, yy], 6, sheet, red, 2)
    text(868, yy + 6, lab + '  Y  ' + fmt(h.axis[a][1], 6) + ' m', 18, ink, 600)
  }
  text(868, 860, '实升  ' + fmt(rise.reportedRiseM, 6) + ' m', 20, red, 700)
  text(868, 895, '3,019 步    /    带针移动 0', 17, grey)
  note(
    778,
    1002,
    [
      '轴心 X ' + fmt(h.axis[0][0], 4) + '     Z ' + fmt(h.axis[0][2], 4),
      '车台长 5.55 m，井轴不计入轨道。',
      '高口外净驶出 4.392302 m，下降未验。',
    ],
    31,
    17,
  )
  panel(1228, 166, 520, 944)
  head(1257, 213, '08D   归档断点  /  无接轨')
  const detail = plane([1296, 260, 412, 413], [-76, -181, -66, -171], 2, true)
  put(
    '<defs><clipPath id="yard"><rect x="' +
      detail.frame[0] +
      '" y="' +
      detail.frame[1] +
      '" width="' +
      detail.frame[2] +
      '" height="' +
      detail.frame[3] +
      '"/></clipPath></defs><g clip-path="url(#yard)">',
  )
  tracks(
    detail,
    pieces.filter((e) => ['Y', 'D', 'H'].includes(e.line)),
    6,
  )
  put('</g>')
  const a = detail(q.gap.donorReferenceOnly.xyz),
    g = detail(q.gap.bufferXYZ),
    t = detail(q.gap.referenceEnd)
  pin(a, 'H  s = 58.4', -112, 42, copper, 17)
  disc(a, 7, sheet, copper, 3)
  pin(g, '挡架  s = 5.44', 86, 22, red)
  bar(g, 9)
  pin(t, 's = 5.8', -44, -51, red, 17)
  disc(t, 4, sheet, red, 2)
  const end = detail(node('Y-5000000').xyz)
  pin(end, 's = 5.0', 62, 58, wine, 17)
  disc(end, 5, sheet, wine, 2)
  scale(1512, 294, detail.scale, 2)
  halo(1653, 571, 'D', 17, wine)
  chip(1256, 748, '0–5.8 m   /   NO-GO   ·   新轨 0 m', red)
  note(
    1257,
    802,
    [
      'H 线的 58.4 m 处只作参考。Y 线从',
      '5.0 m 起有既有短端，0 至 5.0 m 不补线。',
      '挡架保留，5.0–5.8 m 排除于轴线总计。',
    ],
    32,
    18,
  )
  rule(1257, 896, 1715, 896)
  text(1257, 937, '挡架中心  /  Y 线  s = 5.44 m', 18, ink, 600)
  text(
    1257,
    975,
    'X   ' + fmt(q.gap.bufferXYZ[0], 6) + '      Y   ' + fmt(q.gap.bufferXYZ[1], 6),
    18,
    grey,
    500,
  )
  text(1257, 1009, 'Z   ' + fmt(q.gap.bufferXYZ[2], 6), 18, grey, 500)
  text(1257, 1067, '跨车授权 0    /    车场入井 HOLD', 19, red, 700)
  finish('原井回执 1ac8029    /    车场回执 ef75f30    /    分车分次统计')
}

// 09 — Four independent local chainages. Kept in the source direction.
{
  start(
    9,
    '地表重点纵断面 · 回程与银岭',
    '横轴为各线本地弧长 s，纵轴为标高 Y，单位 m。空心标记为站址或控制桩。各纵断面独立取尺，联络线只画独有区间。',
  )
  const config = [
    ['R', 5, 25, 50, 5],
    ['I', 0, 15, 25, 5],
    ['M', 15, 35, 25, 5],
    ['H', 27, 36, 10, 3],
  ]
  for (const [i, [id, min, max, ns, ny]] of config.entries()) {
    const y = 166 + i * 238,
      l = part(id),
      m = l.metrics,
      L = l.lengthM,
      c = colours[id]
    panel(52, y, 1696, 225)
    head(80, y + 42, '09' + 'ABCD'[i] + '   ' + id + '   /   ' + l.title)
    const g = chart([133, y + 68, 1080, 112], L, min, max, ns, ny)
    const lines = pieces.filter((e) => e.line === id)
    alignmentY(g, lines, 4.2)
    const pts = linePoints(id),
      assets = {
        R: [
          [0, '栖月端'],
          [q.shared.donors[1][1], '深谷岔'],
          [L, '西支端'],
        ],
        I: [
          [0, '北岔'],
          [L, '深谷岔'],
        ],
        M: q.stations.filter((s) => s.line === 'M').map((s) => [s.sM, s.code]),
        H: [
          [0, '高口'],
          [4.392302, '车停'],
          [58.4, '参考桩'],
          [L, '接 M'],
        ],
      }
    for (const [s, tag] of assets[id]) {
      const a = near(pts, s),
        pt = g.point([a[0], a[2]]),
        dy = pt[1] - y < 104 ? 36 : -26
      const dx = tag === '高口' ? 12 : tag === '车停' ? 27 : s === 0 ? 28 : 0
      rule(pt[0], pt[1], pt[0] + dx, pt[1] + dy * 0.67, grey, 1.2)
      disc(pt, 5, sheet, c, 2.5)
      halo(pt[0] + dx, pt[1] + dy, tag, 16, ink, 'middle')
    }
    text(1213, y + 38, '纵向放大 ' + fmt(g.ratio, 2) + ' 倍    /    s →', 16, grey, 600, 'end')
    rule(1277, y + 27, 1277, y + 196)
    text(1307, y + 42, fmt(L, 6) + ' m', 24, c, 700)
    text(1307, y + 88, '最大绝对纵坡', 17, grey)
    text(1707, y + 88, fmt(m.gradePct) + ' %', 20, ink, 700, 'end')
    text(1307, y + 128, '最小平面半径', 17, grey)
    text(1707, y + 128, fmt(m.planRadiusM) + ' m', 20, ink, 700, 'end')
    text(
      1307,
      y + 178,
      [
        '历史首环反向用 R，S43 西口保挡。',
        '另有 140.223279 m 借线，不重复计量。',
        '南鞍端保留挡架，独立接线见图 10。',
        '上口至 M 线，H 参考桩无车场接入。',
      ][i],
      17,
      grey,
    )
  }
  finish('测量按原线正向   /   高差未折算成行车距离')
}
// 10 — Independent references do not share nodes, kilometres or safety results.
{
  start(
    10,
    '独立构建与模板 · 仅供对照',
    '各窗显示各自 X–Z 平面及世界标高范围。坐标相近、平面交叠和单线实测均不赋予 R8 新增里程或运营资格。',
    '独立来源  /  各自验收',
  )
  const config = {
    A: [
      [-152, -160, -25, -32],
      40,
      'c524746  /  80 文件候选',
      ['独有延长 175.200149 m。', '另有 15.117783 m 复用。', '含旧站单向 197.51793 m。'],
    ],
    X: [
      [64, -41, 89, -18],
      5,
      '92b6a57  /  独立双端',
      ['浮岛湾东端，独立封口。', '不接入 R8 的银月主线。', '不重复计西端试验。'],
    ],
    Z: [
      [-70, -170, -36, -136],
      10,
      'ee13693  /  独立原生',
      ['投影相距约 2.393 mm。', '上下高差 7.658769 m。', '交叠点无换乘，横滚约 14°。'],
    ],
    Q: [
      [-193, -105, -37, 68],
      50,
      '143fba2  /  独立原生',
      ['两站间原生往返。', '两端各留 8 m。', '未接入全世界地图。'],
    ],
    V: [
      [249, 101, 281, 133],
      10,
      'hillside  /  模板',
      ['坡上至坡下。', '仅核几何及站籍。', '装入 R8 的证据缺失。'],
    ],
    U: [
      [327, 54, 357, 84],
      10,
      'shore-span  /  模板',
      ['南岸与北岸。', '仅核几何及站籍。', '装入 R8 的证据缺失。'],
    ],
  }
  for (const [i, id] of ['A', 'Z', 'Q', 'X', 'V', 'U'].entries()) {
    const x = 52 + (i % 3) * 572,
      y = 166 + Math.floor(i / 3) * 476
    const l = ref.lines.find((t) => t.id === id),
      [bounds, ds, commit, notes] = config[id],
      c = colours[id]
    panel(x, y, 552, 460)
    head(x + 24, y + 47, id + '   /   ' + l.title)
    const p = plane([x + 58, y + 110, 225, 230], bounds, ds, true)
    const items = candidates.filter((e) => e.line === id)
    tracks(p, items, 4.4, (e) => (id === 'Z' ? bands[e.layer] : c))
    const pts = linePoints(id, items)
    disc(p(axis(pts[0])), 5, sheet, c, 2.8)
    const end = p(axis(pts.at(-1)))
    rect(end[0] - 4, end[1] - 4, 8, 8, c, c)
    for (const s of l.stops) disc(p(s.xyz), 4, sheet, ink, 2)
    if (id === 'Z') diamond(p(ref.otherEvidence.spiral.upperXYZ), 7, sheet, red)
    const col = x + 310
    text(col, y + 119, fmt(l.lengthM, 6) + ' m', 22, c, 700)
    text(col, y + 164, 'Y    ' + fmt(l.metrics.minY, 2) + ' 至 ' + fmt(l.metrics.maxY, 2), 16, ink, 500)
    text(col, y + 201, '最大纵坡    ' + fmt(l.metrics.gradePct, 2) + ' %', 16, ink, 500)
    note(col, y + 250, notes, 32, 16, grey)
    rule(x + 26, y + 388, x + 525, y + 388)
    text(x + 28, y + 430, commit, 18, c, 600)
    text(x + 521, y + 430, '北 ↑', 17, grey, 600, 'end')
  }
  finish('空心圆为起点或车站   /   实心方为终点   /   红菱形为螺旋分层对照点')
}
// 11 — Primary key crosswalk.
{
  start(
    11,
    '站位与设备 · 世界坐标索引',
    '站位沿原始线路桩号列示。地图可见性与停站权限分列核查，站位或道岔的出现均不代表开放乘车。',
  )
  panel(52, 166, 1083, 944)
  head(80, 212, '11A   站位   /   按原始站 ID 去重')
  for (const [x, t, left] of [
    [82, '编号', 1],
    [155, '名称', 1],
    [361, '线', 1],
    [500, 's'],
    [656, 'X'],
    [784, 'Y'],
    [940, 'Z'],
    [1105, '身份'],
  ])
    text(x, 263, t, 17, grey, 600, left ? 'start' : 'end')
  for (const [j, s] of q.stations.entries()) {
    const y = 307 + 43 * j,
      c = colours[s.line]
    if (j % 2 === 0) rect(75, y - 29, 1037, 40, '#f2f7f7')
    text(82, y, s.code, 19, c, 700)
    text(155, y, s.title, 18, ink, 600)
    text(361, y, s.line, 18, c, 700)
    for (const [i, n] of [s.sM, ...s.xyz].entries())
      text([500, 656, 784, 940][i], y, fmt(n, 4), 18, ink, 500, 'end')
    const tag = { atlas: '原图', 'atlas-disabled': '原图 · 停用', donor: '宿主', 'exchange-only': '独立车场' }[
      s.visibility
    ]
    text(1105, y, tag, 17, markColor(s), 600, 'end')
  }
  note(
    81,
    1048,
    [
      'S11、S12 位于 L−2，其余站位在 L0。镜月北岸 S03 是联络服务的原址共站。',
      '站 ID、图纸编号与原始场景名见 data/survey.json。桩号沿各线本地正向。',
    ],
    31,
    17,
  )
  panel(1154, 166, 594, 944)
  head(1181, 212, '11B   6 处道岔原点  /  XYZ')
  for (const [j, s] of q.switches.entries()) {
    const y = 264 + 82 * j
    diamond([1195, y - 6], 8)
    text(1218, y, s.title, 19, ink, 700)
    text(
      1715,
      y,
      [...new Set([node(s.origin).line, ...s.arms.map((a) => a[0])])].join('  /  '),
      17,
      sun,
      700,
      'end',
    )
    text(1218, y + 33, triple(s.xyz, 5), 18, grey, 500)
    rule(1182, y + 49, 1719, y + 49)
  }
  head(1181, 781, '11C   2 座升降设备  /  轴心')
  for (const [j, s] of q.shafts.entries()) {
    const y = 836 + 125 * j
    text(1183, y, s.title, 20, ink, 600)
    text(1713, y, '升程   ' + fmt(s.riseM, 6) + ' m', 19, copper, 700, 'end')
    text(1183, y + 33, 'X  ' + fmt(s.axis[0][0], 5) + '      Z  ' + fmt(s.axis[0][2], 5), 18, grey)
    text(1183, y + 65, 'Y  ' + fmt(s.axis[0][1], 5) + '   至   ' + fmt(s.axis[1][1], 5), 18, grey)
  }
  text(1183, 1078, '两座活动台各 5.55 m，分列于固定轨道之外。', 17, grey)
  finish()
}

// 12 — Use these exact surveyed limits only. The movable deck appears as a symbol,
// never as a sloping chord between two fixed endpoints.
{
  const ring = q.circuit,
    arms = ring.legs
  start(
    12,
    '栖月西岸 · 历史首环复核',
    '依 R8 原线复算历史行程，手动、自动为两份独立回执。方位箭头表示历史行向。R8 两处封口仍受限，本次未新开闭环。',
    '同址几何  /  历史行程',
  )
  panel(52, 166, 1128, 944)
  head(80, 213, '12A   首环平面  /  按原端口截取')
  const p = plane([113, 264, 1024, 670], [64, 48, 366, 245], 25)
  for (const [id, start, end] of arms) {
    if (id === 'deck') continue
    const limited = pieces.filter(
      (e) =>
        e.line === id &&
        node(e.u).sM >= Math.min(start, end) - 1e-6 &&
        node(e.v).sM <= Math.max(start, end) + 1e-6,
    )
    assert(Math.abs(limited.reduce((s, e) => s + e.lengthM, 0) - Math.abs(end - start)) < 1e-6)
    tracks(p, limited, 5.8, () => (id === 'R' ? plum : id === 'W' ? sun : sea))
  }
  function arrow(id, s, reverse = false) {
    const pts = linePoints(id),
      a = p(axis(near(pts, s - 1))),
      b = p(axis(near(pts, s + 1)))
    const o = p(axis(near(pts, s))),
      d = Math.hypot(b[0] - a[0], b[1] - a[1]),
      v = reverse ? -1 : 1
    const u = (v * (b[0] - a[0])) / d,
      w = (v * (b[1] - a[1])) / d
    polygon(
      [
        [o[0] + u * 12, o[1] + w * 12],
        [o[0] - u * 10 - w * 8, o[1] - w * 10 + u * 8],
        [o[0] - u * 10 + w * 8, o[1] - w * 10 - u * 8],
      ],
      id === 'R' ? plum : sea,
      sheet,
      1,
    )
  }
  for (const [id, s, rev] of [
    ['J', 43],
    ['CH', 48],
    ['C', 21],
    ['R', 41, true],
    ['R', 163, true],
    ['R', 316, true],
    ['R', 437, true],
  ])
    arrow(id, s, rev)
  const shaft = q.shafts[0]
  for (const id of [shaft.low, shaft.high]) disc(p(node(id).xyz), 5, sheet, red, 2)
  path([p(node(shaft.low).xyz), p(node(shaft.high).xyz)], red, 2.2, '3 4')
  pin(p(shaft.axis[0]), '升降台  /  另升 19.730 m', 70, 56, red)
  labelStations(
    p,
    {
      S05: [44, 70, 'S05  栖月西岸 · 起终点'],
      S06: [-16, -42, 'S06'],
      S07: [5, -42, 'S07'],
      S08: [-43, -64, 'S08  东草甸'],
    },
    17,
  )
  for (const [id, t, dx, dy] of [
    ['W-9000000', 'R8 西支口', 51, 57],
    ['J-0', 'R8 西岸口', -36, -29],
  ]) {
    const a = p(node(id).xyz)
    pin(a, t, dx, dy, red, 17)
    bar(a, 7)
  }
  const switchA = p(node('W-0').xyz)
  pin(switchA, 'S43', -23, -60, sun)
  diamond(switchA, 8)
  pin(p(axis(near(linePoints('R'), 213))), 'R   北绕回程  /  逆桩号', -51, -76, plum, 18)
  north(1099, 336)
  scale(884, 891, p.scale, 50)
  legend(80, 1005, '原出发区间', sea)
  legend(325, 1005, 'S43 西支', sun)
  legend(561, 1005, '回程 R', plum)
  legend(768, 1005, '本版封口关系', red, '', 'buffer')
  text(82, 1062, '端口标记只表示封闭关系。升降台虚线在 X–Z 平面示意占位，竖直升程单列。', 18, grey)
  panel(1200, 166, 548, 944)
  head(1228, 213, '12B   历史计程')
  for (const [x, t] of [
    [1230, '区间'],
    [1536, '本段 m'],
    [1718, '累计 m'],
  ])
    text(x, 258, t, 17, grey, 600, x === 1230 ? 'start' : 'end')
  let total = 0
  for (const [j, [id, a, b]] of arms.entries()) {
    const y = 306 + 46 * j,
      L = Math.abs(a - b)
    total += L
    if (j % 2 === 0) rect(1224, y - 30, 504, 41, '#f3f8f8')
    text(
      1230,
      y,
      ['J   站后', 'JL  低引线', '活动台轨', 'CH  高引线', 'C   至 S43', 'W   西支', 'R   北绕', 'J   返站'][j],
      19,
      id === 'deck' ? red : id === 'R' ? plum : ink,
      600,
    )
    for (const [x, v] of [
      [1536, L],
      [1718, total],
    ])
      text(x, y, fmt(v), 19, ink, 500, 'end')
  }
  assert(Math.abs(total - ring.travelM) < 1e-7)
  row(1231, 684, '合计含活动台轨', fmt(total, 6) + ' m', 484, sea)
  head(1228, 754, '12C   运行回执')
  note(
    1230,
    803,
    [
      '手动 b8c2930  /  eaaa1312…087f',
      '自动 d014c50  /  fffd0ab5…ed59',
      '两次各在 S05 原站停稳，末速为零。',
      'R 段含 30 个区段和 29 个内部接缝。',
      'R8 现有联络服务借用 R 的一部分。',
      '原站与轴线一致，运行验收独立。',
    ],
    34,
    18,
  )
  chip(1231, 1068, 'R8 已验闭环 0   /   HOLD', red)
  finish('历史回执 b8c2930 与 d014c50   /   按 966825b 轴线复核   /   无行车授权')
}
