// Isolated source-level test only. This mock never supplies game decisions.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2]),require=createRequire(resolve(root,'Four/coach/package.json')),ts=require('typescript')
const read=(f)=>readFileSync(f,'utf8'),sha=s=>createHash('sha256').update(s).digest('hex')
const edit=JSON.parse(read(new URL('handles-source.json',import.meta.url)))
const src='src/world/sealed-cells.ts'
function execute(tag,on,k,swap){
 const content=read(resolve(root,tag,'coach',src))
 assert.equal(sha(content),edit.edits[src][Number(tag==='F')])
 const b=content.indexOf('  let indexedChanges=-1;')
 const e=content.indexOf('  try {\n    for (const cell of cells) if (!cell.live)',b)
 assert(b>=0&&e>b)
 const code=content.slice(b,e).replace(/import\.meta\.env\.(VITE_[A-Z0-9_]+)/g,'flags.$1')
 const js=ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText
 const hits=[],cells=[{live:true},{live:false},{live:false},{live:true}]
 const groups=[0,1,2,3,2,1,0,3], handles=[0,5e-324,1e-323,2e-323,2.12e-314,7.41e-314,1.8,8]
 if(k==='nonfinite')handles[2]=Number.NaN
 const byHandle=new Map(handles.map((h,i)=>[h,cells[groups[i]]]))
 const state={fullIndexes:0,active:4,changes:0,fallback:''}
 const raw={}, w={colliders:{raw},queryPipeline:{update(){hits.push('update');if(raise)throw Error('probe')}}}
 let raise=false,fieldReads=0
 const get=h=>({get handle(){fieldReads++;return h},isValid(){return k!=='invalid'||h!==handles[2]}})
 const setOwned=(h,x)=>hits.push([h,x])
 const write=(c,on)=>setOwned(c.handle,on)
 const flags={VITE_WS_PRIVATE_P0_ORDERED_128D:on?'1':'',VITE_WS_PRIVATE_P0_TIDE_127K:k==='other'?'':'1'}
 const scope={w,raw,flags,write,byHandle,total:8,state,get,setOwned,cells,retirement:true,armed:true,fullTree:false,
  all(){throw Error('unexpected fallback')}}
 Function(...Object.keys(scope),'"use strict";\n'+js)(...Object.values(scope))
 const result=[]
 for(let j=0;j<8;j++){
  if(swap&&j===2){cells[1].live=true;cells[0].live=false;state.changes++}
  if(swap&&j===4){cells[1].live=false;state.active=2;state.changes++}
  if(swap&&j===6){cells[0].live=true;state.active=4;state.changes++}
  if(k==='fallback'&&j===3)state.fallback='test'
  if(k==='raw'&&j===3)w.colliders.raw={}
  hits.length=0
  fieldReads=0;raise=j===5
  if(raise)assert.throws(()=>w.queryPipeline.update(w.colliders),/probe/)
  else w.queryPipeline.update(w.colliders)
  const v=handles.filter(h=>!byHandle.get(h).live)
  assert.deepEqual(hits,[...v.map(h=>[h,true]),'update',...v.map(h=>[h,false])])
  if(on&&k==='normal'&&j===1)assert.equal(fieldReads,0)
  if(!on||k==='other'||k==='nonfinite'||k==='invalid'||j>=3&&['fallback','raw'].includes(k))assert(fieldReads>0)
  result.push(hits.length)
 }
 assert.equal(state.fullIndexes,7)
 return result
}
const cases=['normal','nonfinite','invalid','raw','fallback','other']
let attempts=0
for(const k of cases)for(const swap of [false,true]){
 const run=execute('Four',false,k,swap)
 for(const enabled of [false,true])assert.deepEqual(execute('F',enabled,k,swap),run)
 attempts+=3*run.length
}
console.log(JSON.stringify({unit:'Extracted index loop and actual try/finally. Synthetic cells. No gameplay or timing.',cases,
 arms:['Four','F off','F on'],attempts,throwsWithRestoration:attempts/8,equalSizedSwaps:true,coldGrowthAndRetirement:true,orderedBothWays:true},null,2))
