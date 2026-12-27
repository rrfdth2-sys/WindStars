"""Isolated Vite recompile using verified, local, fixed D resources. No packaging or signing."""
from stage import *
HERE=Path(__file__).resolve().parent
def undo(work,source,ref,profile):
    root=work/'rollback/coach'
    if root.exists():
        assert inv(inventory(root))==profile['original'] and len(inventory(root))==852
        return root
    b=work/'B/coach'
    changed={r['path'] for r in profile['changes']}
    for k,data in inventory(b).items():
        t=root/k
        if k in changed:put(t,data)
        else:
            t.parent.mkdir(parents=True,exist_ok=True)
            os.link(b/k,t)
    deps=root/'node_modules'
    deps.mkdir()
    for p in (b/'node_modules').iterdir():
        if not p.name.startswith('.'):(deps/p.name).symlink_to(p.resolve(),target_is_directory=True)
    assert inv(inventory(root))==profile['candidate']
    helper=root/profile['buildOnly']['path']
    service=profile['buildOnly']['changedPin']
    lock=helper.read_text().split('const proof=')[1].split('\nfunction attachRidge')[0]
    before=json.loads(lock)
    for key in profile['buildOnly']['newFlags']:assert before['flags'].pop(key)=='1'
    before['files'][service]=next(r['before'] for r in profile['changes'] if r['path']==service)
    helper.write_text(helper.read_text().replace(lock,json.dumps(before,indent=2,ensure_ascii=False)))
    assert inv(inventory(root))==profile['both']
    for row,expected in zip(profile['inputs'][::-1],[profile['motion'],profile['original']]):
        for check in [True,False]:
            subprocess.run(['git','apply','-R','--whitespace=error-all',*(['--check'] if check else []),'-'],cwd=root,
               input=pin(ref/row['patch'],row['sha256']),env=env(work),check=True)
        assert inv(inventory(root))==expected
    assert inventory(root)==inventory(source) and len(inventory(root))==852
    assert inv(inventory(b))==profile['candidate']
    return root
def link(existing,dest):
    assert existing.is_file() and not existing.is_symlink()
    dest.parent.mkdir(parents=True,exist_ok=True)
    os.link(existing,dest)
