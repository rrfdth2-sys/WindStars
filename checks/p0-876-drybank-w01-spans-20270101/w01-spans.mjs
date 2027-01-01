// Private, opt-in QA for the exact DryBank Windows W01. Does not write into W01.
// Node 24 or 22.15+ with synchronous module hooks. No network or server.
import assert from 'node:assert/strict'
import {lstatSync,realpathSync,readFileSync as read} from 'node:fs'
import {resolve,join,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash,randomUUID} from 'node:crypto'
import * as modules from 'node:module'

export const entry='assets/index-Dwu4ngRO.js', three='assets/three-Bm3G5O4Q.js'
export const hash=b=>createHash('sha256').update(b).digest('hex')
export const pin={
 manifest:'73f1416d8a494e424c6c77334317aeb82c5f36ea13ebd5ee9ba7097f78df5772',
 web:'b4f00f4bd4f8b54152a1bdca2e53e9aaa67154f5c6060463e9a2d35a2542ccc9',
 launch:'0ba2b3805de3afbd2d9f604c45c28124927695ef6b2c7383ec0650ef52a8c583',
 entry:'171cefbc3d2c3f3ec15c9e97561e42f452336b2e61e15e5d3c41471933cdb078',
 three:'95998ba931b5eeeb8eb393d47f3ed414cd408f21d78d30cf77d6551aaeeb94aa'
}
export const variant='D876-W01-S1'
function once(src,marker,sub){
 const i=src.indexOf(marker)
 assert(i>=0&&i===src.lastIndexOf(marker),'W01 anchor is not unique')
 return src.slice(0,i)+sub+src.slice(i+marker.length)
}
function check(s,d){assert.equal(hash(s),d,'W01 digest mismatch')}
const tick='Math.round(performance.now()*1000)'
const tag={variant,web:pin.web,clock:'performance.now',unit:'rounded-us',
 intervals:'Host elapsed, nested. Original W01 GPU covers the whole render only.'}
export const marks={sim:'x.simBegin(),i.info.reset()',fixed:'x.fixed(),za(a1),Vn-=a1',stop:'x.simEnd();let ql=',
 ground:'z(a.position.x,a.position.z,h,a.position.y,a.zoom)',mirror:'k.reflect(i,a,h>0&&a.position.y>0&&f1(a.position.x,a.position.z)<163)',
 world:'i.render(d,a)',grade:'h>=2&&L.apply(i,yl("blur").checked&&(E.fly||E.burst>0)?.021:0)',
 decide:'reflect(y,m,v){p.material.uniforms.enabled.value=+v',
 matrix:'v.matrixWorldAutoUpdate===!0&&v.updateMatrixWorld(),L.parent===null&&L.matrixWorldAutoUpdate===!0&&L.updateMatrixWorld()',
 project:'qs(v,L,0,_.sortObjects)',sort:'p.finish(),_.sortObjects===!0&&p.sort(ie,le)',shadow:'be.render(G,v,L)'}
export function addEntry(src){
 check(src,pin.entry)
 assert(!src.includes('__W01S'))
 const m=marks
 src=once(src,'recorder:"D876-W01",','recorder:"D876-W01",spanProbe:'+JSON.stringify(tag)+',')
 src=once(src,'function Aa(U){const ul=','function Aa(U){let __W01S;const ul=')
 src=once(src,m.sim,'x.simBegin(),__W01S=__W01Sstart(ul?.row),i.info.reset()')
 src=once(src,m.fixed,'x.fixed(),__W01S&&__W01S.f.push('+tick+'),za(a1),__W01S&&__W01S.f.push('+tick+'),Vn-=a1')
 src=once(src,m.stop,'__W01S&&__W01S.t.push('+tick+');'+m.stop)
 src=once(src,m.ground,'__W01S&&__W01S.t.push('+tick+'),'+m.ground+',__W01S&&__W01S.t.push('+tick+')')
 src=once(src,m.decide,'reflect(y,m,v){const __W01Sr=globalThis.__wsF?.row?.s1;if(__W01Sr?.k===0)__W01Sr.m=+v;p.material.uniforms.enabled.value=+v')
 const at=k=>'__W01S&&__W01Spass(__W01S,i,'+k+')'
 src=once(src,m.mirror+','+m.world,[at(0),m.mirror,at(1),m.world,at(null)].join(','))
 src=once(src,m.grade,[at(2),m.grade,at(null)].join(','))
 return src+'\nfunction __W01Sstart(r){if(r)return r.s1={i:r.i,t:['+tick+'],f:[],m:null,k:null,b:0,v:[null,null,null],c:[]}}'+
 '\nfunction __W01Spass(q,i,k){q.t.push('+tick+');q.k=k;const a=i.info.render;q.c.push(a.calls,a.triangles)}\n'
}
export function addThree(src){
 check(src,pin.three)
 assert(!src.includes('__W01S'))
 const m=marks,stamp='__W01Sv&&__W01Sv.push('+tick+')'
 src=once(src,'if(y===!0)return;if('+m.matrix+',',
 'if(y===!0)return;const __W01Sv=__W01Sview(globalThis.__wsF?.row?.s1);if('+stamp+','+m.matrix+','+stamp+',')
 src=once(src,m.project+','+m.sort,[stamp,m.project,stamp,m.sort,stamp].join(','))
 src=once(src,m.shadow,
  '__W01Sv&&__W01Sshadow(__W01Sv,this),'+m.shadow+',__W01Sv&&__W01Sshadow(__W01Sv,this)')
 return src+
 '\nfunction __W01Sview(r){if(!r)return;const k=r.k;if((k===0||k===1||k===2)&&r.v[k]===null)return r.v[k]=[];r.b++}'+
 '\nfunction __W01Sshadow(v,r){const s=r.info.render;v.push('+tick+',s.calls,s.triangles)}\n'
}
export function addLauncher(src){
 check(src,pin.launch)
 src=once(src,'openWorld({high=false,test=null}={}){',
  "openWorld({high=false,test=null,qa}={}){assert(high===true&&!test&&typeof qa?.body==='function');")
 src=once(src,"'R8-63-DryBank-876-W01-Trace-20270101'","'R8-63-DryBank-876-W01-SpanQA-'+qaId")
 src=once(src,"function profileDir(){","function profileDir(qaId){")
 src=once(src,':profileDir();', ':profileDir(qa.id);')
 src=once(src,"'Downloads','WindStars','DryBank-876-W01'","'Downloads','WindStars','DryBank-876-W01-S1'")
 src=once(src,'status:200,body,contentType:', 'status:200,body:qa.body(f.name,body),contentType:')
 return once(src,'W01 Trace · 正在加载','W01 S1 · 分项 QA · 正在加载')
}
const derived={entry:'c6d2268a84dfb6b01be0641bcd18994f58aade25115a2a1519f7d79b51a0edbd',
 three:'57d8d5b08c8c68e73d6aeaede4b6830a28b7d0201d2949da22942621337f1681',
 launch:'4bd33f9d434b592f77b6b3102344146beb194ca8719e5566e5ab7d691d9b42de'}
