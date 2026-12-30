// Appended only to the isolated nature.ts overlay. No persistent data or waiting in the frame.
const epoch13="d8da705a367a1536633f80b723d3150f760ba01e33a5042566e87e747fe47528";
const pin13="c7b68284bb0a93f6fb8f252ae44f41b4727ba412e457281448a42782ed281f8f";
type Entry13=[number,number,number,string];
type Packet13=Awaited<ReturnType<typeof validate13>>;
const hex13=(v:Uint8Array)=>Array.from(v,x=>x.toString(16).padStart(2,"0")).join("");
const hash13=async(v:Uint8Array<ArrayBuffer>)=>hex13(new Uint8Array(await crypto.subtle.digest("SHA-256",v)));
function check13(ok:unknown):asserts ok{if(!ok)throw Error("invalid grass packet");}
async function validate13(file:Uint8Array<ArrayBuffer>,[a,b,size,pin]:Entry13){
  check13(file.length===size && await hash13(file)===pin);
  const d=new DataView(file.buffer),u=(o:number)=>d.getUint32(o,true);
  check13(d.getUint32(0)===0x57534742 && d.getUint16(4,true)===1 && file[6]===0 && file[7]===1);
  check13(d.getInt32(8,true)===a && d.getInt32(12,true)===b && u(16)===(((a*51421+b*7331)^431)>>>0));
  check13(u(44)===1560 && u(36)>=3120 && u(36)<=23400 && hex13(file.subarray(48,80))===epoch13);
  check13(u(144)===32 && u(148)===28 && u(152)===0 && u(156)===0);
  const n=u(20),v=u(24);
  check13(n<=1560 && v>=12*n && v<=33*n && v%3===0 && u(28)===32*n+28*v && u(32)===u(28) && size===160+u(28));
  check13(await hash13(file.subarray(160))===hex13(file.subarray(80,112)));
  let start=0,previous=-1;
  for(let j=0;j<n;j++){
    const o=160+j*32,x=d.getFloat64(o,true),z=d.getFloat64(o+8,true),y=d.getFloat64(o+16,true);
    const len=d.getUint16(o+28,true),index=d.getUint16(o+30,true);
    check13(u(o+24)===start && (len===12||len===33) && previous<index && index<1560);
    check13(x>=10*a && x<10*(a+1) && z>=10*b && z<10*(b+1) && Number.isFinite(y) && y>=.58);
    previous=index;start+=len;
  }
  check13(start===v);
  const base=160+32*n;
  return {d,n,pos:new Float32Array(file.buffer,base,3*v),tint:new Float32Array(file.buffer,base+12*v,3*v),
    sway:new Float32Array(file.buffer,base+24*v,v)};
}
class Episode13{
  private controller=new AbortController();
  private ready=new Map<string,Packet13>();
  private failed=new Set<string>();
  private active=true;
  selected=false;
  // Size counters refer to owned packet storage, not GC or internal copies by fetch/Web Crypto.
  readonly stats={start:performance.now(),index:0,select:0,stop:0,settle:0,started:0,errors:0,
    nSelect:0,nFirst:0,read:0,chunks:0,inflight:0,peak:0,held:0,hits:0,misses:0,broken:0,
    indexFailed:false,timeline:[] as [number,number,number,number][]};
  readonly done:Promise<void>;
  constructor(){
    this.done=this.load().catch(()=>{if(this.active)this.stats.indexFailed=true;})
      .finally(()=>{this.stats.settle=performance.now();});
  }
  private async read(path:string,size:number){
    const res=await fetch(new URL("./v01f/grass-window/"+path,location.href),{
      signal:this.controller.signal,mode:"same-origin",redirect:"error",cache:"no-store"});
    const len=res.headers.get("content-length");
    if(!this.active || res.status!==200 || res.redirected || !res.body || (len!==null && len!==String(size))){
      await res.body?.cancel();throw Error("grass unavailable");
    }
    const reader=res.body.getReader(),dst=new Uint8Array(size);
    let i=0;
    try{
      for(;;){
        const r=await reader.read();
        check13(this.active);
        if(r.done)break;
        this.stats.read+=r.value.length;this.stats.chunks++;
        check13(i+r.value.length<=size);
        dst.set(r.value,i);i+=r.value.length;
      }
      check13(i===size);
    }catch(e){await reader.cancel().catch(()=>{});throw e;}
    finally{reader.releaseLock();}
    return dst;
  }
  private async load(){
    const index=await this.read("index.json",4194);
    check13(await hash13(index)===pin13 && this.active);
    const m=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(index));
    check13(m.v===1 && m.epoch===epoch13 && m.n===30391784 && Array.isArray(m.cells) && m.cells.length===49);
    const cells:Entry13[]=m.cells;
    let total=0,next=0;
    for(const [i,[a,b,size,pin]]of cells.entries()){
      check13(Number.isSafeInteger(a) && Number.isSafeInteger(b) && Number.isSafeInteger(size));
      check13(a===cells[0][0]+Math.floor(i/7) && b===cells[0][1]+i%7);
      check13(size>=160 && size<=1491520 && /^[0-9a-f]{64}$/.test(pin));total+=size;
    }
    check13(total===m.n);
    const s=this.stats;
    s.index=performance.now();
    const lane=async()=>{
      while(this.active && next<cells.length){
        const id=next++,entry=cells[id],[a,b,size]=entry,key=a+","+b;
        const start=performance.now();
        s.started++;s.inflight+=size;s.peak=Math.max(s.peak,s.held+s.inflight);
        try{
          const f=await this.read(id+".wsgb",size),got=performance.now();
          if(!this.active)return;
          const packet=await validate13(f,entry);
          if(!this.active)return;
          this.ready.set(key,packet);s.held+=size;
          s.timeline.push([id,start,got,performance.now()]);
        }catch{
          if(this.active){s.errors++;this.failed.add(key);}
        }finally{s.inflight-=size;}
      }
    };
    await Promise.all([lane(),lane()]);
  }
  select(){
    this.selected=true;this.stats.select=performance.now();this.stats.nSelect=this.ready.size;
  }
  take(key:string){
    if(!this.selected || !this.active)return;
    const s=this.stats;
    if(!s.hits && !s.misses)s.nFirst=this.ready.size;
    const packet=this.ready.get(key);
    if(!packet){s.misses++;if(this.failed.has(key)||s.indexFailed)s.broken++;return;}
    this.ready.delete(key);s.held-=packet.d.byteLength;s.hits++;
    return packet;
  }
  stop(){
    if(!this.active)return;
    this.active=false;this.stats.stop=performance.now();
    this.ready.clear();this.failed.clear();this.stats.held=0;this.controller.abort();
  }
}
class Window13{
  current?:Episode13;
  private retiring=false;
  begin(){
    if(this.current || this.retiring || document.hidden || typeof fetch!=="function" || typeof AbortController!=="function" ||
       !globalThis.crypto?.subtle || new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)return;
    this.current=new Episode13();
  }
  cancel(){
    const episode=this.current;if(!episode)return;
    this.current=undefined;this.retiring=true;
    episode.stop();void episode.done.then(()=>{this.retiring=false;});
  }
  close(){if(!this.current?.selected)this.cancel();}
  finish(){if(this.current?.selected)this.cancel();}
}
const scenes13=__WS_PRIVATE_CREEK__ && import.meta.env.VITE_WS_PRIVATE_K_BAKE_WINDOW==="1" &&
  import.meta.env.VITE_WS_PRIVATE_K_BAKE_EPOCH===epoch13
  ?new WeakMap<T.Scene,Window13>():undefined;
