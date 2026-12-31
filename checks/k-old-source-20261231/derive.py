"""Compose pinned historical source deltas on the recovered D kit.
Arguments: path to extracted D kit, flat delta folder, new private folder.
No package, player data or mobile host is an input. No changes to the input tree.
"""
import os,sys,json,hashlib,shutil,subprocess
from pathlib import Path
from build import inventory,save,j,sha,h
if not __debug__:raise RuntimeError()
os.umask(0o077)
def files(p):return {k['name']:k['sha256'] for k in inventory(p)[1]}
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def run(kit,repo,target):
    m=j(Path(__file__).with_name('lineage.json'));assert not target.exists()
    assert all(not target.is_relative_to(x) for x in [repo,kit])
    for r in m['deltas']:
        p=repo/r['to'];assert p.is_file() and not p.is_symlink() and p.parent==repo
        assert h(p)==r['sha256'] and blob(p.read_bytes())==r['blob'],r['to']
    base=kit/'source/coach'
    assert inventory(base)[0]==m['tree']['D852']
    target.mkdir()
    code=target/'coach'
    shutil.copytree(base,code,ignore=shutil.ignore_patterns('node_modules'))
    state=[];pins=code/'tools/m04-69.mjs'
    def proof():
        txt=pins.read_text();old=txt.split('const proof=')[1].split('\nfunction attachRidge')[0]
        return txt,old,json.loads(old)
    def adjust(extra=(),newpins=()):
        txt,old,v=proof()
        assert txt.count(old)==1
        for k in extra:assert k not in v['flags'];v['flags'][k]='1'
        for k in list(v['files'])+list(newpins):v['files'][k]=h(code/k)
        pins.write_text(txt.replace(old,json.dumps(v,indent=2,ensure_ascii=False)))
    def verify(k,locked=True):
        key,items=inventory(code)
        assert key==m['tree'][k],(k,key,m['tree'][k])
        v=proof()[2]
        if locked:
            assert all(h(code/f)==s for f,s in v['files'].items()),k
        state.append(dict(stage=k,tree=key,files=len(items),pins=len(v['files']) if locked else None))
        print(k,key[:12],len(items),flush=True)
    env={'HOME':str(target),'LANG':'C.UTF-8','PATH':os.environ['PATH'],'GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':os.devnull}
    def delta(k,reverse=False):
        data=(repo/(k+'.patch')).read_bytes()
        if k=='mobile':
            head=b'--- a/coach/src/cartography/atlas-host.ts\n'
            assert data.count(head)==1
            data=data[data.index(head):]
            assert b'android/Game.java' not in data and b'android/AndroidManifest.xml' not in data
            assert data.count(b'\n+++ b/coach/')==10
            data=data.replace(b'--- a/coach/',b'--- a/').replace(b'+++ b/coach/',b'+++ b/')
        for opt in (['--check'],[]):
            subprocess.run(['git','apply','--no-index','--whitespace=error-all',*opt,*(['-R'] if reverse else []),'-'],cwd=code,input=data,env=env,check=True)
    verify('D852');delta('motion-on-69');verify('motion83',False);delta('cabin-on-83');verify('cabin85',False)
    adjust(['VITE_WS_PRIVATE_P0_MOTION_83','VITE_WS_PRIVATE_P0_CABIN_85']);verify('R96')
    subprocess.run([sys.executable,'-B',repo/'overlay.py',code,'on'],cwd=target,env=env,check=True)
    css=code/'src/style.css';css.write_bytes(css.read_bytes()+b'\n'+(repo/'rail.css').read_bytes())
    adjust(['WS_M02_UNIFIED_RIDER_SPEED']);verify('speed53')
    delta('overlay');dry='src/cartography/m02-dry-step.ts';assert not (code/dry).exists()
    shutil.copyfile(repo/'m02-dry-step.ts',code/dry)
    adjust(['WS_M02_PRIVATE_DRY_GROUND'],['vite.m02-world.config.ts',dry]);verify('dry55')
    delta('window');adjust();verify('window57')
    for k,steps in [('call59',['station','lock']),('hint60',['hint']),('assist',['join']),('tide63',['tide']),
       ('motion127',['motion']),('kinematic127K',['kinematic']),('recall',['recall']),('return',['return']),
       ('handoff',['handoff']),('quay',['quay']),('landing',['landing']),('prism',['prism']),
       ('mirror',['mirror']),('notice',['lake-notice']),('toast',['coach-toast','bind-style']),('crest',['crest','crest-pin']),
       ('save',['desktop-save']),('backup',['backup-menu']),('travel861',['mobile']),('joint870',['01-journals'])]:
        for step in steps:delta(step)
        verify(k)
    assert len(state)==len(m['tree'])==27
    flags=proof()[2]['flags']
    assert len(flags)==38
    flags.update(VITE_WS_PRIVATE_P0_RAIL_127='1',VITE_WS_PRIVATE_P0_TIDE_127K='1')
    save(target/'flags.json',flags);assert h(target/'flags.json')==m['flags']
    # Actually reverse the Web subset, then replay the two new junctions on the same private tree.
    for k,step,undo in [('travel861','01-journals',True),('backup','mobile',True),
                        ('travel861','mobile',False),('joint870','01-journals',False)]:
        delta(step,undo);verify(k)
    assert inventory(base)[0]==m['tree']['D852']
    assert all(not p.is_symlink() for p in code.rglob('*'))
    (code/'node_modules').symlink_to((base/'node_modules').resolve(),target_is_directory=True)
    save(target/'trace.json',dict(sourceOnly=True,inputs=len(m['deltas']),chain=state[:27],reverseAndRedo=state[27:],
      flags=h(target/'flags.json'),mobileHostApplied=False,sourceUnchanged=True,newTrackMeters=0))
if __name__=='__main__':run(*(Path(x).resolve() for x in sys.argv[1:]))
