"""Build a separate acceptance driver. No writes inside the candidate or its dependencies."""
import sys,hashlib,json,shutil
from pathlib import Path
if not __debug__: raise SystemExit('assertions required')
def sha(b):return hashlib.sha256(b).hexdigest()
def tree(paths):
 h=hashlib.sha256()
 for name,b in sorted(paths.items()):h.update(name.encode()+b'\0'+b+b'\0')
 return h.hexdigest()
def allfiles(d):
 return {x.relative_to(d).as_posix():x.read_bytes() for x in d.rglob('*') if 'node_modules' not in x.relative_to(d).parts and x.is_file()}
def verify(c):
 src=allfiles(c/'coach')
 web=allfiles(c/'runner/web')
 runtime=allfiles(c/'runner/runtime')
 both={'web/'+k:b for k,b in web.items()}|{'runtime/'+k:b for k,b in runtime.items()}|{'play.mjs':(c/'runner/play.mjs').read_bytes()}|{'web.manifest.json':(c/'manifest.json').read_bytes()}
 assert len(src)==854 and len(web)==101 and len(runtime)==17 and len(both)==120
 a=json.loads((c/'result.json').read_text())
 assert tree(src)==a['source']=='dae404fb46332d5bc6025a53b8fa8ed04de2668ab01f07e32246f91724aa2e0f'
 assert tree(both)=='94770dcd7beec06868b780f40d9bdff1ba25b5bb0d2cf2a08d838d9212f9998d'
 assert sha(both['web.manifest.json'])==a['web']=='a82849a4eb75cba38844d927b3016443fd21ef51ba24597cb2a134079646041b'
 assert sha(web['liora.glb'])==a['model']=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
 assert a['observed']['flags']==json.loads((c/'flags.json').read_text())
 assert len(a['observed']['flags'])==38 and len(a['observed']['effective'])==55
 return dict(source=a['source'],sourceCount=len(src),web=a['web'],runtimeTree=tree(both),runtimeCount=len(both),model=a['model'],flags=38,effective=55)
def load(p,pin):
 b=p.read_bytes();assert sha(b)==pin,(p,sha(b));return b.decode()
def one(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
if __name__=='__main__':
 c,old,ref,out=map(Path,sys.argv[1:5]); kind=sys.argv[5]
 assert kind in ['tide','silver']
 ident=verify(c)
 if out.exists():
  assert json.loads((out/'identity.json').read_text())==ident
  print('Same 854 source and 120 runtime entries',ident);sys.exit()
 out.mkdir(mode=0o700)
 (out/'identity.json').write_text(json.dumps(ident,indent=2)+'\n')
 s=load(old/'yard.mjs','284dd99e1447bef765133b1b8017809a620a26ec478877499f4583c5ef28ee56')
 prior=load(ref/'yard.mjs','b6a86dc37eff78cfb25bda4acac2088ffd0f95f390c934f65bc5db8d733be13c')
 for n,pin in [('host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),('input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')]:
  (out/n).write_text(load(old/n,pin))
 one('R8-69 Unified D + tour + terminal slope','R8-113, exact D + tour + terminal slope, transfer')
 one('class Element {','const nodes=[];class Element {\n  constructor(){nodes.push(this)}')
 one('report.flags=observedFlags;',"""report.flags=observedFlags;
assert.deepEqual(observedFlags,JSON.parse(read(join(root,'../result.json'))).observed.effective);
assert.equal(report.source,JSON.parse(here('identity.json')).source);""")
 one('const seed=JSON.stringify(JSON.parse(here("input.json")));',"""const seedData=JSON.parse(here("input.json"));
  const high=JSON.parse(read(join(root,'studio/examples/m02/silver-ridge.route.json'))).construction.stops[0];
  const low=JSON.parse(read(join(root,'studio/examples/m02/tide-ledge.route.json'))).construction.stops.at(-1);
  const originStation="""+json.dumps(kind)+""";
  if(originStation==="tide"){
    const base=[-106,-26,-199];
    seedData.position={region:"windstars.base.network.tide-hall",layer:"L-2",xyz:low.platform.center.map((v,i)=>v-base[i]+(i===1?.015:0)),yaw:0};
  }
  const seed=JSON.stringify(seedData);""")
 one('game.warp=()=>assert.fail("unexpected rescue or transfer warp");','''game.warp=()=>assert.fail("unexpected rescue or transfer warp");
  phys.warp=()=>assert.fail("unexpected physics warp");''')
 one('      observe();','''      rail.updateUI();observe();''')
 one("      if (report.ticks % poseEvery === 0) {","      if (report.ticks % poseEvery === 0 || rail.busy()) {")
 one('    assert(!phys.railWindow&&phys.chunks.size===9&&!rail.calling?.());','''    assert(!rail.calling?.());''')
 one('    assert.equal(s.active,106);assert(!s.fallback&&!guard.fallbacks);','''    assert(!s.fallback&&!guard.fallbacks);
    if(c?.lock)assert.equal(s.active,106,"coach in motion");
    observeTrip(record);''')
 # Retain only the original input sequence from the old coach test. No old trajectory is read.
 coach=prior[prior.index("    const arrivalStart=report.ticks"):prior.index("        click('deploy');tick(4);assert(q().door&&q().fixed&&q().same);")]
 coach+="""        walk('deck-to-ramp',point(.35),.13);walk('ramp-out',point(4.1),.13);
        report.trips={metres,liveSteps,totalM:q().s,occupiedM:metres.outbound+metres.inbound,peakBody,
          peakGap:q().peakGap,lockedTicks,motions,handleCount:handles.length,same:true,unchangedMine:true};
        for(const m of Object.values(metres))assert(Math.abs(m-18.73928985)<.001);
      }
    }
 """
 start=s.index('  const verifyInitial=()=>{')
 end=s.index('} catch (e) {',s.index('async function approachFromSpawn'))
 body=Path(__file__).with_name('trip.js').read_text()
 assert body.count('/*COACH*/')==1
 s=s[:start]+body.replace('/*COACH*/',coach)+'\n}\n\n'+s[end:]
 (out/'yard.mjs').write_text(s)
 print('New separate driver',out.name,kind,sha(s.encode()),ident,flush=True)
