// Node VM parse and link only. No module evaluation or WebGL startup.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {SourceTextModule} from 'node:vm'
const {inventory,entry,root}=await import(pathToFileURL(join(resolve(process.argv[2]),'trace.mjs')))
const {pins,body}=inventory()
const h=x=>createHash('sha256').update(x).digest('hex')
const scripts=pins.target.filter(x=>/^assets\/.*\.js$/.test(x.name))
function canonical(n){return n.replace(/-[\w-]{8}\.js$/,'.js')}
async function graph(mount,items){
 const mods=new Map(),dyn=new Map(),edges=[]
 for(const path of items){
  const source=mount(path).toString()
  const mod=new SourceTextModule(source,{identifier:new URL(path,entry).href})
  mods.set(path,mod)
  const all=[...source.matchAll(/\bimport\(/g)]
  const names=[...source.matchAll(/\bimport\("([^"]+)"\)/g)].map(m=>m[1])
  assert.equal(all.length,names.length,path)
  dyn.set(path,names)
 }
 const resolveModule=(spec,uri)=>{
  const url=new URL(spec,uri)
  assert(url.origin===new URL(entry).origin&&!url.hash&&!url.search)
  const path=url.pathname.slice(1)
  assert(mods.has(path),path)
  return path
 }
 for(const [n,m]of mods){
  for(const s of m.dependencySpecifiers)edges.push([n,resolveModule(s,m.identifier),'static'])
  for(const s of dyn.get(n))edges.push([n,resolveModule(s,m.identifier),'dynamic'])
 }
 for(const m of mods.values())if(m.status==='unlinked')await m.link((s,parent)=>mods.get(resolveModule(s,parent.identifier)))
 assert([...mods.values()].every(m=>m.status==='linked'))
 const html=mount('index.html').toString()
 const seeds=[...html.matchAll(/<script type="module"[^>]+src="\.\/([^"]+)"/g)].map(r=>r[1])
 assert.equal(seeds.length,1);assert(mods.has(seeds[0]))
 const seen=new Set(seeds)
 for(const n of seen)for(const [a,b] of edges)if(a===n)seen.add(b)
 const normalized=edges.map(([a,b,k])=>[canonical(a),canonical(b),k]).sort()
 return {entry:seeds[0],linked:mods.size,reachable:seen.size,
  outsideReachability:[...mods.keys()].filter(k=>!seen.has(k)).map(canonical),
  static:edges.filter(e=>e[2]==='static').length,dynamic:edges.filter(e=>e[2]==='dynamic').length,
  normalizedGraph:h(JSON.stringify(normalized))}
}
const all=p=>read(join(root,'web',p))
const source=await graph(all,read(join(root,'SHA256SUMS'),'utf8').split('\n').map(l=>l.slice(70)).filter(n=>/^assets\/.*\.js$/.test(n)))
const trace=await graph(k=>body('/'+k),scripts.map(f=>f.name))
assert.equal(source.entry,pins.sourceEntry)
assert.equal(trace.entry,pins.traceEntry)
assert.deepEqual({...source,entry:trace.entry},trace)
assert.equal(trace.linked,29);assert.equal(trace.reachable,29)
console.log(JSON.stringify({source,trace,scope:'Static link only. Dynamic string paths resolved. No module execution, browser or gameplay.'}))
