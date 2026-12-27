"""Extend the previously pinned production station driver only. No changes to the game or user profile."""
from stage import *
import datetime, shutil
def prepare(driver,pkg,fixture,out):
    src=pin(driver,'c4169c2cdb540d39b0e969d639ff825ef723f1718d7f64588edbc9c1ed76bae5').decode()
    b=json.loads(pin(pkg/'build.json','31bd2430111debcb6f868239d9e0744c235bad1833aa7846d18d975d6c03a23a'))
    assert h(pkg/'play.mjs')==b['launcher']
    assert h(fixture/'input.json')=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
    def sub(old,new):
        nonlocal src
        assert src.count(old)==1,old
        src=src.replace(old,new)
    sub('3309d2f752e70a01d0d1be2a591ef3dbe0addb8d7d5ed44ac2c976a595deea2c',b['launcher'])
    sub('6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56',b['web']['sha256'])
    sub("const before=await page.evaluate(async pairs=>{","""const stopAt=Number(process.env.WEB_LIMIT_UTC_MS||0);
 const before=await page.evaluate(async({pairs,stopAt})=>{""")
    sub(" },pairs);\n log('start'"," },{pairs,stopAt});\n log('start'")
    sub('next=()=>new Promise(ok=>requestAnimationFrame(ok))',"""next=()=>new Promise((ok,no)=>requestAnimationFrame(t=>stopAt&&Date.now()>=stopAt?no(Error('bounded Web prefix')):ok(t)))""")
    sub('const stat={frames:0',"""const stat={phases:{},activeMin:Infinity,activeMax:0,lockedFrames:0,legacyFrames:0,frames:0""")
    sub("return {tick:s.steps,ground:p.grounded", """const m=e.__p0Motion83(),c=e.__p0Cabin85(),g=e.__p0Guard53();
     return {tick:s.steps,ground:p.grounded,lock:q?.lock,canStand:live("stand"),canDeploy:live("deploy"),canReturn:live("return"),
       activeCabin:c.live,members:c.members,sealed:c.sealed,released:c.released,checks:c.checks,failure:c.failure,
       direct:m.direct,starts:m.starts,ends:m.ends,motion:m.run,revokes:m.revokes,refused:m.refused,
       vehicles:g.vehicles,lifts:g.lifts,buffers:s.buffers,oldKeys:pairs.filter(([k,v])=>localStorage.getItem(k)===v).length,
       bones:p.bones,clips:p.clips.length,draw:p.renderer.calls,triangles:p.renderer.triangles,frames:stat.frames,bad:stat.bad,
       sampledSolves:stat.solves,sampledSteps:stat.steps,fullIndexes:s.fullIndexes""")
    sub("     if(q){\n       const identity", """     const m=e.__p0Motion83(),c=e.__p0Cabin85();
     stat.activeMin=Math.min(stat.activeMin,s.active);stat.activeMax=Math.max(stat.activeMax,s.active);
     const phase=q?.phase??"yard";stat.phases[phase]=(stat.phases[phase]||0)+1;
     if(pairs.every(([k,v])=>localStorage.getItem(k)===v))stat.legacyFrames++;else stat.bad++;
     if(m.revokes||m.refused||c.failure||s.active!==106||quality()!==2)stat.bad++;
     if(['outbound','east','inbound'].includes(phase)){
       stat.lockedFrames++;
       if(!q.lock||q.door||q.fixed||q.seat.phase!=="seated"||q.seat.capsule||!c.live||c.members!==16||live("stand")||live("deploy"))stat.bad++;
     }
     if(q){
       const identity""")
    sub("if(test==='stood'?", """if(test==='leaving'?a.phase==='outbound'&&a.speed>0:test==='heading-back'?a.phase==='inbound'&&a.speed>0:test==='stood'?""")
    sub(" await wait('space-clear','clear');await press('stand');", """ await wait('space-clear','clear');
 await press('depart');const leaving=await wait('outbound','leaving',60);
 assert(leaving.lock&&leaving.activeCabin&&leaving.members===16&&!leaving.door&&!leaving.canStand);
 const leg=async(name,button,phase)=>{
   for(let i=1;i<=12;i++){
     const state=await page.evaluate(async([button,phase])=>{
       const {state,next,live,coach}=window.m02Read50;
       for(let j=0;j<20;j++){
         await next();
         if(coach()?.hold)throw Error("interlock "+coach().hold);
         if(live(button))return state();
         if(![phase,phase==="inbound"?"docked":"east"].includes(coach()?.phase))throw Error("unexpected phase");
       }
       return state();
     },[button,phase]);
     if(button==="return"?state.canReturn:state.canStand){log(name,state);return state}
     log(phase+'-'+i,state);
   }
   throw Error("leg timeout "+name);
 };
 const east=await leg('east','return','outbound');
 assert(east.phase==='east'&&east.speed===0&&east.lock&&!east.canStand&&!east.canDeploy&&!east.door&&east.legs===2&&east.activeCabin);
 await press('return');const coming=await wait('inbound','heading-back',60);assert(coming.lock&&coming.activeCabin&&!coming.canStand);
 const home=await leg('back','stand','inbound');
 assert(home.phase==='docked'&&home.door&&home.fixed&&home.legs===3&&home.speed===0&&!home.activeCabin&&home.released===1);
 report.occupiedM=home.distance-stopped.distance;assert(Math.abs(report.occupiedM-37.47857969867)<.00001);
 await press('stand');""")
    sub("await wait('plate-refused','blocked2');","const refused=await wait('plate-refused','blocked2');assert(refused.door&&refused.fixed&&refused.deck);")
    sub("await wait('closed','closed');","const clear=await wait('closed','closed');assert(!clear.door&&!clear.fixed&&clear.ground);")
    sub("stats.legacy===8&&!errors.length", """stats.legacy===8&&stats.legacyFrames===stats.frames&&stats.activeMin===106&&stats.activeMax===106&&!errors.length""")
    sub("stats.clicks.every(v=>v[1])", """stats.clicks.every(v=>v[1])&&stats.presses.every(v=>v[1])""")
    sub("report.error=String(e.message).split", """report.error=String(e.message).split""")
    sub("console.error(report.error);process.exitCode=1","""console.error(report.error);process.exitCode=report.error.includes("bounded Web prefix")?2:1""")
    sub("report.state='PASS';", """report.state='PASS';
 report.completedControls=true;""")
    sub("report.stats=stats;report.errors=errors;", """report.stats=stats;report.errors=errors;
   report.finalSample=await page.evaluate(()=>window.m02Read50?.state());
   if(report.error?.includes("bounded Web prefix"))report.limited=true;""")
    put(out,src.encode())
    subprocess.run(['node','--check',str(out)],check=True)
    print('driver',h(out))
