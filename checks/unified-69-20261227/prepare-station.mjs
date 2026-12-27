// Re-pin the authorized M02-50 browser driver to this manifest and record UI, guard and rendering evidence.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
process.umask(0o077)
const [m,out]=process.argv.slice(2).map(p=>resolve(p))
let text=read(join(m,'web.mjs'),'utf8')
assert.equal(createHash('sha256').update(text).digest('hex'),'117df8907a800a97a5cbba0723f27dba78026d0a00d903977fd400f615c9b65e')
const sub=(a,b)=>{assert.equal(text.split(a).length,2,a);text=text.replace(a,()=>b)}
sub('11c6d12218c56e7f099212fec4e8a83f5a68027f91b05cb335af961a727a3f33','3309d2f752e70a01d0d1be2a591ef3dbe0addb8d7d5ed44ac2c976a595deea2c')
sub('9a43a5d74df3535466b55ed3c8d663097bfe1a7f68b3aedd538aaba24b545c10','6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56')
sub('report.browser=ctx.browser().version();',`
 report.browser=ctx.browser().version();
 assert(seen.has('liora.glb')&&seen.has('scenery.glb'))
 report.model=sha(read(join(pkg,'web/liora.glb')))
 assert.equal(report.model,'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
 report.launcher=sha(read(boot))
 const recordImage=async name=>{
  const b=await page.screenshot({path:join(out,name+'.png')})
  ;(report.images??=[]).push({name,bytes:b.length,sha256:sha(b)})
 }
`)
sub('if(s.fallback)stat.fallbacks++;','if(s.fallback||g.fallbacks)stat.fallbacks++;if(p.bones!==65||p.clips.length!==28||e.getContext("webgl2").isContextLost())stat.bad++;')
sub('await press(\'vista\');await press(\'vista\');',"await recordImage('seat');await press('vista');await press('vista');")
sub('await walk(\'aisle\',0,\'stand\');',"await recordImage('open');await walk('aisle',0,'stand');")
sub('stats.bad===0&&stats.minQuality','stats.bad===0&&stats.fallbacks===0&&stats.airFrames===0&&stats.minQuality')
write(out,text,{flag:'wx'})

