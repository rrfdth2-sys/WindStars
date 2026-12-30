 // Separate, non-playing menu unit tests. "p" below is a standalone Foot
 // argument to menu, never the hero. The title's layer callback stays bound
 // to the controlled character and only actual travel may switch that layer.
 const {terrainSurface}=await mod("cartography/ravine-habitat")
 const tests=[],layers=[],tags=["m04Roost","m04Windward","m04Bower"]
 const storageNames=()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i))
 const initialKeys=storageNames()
 const sample=(id,p,wanted)=>{
   const live=game.p.clone(),prior=JSON.stringify(m04tour.snapshot())
   const list=document.createElement("div")
   m04tour.menu(list,p,()=>{throw new Error("passive lookup must not select")})
   const all=list.children.flatMap(n=>Object.keys(n.dataset||{}).filter(t=>t.startsWith("m04")))
   const got=all.filter(t=>tags.includes(t))
   tests.push({id,p:p.toArray(),layer:world.layer(game.p),all,wanted})
   assert.deepEqual(got,wanted?[wanted]:[],id)
   assert(!m04tour.active()&&game.p.equals(live))
   assert.equal(JSON.stringify(m04tour.snapshot()),prior)
 }
 const floor=(x,z,dy=0)=>new T.Vector3(x,terrainSurface(land.height,x,z)+dy,z)
 const summit=(dx=0,dz=0,dy=0)=>new T.Vector3(130+dx,78.312+dy,-142+dz)
 const pair=(id,tag,a,b)=>{sample(id+"-in",a,tag);sample(id+"-out",b,null)}
 const place=()=>layers.push({at:game.p.toArray(),level:world.layer(game.p),step:now()})
 tick(22)
 place()
 for(const sign of [-1,1]){
   pair("roost-x"+sign,tags[0],floor(-112.5+1.8*sign,-16),floor(-112.5+1.84*sign,-16))
   pair("roost-y"+sign,tags[0],floor(-112.5,-16,.74*sign),floor(-112.5,-16,.78*sign))
   pair("bower-x"+sign,tags[2],floor(2.18*sign,115),floor(2.22*sign,115))
   pair("bower-y"+sign,tags[2],floor(0,115,.72*sign),floor(0,115,.76*sign))
 }
 pair("roost-north",tags[0],floor(-112.5,-22.68),floor(-112.5,-22.72))
 pair("roost-south",tags[0],floor(-112.5,-13.72),floor(-112.5,-13.68))
 pair("bower-north",tags[2],floor(0,112.52),floor(0,112.48))
 pair("bower-south",tags[2],floor(0,117.48),floor(0,117.52))
 sample("summit-on-low",summit(),null)
 const keysBefore=storageNames()
 assert.deepEqual(initialKeys,keysBefore)
 choice(openGuide(),"m04Bower","沿花坡寻蓝蝶","bower")
 openGuide();clear()
 const added=storageNames().filter(k=>!keysBefore.includes(k))
 assert.equal(added.length,1)
 assert(/wayfinding/.test(added[0]))
 const keyDigest=sha(added[0])
 travel("windward","L+1","site-3")
 place()
 for(const sign of [-1,1]){
   pair("windward-x"+sign,tags[1],summit(sign*1.78),summit(sign*1.82))
   pair("windward-z"+sign,tags[1],summit(0,sign*1.78),summit(0,sign*1.82))
   pair("windward-y"+sign,tags[1],summit(0,0,.43*sign),summit(0,0,.47*sign))
 }
 sample("roost-on-high",floor(-112.5,-16),null)
 sample("bower-on-high",floor(0,115),null)
 assert.equal(storageNames().length,keysBefore.length+1)
 assert(!sessionStorage.length&&!dialog.open&&!m04tour.active())
 const summary={scope:"Passive Foot arguments to the real menu at L0 spawn and L+1 site-3, not a player/appearance test. New memory storage only. One normal map transition. Separate from native.json.",
  ...meta,layers,tests,actions,keyDigest,addedKeyType:"existing wayfinding preference",addedCount:added.length,
  immobileProbes:true,final:true}
 flush("bounds.json",summary)
 console.log("boundary pairs",tests.length,"levels",layers.map(l=>l.level),"existing preference",keyDigest)
}
await withHost(null,null,run,"tour")
