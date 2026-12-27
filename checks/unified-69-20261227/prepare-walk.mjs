// Keep the measured walk and storage checks. Re-pin the Web path and all sources to the combined build.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [m,work,pkg]=process.argv.slice(2).map(p=>resolve(p))
function driver(file,expected,next,edits){
 let src=read(join(m,file),'utf8')
 assert.equal(createHash('sha256').update(src).digest('hex'),expected)
 for(const [a,b] of edits){assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b)}
 write(join(work,next),src,{flag:'wx'})
}
driver('native.mjs','dbe804f50347079e29e40ccc46fb8f505bace2ff4652f482b9cbbe8f0823c330','walk.mjs',[
 ['web=join(host,"web-coach")','web='+JSON.stringify(join(pkg,'web'))],
 ['809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a','6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56'],
 ['assert.equal(source(root).sha256,json(join(stage,"stage.json")).candidate)\nassert.equal(source(join(host', 'assert.equal(source(root).sha256,"103010a000a17d357c240f6bba68414efe27bf473e230861b9af0ddae68a8488")\nassert.equal(source(join(host']
])
driver('verify.mjs','1fc608a686edea766971d75f135181dfccf42691ecae492b4ceecbeb7096fcb8','transform-test.mjs',[
 ['872ac9a6f674ede6d4a0dbf9df14c9da617b7f4415439b639f444b77087e7a83','103010a000a17d357c240f6bba68414efe27bf473e230861b9af0ddae68a8488']
])

