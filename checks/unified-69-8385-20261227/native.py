"""Run an unmodified 94 route with passive input, wall/thread time and ownership readings."""
from stage import *
import platform, time
def run(base,src,pkg,fixture,work,name,which,lane):
    assert which in ('A','B') and lane in ('ride-support','station','station-support')
    out=work/name
    assert out.parent==work and not out.exists()
    out.mkdir()
    profile=json.loads(pin(work/'B/stage.json','d1566a066b6e718f3160cf8cbb54a2c2603b52308254c9335c2fff82cd481ca4'))
    host=base/'private'/lane
    pins=j(host/'pins.json')
    yard=pin(host/'yard.mjs',{'ride-support':'b86ab61162ac8289f7652d5802a7f86314d9b00f4aa8f1780dfce873eec78bbb','station':'1be747e9d94ac72e53b43a95643de1e6bdeaa7b5d2ec10bf8731ca14f6e1b9e5','station-support':'057a2de48ea475c5358b2c364aaf4711781aa53aefe39e51316bc1cebac18055'}[lane])
    code=yard.decode()
    control=pin(host/'host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef')
    data=pin(host/'input.json',profile['fixture'])
    assert h(fixture/'input.json')==sha(data) and h(fixture/'seed.json')==profile['seed']
    assert sha(yard)==pins['driver'] and sha(yard+control)==pins['proof']
    b=which=='B'
    root=(work/'B' if b else base/'private/combined')/'coach'
    game=inventory(root)
    digest=inv(game)
    assert digest==profile['candidate' if b else 'original']
    assert hashes(game)==j(root.parent/'manifest.local.json')
    opts=j(work/'B/flags.json') if b else j(src/'recipe.json')['flags']
    assert len(opts)==(36 if b else 34)
    def sub(x,y):
        nonlocal code
        assert code.count(x)==1,x
        code=code.replace(x,y)
    if b:
        sub('const flags = {','const flags = {\n  PRIVATE_P0_MOTION_83: \'1\', PRIVATE_P0_CABIN_85: \'1\',')
        sub(profile['original'],digest)
        i=code.index(',changes:')+len(',changes:')
        end=code.index(',\n  scope: field',i)
        changes=json.loads(code[i:end])
        changes.update({d['path']:d['after'] for d in profile['changes']})
        sub(code[i:end],json.dumps(changes,separators=(',',':')))
    # Keep route, storage, button dispatch, sampling and native solve order. Only read inputs before the solve.
    sub('const v = await createServer({','''const observedFlags=Object.fromEntries(Object.entries(flags).map(([k,v])=>["VITE_WS_"+k,v]));
const allow='''+json.dumps(opts,separators=(',',':'))+''';
for(const [k,v] of Object.entries(allow)){
  const name=k.startsWith("VITE_")?k:"VITE_"+k.replace(/_OPTIN$/,"");
  assert.equal(observedFlags[name],v,k);
}
assert.deepEqual(Object.keys(observedFlags).filter(k=>k.startsWith("VITE_WS_PRIVATE_")).sort(),Object.keys(allow).filter(k=>k.startsWith("VITE_")).sort());
report.flags=observedFlags;
const v = await createServer({''')
    sub('function segment(text, start, end) {','''for(const [name,x] of Object.entries(observedFlags))assert.equal(v.config.define["import.meta.env."+name],JSON.stringify(x));
function segment(text, start, end) {''')
    sub('  io = controls(game, rail);','''  io = controls(game, rail);
  const pendingInput=[];
  for(const key of ["stick","keyboard","tap"]){
    const raw=io[key];io[key]=function(...args){pendingInput.push([key,...args]);return raw.apply(this,args)};
  }
  const attack=io.el("attack"),dispatchAttack=attack.dispatch;
  attack.dispatch=function(...args){pendingInput.push(["attack",...args]);return dispatchAttack.apply(this,args)};
  let lastInput,dtWall,dtCPU,solveWall;
  report.probe={quality,rig:rig.length,clips:hero.clips.size,motion:typeof canvas.__p0Motion83==="function",cabin:typeof canvas.__p0Cabin85==="function"};
''')
    sub('    b.click();report.reads.clicks.push','    pendingInput.push(["yard",key]);b.click();report.reads.clicks.push')
    sub('worldSteps++;return stepWorld.apply(this,args)','worldSteps++;const t0=performance.now();try{return stepWorld.apply(this,args)}finally{solveWall=performance.now()-t0}')
    sub('      const carried=io.simulate(step);','''      lastInput=[io.read(),pendingInput.splice(0),poseEvery];
      const cpu0=process.threadCpuUsage(),time0=performance.now();
      const carried=io.simulate(step);''')
    sub('      school.tick(step,game.p,quality);','''      school.tick(step,game.p,quality);
      dtWall=performance.now()-time0;
      const cpu1=process.threadCpuUsage(cpu0);dtCPU=(cpu1.user+cpu1.system)/1000;''')
    sub('    rows+=JSON.stringify(record)', '''    record.input=lastInput;record.legacyCount=keysOK();record.time=[dtWall,dtCPU,solveWall];
    record.perf={motion:canvas.__p0Motion83?.()??null,cabin:canvas.__p0Cabin85?.()??null};
    assert.equal(record.legacyCount,8);
    rows+=JSON.stringify(record)''')
    sub('  report.path={walkM:', '''  assert.equal(pendingInput.length,0);
  report.path={walkM:''')
    put(out/'yard.mjs',code.encode())
    put(out/'host.ts',control)
    put(out/'input.json',data)
    save(out/'pins.json',{**pins,'base':sha(yard),'driver':sha(code.encode()),'source':digest,'proof':sha(code.encode()+control),'which':which,'route':lane})
    subprocess.run(['node','--check',str(out/'yard.mjs')],env=env(out),check=True,cwd=root)
    start=time.monotonic()
    argv=['nice','-n','12','node',str(out/'yard.mjs'),str(root),str(pkg/'web'),str(src/'inputs/field-habitat-v1/districts.json'),str(src/'inputs/flora.json'),str(fixture/'seed.json')]
    result=subprocess.run(argv,env=env(out),cwd=root)
    elapsed=time.monotonic()-start
    save(out/'run.json',dict(exit=result.returncode,elapsedSec=round(elapsed,3),node=profile['versions']['node'],system=platform.system(),arch=platform.machine(),nice=12))
    result.check_returncode()
    assert inv(inventory(root))==digest
    verify(base,out)
