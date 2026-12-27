"""Derive a bounded, isolated Web replay from the locked R8-96 driver. No product edits."""
from pathlib import Path
import hashlib,json,os,sys,subprocess
os.umask(0o077)
def sha(b):return hashlib.sha256(b).hexdigest()
def pin(f,h):
 b=f.read_bytes();assert sha(b)==h,f;return b
def put(f,b):
 with f.open("xb") as s:s.write(b)
root,original,runs,goal=map(Path,sys.argv[1:5])
driver=pin(original/"private/drive.mjs","f8a1fb40dd2fc42246bc292810755c8d688ec23f86ae023bc058d2056f3c7bc1").decode()
assert sha((runs/'web1/web.json').read_bytes())=='41074cbcb1730c0c59bc4384bdbb0cd40e1e750525e1d83181b07aa19a8e8217'
def sub(x,y):
 global driver
 assert driver.count(x)==1,x
 driver=driver.replace(x,y)
def span(a,b,new):
 global driver
 i=driver.index(a);j=driver.index(b,i)
 driver=driver[:i]+new+driver[j:]
assert goal.name in ('save','journey','walk')
short=goal.name=='save'
if short:
 raw=pin(runs/'web1/Profile/Default/Local Storage/leveldb/000003.log','ae5cc5192a2e89a4afc8aad461c08c48cef0b556f1d8a85cda47ceb69d9c4b2c')
 key=b'windstars.u01-g-m02-unified-copy-v2.windstars.save.2'
 assert raw[8502-3-len(key):8502-3]==key and raw[8501]==1
 saved,end=json.JSONDecoder().raw_decode(raw[8502:].decode('utf8','replace'))
 data=raw[8502:8502+end]
 assert sha(data)=='d8fde256083796a6678307be4b1d9443c2e133d5ed8f747fb08575ba0c923e4f'
 assert saved['prefs']['quality']==2 and saved['visits']==['windstars.test.unmodified']
 if not (root/'private/prior-v2.json').exists():put(root/'private/prior-v2.json',data)
 sub('const {chromium}=createRequire',"""const auto=read(join(out,'..','prior-v2.json'),'utf8');
assert.equal(sha(auto),'d8fde256083796a6678307be4b1d9443c2e133d5ed8f747fb08575ba0c923e4f');
const prefix='windstars.u01-g-m02-unified-copy-v2.';
const setup=[...pairs,[prefix+slot,auto],[prefix+'wind-stars-v1',pairs[1][1]]];
const {chromium}=createRequire""")
 sub('},{url:host.entry,pairs});','},{url:host.entry,pairs:setup});')
 sub("origin:'M02-48 isolated exterior V2'","origin:'Verified last automatic V2 of R8-96, independent reload',saveSHA:sha(auto)")
 sub('start=feet(),gate=start[1]','start=feet(),gate=2.799')
 sub("before.old===8&&before.cannotCall&&Math.abs(before.start[0]+12.8)<.2","before.old===8&&Math.abs(before.start[0]-.303)<.18&&Math.abs(before.start[1]-2.095)<.18&&before.deck")
sub("import assert from", """import {monitor} from './monitor.mjs';
import assert from""")
sub("if(localStorage.length)throw Error('expected blank diagnostic profile');","""if(performance.getEntriesByType('navigation')[0]?.type==='reload')return;
   if(localStorage.length)throw Error('expected blank diagnostic profile');""")
sub(" report.browser=ctx.browser().version();",""" report.browser=ctx.browser().version();
 report.monitorHash=sha(read(new URL('./monitor.mjs',import.meta.url)));
 report.legacyHash=sha(JSON.stringify(pairs));""")
sub("const {page,ctx,seen,errors,fresh}=", "let tracer; const {page,ctx,seen,errors,fresh}=")
sub("const stat={phases:", "const stat={strictNon106:0,phases:")
sub("if(m.revokes||m.refused||c.failure||s.active!==106||quality()!==2)stat.bad++;","""if(s.active!==106)stat.strictNon106++;
     if(m.revokes||m.refused||c.failure||s.active!==106||quality()!==2)stat.bad++;""")
sub("const from=feet(),t0=state().tick,pushes=[];","""if(window.__r96)window.__r96.label=label;
     const from=feet(),t0=state().tick,pushes=[];""")
