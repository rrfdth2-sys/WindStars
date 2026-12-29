"""Isolated Copper Wall batch command. User-controlled, existing private inputs only."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import zipfile
from serial import run as studio

HERE=Path(__file__).resolve().parent
EDITION='WindStars-Copper-Wall'

def read(p):
    return json.loads(p.read_bytes())

def digest(b):
    return hashlib.sha256(b).hexdigest()

def write_bytes(v):
    return (json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode()

def batch(job,config,stills,review):
    if job.exists() or job.is_symlink():
        raise FileExistsError('A new job folder is required')
    node=os.environ.get('WS_NODE','node')
    blender=os.environ.get('WS_BLENDER','blender')
    for p in (node,blender,os.environ['WS_CHROMIUM']):
        if not shutil.which(p):
            raise FileNotFoundError(p)
    job.mkdir(mode=0o700)
    cache=job/'cache'
    cache.mkdir(mode=0o700)
    os.environ.update(TMPDIR=str(cache),TMP=str(cache),TEMP=str(cache),XDG_CACHE_HOME=str(cache),
        BLENDER_USER_CONFIG=str(cache/'config'),BLENDER_USER_SCRIPTS=str(cache/'scripts'),GOMAXPROCS='1',
        UV_THREADPOOL_SIZE='1',OPENBLAS_NUM_THREADS='1',MKL_NUM_THREADS='1',OMP_NUM_THREADS='1',
        LP_NUM_THREADS='1',PYTHONDONTWRITEBYTECODE='1')
    def run(*args):
        subprocess.run(list(map(str,args)),cwd=job,check=True,stdin=subprocess.DEVNULL)
    def js(tool,*args):
        run(node,'--max-old-space-size=520','--v8-pool-size=1',HERE/tool,*args)
    run(sys.executable,'-B',HERE/'pins.py')
    js('forge.mjs',config)
    studio('studio')
    js('assemble.mjs')
    for command in ['build','audit']+(['stills'] if stills else []):
        opened=[] if command=='build' else [job/(EDITION+'.blend')]
        run(blender,'-b','--factory-startup','--disable-autoexec','--offline-mode','-t','1',
            *opened,'--python-exit-code','47','--python',HERE/'workshop.py','--',command)
    if review:
        studio('preview-check')

def package(job,output,config,stills,review):
    from pins import verify
    pins=verify()
    assert pins==read(job/'pins.json')
    manifest=read(job/'forge.json')
    check=read(job/'studio.json')
    support=read(job/'support.json')
    cold=read(job/(EDITION+'.audit.json'))
    data=read(job/'assembly.json')
    assert cold['reopened'] and not cold['usesExternalAssets'] and cold['materialCount']==1
    assert not manifest['release'] and not check['productionExport'] and not support['release']
    assert check['externalRequests']==0 and check['pageAndConsoleErrors']==0
    assert data['template']==pins['templateSHA256'] and data['base']==pins['base']
    members={}
    def add(key,path,wanted=None):
        assert path.is_file() and not path.is_symlink()
        assert key not in members and '..' not in key and not key.startswith('/')
        b=path.read_bytes()
        if wanted is not None:
            assert digest(b)==wanted,key
        members[key]=b
    add(EDITION+'.blend',job/(EDITION+'.blend'),cold['blendSHA256'])
    add('Assembly/assembly.json',job/'assembly.json',support['assemblySHA256'])
    add('Assembly/support.json',job/'support.json')
    add('Forge/seeds.json',config)
    add('README.zh-CN.txt',HERE.parent/'GUIDE.md')
    audit={'blender':cold,'native':manifest,'editor':check,'sources':pins}
    if review:
        audit['optionalView']=read(job/'preview.json')
        assert audit['optionalView']['errors']==0 and len(audit['optionalView']['reports'])==len(data['cases'])
    for meta,ui,params,item,stats in zip(manifest['jobs'],check['projects'],read(config)['variants'],data['cases'],support['cases'],strict=True):
        name=meta['name']
        assert name==item['name']==ui['name']==stats['name']==params['name']
        assert item['seed']==meta['seed']==ui['seed']==params['seed']
        assert item['density']==params['density']
        assert item['districtHash']==meta['districtSHA256']==ui['recompiledSHA256']
        assert item['projectFile']==ui['downloadSHA256'] and item['recipeHash']==meta['recipeSHA256']
        assert ui['layer']=='L-1' and ui['import'] and ui['download']
        assert all(l['floating']==0 and l['wallKeyedPosts']==2 and l['walkwayMarginM']>0 for l in stats['levels'])
        assert not stats['lightDelta'] and not stats['collisionDelta']
        add('Forge/'+name+'.project.json',job/name/'studio-export.project.json',item['projectFile'])
        add('Forge/'+name+'.recipe.json',job/name/'wall.recipe.json',item['recipeHash'])
        add('Forge/'+name+'.g04.json',job/name/'g04.recipe.json')
        assert read(job/name/'g04.recipe.json')==read(job/name/'wall.recipe.json')['sites'][0]
        if stills:
            add('Preview/'+name+'.png',job/(EDITION+'-'+name+'.png'))
    members['Checks/verification.json']=write_bytes(audit)
    members['SHA256SUMS.txt']=''.join(digest(v)+'  '+k+'\n' for k,v in sorted(members.items())).encode()
    if output.exists() or output.is_symlink():
        raise FileExistsError(output.name)
    with zipfile.ZipFile(output,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for k,v in sorted(members.items()):
            z.writestr(k,v)
    with zipfile.ZipFile(output) as z:
        assert z.testzip() is None and z.namelist()==sorted(members)
        assert all(z.read(k)==v for k,v in members.items())
    print('DELIVERY',len(members),output.stat().st_size,digest(output.read_bytes()))

def main():
    if not __debug__:
        raise SystemExit('Enable assertions')
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config',type=Path,default=HERE/'seeds.json')
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--job',type=Path,required=True)
    parser.add_argument('--stills',action='store_true')
    parser.add_argument('--check-view',action='store_true')
    parser.add_argument('--package-only',action='store_true')
    args=parser.parse_args()
    os.umask(0o077)
    assert not args.job.is_symlink() and not args.output.is_symlink()
    job=args.job.resolve()
    output=args.output.resolve()
    assert output.parent.is_dir() and not output.exists() and output.suffix=='.zip'
    config=args.config.resolve(strict=True)
    for key in ('WS_FOUR','WS_STUDIO','WS_WEB','WS_FIELD','WS_MINE_TEMPLATE'):
        source=Path(os.environ[key]).resolve(strict=True)
        os.environ[key]=str(source)
        if source.is_dir():
            assert all(p!=source and source not in p.parents for p in (job,output))
    os.environ.update(WS_JOB=str(job),WS_EDITION=EDITION)
    if not args.package_only:
        batch(job,config,args.stills,args.check_view)
    package(job,output,config,args.stills,args.check_view)


if __name__=='__main__':
    main()
