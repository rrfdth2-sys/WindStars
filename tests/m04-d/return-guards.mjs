// Synthetic HUD input only. The real train and player are exercised in ridge.mjs.
import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'
import {resolve} from 'node:path'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {json,hash} from './world.mjs'
const v=await createServer({configFile:false,logLevel:'error',cacheDir:resolve('.m04d-ride-tests'),
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {ridgeVisit}=await v.ssrLoadModule('/src/preview/m04-d/ridge-tour.ts')
 const spec=json('src/preview/m04-d/ridge-dye.generated.json')
 const V=T.Vector3,platform=new V(...spec.platform),lip=new V(...spec.nose)
 const ground=new V(...spec.landing),sites=spec.stops.map(s=>new V(...s.at))
 const berth=153.9003431,car='-113.58610,28.55680,-207.13194'
 const foot={id:spec.station,capsuleEnabled:true,xyz:platform.clone().add(new V(0,.058,0)).toArray(),stanceM:.058}
 const ranks=[[spec.train,berth,0,0],['another',8,0,0],['third',24,0,0]]
 function visit(scenario){
   const log=[]
   const d={m02DualActive:spec.train,m02Station:spec.station,m02Speed:'0.00000',m02RailS:'153.90034',
      m02RidePhase:'ride',m02RideRevision:'1',m02Cart:car,m02AvatarCollider:'false',m02Feet:'true',
      m02DualTrains:JSON.stringify(ranks),m02TideShaft:JSON.stringify({id:spec.vehicle,stop:[[spec.station,berth]]})}
   const original={...d}
   let layer='L0'
   const observer=ridgeVisit(d,()=>layer,text=>log.push(text))
   const sample=(p,walk)=>{
     const before=JSON.stringify(d)
     observer.step(p,walk)
     assert.equal(JSON.stringify(d),before)
   }
   if(scenario==='noRailS')delete d.m02RailS
   if(scenario==='badVehicle')d.m02TideShaft=JSON.stringify({id:'unknown',stop:[[spec.station,berth]]})
   if(scenario==='rolling')d.m02Speed='0.001'
   if(scenario==='badSpeed')d.m02Speed=' '
   if(scenario==='badCart')d.m02Cart='unavailable'
   if(scenario==='farAtStop')sample(ground,false)
   else sample(new V(-113.42,29.56,-207.04),false)
   Object.assign(d,original,{m02RidePhase:'exit',m02RideRevision:'2'})
   if(scenario==='badCart')d.m02Cart='unavailable'
   if(scenario==='replacedOnExit')d.m02Cart='-111,29,-200'
   sample(platform,false)
   Object.assign(d,{m02RidePhase:'walk',m02CanBoard:'true',m02Cart:car,
    m02AvatarCollider:'true',m02ShaftDismount:JSON.stringify(foot)})
   if(scenario==='badCart')d.m02Cart='unavailable'
   if(scenario==='incompleteFoot')d.m02ShaftDismount=JSON.stringify({...foot,xyz:[]})
   if(scenario==='capsuleOff')d.m02AvatarCollider='false'
   if(scenario==='staleExit')d.m02ShaftDismount=JSON.stringify({...foot,capsuleEnabled:'false'})
   sample(platform,true)
   const route=[platform,lip,ground,...sites,ground,lip,platform]
   Object.assign(d,{m02DualActive:'',m02CanBoard:'false',m02Station:'',m02RideRevision:'0'})
   let skipped=0
   for(let i=1;i<route.length;i++){
     const a=route[i-1],b=route[i],steps=Math.ceil(a.distanceTo(b)/.07)
     for(let j=1;j<=steps;j++){
       const p=a.clone().lerp(b,j/steps)
       if(i===2&&j===10){
         if(scenario==='departed')d.m02DualTrains=JSON.stringify([[spec.train,berth+.5,.2,0]])
         if(scenario==='duplicate')d.m02DualTrains=JSON.stringify([...ranks,ranks[0]])
         if(scenario==='missingOwner')d.m02DualTrains='not-json'
         if(scenario==='differentService')d.m02DualActive='another'
         if(scenario==='wrongLayer')layer='L-1'
       }
       if(i===2&&j===11){d.m02DualActive='';layer='L0';d.m02DualTrains=original.m02DualTrains}
       if(scenario==='jump'&&i===2&&j<40)continue
       const slip=scenario==='seamNoise'&&i===2&&j<=3
       const airborne=scenario==='airborne'&&i===2&&j<=70
       const noFootAtMark=scenario==='skipMark'&&p.distanceTo(sites[1])<1.5
       if(slip||airborne||noFootAtMark)skipped++
       sample(p,!(slip||airborne||noFootAtMark))
     }
   }
   Object.assign(d,original,{m02RideRevision:'2',m02RidePhase:'walk',m02CanBoard:'true',m02AvatarCollider:'true'})
   sample(platform,true)
   if(scenario==='leftStationAgain'){
     for(let j=1;j<=30;j++)sample(platform.clone().lerp(lip,j/30),true)
   }
   if(scenario==='publishDelay')for(let i=0;i<5;i++)sample(platform,false)
   Object.assign(d,{m02RideRevision:'3',m02RidePhase:'board',m02CanBoard:'false',m02AvatarCollider:'false'})
   if(scenario==='badCart')d.m02Cart='unavailable'
   if(scenario==='wrongCar')d.m02Cart='-113,28,-200'
   if(scenario==='wrongSerial')d.m02RideRevision='7'
   sample(platform,false)
   d.m02RidePhase='ride'
   if(scenario==='wrongDriver')d.m02DualActive='another'
   sample(new V(-113.42,29.56,-207.04),false)
   const snap=observer.snapshot()
   if(snap.phase==='returned'){
     assert.equal(log[3],spec.stops.at(-1).hint)
     assert(log[3].includes('避开站牌'))
   }
   return {returned:snap.phase==='returned',count:log.length,skipped}
 }
 const accept=['normal','seamNoise','publishDelay']
 const reject=['noRailS','badVehicle','rolling','badSpeed','badCart','farAtStop','replacedOnExit',
   'incompleteFoot','capsuleOff','staleExit','departed','duplicate','missingOwner','differentService',
   'wrongLayer','jump','airborne','skipMark','leftStationAgain','wrongCar','wrongSerial','wrongDriver']
 const results=Object.fromEntries([...accept,...reject].map(k=>[k,visit(k)]))
 const unexpected=Object.keys(results).filter(k=>results[k].returned!==accept.includes(k))
 const record={scope:'Synthetic state transitions only',source:hash(read('src/preview/m04-d/ridge-tour.ts')),
   accept,reject,results,unexpected}
 if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(record,null,2)+'\n')
 console.log('unexpected',unexpected)
 assert.deepEqual(unexpected,[])
 assert(accept.every(k=>results[k].count===5))
 console.log('PASS',accept.length,reject.length)
}finally{await v.close()}
