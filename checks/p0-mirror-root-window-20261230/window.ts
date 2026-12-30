// Browser-facing overlay only. One immutable, bounded WSRC v1 asset. No fs, XHR, or awaited game callback.
const epoch15="b58193b7340b4040693137216f05a85600bbcbed3005633337b6c044d97cb8ed";
const profile15="d8da705a367a1536633f80b723d3150f760ba01e33a5042566e87e747fe47528";
const pin15="9eebdbdcc081be3344d144dacfedd91f2e75dcd6ed1bebd6db643b32ed91fe5f";
const size15=698880;
const hex15=(v:Uint8Array)=>Array.from(v,x=>x.toString(16).padStart(2,"0")).join("");
function check15(ok:unknown,why:string):asserts ok{if(!ok)throw Error(why);}
type Roots15={flags:Uint8Array,y:Float64Array};
// The trusted whole-file digest covers every directory entry, key, record digest and body.
function unpack15(raw:Uint8Array<ArrayBuffer>){
  const d=new DataView(raw.buffer),u=(o:number)=>d.getUint32(o,true);
  check15(raw.length===size15 && raw.byteOffset===0 && raw.buffer.byteLength===size15,"length");
  check15(d.getUint32(0)===0x57535243&&d.getUint16(4,true)===1&&raw[6]===1&&raw[7]===2,"schema");
  check15(u(8)===56&&u(12)===2752&&u(16)===size15&&u(20)===1560&&u(24)===10&&u(28)===392,"header");
  check15(hex15(raw.subarray(32,64))===epoch15,"version");
  const x0=d.getInt32(64,true),z0=d.getInt32(68,true),cells=new Map<string,Roots15>();
  let from=2752;
  for(let i=0;i<56;i++){
    const o=64+i*48,x=d.getInt32(o,true),z=d.getInt32(o+4,true),len=u(o+12);
    check15(x-x0===(i<49?Math.floor(i/7):i-49)&&z-z0===(i<49?i%7:-1),"layout");
    check15(u(o+8)===from&&len>=392&&len<=12872&&from+len<=raw.length,"range");
    const n=d.getUint16(from,true);
    check15(n<=1560&&len===392+8*n,"count");
    const flags=raw.subarray(from+2,from+392),y=new Float64Array(raw.buffer,from+392,n);
    let count=0;
    for(let j=0;j<1560;j++){
      const code=(flags[j>>2]>>((j&3)*2))&3;
      if(code===3)throw Error("reserved");
      if(code===2)count++;
    }
    check15(count===n,"decisions");
    for(let j=0;j<n;j++)if(!Number.isFinite(y[j])||y[j]<.58)throw Error("height");
    cells.set(x+","+z,{flags,y});
    from+=len;
  }
  check15(cells.size===56&&from===size15,"extent");
  return {cells,home:x0+3,base:z0+3};
}
class Trip15{
  private abort=new AbortController();
  private data?:ReturnType<typeof unpack15>;
  private active=true;
  private turned=false;
  private returned=false;
  selected=false;
  readonly stats={start:performance.now(),received:0,hashed:0,verified:0,select:0,stop:0,settle:0,
    nSelect:0,nFirst:0,read:0,chunks:0,inflight:0,peak:0,held:0,hits:0,misses:0,broken:0,
    checks:0,windows:0,reason:"",error:""};
  readonly done:Promise<void>;
  constructor(){
    this.done=this.load().catch(e=>{
      if(this.active)this.stats.error=e instanceof Error && ["length","response","digest","version","schema","header",
        "layout","range","count","reserved","decisions","height","extent"].includes(e.message)?e.message:"unavailable";
    }).finally(()=>{this.stats.inflight=0;this.stats.settle=performance.now();});
  }
  private async load(){
    const s=this.stats,signal=this.abort.signal;
    const res=await fetch(new URL("./v01f/grass-roots/window.wsrc",location.href),
      {mode:"same-origin",redirect:"error",cache:"no-store",signal});
    const len=res.headers.get("content-length");
    if(!this.active || res.status!==200 || res.redirected || !res.body || (len!==null && len!==String(size15))){
      await res.body?.cancel();throw Error("response");
    }
    const raw=new Uint8Array(size15),reader=res.body.getReader();
    s.inflight=s.peak=size15;
    try{
      for(;;){
        const chunk=await reader.read();
        check15(this.active,"abort");
        if(chunk.done)break;
        check15(s.read+chunk.value.byteLength<=size15,"length");
        raw.set(chunk.value,s.read);s.read+=chunk.value.byteLength;s.chunks++;
      }
      check15(s.read===size15,"length");
    }catch(e){await reader.cancel().catch(()=>{});throw e;}
    finally{reader.releaseLock();}
    s.received=performance.now();
    check15(hex15(new Uint8Array(await crypto.subtle.digest("SHA-256",raw)))===pin15,"digest");
    check15(this.active,"abort");s.hashed=performance.now();
    this.data=unpack15(raw);
    s.checks=this.data.cells.size;s.inflight=0;s.held=size15;s.verified=performance.now();
  }
  select(){
    this.selected=true;this.stats.select=performance.now();this.stats.nSelect=this.data?.cells.size??0;
  }
  enter(x:number,z:number,q:number){
    if(!this.active||!this.selected)return false;
    const s=this.stats;
    if(!s.windows)s.nFirst=this.data?.cells.size??0;
    s.windows++;
    if(q!==2)return false;
    if(!this.data)return true; // misses are counted on actual tile requests
    const a=Math.floor(x/10),b=Math.floor(z/10);
    if(a!==this.data.home)return false;
    if(b===this.data.base)this.returned=this.turned;
    else if(b===this.data.base-1)this.turned=true;
    else return false;
    return true;
  }
  take(key:string){
    const found=this.data?.cells.get(key);
    if(found){this.stats.hits++;return found;}
    this.stats.misses++;if(this.stats.error)this.stats.broken++;
  }
  finish(){
    return !this.data?(this.stats.error?"invalid":"unready"):this.returned?"returned":"";
  }
  stop(reason:string){
    if(!this.active)return;
    this.active=false;this.stats.stop=performance.now();this.stats.reason=reason;
    this.data=undefined;this.stats.held=0;this.abort.abort();
  }
}
class RootWindow15{
  current?:Trip15;
  private retiring=false;
  private timer?:ReturnType<typeof setTimeout>;
  begin(){
    if(this.current || this.retiring || document.hidden || typeof fetch!=="function" || typeof AbortController!=="function" ||
       !globalThis.crypto?.subtle || new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)return;
    this.current=new Trip15();
    this.timer=setTimeout(()=>this.cancel("expired"),15000);
    return this.current;
  }
  cancel(reason="cancel"){
    const t=this.current;if(!t)return;
    this.current=undefined;this.retiring=true;clearTimeout(this.timer);
    t.stop(reason);void t.done.then(()=>{this.retiring=false;});
  }
  close(){if(!this.current?.selected)this.cancel("closed");}
  enter(x:number,z:number,q:number){
    const t=this.current;
    if(!t?.selected)return;
    if(t.enter(x,z,q))return t;
    this.cancel("outside");
  }
  finish(t:Trip15){
    if(t!==this.current)return;
    const why=t.finish();if(why)this.cancel(why);
  }
}
const scopes15=__WS_PRIVATE_CREEK__ && import.meta.env.VITE_WS_PRIVATE_K_ROOT_WINDOW==="1" &&
  import.meta.env.VITE_WS_PRIVATE_K_ROOT_PROFILE===profile15 && import.meta.env.VITE_WS_PRIVATE_K_ROOT_EPOCH===epoch15
  ?new WeakMap<T.Scene,RootWindow15>():undefined;
export function archiveFor(scene:T.Scene){
  if(!scopes15)return;
  let bank=scopes15.get(scene);
  if(!bank){bank=new RootWindow15();scopes15.set(scene,bank);}
  return bank;
}
