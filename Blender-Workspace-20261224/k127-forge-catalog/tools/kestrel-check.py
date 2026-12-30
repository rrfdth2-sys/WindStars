"""Check only the three illustrative Kestrel jobs. No browser, renderer or host invocation."""
from pathlib import Path
import argparse
import copy
import json
import os
import re
import runpy
import subprocess
import sys
import tempfile

if not __debug__:
    raise RuntimeError('Assertions required')
base=Path(__file__).resolve(strict=True).parent.parent
tools=base/'tools'
api=runpy.run_path(str(tools/'catalog.py'))
cfg,idx=api['catalog']()
spec=idx['kestrel']
raw,parse,sha=api['raw'],api['parse'],api['sha']
ap=argparse.ArgumentParser()
ap.add_argument('--source',type=Path,required=True)
ap.add_argument('batches',nargs=3,metavar='BATCH')
args=ap.parse_args()
directory=args.source.absolute()
src=directory/spec['archive']
data,audit=api['audit'](src,spec,cfg)
assert len(set(args.batches))==3
jobs=base/'review-jobs'
results=[]
proof=[]
for name,mode,changed in zip(args.batches,('native','native','blender'),(False,True,False),strict=True):
    assert re.fullmatch('review-[a-z0-9][a-z0-9-]{0,29}',name)
    folder=jobs/name/'kestrel'
    receipt=parse(raw(folder.parent/'receipt.json'))
    assert receipt['batch']==name and receipt['catalogSHA256']==api['LOCK'] and receipt['mode']==mode
    assert receipt['scope']=='review-only' and receipt['sourcesUnchanged'] and receipt['audit']==[audit]
    assert not receipt['approved'] and not receipt['publish']
    r,=receipt['result']
    assert r['sourceArchive']==spec['sha256'] and r['custom']==changed and r['id']=='kestrel'
    assert not (r['worldEdited'] or r['registeredForRuntime'] or r['collisionDelta'] or r['realTimeLightDelta'] or r['newTrackM'])
    s=parse(raw(folder/'inspection.json'))
    assert r['inspection']==s and s['blendSHA256']==sha(raw(folder/spec['output']))
    assert s['reopened'] and s['editable'] and s['materialMeshAndPoseUndo'] and not s['externalLibraries']
    assert s['nearTriangles']==194 and s['farTriangles']==154 and s['identicalBounds'] and s['sharedMaterial']
    config=raw(tools/('kestrel-example.json' if changed else 'kestrel-default.json'))
    assert config==raw(folder/'Recipes/batch.json') and r['recipeSHA256']==sha(config)
    assert all(raw(folder/'input'/n.split('/')[-1])==b for n,b in data.items() if n.startswith('source/'))
    assert all(sha(raw(folder/'tools'/n))==h for n,h in spec['drivers'].items())
    exported={p.name:raw(p) for p in (folder/'Export').glob('*.glb')}
    assert len(exported)==(4 if changed else 2)
    assert r['glb']=={n:sha(b) for n,b in exported.items()}
    if mode=='native':
        assert raw(folder/'native/geometry.bin')==data['source/geometry.bin']
        assert r['nativeProbe']['hashes']==s['nearSHA256']
        checked=parse(raw(folder/'gltf-check.json'))['files']
        assert set(exported)=={e['name'] for e in checked}
        assert all(e['attrs']==s['nearSHA256'] for e in checked if e['name'].endswith('-near.glb'))
    else:
        assert not (folder/'native').exists() and not r['inputsVerified']
    results.append(exported)
    proof.append(dict(mode=mode,recipeSHA256=r['recipeSHA256'],blendSHA256=s['blendSHA256'],
        nativeFilesChecked=r['inputsVerified'],variants=s['variants'],glbReader=r['glbImport']))
assert results[0]==results[2] and len({sha(b) for e in results[:2] for b in e.values()})==6
assert proof[0]['variants']==proof[2]['variants']
ref=parse(data['source/ref.json'])
assert ref['attrs']=={n:dict(sha256=h,bytes=ref['attrs'][n]['bytes']) for n,h in s['nearSHA256'].items()}
held=[]
def reject(reason,*extra,batch='review-kestrel-held'):
    cmd=[sys.executable,'-I','-B',str(tools/'catalog.py'),'build','--source',str(directory),'--batch',
         batch,'--mode','blender','kestrel',*extra]
    q=subprocess.run(cmd,cwd=base,capture_output=True,text=True,timeout=12,env=dict(PATH=os.environ['PATH'],LANG='C.UTF-8'))
    assert q.returncode==2 and not q.stdout and q.stderr.strip()=='HOLD '+reason,reason
    assert set(jobs.iterdir())==prior
    held.append(reason)

prior=set(jobs.iterdir())
reject('batch-exists',batch=args.batches[0])
reject('duplicate-id','kestrel')
reject('release-disabled','--scope','production')
reject('wrong-version','--base','0'*40)
reject('batch-id',batch='../public')
example=parse(raw(tools/'kestrel-example.json'))
with tempfile.TemporaryDirectory(dir=base) as temp:
    file=Path(temp)/'bad.json'
    for key,value,reason in [('id','../public','id'),('id','bank','duplicate-id'),('frame',145,'frame'),
                             ('bankDeltaDeg',12.1,'bank'),('collision',True,'fields')]:
        invalid=copy.deepcopy(example)
        invalid['variants'][0][key]=value
        file.write_text(json.dumps(invalid))
        reject('kestrel-'+reason,'--kestrel-variants',str(file))
assert sha(raw(src))==spec['sha256']
assert all(raw(jobs/args.batches[0]/'kestrel/Export'/n)==v for n,v in results[0].items())
print(json.dumps(dict(scope='review-only',origin=ref['patchCommit'],drawing=ref['drawingCommit'],
    referenceBlob=ref['evidenceBlob'],catalogSHA256=api['LOCK'],inputSHA256=spec['sha256'],
    probe=parse(raw(jobs/args.batches[0]/'kestrel/native/probe.json')),cases=proof,rejected=held,
    spanM=s['spanM'],blender=s['blender'],nearTriangles=194,farStudyTriangles=154,originalFar='hidden',
    sourceUnchanged=True,twoGLBsRestoredByteForByte=True,allLayersReopened=True,materialAndMeshEditUndo=True,
    studio='NOT RUN',admission='HOLD',art='HOLD',game='NOT RUN',device='NOT RUN',trackM=0,
    collisionDelta=0,pointLights=0,publish=False,mapWrites=False,apk=False),indent=2))
