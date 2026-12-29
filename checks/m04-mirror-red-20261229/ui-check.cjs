// Component checks only. Never load a browser or change a running game.
// Use geometry.cjs from the immediately preceding Mirror candidate first.
const assert=require('node:assert/strict'),fs=require('node:fs')
const {resolve,join}=require('node:path'),{createHash}=require('node:crypto')
const root=resolve(process.argv[2]),read=p=>fs.readFileSync(join(root,p))
const digest=b=>createHash('sha256').update(b).digest('hex')
const bundles=fs.readdirSync(root).filter(p=>/^paper-[a-f0-9]{64}\.cjs$/.test(p))
assert.equal(bundles.length,1)
assert.equal(bundles[0],"paper-"+digest(read(bundles[0]))+".cjs")
const old=resolve(process.argv[3]||join(__dirname,'../m04-mirror-four-20261229'))
for(const p of ['geometry.json','contracts.json'])assert(read(p).equals(fs.readFileSync(join(old,p))),p)
const {T,makeTour,plan,installTrail,height,terrainSurface,waters}=require(join(root,bundles[0]))
const cases=[]
function check(label,condition){assert(condition,label);cases.push(label)}
class Element{
 constructor(tag){this.tag=tag;this.dataset={};this.textContent=""}
 append(...nodes){this.children.push(...nodes)}
 prepend(...nodes){this.children.unshift(...nodes)}
 set textContent(s){this.literal=s;this.children=[]}
 get textContent(){return this.literal+this.children.map(c=>typeof c==='string'?c:c.textContent).join('')}
 replaceChildren(...nodes){this.textContent='';this.append(...nodes)}
}
const documentBefore=global.document,host=new Element('div')
global.document={getElementById:id=>id==='toast'?host:null,createElement:tag=>new Element(tag)}
const v=installTrail(new T.Scene(),new T.Group(),{id:'lake-ui-unit',tile:plan.tile,wings:[],stops:[],chips:[],plants:[]},()=>0)
const home={x:plan.home[0],y:plan.home[1],z:plan.home[2]}
const announcement='沿花岸向西，再向湖边走到第二盏莲灯'
let count=0,interrupt=false
const announce=text=>{count++;host.textContent=interrupt?'world':text}
// Named empty plant groups satisfy the unrelated tea menu in this unit.
const models=new T.Group()
for(const name of ['Flower_3_Group','Fern_1']){const g=new T.Group();g.name=name;models.add(g)}
const tour=makeTour(()=>'L0',{},{ridge:()=>'idle',star:()=>false},announce,()=>false,v,models)
function start(){
 tour.clear()
 const list=new Element('list')
 tour.menu(list,home,()=>{})
 list.children.find(e=>e.dataset.m04Lake==='koi').children.find(e=>e.textContent.includes('沿花岸看双鲤')).onclick()
}
try{
 start()
 check('one original toast call per action',count===1)
 check('literal text in single local marker',host.textContent===announcement&&host.children.length===1&&host.children[0].className==='m04-lake-note')
 start()
 check('no stacked nodes on reuse',count===2&&host.children.length===1)
 announce('ordinary')
 check('subsequent textContent removes marker',host.textContent==='ordinary'&&!host.children.length)
 interrupt=true;start()
 check('other announcement wins',host.textContent==='world'&&!host.children.length)
 interrupt=false;delete global.document.getElementById;start()
 check('no node keeps original callback',count===5&&host.textContent===announcement&&!host.children.length)
}finally{v.dispose();if(documentBefore)global.document=documentBefore;else delete global.document}
const source=read('coach/src/land.ts').toString()
assert(source.includes('0.55 * (z - 115) + 3 * sin((z - 115) * 0.15)'))
assert(source.includes('z > 86 ? abs(x - trail(z)) : 999,'))
assert(source.includes('min(lane(x, z), path(x, z))'))
const x=-13,z=86.5,center=.55*(z-115)+3*Math.sin((z-115)*.15),floor=terrainSurface(height,x,z)
check('dry meadow trail start',Math.abs(x-center)<.05&&z>86&&floor>7.53&&floor<7.54&&!waters.sample({x,y:floor,z},0))
const report={scope:'Isolated component and terrain only. No game session.',cases,
  geometryFileSHA256:digest(read('geometry.json')),matchingPriorContracts:JSON.parse(read('contracts.json')).count,
  trail:{x,z,center,offset:Math.abs(x-center),floor,meadowY:height(0,115)}}
fs.writeFileSync(join(root,'ui-check.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600})
console.log(JSON.stringify(report))