def verify(base,out):
    pins=j(out/'pins.json')
    b=pins['which']=='B'
    name=out.name
    elapsed=j(out/'run.json')['elapsedSec']
    assert j(out/'run.json')['exit']==0
    raw=j(out/'complete.local.json')
    assert raw['state']=='PASS_'+pins['test'].upper() and raw['probe']==dict(quality=2,rig=65,clips=28,motion=False,cabin=False)
    # The probe above precedes armSealedCells. Test the registered hooks at every actual solve.
    n=0
    for f in sorted(out.glob('steps-*.local.jsonl')):
        for row in f.read_text().splitlines():
            n+=1
            sample=json.loads(row)
            assert sample['n']==n and sample['legacyCount']==8
            assert all((sample['perf'][k] is not None)==b for k in ('motion','cabin'))
    assert n==raw['ticks']
    tool=base/'audit/extract.mjs'
    assert h(tool)=='c9afa4a4ab0430baa371d02bc5cc76811ce1710296f863dbdb2c1ea9992c0cf3'
    summary=subprocess.check_output(['node',str(tool),str(out)],env=env(out))
    put(out/'summary.json',summary)
    print(json.dumps(dict(run=name,state=raw['state'],steps=raw['ticks'],preArm=raw['probe'],armedBoth=b,elapsed=elapsed,integrity=json.loads(summary)['integrity']),indent=2))
if __name__=='__main__':run(*(Path(s).resolve() for s in sys.argv[1:6]),*sys.argv[6:])