export function archiveFor(scene:T.Scene){
  if(!scenes13)return;
  let bank=scenes13.get(scene);
  if(!bank){bank=new Window13();scenes13.set(scene,bank);}
  return bank;
}
function restore13(a:number,b:number,scene:T.Scene,material:T.ShaderMaterial,trial:ReturnType<typeof trialScatter>,cell:Packet13){
  // The original trialScatter remains the only mask owner. Never retry after any predicate has run.
  const points:number[]=[],colors:number[]=[],weights:number[]=[];
  const groups=trial.capture(a,b,points,colors,weights);
  if(groups){
    const d=cell.d;
    for(let j=0;j<cell.n;j++){
      const o=160+j*32,from=d.getUint32(o+24,true),end=from+d.getUint16(o+28,true);
      groups.root(d.getFloat64(o,true),d.getFloat64(o+8,true),d.getFloat64(o+16,true));
      for(let k=3*from;k<3*end;k++){points.push(cell.pos[k]);colors.push(cell.tint[k]);}
      for(let k=from;k<end;k++)weights.push(cell.sway[k]);
    }
  }
  const g=new T.BufferGeometry();
  groups?.finish(g);
  for(const [key,src,n]of [["position",groups?points:cell.pos,3],["tint",groups?colors:cell.tint,3],
    ["sway",groups?weights:cell.sway,1]] as const)g.setAttribute(key,new T.Float32BufferAttribute(src,n));
  const mesh=new T.Mesh(g,material);
  scene.add(mesh);return mesh;
}
