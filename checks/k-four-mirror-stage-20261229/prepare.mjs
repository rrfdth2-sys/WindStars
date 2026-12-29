// New synthetic player, one position on an existing platform. Never touches browser storage.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,readdirSync as ls,statSync as stat} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {join} from 'node:path'
const require=createRequire(join(process.cwd(),'package.json'))
const {buildSync}=require('esbuild'),sha=x=>createHash('sha256').update(x).digest('hex')
const root=process.cwd(),out=process.argv[2],paths=[]
function walk(p){for(const k of ls(p)){if(k==='node_modules')continue
 const f=p==='.'?k:p+'/'+k;stat(f).isDirectory()?walk(f):paths.push(f)}}
walk('.');const hash=createHash('sha256')
for(const k of paths.sort()){hash.update(k).update('\0').update(read(k)).update('\0')}
const source=hash.digest('hex')
assert.equal(paths.length,860)
assert.equal(source,'5673107994cd51982fa64cfd7daeb3dafd47df4c0b1cbb60e0d9be22f5451ae7')
async function bundle(file){
 const b=buildSync({entryPoints:[file],platform:'node',format:'esm',bundle:true,write:false,logLevel:'silent'})
 return import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'))
}
const {SaveBook,SITE_IDS,decodeSave}=await bundle('src/core/save.ts')
const {buildTransferSite}=await bundle('studio/forge/m02-transfer-site.ts')
const recipe=JSON.parse(read('studio/examples/m02/ridge-transfer.candidate.json'))
const donor=JSON.parse(read('studio/examples/m02/ridge-tide-link.candidate.json')).map.runs.find(r=>r.id===recipe.source.mineLead)
const site=buildTransferSite(recipe,donor,'2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090')
const deck=site.deck.center,along=site.deck.rail.tangent
// Same dry station foot used by m02-coach-service. Birth ground from Four receipt and Adventure.warp.
const landing=deck.map((v,i)=>i===1?v+.015:v+along[i]*1.98)
const origin=[0,18.337682575062146-.058,115]
const store=new Map(),b=new SaveBook({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)})
assert(b.writable&&!b.data.position&&!b.data.enabled.length)
Object.assign(b.data.prefs,{quality:2,adaptive:false})
Object.assign(b.data.clock,{hour:10.35,flow:false,mode:0})
b.data.position={region:SITE_IDS[0],layer:'L+1',xyz:landing.map((v,i)=>v-origin[i]),yaw:0}
assert(b.persist())
const content=await b.export()
assert.deepEqual(b.data,await decodeSave(content))
const summary={source,deck,along,origin,landing,sha:sha(content),payloadSha:JSON.parse(content).sha256,mode:'one fresh v2 via SaveBook.export, no vehicle fields',newProgress:[b.data.unlocked.length,b.data.stars.length,b.data.visits.length],quality:2,adaptive:false}
write(join(out,'station.local.json'),content,{flag:'wx',mode:0o600})

assert.equal(summary.sha,'31005b8665855d0a4bf9d7e89547cf610cc737aecf7a8da782aa4c95b6576151')
const lakes=new Map(),l=new SaveBook({getItem:k=>lakes.get(k)??null,setItem:(k,v)=>lakes.set(k,v)})
assert(l.writable&&!l.data.position&&!l.data.enabled.length)
Object.assign(l.data.prefs,{quality:2,adaptive:false})
Object.assign(l.data.clock,{hour:10.35,flow:false,mode:0})
// 3f21849 red-walk east lamp, composed via a fresh SaveBook, then imported through the menu.
l.data.position={region:SITE_IDS[1],layer:'L0',xyz:[-.5,1.55,3.5],yaw:0}
assert(l.persist())
const disk=await l.export()
assert.deepEqual(l.data,await decodeSave(disk))
assert.deepEqual({...l.data,position:null},{...b.data,position:null})
write(join(out,'lake.local.json'),disk,{flag:'wx',mode:0o600})
const both={station:summary,lake:{source,sha:sha(disk),payloadSha:JSON.parse(disk).sha256,mode:summary.mode,quality:2,adaptive:false,startXZ:[-15.5,75.5]}}
write(join(out,'inputs.json'),JSON.stringify(both,null,2)+'\n',{flag:'wx',mode:0o600})
console.log('SaveBook roundtrips',summary.sha,both.lake.sha)
