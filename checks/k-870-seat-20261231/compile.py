"""Rebuild and check the two exact production entries. No Android build or profile access."""
from pathlib import Path
import os,sys,importlib.util,json,hashlib,subprocess,shutil
if not __debug__:raise RuntimeError()
os.umask(0o077)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def check(builder,game,ref,art,dest,front=None):
    d=game/'web1';r=d/'runner';a=builder.read(d/'proof.json')
    assert a['source']==ref['source']==builder.digest(builder.inventory(game/'coach'))
    assert a['sourceFiles']==ref['sourceFiles']==870 and a['pins']==ref['pins']==96
    assert a['typecheck'] and a['storage']==30 and a['rejected']==6 and not a['flagsAdded']
    assert sha(game/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
    assert a['effective']==57 and a['entries']==101 and a['identicalAssets']==70
    obs=builder.read(d/'observed.json')
    assert obs['mainVisits']==1 and obs['chunks']==obs['reachable']==29 and obs['transformedMain']==ref['main']
    web=builder.inventory(r/'web')
    assert len(web)==101 and len(art)==70 and art.items()<=web.items()
    assert builder.catalog(web)==builder.read(d/'manifest.json')
    assert sha(d/'manifest.json')==ref['manifestFile'] and sha(d/'observed.json')==ref['observed']
    assert a['manifest']==ref['manifest']==builder.manifest(web)
    assert a['runtime']==ref['runtime']==builder.manifest(builder.inventory(r/'runtime'))
    assert sha(r/'play.mjs')==ref['launcher']==a['launcher']
    assert sha(r/'web/index.html')==ref['index']
    assert a['verified'][-1]==ref['verify']=='OK 101 '+ref['manifest']
    assert sha(r/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
    assert (b'm02-coach-occupied' in b''.join(v for k,v in web.items() if k.endswith('.js')))==bool(front)
    a.update(manifestFile=sha(d/'manifest.json'),observed=sha(d/'observed.json'),html=sha(r/'web/index.html'),
             referenceMatches=True,cmd=sha(r/'Play-High.cmd'),webOnly=True,flags=40,android='NOT RUN')
    if front:
        prev=builder.inventory(front/'web1/runner/web')
        assert sum(prev.get(k)==v for k,v in web.items())==ref['byPath']==86
        assert all((front/'web1/runner/web'/k).samefile(r/'web'/k) for k in art)
        assert (front/'web1/runner/play.mjs').read_bytes().replace(ref['baseline'].encode(),a['manifest'].encode())==(r/'play.mjs').read_bytes()
        assert sha(front/'web1/observed.json')==sha(d/'observed.json')
        a.update(frontIdentical=86,originalAssetsLinked=70)
    builder.save(dest,a);print(a['verified'][-1],flush=True)
def run(front,game,f,builder,ref):
    assert sha(builder)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
    assert sha(ref/'front.json')=='b492f86a342057fe74322161f7562b42c873fb1e97d8bb07e7a66b65d0857f5d'
    assert sha(ref/'delta.json')=='c217bc489d8aec6cdc3cffe5c4b262c3224bd7cac3c522808da8aff68159fb85'
    s=importlib.util.spec_from_file_location('four',builder);b=importlib.util.module_from_spec(s);s.loader.exec_module(b)
    original=b.read(ref/'front.json');fixed=b.read(ref/'delta.json');art=b.inventory(f/'public')
    def compile_tree(root):
        b.build(f/'Four',root,f/'inputs',f/'public',f/'ref',f/'webA/runner',root/'web1')
    if not (front/'web1').exists():compile_tree(front)
    check(b,front,original,art,front/'front-actual.json')
    src=b.inventory(game/'coach');prev=b.inventory(front/'coach')
    assert b.digest(src)==fixed['source'] and b.digest(prev)==fixed['rollback']
    assert src.keys()==prev.keys() and sorted(k for k in src if src[k]!=prev[k])==fixed['delta']
    assert src['tools/m04-69.mjs']==prev['tools/m04-69.mjs'].replace(fixed['modifiedFiles'][fixed['delta'][0]]['original'].encode(),fixed['modifiedFiles'][fixed['delta'][0]]['candidate'].encode())
    compile_tree(game)
    check(b,game,fixed,art,game/'seat-actual.json',front)
    assert b.inventory(game/'coach')==src and b.inventory(front/'coach')==prev
    # Restore the recorded metadata only after matching the actual build above.
    expected={k:v for k,v in fixed.items() if k not in ('check','rollback','unmodifiedSource','modifiedFiles')}
    b.save(game/'build.json',expected);assert sha(game/'build.json')==fixed['check']
    print('Both historical entries verified',flush=True)
if __name__=='__main__':run(*(Path(x).resolve() for x in sys.argv[1:]))
