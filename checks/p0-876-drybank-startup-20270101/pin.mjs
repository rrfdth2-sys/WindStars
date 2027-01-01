// Read-only source and isolated one-module equivalence. No bundle build or package writes.
import {readFileSync as read,readdirSync,lstatSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {candidate,beforeWorld,hash,mainSha,undo,sourceLine} from './candidate.mjs'
import {apply,revert,guardLine,check,qa} from './guard.mjs'
const [src,app]=process.argv.slice(2).map(s=>resolve(s))
const pk=createRequire(join(src,'package.json')),es=pk('esbuild')
const data=k=>read(join(src,k),'utf8'),main=data('src/main.ts')
const anchors=['src/main.ts','src/land.ts','src/sky.ts','src/physics.ts','src/assets.ts','src/valley.ts',
 'src/world/world.ts','src/world/caverns.ts','src/world/sealed-cells.ts','src/exploration/wayfinding.ts','src/cartography/wayfinding.ts','src/world/p0-terrain59.ts',
 'src/cartography/m02-dual-entry.ts','src/cartography/m02-unified-yard.local.ts','src/cartography/m02-full-world-perf.local.ts',
 'src/world/p0-warm59.ts','src/style.css','index.html','vite.m02-world.config.ts','package-lock.json']
const digest=Object.fromEntries(anchors.map(k=>[k,hash(read(join(src,k)))]))
const files=[]
function walk(sub){
 for(const n of readdirSync(join(src,sub))){
  if(sub===''&&n==='node_modules')continue
  const k=join(sub,n),s=lstatSync(join(src,k))
  assert(!s.isSymbolicLink())
  if(s.isDirectory())walk(k)
  else {assert(s.isFile());files.push(k)}
 }
}
walk('');files.sort()
assert.equal(files.length,876)
const off=candidate(main),on=candidate(main,true)
for(const x of [false,1,'1','true',null,undefined,{}])assert.equal(candidate(main,x),main)
assert.equal(main,off);assert.equal(mainSha,hash(off));assert.equal(undo(on),off)
assert.throws(()=>candidate(main+' ',true))
assert.throws(()=>undo(on+' '))
const n=on.indexOf(sourceLine)
assert(n>0&&on.indexOf(sourceLine,n+1)<0)
const orders=['await railEntry?.mountM02Landscape()', 'const manager = new Resources()', 'await Promise.all([manager.load(renderer), initPhysics()])',
 'await loadingPacks','const phys = new Physics()', 'const sky = atmosphere(scene)', 'const terrainQuality = terrain(scene)',
 'const zone = valley(', sourceLine, 'const world = new WorldCore(', 'const wayfinding = new CaveGuide(', 'await world.cavern.artsReady',
 'batch(scene)', 'new Adventure(', 'openM02WorldRail(', 'onkeydown =', 'async function finish(', 'document.body.dataset.ready = "1"']
let last=-1
for(const key of orders){const i=on.indexOf(key,last+1);assert(i>last,key);last=i}
const file='src/cartography/m02-full-world-perf.local.ts',meter=data(file)
const pair={main,meter},safe=apply(pair,true)
for(const flag of [undefined,'true',false,null,1,{}])assert.deepEqual(apply(pair,flag),pair)
assert.deepEqual(revert(safe),pair)
assert.equal(on,safe.main)
assert.equal(safe.meter.replace(guardLine,''),meter)
assert.throws(()=>apply({main,meter:meter+' '},true))
assert.throws(()=>apply({main:main+' ',meter},true))
assert.throws(()=>revert({...safe,meter:safe.meter+' '}))
assert.deepEqual(qa(),{seam:'',listener:''})
assert.deepEqual(qa(true),{seam:beforeWorld(true),listener:check})
const offTree=createHash('sha256'),onTree=createHash('sha256')
for(const k of files){
 const a=read(join(src,k)),b=k==='src/main.ts'?Buffer.from(on):k===file?Buffer.from(safe.meter):a
 offTree.update(k+'\0').update(a).update('\0')
 onTree.update(k+'\0').update(b).update('\0')
}
const stock=offTree.digest('hex'),candidateTree=onTree.digest('hex')
assert.equal(stock,'34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145')
const appSha=hash(read(join(app,'play.mjs')))
assert.equal(appSha,'24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50')
const verify=execFileSync(process.execPath,['play.mjs','--verify'],{cwd:app,encoding:'utf8'}).trim()
assert.equal(verify,'OK 101 574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee')
function compile(x){
 const result=es.transformSync(x,{loader:'ts',format:'esm',target:'es2022',platform:'browser',legalComments:'none'})
 assert(!result.warnings.length);return result.code
}
const a=compile(off),b=compile(on),delta=b.split('\n').filter(line=>!a.split('\n').includes(line))
assert.equal(delta.length,1);assert.equal(b.replace(delta[0]+'\n',''),a)
const plain=s=>s.replace(/\s/g,'')
assert.equal(plain(delta[0]).replace(/;$/,','),plain(beforeWorld(true)))
assert.equal(beforeWorld(),'')
const c=compile(meter),d=compile(safe.meter)
const changed=d.split('\n').filter(line=>!c.split('\n').includes(line))
assert.equal(changed.length,1)
assert.equal(plain(changed[0]),plain(check))
assert.equal(d.replace(changed[0]+'\n',''),c)
const libs=Object.fromEntries(['esbuild','three','@dimforge/rapier3d-compat','vite','typescript'].map(s=>[s,JSON.parse(data('node_modules/'+s+'/package.json')).version]))
console.log(JSON.stringify({stock,files:files.length,verify,launcher:appSha,libs,sources:digest,candidateTree,stockMain:hash(off),candidateMain:hash(on),undo:hash(undo(on)),
 insertedBeforeLine:main.slice(0,n).split('\n').length,delta:delta[0].trim(),meterBefore:hash(meter),meterAfter:hash(safe.meter),meterGuardLine:safe.meter.slice(0,safe.meter.indexOf(guardLine)).split('\n').length,meterDelta:changed[0].trim(),
 compiledMeter:{stock:hash(c),candidate:hash(d),removed:hash(d.replace(changed[0]+'\n',''))},compiledMain:{stock:hash(a),candidate:hash(b),removed:hash(b.replace(delta[0]+'\n',''))},scope:'two TypeScript modules transformed in memory, no bundle emitted'},null,2))
