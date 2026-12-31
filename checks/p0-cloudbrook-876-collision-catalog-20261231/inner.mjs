// Isolated Vite pre-transform for a measurement-only trial. No URL or player option.
// The switch is absent by default. Unsupported layouts retain the original roster.
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
export const geometryDecision=String.raw`function innerFittings876(parts:any[],endEdges:Set<string>){
 const keep=new Set<any>(),drop=new Set<any>()
 const cell=(p:number)=>Math.floor(Math.fround(p)/6)
 const f=Math.fround, axes=['x','y','z']
 let plates=0,bolts=0
 for(let i=0;i<parts.length;i++){
  const b=parts[i]
  if(!endEdges.has(b.id)||b.kind!=='tie')continue
  if(b.color===0x3e5155){plates++;continue}
  if(b.color!==0x948b70)continue
  bolts++
  const p=parts[i-1]?.color===0x3e5155?parts[i-1]:parts[i-2]
  if(!p||p.kind!=='tie'||p.id!==b.id||p.color!==0x3e5155||
     p.size.join()!=='0.17,0.028,0.22'||b.size.join()!=='0.036,0.026,0.036'||
     !p.rotation.equals(b.rotation)||Math.abs(b.rotation.lengthSq()-1)>1e-7)return keep
  const raw=(a:any)=>a.position.clone().set(f(a.position.x),f(a.position.y),f(a.position.z))
  const delta=raw(b).sub(raw(p)),radius=(a:any)=>Math.hypot(...a.size.map((v:number)=>f(v/2)))
  if(!(delta.length()+radius(b)<radius(p)))return keep
  const q=p.rotation.clone()
  q.set(f(q.x),f(q.y),f(q.z),f(q.w)).normalize().invert()
  const d=delta.applyQuaternion(q).toArray()
  if(!d.every((v:number,k:number)=>Math.abs(v)+f(b.size[k]/2)+.0005<f(p.size[k]/2)))return keep
  if(axes.every(k=>cell(p.position[k])===cell(b.position[k])))drop.add(b)
 }
 return plates===386&&bolts===772&&drop.size===755?drop:keep
}`
const observedFiles=new Set()
export const probe={name:'lab-876-interior-fittings',enforce:'pre',transform(s,id){
 const file=['src/main.ts','src/world/sealed-cells.ts','studio/forge/p0-playable-forge.ts'].find(x=>id===resolve(x))
 if(!file)return null
 observedFiles.add(file)
 function once(k,v){assert.equal(s.split(k).length,2,k);s=s.replace(k,()=>v)}
 function before(k,v){once(k,v+k)}
 function after(k,v){once(k,k+v)}
 if(file==='src/main.ts'){
   once('new T.WebGLRenderer({','new (globalThis as any).CPUOnly({')
   once('boot().catch(fail);','(globalThis as any).__boot=boot();')
   after('async function fail(err: unknown) {','(globalThis as any).failBoot=err;')
   before('  function animate(now: number) {','(globalThis as any).__snap=()=>({canvas,camera,game,phys,scene,rail,quality,last,step,resolution,hero,t,acc});\n')
 }else if(file==='src/world/sealed-cells.ts'){
  before('export function registerSealedCells(', 'export const witnessed876=new WeakSet<object>();\n')
  before('  if (registry) {\n    if(!useForge51', '  const expected876=registry&&witnessed876.has(registry)?7029:7784;\n')
  once('owned.length!==7784','owned.length!==expected876')
  once('registry?7784:shared','registry?expected876:shared')
 }else{
  before('export const playableStock=', 'import {witnessed876} from "../../src/world/sealed-cells";\n'+geometryDecision+'\n')
  after('const endEdges=new Set([lane.edges[0].id,lane.edges[lane.edges.length-1].id]);',
   '\n  const inner876=(globalThis as any).__wsInner876===true&&import.meta.env.VITE_WS_PRIVATE_P0_FINE_SEALED==="1"?innerFittings876(parts,endEdges):new Set<unknown>();')
  once('if(endEdges.has(e.id)){const h=solid(', 'if(endEdges.has(e.id)){if(inner876.has(p))return;const h=solid(')
  once('owned.length!==playableStock','owned.length!==playableStock-inner876.size')
  once('types.solidTrack!==3935','types.solidTrack!==3935-inner876.size')
  after('const registry=createForgeOverlapRegistry(w,owned,buffers,meshBounds);','\n  if(inner876.size===755)witnessed876.add(registry);')
 }
 return s
}}
export function verify(){assert.equal(observedFiles.size,3)}