export function verify(root){
 const start=realpathSync(root)
 const data=p=>{
  assert(!p.includes('\\')&&p.split('/').every(v=>v!=='.'&&v!=='..'&&v),'bad W01 member')
  let file=start
  for(const v of p.split('/')){file=join(file,v);assert(!lstatSync(file).isSymbolicLink())}
  assert(file.startsWith(start+sep)&&lstatSync(file).isFile())
  return read(file)
 }
 const manifest=data('SHA256SUMS')
 check(manifest,pin.manifest)
 const seen=new Set()
 for(const line of manifest.toString().trimEnd().split(/\r?\n/)){
  const [,h,p]=/^([a-f0-9]{64})  (.+)$/.exec(line)
  assert(!seen.has(p));check(data(p),h);seen.add(p)
 }
 assert.equal(seen.size,155)
 const raw=name=>data('app/trace/'+name).toString()
 const js=addEntry(raw(entry)),gl=addThree(raw(three)),launch=addLauncher(data('app/trace.mjs').toString())
 check(js,derived.entry);check(gl,derived.three);check(launch,derived.launch)
 function body(name,original){
  if(name===entry||name===three){
   const k=name===entry?'entry':'three'
   check(original,pin[k])
   const out=Buffer.from(k==='entry'?js:gl)
   check(out,derived[k]);return out
  }
  return original
 }
 return {body,launch,url:pathToFileURL(join(start,'app','trace.mjs')).href,info:{variant,members:seen.size,pin,derived}}
}
export async function loadVerified(root){
 const {url,launch,body,info}=verify(root)
 assert.equal(typeof modules.registerHooks,'function','Node 24 or 22.15+ is required')
 let hits=0,api
 const h=modules.registerHooks({load(u,c,next){
  const m=next(u,c)
  if(u!==url)return m
  check(m.source,pin.launch)
  hits++;return {...m,source:launch}
 }})
 try{api=await import(url)}finally{h.deregister()}
 assert.equal(hits,1)
 assert.equal(api.expected,pin.web)
 const files=api.validate()
 assert.equal(files.length,101)
 assert.equal(hash(JSON.stringify(files)),pin.web)
 return {api,info:{...info,stockWeb:files.length},body}
}
async function cli(a){
 if(a.length!==2||!['--check','--run'].includes(a[0])){
  console.log('node w01-spans.mjs --check <extracted-W01>   |   --run <extracted-W01>')
  if(a.length)process.exitCode=1
  return
 }
 const {api,info,body}=await loadVerified(a[1])
 console.log(JSON.stringify(info,null,1))
 if(a[0]!=='--run')return
 console.log('S1 · 仅本地诊断，使用全新隔离目录。默认不记录。导出位置 Downloads/WindStars/DryBank-876-W01-S1')
 const {page,ctx}=await api.openWorld({high:true,qa:{body,id:randomUUID()}})
 try{if(!page.isClosed())await new Promise(done=>page.once('close',done))}
 finally{await ctx.close().catch(()=>{})}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
 cli(process.argv.slice(2)).catch(e=>{console.error('S1 未启动或已停止。请核对 W01 原件、Node 版本及可用浏览器。',e.code??e.name);process.exitCode=1})
