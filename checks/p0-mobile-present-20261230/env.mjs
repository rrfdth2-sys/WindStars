// CPU-only host. It consumes the verified release assets without writing into them.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve,sep,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolveObjectURL} from 'node:buffer'
import {Worker as Thread} from 'node:worker_threads'
const {createCanvas,loadImage,Path2D,Image,DOMMatrix,ImageData}=createRequire(import.meta.url)('@napi-rs/canvas')
const noop=()=>{}
const base=new URL('https://appassets.androidplatform.net/index.html')
const rawFetch=fetch,BaseRequest=Request
export function host(dir){
 const root=join(dir,'web'),loaded=new Set(),errors=[]
 const env=globalThis,windowEvents=new EventTarget(),items=[]
 const rafs=new Map();let serial=0,monitor=null
 const writes=(el,k,v,prev)=>{if(monitor)monitor(el,k,v,prev)}
 const dict=(node,prefix,start={})=>new Proxy(start,{set(t,k,v){const value=String(v);writes(node,prefix+k,value,t[k]);t[k]=value;return true},deleteProperty(t,k){writes(node,prefix+k,undefined,t[k]);return Reflect.deleteProperty(t,k)}})
 class UI extends EventTarget{
  constructor(tag){
   super()
   this.tagName=tag.toUpperCase();this.attrs={};this.children=[];this.parentNode=null
   this.dataset=dict(this,'data.')
   this.style=dict(this,'style.',{setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}})
   this._text='';this.checked=false;this.value='';this._hidden=false;this._disabled=false
   this.id='';this._classes=new Set;this.selectedIndex=0;this.open=false
   this.classList={add:(...a)=>a.forEach(k=>this._classes.add(k)),remove:(...a)=>a.forEach(k=>this._classes.delete(k)),
    contains:k=>this._classes.has(k),toggle:(k,on=!this._classes.has(k))=>{writes(this,'class.'+k,on,this._classes.has(k));if(on)this._classes.add(k);else this._classes.delete(k);return on}}
   this.relList={supports:()=>true}
   this.width=300;this.height=150;items.push(this)
  }
  set className(v){this._classes=new Set(String(v).split(/\s+/).filter(Boolean))}
  get className(){return [...this._classes].join(' ')}
  get hidden(){return this._hidden}
  set hidden(v){writes(this,'hidden',!!v,this._hidden);this._hidden=!!v}
  get disabled(){return this._disabled}
  set disabled(v){writes(this,'disabled',!!v,this._disabled);this._disabled=!!v}
  get textContent(){return this._text+this.children.map(c=>c.textContent||'').join('')}
  set textContent(v){v=String(v??'');writes(this,'text',v,this.children.length?this.textContent:this._text);this._text=v;if(this.children.length)this.replaceChildren()}
  set innerHTML(v){this.textContent='';this.insertAdjacentHTML('beforeend',v)}
  insertAdjacentHTML(where,html){
   assert.equal(where,'beforeend')
   let stack=[this]
   for(const [,close,tag,attrs,txt]of html.matchAll(/<(\/?)([a-z0-9-]+)([^>]*)>|([^<]+)/ig)){
    if(txt){stack.at(-1)._text+=txt;continue}
    if(close){assert.equal(stack.pop().tagName,tag.toUpperCase());continue}
    const child=new UI(tag)
    for(const [,k,double,single,raw]of attrs.matchAll(/([^=\s>]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))child.setAttribute(k,double??single??raw??'')
    stack.at(-1).append(child)
    if(!['br','hr','input','img'].includes(tag))stack.push(child)
   }
  }
  before(e){this.parentNode?.insertBefore(e,this)}
  after(e){this.parentNode?.insertBefore(e,this.parentNode.children[this.parentNode.children.indexOf(this)+1])}
  get firstElementChild(){return this.children[0]}
  get lastElementChild(){return this.children.at(-1)}
  get parentElement(){return this.parentNode}
  get options(){return this.children}
  get clientWidth(){return this.id==='world'?844:this.width}
  get clientHeight(){return this.id==='world'?390:this.height}
  get isConnected(){return this===doc.documentElement||!!this.parentNode?.isConnected}
  getContext(k){assert.equal(k,'2d');if(!this.paint||this.paint.width!==this.width||this.paint.height!==this.height){
   this.paint=createCanvas(this.width,this.height)
   const ctx=this.paint.getContext('2d'),blit=ctx.drawImage.bind(ctx)
   ctx.drawImage=(src,...args)=>blit(src instanceof UI?src.paint:src,...args)
  }return this.paint.getContext('2d')}
  contains(c){return c===this||this.children.some(n=>n.contains?.(c))}
  getBoundingClientRect(){return {x:0,y:0,left:0,top:0,width:this.clientWidth,height:this.clientHeight,right:this.clientWidth,bottom:this.clientHeight}}
  appendChild(e){
   this.append(e)
   if(e.tagName==='LINK'&&e.rel==='stylesheet') {
    const u=new URL(e.href,base),name='assets/'+u.pathname.split('/').pop()
    assert.equal(name,'assets/index-7VF0IE2q.css')
    readFileSync(join(root,name));loaded.add(name);setImmediate(()=>e.dispatchEvent(new Event('load')))
   }
   return e
  }
  append(...args){for(let e of args){if(typeof e==='string'){const t=new UI('span');t.textContent=e;e=t}e.remove?.();e.parentNode=this;this.children.push(e)}}
  prepend(...args){const prev=this.children.slice();this.replaceChildren(...args,...prev)}
  insertBefore(e,ref){if(!ref)return this.append(e);e.remove?.();e.parentNode=this;this.children.splice(this.children.indexOf(ref),0,e)}
  replaceChildren(...args){for(const e of this.children)e.parentNode=null;this.children=[];this.append(...args)}
  remove(){if(this.parentNode){const arr=this.parentNode.children;arr.splice(arr.indexOf(this),1);this.parentNode=null}}
  setAttribute(k,v){v=String(v??'');writes(this,'attr.'+k,v,this.attrs[k]);this.attrs[k]=v
   if(k==='class')this.className=v
   else if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,v)=>v.toUpperCase())]=v
   else if(['checked','hidden','disabled','selected'].includes(k))this[k]=true
   else if(['id','name','type','title','value','role','rel','href'].includes(k))this[k]=v
   else if(k==='height'||k==='width')this[k]=parseInt(v)||0
  }
  hasAttribute(k){return this.getAttribute(k)!==null}
  getAttribute(k){if(k.startsWith('data-'))return this.dataset[k.slice(5).replace(/-([a-z])/g,(_,v)=>v.toUpperCase())]??null
   if(k==='id')return this.id||null
   return this.attrs[k]??null}
  removeAttribute(k){delete this.attrs[k];if(k==='id')this.id='';if(k==='hidden')this.hidden=false}
  setPointerCapture(){}releasePointerCapture(){}hasPointerCapture(){return false}
  focus(){doc.activeElement=this}scrollIntoView(){}
  querySelectorAll(sel){
   const attr=sel.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/)
   const ok=el=>attr?(el.hasAttribute(attr[1])&&(attr[2]===undefined||el.getAttribute(attr[1])===attr[2])):sel[0]==='#'?sel.slice(1)===el.id:sel[0]==='.'?el.classList.contains(sel.slice(1)):sel.toUpperCase()===el.tagName
   const out=[]
   function visit(u){for(const e of u.children){if(ok(e))out.push(e);visit(e)}}visit(this);return out
  }
  querySelector(sel){return this.querySelectorAll(sel)[0]??null}
  showModal(){this.open=true}
  close(){this.open=false;this.dispatchEvent(new Event('close'))}
  click(){if(!this.disabled){if(this.type==='checkbox'){this.checked=!this.checked;const c=new Event('change');this.dispatchEvent(c);this.onchange?.(c)}let e=new Event('click');this.dispatchEvent(e);this.onclick?.(e)}}
 }
 const doc=new EventTarget(),elements=[],known=new Map()
 Object.assign(doc,{baseURI:String(base),location:base,hidden:false,visibilityState:'visible',readyState:'complete',createElement:t=>new UI(t),
  createElementNS:(ns,t)=>Object.assign(new UI(t),{namespaceURI:ns}),createTextNode:t=>Object.assign(new UI('span'),{textContent:t}),
  getElementById:id=>{let x=known.get(id);if(x?.id===id&&x.isConnected)return x;const found=items.find(x=>x.id===id&&x.isConnected);if(found)known.set(id,found);return found??null},
  querySelectorAll:sel=>doc.documentElement.querySelectorAll(sel),querySelector:sel=>doc.documentElement.querySelector(sel),
  getElementsByTagName:sel=>doc.documentElement.querySelectorAll(sel)})
 for(const [tag,params,p,txt]of JSON.parse(readFileSync(join(dir,'dom.json')))){
  const el=new UI(tag);elements.push(el)
  if(p>=0)elements[p].append(el)
  if(tag==='html')doc.documentElement=el
  if(tag==='head'||tag==='body')doc[tag]=el
  for(const [k,v] of Object.entries(params))el.setAttribute(k,v)
  el._text=txt
  if(tag==='option'&&el.selected)elements[p].selectedIndex=elements[p].children.length-1
 }
 class Storage{
  db=new Map()
  getItem(k){return this.db.get(k)??null}
  setItem(k,v){this.db.set(k,String(v))}
  key(i){return [...this.db.keys()][i]??null}
  get length(){return this.db.size}
  removeItem(k){this.db.delete(k)}
 }
 // Empty in-memory content store for the release's fresh-install read path.
 // Fail on any unsupported transaction. No external DB or player data exists.
 const tables=new Map()
 const indexedDB={open(name,version){
  assert.equal(name,'windstars.content.1.mirror-perf-127k');assert.equal(version,1)
  const request={result:{close:noop,createObjectStore(k){assert(!tables.has(k));tables.set(k,new Map())},
   transaction(k,kind='readonly'){assert.equal(kind,'readonly');assert(tables.has(k));return {objectStore(s){
    assert.equal(s,k);return {get(key){const read={result:structuredClone(tables.get(k).get(key))};queueMicrotask(()=>read.onsuccess());return read}}
   }}}
  }}
  queueMicrotask(()=>{if(!tables.size)request.onupgradeneeded();request.onsuccess()})
  return request
 }}
 class Worker extends EventTarget{
  constructor(url){super();this.ready=resolveObjectURL(url).text().then(code=>{
   const pre='const {parentPort}=require("node:worker_threads");globalThis.self=globalThis;self.location={href:""};self.postMessage=(v,t)=>parentPort.postMessage(v,t);self.addEventListener=(k,f)=>parentPort.on(k,v=>f({data:v}));'
   const thread=this.thread=new Thread(pre+'\n'+code,{eval:true})
   thread.on('message',data=>{let e=new MessageEvent('message',{data});this.dispatchEvent(e);this.onmessage?.(e)})
   thread.on('error',e=>{throw e})
  })}
  postMessage(data,transfer){this.ready.then(()=>this.thread.postMessage(data,transfer))}
  terminate(){this.ready.then(()=>this.thread.terminate())}
 }
 class CPUOnly{
  constructor({canvas}){this.domElement=canvas;this.shadowMap={autoUpdate:true};this.sortObjects=true;this.clippingPlanes=[];this.xr={enabled:false};this.extensions={has:()=>false}
   this.info={reset:noop,render:{calls:0,triangles:0}};this.capabilities={getMaxAnisotropy:()=>4};this.state={buffers:{depth:{setMask:noop}}}}
  setSize(w,h){this.width=w;this.height=h;this.domElement.width=w*this.pixel;this.domElement.height=h*this.pixel}
  getContext(){return {DEPTH_BITS:0x0d56,getParameter(k){assert.equal(k,this.DEPTH_BITS);return 24}}}
  setPixelRatio(p){this.pixel=p}getPixelRatio(){return this.pixel}
  getSize(v){return v.set(this.width,this.height)}
  getDrawingBufferSize(v){return v.set(this.domElement.width,this.domElement.height)}
  setRenderTarget(t){this.target=t}getRenderTarget(){return this.target??null}
  copyFramebufferToTexture(){}render(){}clear(){}clearDepth(){}
 }
 class Soundless{
  currentTime=0;state='running';destination={};sampleRate=48000
  createBuffer(n,length){return {getChannelData:()=>new Float32Array(length)}}
  node(){const v={value:0,setValueAtTime:noop,setTargetAtTime:noop,linearRampToValueAtTime:noop,exponentialRampToValueAtTime:noop,cancelScheduledValues:noop}
    return {connect:t=>t,start:noop,stop:noop,disconnect:noop,frequency:{...v},Q:{...v},gain:{...v},playbackRate:{...v},detune:{...v}}}
  createGain(){return this.node()}createBufferSource(){return this.node()}createOscillator(){return this.node()}createBiquadFilter(){return this.node()}
 }
 Object.assign(env,{indexedDB,Path2D,Image,ImageData,DOMMatrix,document:doc,devicePixelRatio:1,innerWidth:844,innerHeight:390,self:env,window:env,location:base,
  localStorage:new Storage(),sessionStorage:new Storage(),Worker,CPUOnly,AudioContext:Soundless,
  addEventListener:windowEvents.addEventListener.bind(windowEvents),removeEventListener:windowEvents.removeEventListener.bind(windowEvents),dispatchEvent:windowEvents.dispatchEvent.bind(windowEvents),
  matchMedia:q=>({matches:q.includes('coarse'),media:q,addEventListener:noop}),
  requestAnimationFrame:fn=>{rafs.set(++serial,fn);return serial},cancelAnimationFrame:i=>rafs.delete(i),
  HTMLButtonElement:UI,HTMLElement:UI,HTMLCanvasElement:UI,Element:UI,
  KeyboardEvent:class extends Event{constructor(k,{code}){super(k,{cancelable:true});this.code=code;this.repeat=false}},
  ProgressEvent:class extends Event{constructor(k,data){super(k);Object.assign(this,data)}},
  createImageBitmap:async blob=>{let img=await loadImage(Buffer.from(await blob.arrayBuffer()));img.close=noop;return img},
  Request:class extends BaseRequest{constructor(req,init){super(typeof req==='string'?new URL(req,base):req,init)}},
  fetch:async(req,opts={})=>{
   const url=new URL(req instanceof BaseRequest?req.url:req,base)
   if(url.protocol==='blob:'||url.protocol==='data:')return rawFetch(req,opts)
   if(url.protocol==='file:'){const path=fileURLToPath(url);assert(path.startsWith(root+sep));return env.fetch(new URL(path.slice(root.length+1),base),opts)}
   assert.equal(url.origin,base.origin,url.origin)
   const name=decodeURIComponent(url.pathname.slice(1)),path=resolve(root,name)
   assert(path.startsWith(root+sep))
   let body
   try{body=readFileSync(path)}catch{errors.push(name);return new Response('not found',{status:404})}
   loaded.add(name)
   const type=path.endsWith('.png')?'image/png':path.endsWith('.wasm')?'application/wasm':path.endsWith('.json')?'application/json':'application/octet-stream'
   const r=new Response(body,{headers:{'Content-Type':type,'Content-Length':String(body.length)}})
   Object.defineProperty(r,'url',{value:url.href});return r
  }
 })
 for(const k of ['onresize','onkeydown','onkeyup','onblur','onbeforeunload','onpagehide','onfocus','onerror','onpointerdown','onpointerup','onpointermove'])env[k]=null
 return {id:k=>doc.getElementById(k),items,monitor:f=>{monitor=f},loaded,errors,raf(ts){
  const list=[...rafs.values()];rafs.clear();assert(list.length)
  for(const fn of list)fn(ts)
  if(env.failBoot)throw env.failBoot
 }}
}