sub("},[label,i,goal]);log(label,res);assert(res.ground&&res.error<.16,label);","""},[label,i,goal]);log(label,res);if(tracer)await tracer.snapshot(label);assert(res.ground&&res.error<.16,label);""")
if short:span(" await walk('foot',"," await walk('return-gate',","")
if goal.name=='walk':span(" await wait('choose',"," await walk('return-gate',","")
sub(" await walk('return-gate',1,'gate');await walk('down',0,-4.1);await walk('world',0,-12.8);",""" tracer=await monitor(ctx,page,pkg,out,pairs,report);save();
 await walk('return-gate',1,'gate');
 await walk('down',0,-4.1);
 await walk('world',0,-12.8);
 const atExit=await page.evaluate(()=>window.m02Read50.state());log('exterior',atExit);
 const dwell=async(label,ticks)=>{
   const state=await page.evaluate(async([label,ticks])=>{
     const {state,next}=window.m02Read50;window.__r96.label=label;
     const start=state().tick;
     while(state().tick-start<ticks)await next();
     return {...state(),waited:state().tick-start};
   },[label,ticks]);log(label,state);await tracer.snapshot(label);return state;
 };
 const settled=await dwell('quiet',156);
 await recordImage('outside');
 await tracer.snapshot('end-steps',true);await tracer.close();tracer=null;""")
sub(" report.state='PASS';",""" report.state='PENDING_SPATIAL_AUDIT';""")
sub("}catch(e){report.error=", """}catch(e){console.error(e.stack);report.error=""")
sub("   const stats=await page.evaluate(pairs=>", """   if(tracer){try{await tracer.snapshot('interrupted',true);await tracer.close()}catch(z){console.error(z.message)}}
   const stats=await page.evaluate(pairs=>""")
span("   if(!(stats.legacy===8", "   log('end',","""   report.original106={passed:stats.bad===0&&stats.activeMin===106&&stats.activeMax===106,bad:stats.bad,strictNon106:stats.strictNon106};
   if(!(stats.legacy===8&&stats.legacyFrames===stats.frames&&!errors.length&&stats.fallbacks===0&&stats.airFrames===0&&stats.minQuality===2&&stats.solves===stats.steps&&stats.climbFrames===0))report.state='HOLD';
   if(report.completedControls){
    const pos=await page.evaluate(()=>{
     const p=document.getElementById('world').c03ReadOnly.p.slice();
     document.querySelector('#settings').click();
     if(!document.querySelector('dialog').open)throw Error('save menu');
     document.querySelector('#close').click();
     const v=localStorage.getItem('windstars.u01-g-m02-unified-copy-v2.windstars.save.2');
     return {p,v};
    });
    write(join(out,'outside-v2.json'),pos.v,{flag:'wx'});
    report.saved={sha:sha(pos.v),p:pos.p};save();
    await page.reload({waitUntil:'domcontentloaded',timeout:125000});
    await page.waitForFunction(()=>document.body?.dataset.ready==='1'&&document.getElementById('world').__p0SealedRead?.().steps>=36,null,{timeout:150000});
    const loaded=await page.evaluate(({pairs,p})=>{
     const e=document.getElementById('world'),panel=document.getElementById('m02-unified-yard-controls'),s=e.__p0SealedRead(),g=e.__p0Guard53(),player=e.c03ReadOnly;
     return {ground:player.grounded,anim:player.anim,quality:document.querySelector('#quality').selectedIndex,old:pairs.filter(([k,v])=>localStorage.getItem(k)===v).length,delta:Math.hypot(...player.p.map((x,i)=>x-p[i])),p:player.p.slice(),hidden:panel.hidden,rects:panel.getClientRects().length,vehicles:g.vehicles,lifts:g.lifts,buffers:s.buffers,fallback:s.fallback,active:s.active,epoch:g.epoch,tick:s.steps};
    },{pairs,p:pos.p});
    log('reload',loaded);report.reload=loaded;
    assert(loaded.old===8&&loaded.quality===2&&loaded.ground&&loaded.hidden&&loaded.rects===0&&!loaded.fallback&&loaded.delta<.2&&loaded.vehicles===5&&loaded.lifts===2&&loaded.buffers.every(Boolean));
   }
""")
if goal.name=='journey':driver=driver.replace('monitor.mjs','monitor2.mjs')
put(root/'checks'/(goal.name+'.mjs'),driver.encode())
subprocess.run(['node','--check',str(root/'checks'/(goal.name+'.mjs'))],check=True)
print('driver',goal,sha(driver.encode()))

