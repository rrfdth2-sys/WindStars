"""Generate only the independent native observer. The exact 63 production source stays read-only."""
from build import *
root65=Path(__file__).resolve().parent
src,c,d=map(lambda x: Path(x).resolve(),sys.argv[1:4])
b=j(c/'result.json')
assert tree(inventory(c/'coach'))==b['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
assert tree(runtime(c))==b['current120']=='056657a817c8d2ccd6a0942f0b09e3c93abc599b943dadbb40014b19e499a91c'
assert webhash(inventory(c/'runner/web'))==b['web']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
d.mkdir()
for k,expect in [('host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),('input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')]:
    put(d/k,pin(src/k,expect))
s=pin(src/'yard.mjs','bc733b5d4f5f1815a9eabd6b978c3d9902614ae26536f6acf599dece77e22706').decode()
s=swap(s,'M02-63 native','M02-65 native')
s=swap(s,'report.caseName="positive";','report.caseName="positive";report.route65="same-session";')
s=swap(s,'    record.tide=a;','''    record.tide=a;
    record.extra={target:d.m02Target??null,mode:d.m02StopMode??null,reverse:readout("m02TideReverseBrake"),
      revision:role()?+d.m02RideRevision:null,phys:idx(phys.capsule),health:game.health,
      gear:role()?JSON.parse(tideButton('call')?.dataset.motion??"null"):null,
      receiver:[status()?.receiver.closed,status()?.receiver.bufferSolid,status()?.receiver.bufferEnabled,!!status()?.receiver.authority,!!status()?.routeGrant],
      hardware:sampleHardware?.()??null};
    if(a.mounted)assert(!a.calling&&a.busy&&!a.capsule&&!a.canBoard&&role());
    if(a.n%120===0)console.log("PROGRESS",a.n,m,a.l?.y,a.phase,record.fullIndexes,new Date().toISOString());''')
s=swap(s,'  report.station={high,low,st};','  let sampleHardware;\n  report.station={high,low,st};')
s=s[:s.index('  goodWeather=false;use(')]+s[s.index('  use("call");assert(recalling());'):]
s=s[:s.index('    use("exit");stepUntil("off"')]+'''    const downSource=here("down65.mjs");report.downSHA=sha(downSource);
    const {returnTide}=await import("./down65.mjs");
    try{
      await returnTide({st,low,high,highM,nodes,scene,w,V,d,readout,lift,sw,car,call,
        rail,phys,game,idx,buttonOf,widget,role,inspect,tick,key,capture,use,recalling,
        pendingInput,report,reads,feet,keysOK,checkpoint,saveRaw,
        observeFixtures:f=>{sampleHardware=f}});
    }finally{checkpoint();saveRaw()}
'''+s[s.index('  }\n  checkpoint();reads.rawHash'):]
put(d/'yard.mjs',s.encode())
if (root65/'down65.mjs').exists():put(d/'down65.mjs',(root65/'down65.mjs').read_bytes())
print('pinned',sha(s.encode()),b['source'],flush=True)
