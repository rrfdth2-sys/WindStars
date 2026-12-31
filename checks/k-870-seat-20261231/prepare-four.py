"""Recover only the 857-file Four reference. No reuse of any increment after Four."""
from pathlib import Path
import hashlib,sys,os,shutil,json,subprocess,importlib.util
from restore import unpack,h,read
if not __debug__:raise RuntimeError()
os.umask(0o077)
def setup(kit,original,increments,archive,f):
    assert not f.exists() and not f.is_relative_to(kit)
    assert h(original/'bundle.json')=='f8de9f56874dd926edbcc8f67ed5d0fa94ed29859107dccaec054f09881e6f2b'
    assert h(kit/'derive.py')=='b2a98f6c394f1ce3cc023ccb257e921808f7d8c0e741f0873dcb23d078e30e68'
    assert h(kit/'build.py')=='d9fd2b404365ff49a7a79941342de8a14e8c7b9383dfbf2613e904a781899801'
    assert h(kit/'lineage.json')=='bb7eef59459d2a39107cf6c955d0ba79a500daf2063ad7bd813290178664016a'
    assert h(kit/'historical/build128.py')=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
    f.mkdir()
    legacy=unpack(archive,'57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4',127,f/'four-zip','WindStars-R8-63-127K-Four-World-Web-Private')
    tool=f/'reference-only';tool.mkdir()
    # The D852 -> Four part of the already pinned recipe is isolated here.
    # It is never run against the 870 source or the two release trees.
    m=read(kit/'lineage.json')
    m['deltas']=m['deltas'][:21];assert m['deltas'][-1]['to']=='quay.patch'
    m['tree']=dict(list(m['tree'].items())[:19]);assert list(m['tree'])[-1]=='prism'
    (tool/'lineage.json').write_text(json.dumps(m,indent=2)+'\n')
    body=(kit/'derive.py').read_text()
    body=body[:body.index("       ('mirror',")]+"]:\n"+body[body.index('        for step in steps:delta(step)'):]
    body=body[:body.index('    # Actually reverse')]+body[body.index("    assert inventory(base)[0]==m['tree']['D852']\n    assert all"):]
    body=body.replace("==27\n","==19\n").replace("state[:27]","state[:19]").replace("state[27:]","state[19:]")
    assert '01-journals' not in body and 'verify(k)' in body
    (tool/'reference.py').write_text(body);shutil.copyfile(kit/'build.py',tool/'build.py')
    subprocess.run([sys.executable,'-B',tool/'reference.py',original,increments,f/'Four'],check=True)
    base=f/'Four'
    assert h(base/'flags.json')==h(kit/'source/flags.json')==m['flags']
    r=f/'webA/runner';r.mkdir(parents=True)
    for k in ['web','runtime']:(legacy/k).rename(r/k)
    for k in ['play.mjs','Play-High.cmd']:shutil.copyfile(legacy/k,r/k)
    for k in ['inputs','ref','public']:
        src={'inputs':kit/'recipe/inputs','ref':kit/'ref','public':kit/'reference/web'}[k]
        shutil.copytree(src,f/k,copy_function=os.link)
    builder=kit/'historical/build128.py';s=importlib.util.spec_from_file_location('four',builder)
    b=importlib.util.module_from_spec(s);s.loader.exec_module(b)
    web=b.inventory(r/'web');art=b.inventory(f/'public')
    assert b.digest(b.inventory(base/'coach'))==b.FOUR and len(b.inventory(base/'coach'))==857
    assert b.manifest(web)==b.MANIFEST and len(web)==101 and len(art)==70 and art.items()<=web.items()
    assert b.manifest(b.inventory(r/'runtime'))=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
    assert h(r/'play.mjs')==b.LAUNCH and h(r/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
    monitor=subprocess.check_output(['node','play.mjs','--verify'],cwd=r,text=True).strip()
    assert monitor=='OK 101 '+b.MANIFEST
    rec=dict(fourSource=b.FOUR,files=857,flags=h(base/'flags.json'),web=b.MANIFEST,archive=h(archive),fixed=len(art),runtime=b.manifest(b.inventory(r/'runtime')),launcher=h(r/'play.mjs'),cmd=h(r/'Play-High.cmd'),referenceOnly=True,
         inputs={k:h(f/k) for k in ['ref/observe.mjs','ref/walk.css','inputs/field-habitat-v1/districts.json','inputs/flora.json']},builder=h(builder),verify=monitor)
    b.save(f/'four.json',rec);print(monitor)
if __name__=='__main__':setup(*(Path(x).resolve() for x in sys.argv[1:]))
