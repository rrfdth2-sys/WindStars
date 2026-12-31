// Replay from this directory with node compiled.mjs "$H/diagnostic/build/web" "$H/trace/kit" | python3 -m json.tool --sort-keys --no-ensure-ascii --indent 1 | cmp - compiled.json
// Validate only the original compiled recorder and port declarations in the locked Web asset.
// No page, Android runtime, raster, trusted tap or profile. Install test-only export aliases in memory.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const dir=resolve(process.argv[2]),kit=resolve(process.argv[3])
const code=readFileSync(resolve(dir,'assets/index-Dwu4ngRO.js'),'utf8')
const sha=s=>createHash('sha256').update(s).digest('hex')
assert.equal(sha(code),'c7cf9237945a9106c458d570aaa03cf91b81f0546a20fe88c44ff624d9c858ed')
// Locked Rollup diagnostic entry. 3 consecutive top-level statements: factory, instance, recorder.
const recorder=code.slice(723642,737940)
assert(recorder.startsWith('function Xf()')&&code.slice(726243,726257)==='const j2=Xf();'&&code.startsWith('function Qf(',726257))
assert.equal(code.split('windstars-frame-v1').length,2)
assert.equal(code.split('windstars-export-v1').length,2)
assert(!code.includes('windstars.full-world-perf.v2'))
assert(recorder.includes('D876-A01')&&recorder.includes('34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'))
const js=readFileSync(resolve(kit,'ui.mjs'),'utf8')
const exported=recorder+'\nexport {j2 as androidTrace876,Qf as attachFrameRecorder}'
const harness=js.slice(0,js.indexOf('const code='))+'const code='+JSON.stringify(exported)+'\n'+js.slice(js.indexOf('const {attachFrameRecorder'))
const test=harness.slice(0,harness.indexOf('writeFileSync(out,'))
const expected=JSON.parse(readFileSync(resolve(kit,'ui.json')))
const run=async s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
const plain=test.slice(0,test.indexOf('tick();mark(')).replace('location:{href:url}',"location:{href:'https://example.invalid/index.html'}")
const p=await run(plain.replace('const code=',"const code='/*ordinary*/'+")+`
 click(run);click(land);click(download)
 assert(!d.running&&!bridge.pending&&!pressed.length&&!timers.size)
 assert(hint.textContent.includes('不支持安卓诊断'))
 export const tip=hint.textContent
`)
const q=await run(test+'\nexport {tests,notices}')
assert.deepEqual(q.tests,expected.tests)
assert.deepEqual(q.notices,expected.notices)
console.log(JSON.stringify({input:sha(code),range:[723642,737940],slice:sha(recorder),
 scope:'Compiled Web functions, simulated DOM. No browser or device.',ordinaryWeb:p.tip,
 localUnconnected:q.notices.noBridge,matchingCases:q.tests.length,noticesEqual:true},null,1))
