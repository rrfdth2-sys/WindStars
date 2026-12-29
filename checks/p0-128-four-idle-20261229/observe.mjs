
// Each span owns its elapsed wall time, all nested calls and their query counts.
// Compile the probes into the disposable Vite SSR module graph only.
const ts=require('typescript'), clock=()=>performance.now()
let row=null,queryCount=0,builds=0,solves=0
const calls=[],stack=[],hooks={trains:[],cars:[],maps:[],berths:[],shafts:[],through:[],yard:[]}
const probe=globalThis.__wsIdleProbe={
 hooks,
 start(key){
  if(row)stack.push([key,clock(),queryCount,builds])
 },
 end(){
  if(!row)return
  const now=clock(),[key,t,q,b]=stack.pop()
  const rec=row[key]??=[0,0,0,0]
  rec[0]++;rec[1]+=now-t;rec[2]+=queryCount-q;rec[3]+=builds-b
 },
 hit(name,k=1){if(row)row[name]=(row[name]??0)+k},
 query(){if(row)queryCount++}
}
function span(name,action){
 probe.start(name)
 try{return action()}finally{probe.end()}
}
function wrap(o,k,tag){
 const f=o[k];assert.equal(typeof f,'function',tag)
 o[k]=function(...args){
  if(row){if(tag==='solver')solves++;if(tag==='build')builds++}
  probe.start(tag)
  try{return f.apply(this,args)}finally{probe.end()}
 }
}
function measureNative(w){
 wrap(w.physicsPipeline,'step','solver')
 wrap(w.queryPipeline,'update','build')
 wrap(w,'step','worldInner')
 return {}
}
const trace={
 'm02-shaft-host':{map:'shaftMap'},
 'm02-world-ride':{tick:'service',draw:'stockDraw',syncShell:'shell',tickEmpty:'empty',tickTide:'tide',tickTurn:'turn'},
 'm02-loaded-lift-device':{step:'lift'},
 'm02-lift-through':{step:'through'},
 'm02-unified-yard.local':{tick:'yard'},
 'm02-transfer-native-fixture':{prepareFixed:'prepare',occupied:'pointOccupancy',feedback:'feedback'},
 'm02-transfer-desk':{step:'desk',snapshot:'snapshot',body:'body',hardware:'hardware'},
 'm02-transfer-dispatch':{step:'dispatch'},
 'm02-transfer-travel':{step:'yardMotion'},
 'm02-s43-carrier':{update:'pointUpdate',observe:'pointObserve'},
 'p0-owner53':{read:'actor',close:'coverage'},
 'sealed-cells':{beforeStep:'guard'},
 'solver-regions':{run:'regions'},
 'physics':{move:'move',beforeStepping:'props',stream:'stream'},
 'traffic':{advance:'carrier'}
}
const inject={
 'm02-jade-mirror-entry':['data.u01RailVehicleOwners=String(services.length);',
  'globalThis.__wsIdleProbe.hooks.trains.push(...services);'],
 'm02-unified-yard.local':['  const mineView=offerCoach?',
  `globalThis.__wsIdleProbe.hooks.yard.push(()=>({pending,authorized,coach:!!coach,plate:!!plate,
   state:desk.state(),passenger:passenger.busy(),tick:rig.tick,
   cars:globalThis.__wsIdleProbe.hooks.berths.slice(),parked:roles.map(r=>[rig.travel[r].stationary,drives[r].point().position])}));`],
 'm02-lift-through':[' return {line,out,seam,limits,step,canStop,','globalThis.__wsIdleProbe.hooks.through.push(()=>[active,request,tick,eligible]);'],
 'm02-loaded-lift-device':[' const hull=new R.Cuboid(1.20,1.195,.62);',
  'globalThis.__wsIdleProbe.hooks.shafts.push(()=>{const v=ctl.view();return [v.phase,v.v,!!v.owner,v.y,v.side,v.goal,datum()]});'],
 'sealed-cells':['state.queries++;','globalThis.__wsIdleProbe.query();'],
 'solver-regions':['stats.masked=handles.length;','globalThis.__wsIdleProbe.hit("maskWrites",2*handles.length);'],
 'traffic':['body.setNextKinematicTranslation(pos);',
  'globalThis.__wsIdleProbe.hit(old.equals(pos)?"parkedCarrierPose":"movingCarrierPose");'],
 'cable-cabin':['leaf.col.setTranslationWrtParent({ x, y: 1.36, z: end.z });','globalThis.__wsIdleProbe.hit("doorOffset"),']
}
const observe={name:'timing-only',enforce:'pre',transform(source,id){
 if(!id.includes('/coach/src/')||!id.endsWith('.ts'))return
 const name=id.split('/').at(-1).slice(0,-3)
 if(!Object.hasOwn(trace,name)&&!Object.hasOwn(inject,name))return
 const spec=trace[name]??{},pair=inject[name]
 // Observe existing reads. Calling service.map() or service.state() extra would itself issue rays.
 const tap=(a,b)=>{assert.equal(source.split(a).length,2,a);source=source.replace(a,b)}
 if(name==='m02-world-ride')tap('const v=vehicle.view().v;',
    'const statusForProbe=vehicle.view(),v=statusForProbe.v;globalThis.__wsIdleProbe.hooks.cars.push([statusForProbe.s,v,statusForProbe.arm,!!statusForProbe.occupied,!!statusForProbe.switchContext,!!statusForProbe.blockedBy]);')
 if(name==='m02-jade-mirror-entry')tap('const live=s.map().dynamic.vehicles;',
    'const mapForProbe=s.map().dynamic,live=mapForProbe.vehicles;globalThis.__wsIdleProbe.hooks.maps.push([mapForProbe.selected?.length??0,live[0].position]);')
 if(name==='m02-transfer-desk')tap('const berth=drive.current(),target=drive.target(),body=new Set<ExchangeZone>();',
    'const berth=drive.current(),target=drive.target(),body=new Set<ExchangeZone>();globalThis.__wsIdleProbe.hooks.berths.push([q.s,q.v,q.arm,!!target,!!q.occupied,!!q.switchContext]);')
 if(pair){
  const [match,before]=pair
  assert.equal(source.split(match).length,2,name+' anchor')
  source=source.replace(match,before+'\n'+match)
 }
 const ast=ts.createSourceFile(id,source,ts.ScriptTarget.Latest,true)
 const edits=[]
 function scan(node){
  if(ts.isFunctionLike(node)&&node.body&&ts.isBlock(node.body)){
   const k=node.name?.getText(ast)??(ts.isVariableDeclaration(node.parent)?node.parent.name.getText(ast):null)
   if(k&&Object.hasOwn(spec,k)){
    let tag=spec[k]
    if(tag==='actor')tag=node.body.getText(ast).includes('outsideShaft')?'liftCheck':'vehicleCheck'
    const body=node.body
    calls.push([name,k,tag])
    edits.push([body.getStart(ast)+1,'globalThis.__wsIdleProbe.start("'+tag+'");try{'],
      [body.getEnd()-1,'}finally{globalThis.__wsIdleProbe.end();}'])
   }
  }
  ts.forEachChild(node,scan)
 }
 scan(ast)
 for(const [pos,code] of edits.sort((a,b)=>b[0]-a[0]))source=source.slice(0,pos)+code+source.slice(pos)
 return {code:source,map:null}
}}
