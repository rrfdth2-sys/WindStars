 // Bind list callbacks and the post-step progress checks to their common original input state.
 const {copy,book,scene,zone,landmarks,wayfinding,route,diveSites,stopTracking,pool,layers:LAYERS}=ctx
 const {sites,ground,trail,PI}=ctx.land
 const {mesh,group,glow,gold}=ctx.art
 const {record,SITE_IDS,STAR_IDS,legacyView}=ctx.saveModule
 const {stations,stationById}=ctx.station
 const {travelBlock,chooseLanding}=ctx.travel
 const gateId="windstars.base.moon.open",input=el,select=el
 const prefs=book.data.prefs,packs={live:[],writable:book.writable}
 let hour=book.data.clock.hour,railWeatherReady=false
 const chime=()=>{},toast=t=>ctx.labels.push(t),closeChart=()=>{}
 const shaftLayer=()=>rail.liveLayer?.()??null
 select("weather").options=[0,1,2,3]
 // No fake trusted event: blank-position tests in this host begin at the normal menu callback.
 const atlas=(...args:any[])=>{const c=document.createElement("canvas");c.id='atlas';c.chooseSpot=args[10];return c}
