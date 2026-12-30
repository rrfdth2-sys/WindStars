"""One CPU A/B batch. Observe the actual production model transform. No actor state overrides."""
import json, sys, os, subprocess, importlib.util
from pathlib import Path
if not __debug__:raise RuntimeError('Assertions required')
os.umask(0o077)
T=Path(__file__).resolve().parent
PAIR=T.parent/'c03-mirror-pair'
NU=T.parent/'c03-mirror-nudge'
sys.path.insert(0,str(NU))
from replay import check, source, digest, sha, span, sub
SRC,M,menu=map(lambda s:Path(s).resolve(),sys.argv[1:])
a,b=M/'base',M/'isolated'
patch=T.parents[1]/'forge/c03-mirror-pair/pair.patch'
assert sha(patch.read_bytes())=='5d2ec0f0fe9ce2d70cb9da776d47e72bdf7ceee1a20917a5bf25ba7de16f9915'
assert sha((NU/'replay.py').read_bytes())=='e63b6592927d577c9fdcd7e6dcd3dddfe124495f9781a1ccb44e4c6d48f8594b'
assert sha((NU/'schedule.mjs').read_bytes())=='ce2bab1231f625a2418550649b6b264b12df8798cf18da9e6ef0e9eeb5d46f06'
assert sha((PAIR/'station.mjs').read_bytes())=='7b3ed2b920cd07b50549d904668b774418951139b94c992163739b942ec966ff'
assert sha((PAIR/'station-axes.json').read_bytes())=='135476fbbb8903536e15a7201bbf7ad6e05799cda789e84bdaa76420aaa3c7e6'
assert sha(menu.read_bytes())=='9129941dba75a15b5a7d4ad29b4b6c8e5d43719131b72d275376c87de2e659d9'
source(SRC,a)
subprocess.run(['git','apply','--no-index','--whitespace=error',patch],cwd=a/'coach',check=True)
assert digest(check(a/'coach'))=='50897dcd62dc144f2762177c7328c0abec6b6f3885b46f9d9226c77717e34749'
assert digest(check(b/'coach'))=='8b7396bb30e449b3fdefc0d3b15ec060dfff3b54a83808c0c7313fdd9ae982b5'

def run(root,scenario):
    private=root/('adapter-'+scenario)
    private.mkdir()
    main=(root/'coach/src/main.ts').read_text()
    # Bind the production root transform from render() alongside the actual
    # simulate() and frame() already extracted by the earlier CPU adapter.
    turn=span(main,'    hero.root.rotation.y = ','    phys.draw(acc / step);').strip()
    assert turn==('hero.root.rotation.y = game.yaw;' if root==a else 'hero.root.rotation.y = modelYaw();')
    adapter=(NU/'replay.py').read_text()
    pos='  mode:()=>swordMode.click(),'
    adapter=sub(adapter,pos,'  drawRoot(hero){'+turn+'return hero.root.rotation.y;},\n'+pos)
    local=private/'adapter.py'
    local.write_text(adapter)
    if scenario=='station':
        tape=(PAIR/'station.mjs').read_text()
        wrapper=span(menu.read_text(),'// Exact production menu callbacks',' const evidence=')
        tape=sub(tape,'// MENU FROM PERF',wrapper)
        tape=sub(tape,'/* HISTORIC AXES */',(PAIR/'station-axes.json').read_text().strip())
        tape=sub(tape,'hero.root.rotation.y=game.yaw','const display=io.drawRoot(hero);assert.equal(display,game.yaw)')
        # At menu and passenger steps rail.draw owns the final seat orientation.
    else:
        old=(NU/'schedule.mjs').read_text()
        tape=old[:old.index('  const profile=config.scenario')]+(T/'gestures.mjs').read_text()
        tape=sub(tape,'hero.root.rotation.y=g.yaw','io.drawRoot(hero)')
        tape=sub(tape,'    rows.push({...state(),guarded,solver:seal.steps,buffers:seal.buffers})','''    const yaw=bone=>{
      const q=bone.getWorldQuaternion(new T.Quaternion())
      const f=new T.Vector3(0,0,-1).applyQuaternion(q)
      return Math.atan2(-f.x,-f.z)
    }
    const body=[hero.root.rotation.y,...['pelvis','chest','head'].map(k=>yaw(hero.bone(k)))]
    const combat=[g.inv,g.chain,g.dmg,g.combo,g.cd.E,g.cd.Q,g.cd.R,g.assist?.target?.name??null]
    rows.push({...state(),guarded,solver:seal.steps,buffers:seal.buffers,body,combat})''')
    (private/'schedule.mjs').write_text(tape)
    spec=importlib.util.spec_from_file_location('observed',local)
    host=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(host)
    host.prepare(SRC,root/'coach',root/scenario,scenario)
    sample=json.loads((root/scenario/'sample.json').read_bytes())
    print(root.name,scenario,len(sample['rows']),len(sample['frames']),len(sample['events']),flush=True)
for root,scenario in [(a,'foot'),(b,'foot'),(b,'station')]:run(root,scenario)
