// Host-neutral timer. The caller injects only the dedicated worker factory and a diagnostic clock.
let trace16,job16,active16,mode16,owner16,release16
function note16(label,n){
 const now=performance.now()
 trace16.parts.push({label,n,ms:now-trace16.start})
 if(mode16==='cancel'&&label==='chunk'&&active16)active16.stop('cancel')
}
async function send16(raw,signal){
 const sent=performance.now()
 const broker=owner16=globalThis.spawn16()
 trace16.sent=sent-trace16.start
 try{
  return await new Promise((resolve,reject)=>{
   let accepted
   broker.onerror=()=>reject(Error('worker-error'))
   signal.addEventListener("abort",()=>reject(Error('abort')),{once:true})
   broker.onmessage=({data:r})=>{
    if(r.failed)return reject(Error('invalid'))
    if(r.data){
     accepted=r.data;trace16.workerHashMs=r.hashMs;trace16.workerParseMs=r.parseMs
     trace16.receivedBack=performance.now()-trace16.start
    }else if(r.detached&&accepted){
     trace16.returnDetached=true;resolve(accepted)
    }else reject(Error('transfer'))
   }
   broker.postMessage(raw,[raw.buffer])
   trace16.sendDetached=raw.byteLength===0
   if(!trace16.sendDetached)reject(Error("copy"))
  })
 }finally{release16=broker.terminate();owner16=null}
}
export async function measure16(mode){
 mode16=mode;release16=undefined
 const task=mode==='transfer'?Transfer16:Trip15
 trace16={mode,parts:[],start:performance.now()}
 performance.mark('ws16-'+mode+'-begin')
 const t=active16=new task()
 await t.done
 performance.mark('ws16-'+mode+'-end')
 const end=performance.now(),s=t.stats
 const parts=trace16.parts,at=parts.find(x=>x.n>=131072)
 Object.assign(trace16,{prepareMs:end-trace16.start,read:s.read,chunks:s.chunks,through128KiB:at?.ms??null,
   received:s.received?s.received-trace16.start:null,mainHashMs:s.hashed?s.hashed-s.received:null,
   mainParseMs:s.hashed?s.verified-s.hashed:null,held:s.held,peak:s.peak,checks:s.checks,
   ready:!!t.data,fallBack:!t.data,error:s.error,reason:s.reason})
 job16=t;active16=null
 return trace16
}
export async function attest16(){
 const t=job16,v=t.data
 let proof={views:0,bytes:0,roots:0,digest:null,singleBuffer:false}
 if(v){
  const buffers=new Set()
  for(const {flags,y}of v.cells.values()){
   buffers.add(flags.buffer);buffers.add(y.buffer)
   proof.roots+=y.length;proof.views+=2
  }
  const raw=Array.from(buffers)[0]
  proof.singleBuffer=buffers.size===1;proof.bytes=raw.byteLength
  proof.digest=hex15(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)))
  check15(proof.singleBuffer&&proof.digest===pin15&&proof.bytes===size15&&proof.views===112&&proof.roots===84272,'round-trip')
 }
 t.stop('release');job16=undefined
 if(release16)await release16
 return {...proof,after:t.stats.held,inflight:t.stats.inflight}
}
