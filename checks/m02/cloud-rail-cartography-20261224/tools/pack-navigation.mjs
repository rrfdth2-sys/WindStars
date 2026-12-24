// Pack only the independent viewer, the derived world-space chart, and scoped CSS.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { sha } from './source.mjs'
const base = fileURLToPath(new URL('../navigation/', import.meta.url))
const get = (n) => readFileSync(join(base, n), 'utf8')
const { buildSync } = createRequire(
  join(process.argv[2], 'review/source-c03-region-r8-yard-occupancy/package.json'),
)('esbuild')
const js = buildSync({
  stdin: {
    contents:
      'import {createRailPanel} from "./panel.mjs";' +
      'let slot=null; const start=document.getElementById("start"), front=document.getElementById("front"), body=document.getElementById("viewer");' +
      'start.onclick=()=>{if(slot)return;const chart=JSON.parse(document.getElementById("data").textContent);' +
      'slot=createRailPanel({enabled:true,document,chart,onClose(){slot=null;front.hidden=false;start.focus()}});' +
      'body.append(slot.element);front.hidden=true;slot.element.querySelector("button").focus()};',
    loader: 'js',
    resolveDir: base,
  },
  absWorkingDir: base,
  metafile: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  write: false,
  bundle: true,
})
assert.deepEqual(Object.keys(js.metafile.inputs).sort(), ['<stdin>', 'model.mjs', 'paint.mjs', 'panel.mjs'])
const data = get('chart.json').trim().replaceAll('<', '\\u003c')
const script = js.outputFiles[0].text.trim()
assert(!script.includes('</script') && !script.includes('fetch('))
const css = get('panel.css')
const html =
  '<!doctype html>\n<html lang="zh-CN"><head>\n' +
  '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
  "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'\">\n" +
  '<title>M02 铁路分层图 · 离线测绘</title><style>\n' +
  css +
  'body{margin:0;padding:clamp(6px,2vw,32px);background:#edf3f0;color:#163548;font:16px/1.7 "Noto Sans CJK SC",system-ui,sans-serif}' +
  '#front{max-width:586px;margin:9vh auto 0;background:white;padding:clamp(22px,5vw,48px);border:1px solid #c9dad5;border-radius:24px}' +
  '#front small{font-weight:700;color:#006961;letter-spacing:.08em}#front h1{font-size:clamp(27px,4vw,40px);margin:12px 0}' +
  '#front p{color:#45616d}#front button{border:none;background:#006f68;color:white;font:inherit;font-weight:600;padding:12px 24px;border-radius:12px;cursor:pointer}' +
  '#front button:focus-visible{outline:3px solid #aa5d15;outline-offset:4px}</style></head>\n' +
  '<body><main><section id="front"><small>WINDSTARS / M02　·　R8 ON　·　导航 OFF</small>' +
  '<h1>铁路分层图</h1><p>查看五层地图、11 个原图站标和 6 个补充站位。开启工程层可查阅封闭区间、挡架和升降设备。可缩放、拖动、按站名搜索或选取参考站比较方向。</p>' +
  '<p>离线静态数据，无实时车位和玩家位置。方向与直线距离仅供读图。原井与车场保持断开。</p>' +
  '<button type="button" id="start">开启只读图</button><noscript><p>请在支持 JavaScript 的浏览器中打开本地文件。</p></noscript></section>' +
  '<div id="viewer"></div></main>\n<script type="application/json" id="data">' +
  data +
  '</script>\n<script>' +
  script +
  '</script></body></html>\n'
const dest = join(base, 'preview.html')
if (process.argv[3] === '--write') writeFileSync(dest, html)
else assert.equal(sha(html), sha(readFileSync(dest)))
assert(Buffer.byteLength(html) < 100000)
console.log('preview.html', Buffer.byteLength(html), sha(html))
