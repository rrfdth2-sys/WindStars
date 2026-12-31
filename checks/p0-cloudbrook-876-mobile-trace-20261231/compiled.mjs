// Replay from this directory with node compiled.mjs "$H/mobile/build/web" | cmp - compiled.json
// Validate only the original compiled recorder and port declarations in the locked Web asset.
// No page, Android runtime, raster, trusted tap or profile. Install test-only export aliases in memory.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const dir=resolve(process.argv[2])
const code=readFileSync(resolve(dir,'assets/index-ClKuV9QZ.js'),'utf8')
const sha=s=>createHash('sha256').update(s).digest('hex')
assert.equal(sha(code),'38c5367705bd6b45856ddf88e31e296cab8c87c5ae669c617e42ca5def6be014')
// Top-level statement ranges checked with locked Rollup parseAst. Do not generalize across builds.
const recorder=code.slice(723637,737938)
assert(recorder.startsWith('function Xf()')&&code.slice(726238,726252)==='const j2=Xf();'&&code.startsWith('function Qf(',726252))
assert.equal(code.split('windstars-frame-v1').length,2)
assert.equal(code.split('windstars-export-v1').length,2)
assert(!code.includes('windstars.full-world-perf.v2'))
const js=readFileSync(new URL('./ui.mjs',import.meta.url),'utf8')
const exported=recorder+'\nexport {j2 as androidTrace876,Qf as attachFrameRecorder}'
const harness=js.slice(0,js.indexOf('const code='))+'const code='+JSON.stringify(exported)+'\n'+js.slice(js.indexOf('const {attachFrameRecorder'))
const test=harness.slice(0,harness.indexOf('writeFileSync(out,'))
const expected=JSON.parse(readFileSync(new URL('./ui.json',import.meta.url)))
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
console.log(JSON.stringify({input:sha(code),range:[723637,737938],slice:sha(recorder),
 scope:'Compiled Web functions, simulated DOM. No browser or device.',ordinaryWeb:p.tip,
 localUnconnected:q.notices.noBridge,matchingCases:q.tests.length,noticesEqual:true},null,1))
