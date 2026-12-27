// Place recorded PNG files next to each other in a browser contact sheet.
// The diagnostic sheet and actual game canvas captures stay separate.
import assert from 'node:assert/strict'
import { readFileSync as read, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
import { fresh, save } from '../../forge/c03-r8/prepare.mjs'
import { json, take } from './read.mjs'
const [d, f, details, comparison, dest] = process.argv.slice(2)
const out = fresh(dest, realpathSync(d), realpathSync(f), realpathSync(details))
const raw = [take(d, true).r, take(f, true).r]
const close = json(join(details, 'detail.json'))
const pair = json(comparison)
assert.deepEqual(
  raw.map((x) => x.variant),
  ['D', 'F'],
)
assert.deepEqual(raw[0].frames, raw[1].frames)
assert.deepEqual(
  raw.map((x) => x.poseHash),
  close.poseHashes,
)
assert.deepEqual(pair.poseHashes, close.poseHashes)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN || '/usr/bin/chromium',
  headless: true,
  args: ['--disable-dev-shm-usage', '--disable-background-networking'],
})
const outputs = {}
const action = { idle: '原地', run: '跑动', jump: '起跳', fall: '下落', land: '落地' }
async function sheet(name, rows, title, scope, tiny, w, h) {
  const detail = name === 'detail'
  const width = 4 * w + 84
  const page = await browser.newPage({ viewport: { width, height: 580 }, deviceScaleFactor: 1 })
  await page.route('**/*', (route) => route.abort())
  const records = []
  const cells = rows
    .map((step) => {
      const frame = raw[0].frames.find((x) => x.step === step)
      assert(frame && action[frame.anim])
      const record = pair.contacts.find((x) => x.step === step)
      const count = (v) => record?.[v]?.armsCuffsHands ?? 0
      const tiles = raw
        .map((a, index) => {
          const v = a.variant
          const shot = detail ? close.views.find((t) => t.name === v && t.step === step) : null
          const file = detail
            ? join(details, v + '-' + step + '.png')
            : join([d, f][index], frame.label + '.png')
          const bytes = read(file)
          const digest = sha(bytes)
          assert.equal(digest, detail ? shot.image : a.images[frame.label])
          if (detail) assert.equal(shot.index, frame.poseIndex)
          const source = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
          assert(source[0] >= w && source[1] >= h)
          records.push({ variant: v, step, anim: frame.anim, source, digest })
          return (
            '<div><img alt="' +
            v +
            '" src="data:image/png;base64,' +
            bytes.toString('base64') +
            '"><b class="' +
            v +
            '">' +
            v +
            '</b></div>'
          )
        })
        .join('')
      const value = detail
        ? '相交发面　' + count('D') + ' → ' + count('F')
        : raw[0].images[frame.label] === raw[1].images[frame.label]
          ? '原图一致'
          : ''
      return (
        '<section><header><span>' +
        action[frame.anim] +
        '<i>STEP ' +
        String(step).padStart(3, '0') +
        '</i></span><em class="' +
        (count('F') > count('D') ? 'residual' : '') +
        '">' +
        value +
        '</em></header><article>' +
        tiles +
        '</article></section>'
      )
    })
    .join('')
  const html =
    '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>' +
    [
      '*{box-sizing:border-box;margin:0}body{padding:24px 28px 20px;background:#091e2b;color:#f0f6fa;font:16px "Noto Sans CJK SC",sans-serif}',
      'main{display:grid;grid-template-columns:1fr 1fr;gap:14px 20px}section{width:' +
        (2 * w + 4) +
        'px;border-top:1px solid #345364}',
      'aside,header,article,footer{display:flex;justify-content:space-between;align-items:center}article{gap:4px}header{height:44px}',
      'h1{font-size:28px;font-weight:700;letter-spacing:.6px}p{font-size:15px;color:#acc2cf;margin:4px 0 17px}',
      'aside label{font-size:16px;color:#86e4d4;letter-spacing:1px}header span{font-weight:700;font-size:18px}',
      'i{margin-left:12px;font:14px "DejaVu Sans Mono",monospace;letter-spacing:.8px;color:#ABC0CB}em{color:#98e4d4;font:14px "Noto Sans CJK SC",sans-serif}.residual{color:#ffbf79}',
      'article div{position:relative}img{display:block;width:' +
        w +
        'px;height:' +
        h +
        'px;object-fit:none;object-position:center bottom}',
      'b{position:absolute;top:10px;left:10px;padding:4px 9px;border-radius:4px;letter-spacing:.5px;font:700 15px "DejaVu Sans Mono",monospace}',
      '.D{background:#102535;color:#fff}.F{background:#83e0cd;color:#0d2634}footer{margin-top:17px;font-size:14px;color:#aac2cf}footer strong{color:#d2dee7;font:14px "DejaVu Sans Mono",monospace}',
    ].join('') +
    '</style><body><aside><h1>' +
    title +
    '</h1><label>Ｄ　基线　　Ｆ　候选</label></aside><p>' +
    scope +
    '</p><main>' +
    cells +
    '</main><footer><span>' +
    tiny +
    '</span><strong>C03   /   R8-69</strong></footer></body></html>'
  await page.setContent(html)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((el) => el.decode()))
  })
  const size = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.scrollHeight,
  ])
  assert.equal(size[0], width)
  const file = await page.screenshot({ type: 'jpeg', quality: 89, fullPage: true })
  save(join(out, name + '.jpg'), file)
  outputs[name] = {
    size,
    cell: [w, h],
    layout: '1:1 center bottom, unscaled PNG sources, JPEG contact sheet',
    sha256: sha(file),
    bytes: file.length,
    records,
  }
  await page.close()
}
try {
  await sheet(
    'map',
    [32, 56, 80, 124, 155, 164],
    '风语草原 · 跑动与起落',
    '完整地表入口　/　相同输入、镜头与模拟步　/　主画布原帧居中截取',
    '动作按游戏状态标注。原图一致指两份 PNG 的 SHA-256 相同。',
    254,
    292,
  )
  await sheet(
    'detail',
    [48, 76, 80, 164],
    '发束与袖口 · 侧面近景',
    '独立角色视图　/　回放完整地表的原始骨骼矩阵　/　同一镜头方向与比例',
    '数字为接触手臂、袖口或手的下层发面数。第 164 步仍有相交。',
    354,
    384,
  )
  save(join(out, 'sheets.json'), JSON.stringify(outputs, null, 2) + '\n')
  for (const [k, v] of Object.entries(outputs)) console.log(k, v.size, v.bytes, v.sha256)
} finally {
  await browser.close()
}