def launch(driver,pkg,fixture,out,browser,limit):
    assert not out.exists()
    assert h(pkg/'play.mjs')=='6ab68075b7295872b8308ea85ae0ff44cc37a79e4945477aec0e874a9557052a'
    assert browser.is_file() and browser.name=='chromium'
    ver=subprocess.check_output([str(browser),'--version'],text=True).strip()
    assert ver=='Chromium 158.0.8127.0'
    health=dict(availableMiB=next(int(q.split()[1]) for q in Path('/proc/meminfo').read_text().splitlines() if q.startswith('MemAvailable:'))//1024,
      tmpMiB=shutil.disk_usage('/tmp').free//1048576,diskMiB=shutil.disk_usage(driver.parent).free//1048576,peers=len(list(Path('/tmp').glob('playwright-artifacts-*'))))
    print(health,flush=True)
    if health['peers'] or health['availableMiB']<4608 or min(health['tmpMiB'],health['diskMiB'])<1024:raise SystemExit(3)
    assert datetime.datetime.now(datetime.timezone.utc).timestamp()*1000<int(limit)
    save(out.parent/(out.name+'-start.json'),dict(**health,browser=ver,driver=h(driver),launcher=h(pkg/'play.mjs'),limitUTCms=int(limit)))
    proc=subprocess.run(['nice','-n','14','node',str(driver),str(pkg),str(fixture.parent),str(out)],env={
      **env(out.parent),'CHROMIUM_BIN':str(browser),'WEB_LIMIT_UTC_MS':str(limit)})
    raise SystemExit(proc.returncode)
if __name__=='__main__':
    if sys.argv[1]=='prepare':prepare(*(Path(s).resolve() for s in sys.argv[2:]))
    elif sys.argv[1]=='launch':launch(*(Path(s).resolve() for s in sys.argv[2:-1]),sys.argv[-1])
    else:raise ValueError("prepare or launch")
