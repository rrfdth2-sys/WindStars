// Original simulation only. Nested scopes charge their parent only the residual.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
export const stages=['unassigned','rail','actor','world','school','sweep','plan','regionMask','solve','advance','demand','explicit','indexOn','indexBuild','indexOff','worldStep']
export const fields=['id','phase','calls','world','controller','localReads','demand','demandNs','nonNull','outerNs','sealedNs','localNs','rawNs']
const width=fields.length-1,base=stages.length
const mark=(ticks)=>{
 const code=new Int32Array(16),start=new Float64Array(16),mats=Array.from({length:10},()=>new Float64Array(base+width*145))
 let row=null,depth=0,site=0,n=0,wall=0,frameStart=0,stepStart=0,stepWall=0,eventCount=0,totals=[]
 const q={
  frame(){
   assert(!row&&!depth&&!site)
   for(const m of mats)m.fill(0)
   totals=[];n=0;eventCount=0;row=mats[0]
   frameStart=ticks()
  },
  begin(){
   if(!row)return
   if(depth||site||n>=9)throw Error('step nesting')
   row=mats[++n];stepWall=performance.now();stepStart=ticks()
  },
  finish(){
   if(!row)return
   const dt=ticks()-stepStart
   if(depth||site)throw Error('open step scope')
   totals.push([dt,Math.round((performance.now()-stepWall)*1e6)])
   row=mats[0]
  },
  enter(k){
   if(!row)return
   code[depth]=k
   start[depth++]=ticks()
  },
  out(k,value){
   if(!row)return value
   const t=ticks()
   const dt=t-start[--depth]
   if(code[depth]!==k||dt<0)throw Error('unbalanced '+k)
   row[k]+=dt
   if(depth)row[code[depth-1]]-=dt
   else row[0]-=dt
   eventCount++
   if(k===10){row[site+5]++;row[site+6]+=dt}
   return value
  },
  ask(id){
   if(!row)return
   if(site||id<1||id>=145)throw Error('site nesting '+id)
   site=base+id*width
   row[site]|=1<<(depth?code[depth-1]:0)
   row[site+1]++
   q.enter(site+8)
  },
  back(id,value){
   if(!row)return value
   if(site!==base+id*width)throw Error('site mismatch')
   q.out(site+8)
   if(value!=null)row[site+7]++
   site=0
   return value
  },
  sealed(controller=0){
   if(!row)return
   if(!site)throw Error('untagged query')
   row[site+(controller?3:2)]++
   q.enter(site+9)
  },
  reachDone(){if(row)q.out(site+9)},
  local(){
   if(!row)return
   if(!site)throw Error('untagged local guard')
   q.enter(site+10)
  },
  read(){if(row)row[site+4]++},
  raw(){if(row){q.out(site+10);q.enter(site+11)}},
  ret(v){if(row)q.out(site+11);return v},
  stop(){
   const length=ticks()-frameStart
   assert(!depth&&!site&&row===mats[0])
   row=null
   const post=length-totals.reduce((a,b)=>a+b[0],0)
   const rows=[post,...totals.map(v=>v[0])].map((ns,i)=>{
    const m=mats[i];m[0]+=ns
    const buckets=Array.from(m.slice(0,base))
    const sites=[]
    let check=buckets.reduce((a,b)=>a+b,0)
    for(let id=1;id<145;id++){
     const o=base+id*width
     if(!m[o+1])continue
     sites.push([id,...m.slice(o,o+width)])
     check+=m[o+8]+m[o+9]+m[o+10]+m[o+11]
    }
    assert(check===ns&&m.every(v=>v>=0&&Number.isSafeInteger(v)))
    return [ns,i?totals[i-1][1]:0,buckets,sites]
   })
   return {ns:length,eventCount,rows}
  }
 }
 return q
}
export function open(clock){
 const ticks=createRequire(import.meta.url)(clock)
 const q=mark(ticks)
 function dry(n){
   q.frame();q.begin()
   for(let i=0;i<n;i++){
    q.ask(1);q.sealed();q.reachDone();q.local();q.read();q.raw();q.ret(null);q.back(1,null)
   }
   q.finish();return q.stop().rows[1][0]/n
 }
 return {q,overhead:()=>Array.from({length:5},()=>dry(12000))}
}
