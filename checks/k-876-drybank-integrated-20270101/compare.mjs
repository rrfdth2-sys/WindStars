import assert from 'node:assert/strict'
import {pathToFileURL,fileURLToPath}from'node:url'
import {readFileSync as read}from'node:fs'
import {resolve,join,basename,dirname}from'node:path'
import {createRequire}from'node:module'
import {createHash}from'node:crypto'
const [old,game,deps]=process.argv.slice(2).map(p=>resolve(p))
const here=dirname(fileURLToPath(import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
const load=(p,k)=>import(pathToFileURL(join(p,k)))
const info=JSON.parse(read(join(here,'launcher.json')))
assert.equal(sha(read(join(game,'play.mjs'))),info.launcher)
const qa=await load(old,'P1-Driving-QA/driving.mjs'),p1=await load(old,'desktop.mjs'),packed=await load(game,'play.mjs')
const q=qa.desktopAssets(),p=p1.desktopAssets(),next=packed.validate()
assert.equal(qa.entry,packed.entry)
assert.equal(sha(JSON.stringify(next)),info.web)
assert.equal(sha(JSON.stringify(q.files)),'61871e5a08240f0b2014306e0e886a54e9c8dc8874f5b91cf5b6464734653d3e')
assert.equal(sha(JSON.stringify(p.files)),'bc7f199266391203cc86571ac11913f7cdd2c73a2b9fce0e4076f295886365a9')
const extract=(obj,name)=>obj.patched.get(name)??read(join(old,'web',name))
const key=n=>n.replace(/-[A-Za-z0-9_-]{8}[.](js|css)$/,'.$1')
const pairs=next.map(a=>{
 const f=q.files.filter(b=>key(a.name)===key(b.name));assert.equal(f.length,1)
 const b=f[0],x=read(join(game,'web',a.name)),y=extract(q,b.name)
 assert.equal(sha(x),a.sha256);assert.equal(sha(y),b.sha256)
 return {a,b,x,y}
})
assert.equal(new Set(pairs.map(r=>r.b.name)).size,101)
const renames=pairs.filter(({a,b})=>a.name!==b.name).map(({a,b})=>[basename(b.name),basename(a.name)])
const canonical=s=>renames.reduce((s,[a,b])=>s.replaceAll(a,b),s)
const js=pairs.filter(r=>r.a.name.endsWith('.js'))
const art=pairs.filter(r=>!r.a.name.startsWith('assets/')&&r.a.name!=='index.html')
const html=pairs.find(r=>r.a.name==='index.html')
const css=pairs.find(r=>r.a.name===info.css)
assert.equal(art.length,70)
for(const r of art)assert(r.x.equals(r.y))
assert.equal(js.length,30)
for(const r of [...js,html])assert(Buffer.from(canonical(r.y.toString())).equals(r.x),r.a.name)
assert.equal(sha(read(join(game,'desktop-save.mjs'))),info.port)
assert.equal(sha(read(join(old,'desktop-save.mjs'))),info.port)
const rule=read(join(old,'P1-Driving-QA/p1-driving.css'))
const plain=extract(p,css.b.name)
assert(css.y.equals(Buffer.concat([plain,Buffer.from('\n'),rule])))
const req=createRequire(join(deps,'index.js')),postcss=req('postcss')
const parsed=postcss.parse(css.x)
const selectors=parsed.nodes.filter(n=>n.type==='rule'&&n.selector.includes('#m02-rail-controls')&&n.selector.includes('data-m02-shaft'))

const calc=selectors.map(r=>r.toString()).join('')
assert.equal(selectors.length,4)
const norm=s=>s.replace(/\s*>\s*/g,'>').replace(/::after/g,':after').replaceAll('"auto"','auto')
const set=r=>[norm(r.selector),r.nodes.map(d=>[d.prop,d.value,d.important||false])]
const before=postcss.parse(rule).nodes.filter(n=>n.type==='rule')
assert.deepEqual(selectors.map(set),before.map(set))
assert.equal(css.x.toString().replace(calc,''),plain.toString())
const later=parsed.nodes.slice(parsed.index(selectors.at(-1))+1).filter(r=>r.toString().includes('m02-rail-controls'))
assert.equal(later.length,0)
const exact=pairs.filter(r=>r.x.equals(r.y)&&r.a.name===r.b.name).length
assert.equal(exact,85)
assert.equal(renames.length,15)
console.log(JSON.stringify({
 qaManifest:qa.expected,production:info.web,files:next.length,exactWithOriginalPath:exact,renamedAssets:renames.length,
 sameEntry:qa.entry===packed.entry,samePort:info.port,artUnchanged:art.length,jsIdenticalAfterReplacingOnlyEmittedFilenames:js.length,
 htmlIdenticalAfterSameReplacement:true,cssSourceP1Bytes:plain.length,cssAdditionalRules:4,identicalStaticDeclarations:true,
 cssSourcePosition:parsed.index(selectors[0]),laterRailSelectors:later.length,unmodifiedCSSAfterRemovingTheseFourRules:true,
 browser:false,renderedEquivalence:'NOT CLAIMED',runtimeTouches:'see separate smoke'
},null,1))