def compiled(base,src,pkg,zipfile0,ref,work,tmp,kind,serial):
    assert kind in ('A','B') and serial.isdecimal()
    p=json.loads(pin(work/'B/stage.json','d1566a066b6e718f3160cf8cbb54a2c2603b52308254c9335c2fff82cd481ca4'))
    r=json.loads(pin(base/'audit/identity.json','bcf8a0aa421592917b64da6a3799cf283e9bbbfa6cd39ab6a5fad3744d2dee41'))
    recipe=json.loads(pin(src/'recipe.json','ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'))
    assert checkpkg(pkg,zipfile0,r)==p['package']
    b=kind=='B'
    aroot=undo(work,base/'private/combined/coach',ref,p)
    root=work/'B/coach' if b else aroot
    tree=inventory(root)
    assert inv(tree)==p['candidate' if b else 'original']
    out=tmp/(kind+serial)
    assert not out.exists()
    out.mkdir(parents=True)
    assert out.stat().st_dev==pkg.stat().st_dev
    flags=j(work/'B/flags.json') if b else recipe['flags']
    assert len(flags)==(36 if b else 34)
    assert recipe['flags']=={k:v for k,v in flags.items() if k not in p['buildOnly']['newFlags']}
    assert all(v=='1' for v in flags.values())
    for name,v in recipe['versions'].items():assert j(root/'node_modules'/name/'package.json')['version']==v
    for name,v in recipe['pinnedThree'].items():assert h(root/'node_modules/three'/name)==v
    save(out/'flags.json',flags)
    orig=j(pkg/'web.manifest.json')
    fixed=[i for i in orig if not i['name'].startswith('assets/') and i['name']!='index.html']
    assert len(fixed)==70
    # The launcher and both builds read fixed files on the same tmpfs. Only emitted chunks are newly written.
    for item in fixed:link(pkg/'web'/item['name'],out/'public'/item['name'])
    disk=src/'inputs/field-habitat-v1/districts.json'
    flora=src/'inputs/flora.json'
    venv={**env(out),**flags,'WS_M04_69':'1','NODE_ENV':'production','WS_M02_DISTRICTS':str(disk),
      'WS_M02_DISTRICT_SHA256':h(disk),'WS_M02_PUBLIC':str(out/'public'),'WS_PRIVATE_C03_MODEL':str(pkg/'web/liora.glb'),
      'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':h(flora),
      'WS_U01_RETURN_COLD':h(pkg/'web/v01f/return-closed.json'),'WS_M02_SHAFT_PIN':h(pkg/'web/v01f/ridge-tide-site.json'),
      'WS_U01_RETURN_MOUTH_PILOT':'lap'}
    for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():venv['WS_'+k]='1'
    for ff in ['.env','.env.local','.env.production','.env.production.local']:assert not (root/ff).exists()
    if not b:subprocess.run(['nice','-n','14','node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=root,env=env(out),check=True)
    subprocess.run(['nice','-n','14','node',str(HERE/'observe.mjs'),str(out),str(out/'flags.json'),kind],cwd=root,env=venv,check=True)
    obs=j(out/'observed.json')
    assert obs['flags']==flags and obs['config']==h(root/'vite.m02-world.config.ts')
    assert obs['mainVisits']==obs['m04Plugins']==1
    proof=j(work/'B1/complete.local.json')['flags']
    expected={k:v for k,v in proof.items() if b or k not in p['buildOnly']['newFlags']}
    assert obs['effective']==expected, [(k,obs['effective'].get(k),expected.get(k)) for k in sorted(obs['effective'].keys()|expected.keys()) if obs['effective'].get(k)!=expected.get(k)]
    for item in fixed:link(pkg/'web'/item['name'],out/'web'/item['name'])
    files=inventory(out/'web')
    rows=[dict(name=k,bytes=len(data),sha256=sha(data)) for k,data in sorted(files.items())]
    digest=sha(json.dumps(rows,separators=(',',':')).encode())
    assert len(rows)==101
    assert all(i in rows for i in fixed)
    assert h(out/'web/liora.glb')==p['model']
    unchanged=[i for i in rows if i in orig]
    assert all((pkg/'web'/i['name']).read_bytes()==(out/'web'/i['name']).read_bytes() for i in unchanged)
    if not b:assert rows==orig and digest==r['web']
    else:assert digest!=r['web']
    old=pin(pkg/'play.mjs','3309d2f752e70a01d0d1be2a591ef3dbe0addb8d7d5ed44ac2c976a595deea2c')
    assert old.count(r['web'].encode())==1
    # Test mode always uses a fresh diagnostic profile. There is no new distribution.
    launcher=old.replace(r['web'].encode(),digest.encode())
    put(out/'play.mjs',launcher)
    runtime=inventory(pkg/'runtime')
    assert len(runtime)==17
    for k in runtime:link(pkg/'runtime'/k,out/'runtime'/k)
    check=subprocess.check_output(['node',str(out/'play.mjs'),'--verify'],text=True,env=env(out)).strip()
    assert check=='OK 101 '+digest
    assert inventory(root)==tree and checkpkg(pkg,zipfile0,r)==p['package']
    report=dict(status='PASS_ISOLATED_VITE',scope='Direct production Vite configuration with the existing 70 fixed files including D. No raw field-snapshot builder, archive, signing, release or device test.',
      source=inv(tree),files=len(tree),selector='WS_M04_69=1',observed=obs,tsc=True,flags=len(flags),effective=len(expected),
      web=dict(files=len(rows),bytes=sum(i['bytes'] for i in rows),sha256=digest),fixed=len(fixed),model=p['model'],runtime=len(runtime),
      unchangedByPath=len(unchanged),identicalToOriginal=rows==orig,launcher=sha(launcher),launcherCheck=check,profile='isolated test only')
    save(out/'build.json',report)
    print(kind,report['web'],len(unchanged),check)
if __name__=='__main__':compiled(*(Path(s).resolve() for s in sys.argv[1:8]),*sys.argv[8:])
