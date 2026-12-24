// Contact sheet drawn from the four independent viewer canvases in the packed HTML.
// This deliberately never loads the game's source, textures, UI or rendered maps.
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { harness } from '../tests/ui-fixture.mjs'
import { sha } from './source.mjs'
const require = createRequire(join(process.argv[2], 'review/source-c03-region-r8-yard-occupancy/package.json'))
const renderer = require('@napi-rs/canvas')
const doc = new URL('../navigation/sample.png', import.meta.url)
const h = harness(renderer)
h.standalone()
assert.equal(h.reads, 0)
h.start.onclick()
const chart = JSON.parse(h.json)
const sheet = renderer.createCanvas(1160, 1492),
  g = sheet.getContext('2d')
const ink = '#163548',
  grey = '#496475',
  sea = '#007971',
  red = '#b23633',
  work = '#7852a0'
function rect(x, y, w, h, col) {
  g.fillStyle = col
  g.fillRect(x, y, w, h)
}
function text(t, x, y, sz, col = ink, weight = 500, max = 1070) {
  g.font = weight + ' ' + sz + 'px "Noto Sans CJK SC",system-ui,sans-serif'
  assert(g.measureText(t).width <= max, t)
  g.fillStyle = col
  g.fillText(t, x, y)
}
rect(0, 0, sheet.width, sheet.height, '#f0f5f3')
rect(0, 0, 1160, 132, ink)
text(
  'WINDSTARS    /    M02    /    R8 ON                      ' + chart.manifest.slice(0, 16),
  44,
  40,
  17,
  '#9eddd5',
  600,
)
text('铁路分层图', 42, 100, 42, 'white', 700)
text('离线候选画布    ·    原图 11 站标    /    工程层 6 站位', 405, 97, 22, '#d5ebe9', 500)
function plate(i, title, caption, colour) {
  const x = 30 + (i % 2) * 560,
    y = 154 + Math.floor(i / 2) * 628
  rect(x, y, 540, 610, 'white')
  rect(x + 15, y + 22, 5, 20, colour)
  text('0' + (i + 1) + '   ' + title, x + 32, y + 40, 22, ink, 700, 490)
  g.drawImage(h.canvas(), x + 15, y + 58, 510, 510)
  text(caption, x + 15, y + 594, 17, colour, 600, 510)
}
assert(!h.action('S17', true) && h.action('S14'))
plate(0, '地表登记线', '9 个站标。实线仅表示原图登记区间。', sea)
h.tap('L-2')
assert(h.css('caption').textContent.includes('活动段留空'))
plate(1, '井下原岔', '无锁定报告，两段活动轨留空。沉星廊停用。', red)
h.tap('works')
h.tap('L-1')
plate(2, '矿脉工程层', '原井轴与封闭 Forge 分开显示，本层无固定站。', work)
const n = chart.symbols.findIndex((t) => t.node === 'Y-5440000')
assert(n >= 0)
h.equipment(String(n))
assert(h.css('distance').textContent.includes('新轨 0 m'))
plate(3, '车场保挡位置', '红色虚线从既有端头开始。0–5.8 m 禁接。', red)
h.tap('close')
assert.equal(h.slot.children.length, 0)
rect(44, 1410, 1072, 2, '#c9dcd9')
text('实线', 44, 1457, 18, ink, 700)
for (const [i, t] of ['银月线', '玉谷联络', '潮汐原井'].entries()) {
  const x = 105 + 150 * i
  rect(x, 1447, 27, 5, [sea, '#1b58a8', '#b45417'][i])
  text(t, x + 38, 1457, 17, grey, 600)
}
text('工程虚线与站位不授予进路、换乘或传送权限。', 641, 1457, 18, grey, 500, 475)
const out = sheet.toBuffer('image/png')
if (process.argv[3] === '--write') writeFileSync(doc, out)
else assert.equal(sha(readFileSync(doc)), sha(out))
console.log('sample.png', out.length, sha(out))
