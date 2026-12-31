import {trial} from './trial.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const files=['src/main.ts','src/world/sealed-cells.ts','src/world/solver-regions.ts',
 'src/cartography/m02-unified-yard.local.ts','src/cartography/m02-s43-install.ts','src/cartography/m02-s43-carrier.ts']
const seen=new Set()
export const probe={name:'s43-lab',enforce:'pre',transform(s,id){
 const file=files.find(f=>id===resolve(f))
 if(!file)return null
 seen.add(file)
 s=trial(s,id)
 function once(k,v){assert.equal(s.split(k).length,2,k);s=s.replace(k,()=>v)}
 function before(k,v){once(k,v+k)}
 function after(k,v){once(k,k+v)}
 if(file==='src/main.ts'){
   once('new T.WebGLRenderer({','new (globalThis as any).CPUOnly({')
   once('boot().catch(fail);','(globalThis as any).__boot=boot();')
   after('async function fail(err: unknown) {','(globalThis as any).failBoot=err;')
   before('  function animate(now: number) {','(globalThis as any).__snap=()=>({canvas,camera,game,phys,scene,rail,quality,last,step,resolution,hero,t,acc});\n')
   once('        simulate(step);','        (globalThis as any).__time876(0);simulate(step);(globalThis as any).__time876(1);')
 }else if(file.endsWith('/m02-unified-yard.local.ts')){
   after('const h=deckRead(p);','(globalThis as any).__deck(h,p,rig,host);')
 }else if(file.endsWith('/m02-s43-install.ts')){
   after('const native=engage(),{rows,observe,nativeThrow}=native;',' (globalThis as any).__mounted876?.({o,R,T,at,west,names,stockHeads,native,joinM,railFrame,profiles876,mountS43InG,fitFixed876});')
 }else if(file.endsWith('/solver-regions.ts')){
   after('for(;i<handles.length;i++)set(handles[i],false);',' (globalThis as any).__hot876?.(w,handles);')
 }else if(file.endsWith('/sealed-cells.ts')){
   after('forIndex(true);',' (globalThis as any).__index876?.(w,byHandle,state);')
 }
 return s
}}
export function verify(){assert.deepEqual([...seen].sort(),files.sort())}
