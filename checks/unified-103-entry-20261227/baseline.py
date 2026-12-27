"""Read-only check of authorized local 103 and matching previously recorded routes, no game run."""
from pathlib import Path
from hashlib import sha256,sha1
from zipfile import ZipFile
import json,sys
if not __debug__:raise RuntimeError('run with assertions')
here=Path(__file__).resolve().parent
def j(p):return json.loads(p.read_bytes())
def sha(b):return sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def blob(b):return sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def compact(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
def manifest(t):return compact([dict(name=k,bytes=len(b),sha256=sha(b)) for k,b in sorted(t.items())])
def read_checks(old,original96):
    upstream=j(here/'upstream.json')
    assert upstream['ref']=='d9e8fafcee780922d578826b7545ccf32719f7b6'
    proof=old/upstream['directory']
    for item in upstream['files']:
        b=(proof/item['name']).read_bytes()
        assert item['exact'] and len(b)==item['bytes'] and blob(b)==item['blob'] and sha(b)==item['sha256']
    files=lambda k:j(proof/(k+'.json'))
    rec=files('zip-receipt');zipfile=old/'private/package'/rec['archive']
    assert h(zipfile)==rec['sha256']=='5d643dccf445aac2a7181126842628d8bc9aaf6a6fc2a83eb2eb42a59c1f26ae'
    assert h(original96)==rec['original96']=='9fc59fc08a39fe63417d9c412c45869ffe948cc1406ecb89de9f50862196d356'
    build=files('build');kept=files('preserved');north=files('north');touch=files('touch');wide=files('wide')
    silver=files('silver');cold=files('cold')
    assert build['status']=='PASS' and h(proof/'build.json')==rec['build']
    assert rec['source']==build['source']==kept['source']==north['stats']['source']==touch['source']==wide['source']==silver['source']==cold['stats']['source']
    assert rec['web']['sha256']==build['web']==kept['web']==north['stats']['web']==touch['web']==wide['metrics']['web']==silver['web']==cold['stats']['web']
    assert rec['launcher']==build['launcher']==wide['metrics']['launcher']==touch['launcher']
    assert north['stats']['ticks']==north['stats']['solves']==2861 and cold['stockAt']==3.6
    assert silver['steps']==silver['solves']==silver['integrity']['bothBuffers']==5063
    assert set(silver['support'])=={'outside-ramp','ramp-out'}
    assert touch['status']==wide['status']=='PASS' and wide['hitsOfFive']['low-manual']['speed']==5
    cand=old/'private/merge/candidate';duplicate=old/'private/repro/candidate'
    assert h(cand/'result.json')==h(duplicate/'result.json')==rec['build']
    flags=build['observed']['effective']
    keys=['VITE_WS_'+k for k in ('M02_PRIVATE_DRY_GROUND','M02_UNIFIED_RIDER_SPEED','PRIVATE_FULL_PERF','PRIVATE_P0_CABIN_85','PRIVATE_P0_MOTION_83')]
    assert all(flags[k]=='1' for k in keys) and build['effective']==55 and build['flags']==38
    pins={**kept['sourceUnchanged'],**build['changedSource'],'src/cartography/m02-full-world-perf.local.ts':'ec352beb60fcedefb87a167d02a7949c9d822196a02bf2468652dc576364ec92'}
    assert len(pins)==30
    for k,v in pins.items():assert h(cand/'coach'/k)==h(duplicate/'coach'/k)==v,k
    with ZipFile(zipfile) as z:
        assert z.testzip() is None and len(z.namelist())==123
        table={name.split('/',1)[1]:z.read(name) for name in z.namelist()}
    assert sha(manifest(table))==rec['inventory'] and len(table)==123
    for k,b in table.items():
        if k.startswith(('web/','runtime/')) or k=='play.mjs':
            assert (cand/'runner'/k).read_bytes()==(duplicate/'runner'/k).read_bytes()==b
    assert sha(table['web/liora.glb'])==rec['model']
    css=next(k for k in table if k.endswith('.css'))
    entry=next(k for k in table if k.startswith('web/assets/index-') and k.endswith('.js'))
    assert css[4:].encode() in table['web/index.html'] and entry[4:].encode() in table['web/index.html']
    assert all(k.encode() in table[entry] for k in ('ws-full-perf-copy','ws-full-perf-run','风梳双岩','六境游记','结束指引'))
    shot=touch['images']['away'];raw=old/'private/touch/frames.local.jsonl'
    assert h(old/'private/touch/away.png')==shot['sha256'] and h(raw)==touch['hashes']['privateFrames']
    frames=[json.loads(x) for x in raw.read_bytes().splitlines()]
    away=[q for q in frames if shot['from']<=q['step']<=shot['to']]
    assert [q['step'] for q in away]==list(range(2646,2743,6))
    assert all(q['phase']=='walk' and q['foot'] and q['collider'] and not q['controls'] and not q['board'] and not q['owner'] and
      q['viewport']==[844,390] and q['diag']=='性能记录 10秒' for q in away)
    return dict(commit=upstream['ref'],readback=len(upstream['files']),zip=h(zipfile),archive96=h(original96),
      web=build['web'],source=build['source'],launcher=build['launcher'],entry={entry:sha(table[entry]),css:sha(table[css])},
      checkedSource=len(pins),model=rec['model'],comparedBothBuilds=119,flags={k:flags[k] for k in keys},
      priorAway=dict(image=shot,frames=len(away),viewport=[844,390],phase='walk',railControls=[],performance='性能记录 10秒'),
      scope='Prior results and exact bytes only. The old North Loop screenshot and its samples are not a new trip.')
if __name__=='__main__':print(json.dumps(read_checks(*map(Path,sys.argv[1:])),indent=2,ensure_ascii=False))
