// Headless Node component tests only. No browser, profile, game, recording or real clipboard.
const {readFileSync:read,writeFileSync:write}=require('node:fs')
const {join,resolve}=require('node:path')
const {createHash}=require('node:crypto')
const {createRequire}=require('node:module')
const assert=require('node:assert/strict')
const out=resolve(process.argv[2]),code=join(out,'coach'),root=join(out,'runner/web')
const req=createRequire(join(code,'package.json')),parser=req('postcss'),es=req('esbuild')
const sha=s=>createHash('sha256').update(s).digest('hex')
const file=p=>read(p,'utf8'),source=k=>file(join(code,'src',k))
const html=file(join(root,'index.html'))
const sheet=file(join(root,html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"/)[1]))
assert.equal(sha(sheet),'cd8d22e1112e04d76d96251841c5d5623cd6d237a3df7e091b1bda49df532f72')
const inline=[...html.matchAll(/<style>([\s\S]*?)<\/style>/g)]
assert.equal(inline.length,1)
assert.equal(sha(inline[0][1]),'b99270039b3c72021364d5f138268beae98242d75c7ad03ae82980d6c664cfcd')
assert(html.indexOf('rel="stylesheet"')<html.indexOf('<style>'))
const ids=['map','settings','clock','options','quality','meter','journey','wayControls','layerNav','toast']
for(const id of ids)assert.equal(html.split('id="'+id+'"').length,2)
const walk=parser.parse(inline[0][1]).nodes.filter(x=>x.type==='rule')
const decl=r=>Object.fromEntries(r.nodes.filter(n=>n.type==='decl').map(d=>[d.prop,d.value]))
const walkScope='body:not(.lens):not(:has(> :is(#m02-rail-controls, #m02-unified-yard-controls):not([hidden]))) > #ws-full-perf > button'
assert.deepEqual(walk.map(r=>r.selector),[walkScope+'[hidden]',walkScope+':not([hidden])'])
assert.deepEqual(walk.map(decl),[{display:'none'},{display:'inline-flex',width:'auto','white-space':'nowrap'}])
const lake=[],transport=[]
parser.parse(sheet).walkRules(r=>{
 if(r.selector.includes('m04-lake-note'))lake.push(r)
 if(r.selector.includes('stop-tide]) #ws-full-perf'))transport.push(r)
})
assert.equal(lake.length,3);assert(lake.every(r=>r.selector==='#toast:has(>.m04-lake-note)'))
assert.equal(transport.length,4)
assert(transport[0].selector.includes('>#m02-unified-yard-controls:not([hidden])'))
assert(transport[0].selector.endsWith('#ws-full-perf>button[hidden]'))
assert.deepEqual(decl(transport[0]),{display:'none'})
for(const r of transport.slice(1)){
 assert.equal(r.parent.params,'(orientation:landscape)and (max-height:520px)')
 assert(r.selector.includes('>#m02-unified-yard-controls.m02-coach-panel:not([hidden])'))
}
assert.equal(decl(transport[1]).display,'grid')
assert.equal(decl(transport[2]).height,'44px')
assert(transport[3].selector.endsWith('#ws-full-perf>:is(pre,textarea):not([hidden])'))
assert.equal(decl(transport[3])['pointer-events'],'auto')
const main=source('main.ts'),activity=source('preview/m04-tour/lake.ts')
const toast=main.slice(main.indexOf('  function toast(s: string)'),main.indexOf('  let startNotice ='))
const mark=activity.slice(activity.indexOf('  const toast=(text:string)=>'),activity.indexOf('  const display=visual&&'))
assert(toast.includes('clearTimeout(timer)')&&toast.includes('2900')&&mark.includes('host.replaceChildren(note)'))
const hook=main.slice(main.indexOf('  function settings() {'),main.indexOf('  select("quality").selectedIndex'))
assert(hook.includes('el("map").onclick = () => showMap();')&&hook.includes('dialog.showModal()'))
const contents=[
 'import {createFullWorldPerf} from "./src/cartography/m02-full-world-perf.local";',
 'let timer=0; const el=(id:string)=>document.getElementById(id);const input=el;',
 toast,'export const ordinary=toast;',
 'export const note=((announce)=>{',mark,'return toast})(toast);',
 'export {createFullWorldPerf};',
 'export function bind(dialog,showMap,releaseControls,showInstalledBuild,hour){',hook,'}'
].join('\n')
const mod=es.buildSync({stdin:{resolveDir:code,contents,loader:'ts'},bundle:true,write:false,
  define:{'import.meta.env.VITE_WS_PRIVATE_P0_BENCH55':'""'},format:'cjs',platform:'node'}).outputFiles[0].text
class Node extends EventTarget{
 constructor(tag){super();this.tag=tag;this.hidden=false;this.children=[];this.style={};this.classList={remove(){}}}
 set textContent(s){this.first=s;this.children=[]}
 get textContent(){return (this.first||'')+this.children.map(n=>n.textContent).join('')}
 append(...a){this.children.push(...a)}
 replaceChildren(...a){this.textContent='';this.append(...a)}
 click(){this.dispatchEvent(new Event('click'));this.onclick?.()}
 focus(){this.focused=true}
 select(){this.selected=true}
}
const el=Object.fromEntries([...ids,'title','sun','close','installed-build'].map(k=>[k,new Node(k)]))
const doc=Object.assign(new EventTarget(),{body:new Node('body'),createElement:t=>new Node(t),getElementById:id=>el[id]})
let tick=0;const timers=new Map(),events=[]
const modRef={exports:{}}
const ctx={document:doc,performance,devicePixelRatio:1,navigator:{},module:modRef,
 window:{setTimeout(fn,ms){assert.equal(ms,2900);timers.set(++tick,fn);return tick}},clearTimeout:id=>timers.delete(id)}
require('node:vm').runInNewContext(mod,ctx)
const {ordinary,note,createFullWorldPerf,bind}=modRef.exports
const check=(label,ok)=>{assert(ok,label);events.push(label)}
note('沿花岸向西，再向湖边走到第二盏莲灯')
check('one marker, one timer',el.toast.children.length===1&&el.toast.children[0].className==='m04-lake-note'&&timers.size===1)
note('小记 · 朱鲤衔来一瓣霞光')
check('replace lake child',el.toast.children.length===1&&el.toast.textContent==='小记 · 朱鲤衔来一瓣霞光'&&timers.size===1&&timers.has(2))
ordinary('松岭南站 · 潮汐矿车已停稳')
check('plain text clears marker',el.toast.children.length===0&&el.toast.textContent==='松岭南站 · 潮汐矿车已停稳'&&timers.size===1&&timers.has(3))
timers.get(3)()
check('stock fade',el.toast.style.opacity==='0')
note('听湖风，等纸鲤游上月环')
check('re-enter lake',el.toast.style.opacity==='1'&&el.toast.children.length===1&&timers.size===1)
let maps=0,opens=0,closes=0,releases=0
const dialog={classList:{remove(){}},showModal(){opens++},close(){closes++}}
bind(dialog,()=>maps++,()=>releases++,()=>{},10.35)
el.map.click();check('map dispatch only',maps===1&&!opens)
el.settings.click()
check('settings dispatch and section visibility',opens===1&&releases===1&&!el.options.hidden&&el.journey.hidden&&el.wayControls.hidden&&el.title.textContent==='世界设置')
el.close.click();check('close dispatch',closes===1)
const empty={step(){},physicsPipeline:{step(){}},queryPipeline:{update(){}}}
createFullWorldPerf(empty,{domElement:new Node('canvas'),getPixelRatio:()=>1})
const panel=doc.body.children[0],[run,summary,raw,copy]=panel.children
check('initial diagnostics hidden',panel.id==='ws-full-perf'&&copy.hidden&&raw.hidden&&summary.hidden&&run.textContent==='性能记录 10秒')
run.click();check('recorder start handler',run.textContent==='停止记录'&&copy.hidden&&!summary.hidden)
run.click();check('recorder cancel handler',run.textContent==='再测 10秒'&&JSON.parse(raw.value).status==='cancelled'&&!copy.hidden&&raw.hidden)
copy.click();check('manual copy fallback',!raw.hidden&&raw.selected&&raw.focused&&copy.textContent==='已选中，长按复制')
run.click();check('restart hides raw and copy',raw.hidden&&copy.hidden&&run.textContent==='停止记录')
const report={scope:'Node stubs only. Original component and extracted handlers. No map draw, real browser, game, measured frames, clipboard or save.',
 postcss:req('postcss/package.json').version,css:sha(sheet),inlineCopies:1,inline:sha(inline[0][1]),ids,
 lakeTops:lake.map(r=>decl(r).top),transportHiddenSelectors:1,compactSelectors:3,events}
write(join(out,'components.json'),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report))
