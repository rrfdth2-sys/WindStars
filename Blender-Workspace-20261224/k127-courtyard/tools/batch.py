"""Run the isolated G04 workflow or finish packaging an already audited run."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from zipfile import ZipFile, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
BASE = 'WindStars-127K-Four-Courtyards'


def obj(f):
    return json.loads(f.read_text(encoding='utf-8'))


def dump(o):
    return (json.dumps(o, ensure_ascii=False, indent=2)+'\n').encode()


def check(data):
    return sha256(data).hexdigest()


def generate(job, config, edition, stills):
    # Every writing stage is a fresh process. A failed check stops the chain.
    if job.exists() or job.is_symlink():
        raise FileExistsError('Use a fresh job. Existing projects stay unchanged.')
    programs = [os.environ.get(key, default) for key,default in [
        ('WS_NODE','node'),('WS_BLENDER','blender'),('WS_CHROMIUM','/usr/bin/chromium')]]
    for p in programs:
        if not shutil.which(p):
            raise SystemExit('Missing local tool: '+p)
    node, blender, browser = programs
    os.environ['WS_CHROMIUM'] = str(Path(shutil.which(browser)).resolve())
    job.mkdir(mode=0o700)
    tmp = job/'cache'
    tmp.mkdir(mode=0o700)
    for k in ('TMPDIR','TEMP','TMP','XDG_CACHE_HOME'):
        os.environ[k] = str(tmp)
    os.environ.update(BLENDER_USER_CONFIG=str(tmp/'config'),BLENDER_USER_SCRIPTS=str(tmp/'scripts'),
                      OPENBLAS_NUM_THREADS='1',MKL_NUM_THREADS='1',OMP_NUM_THREADS='1',
                      GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',PYTHONDONTWRITEBYTECODE='1')
    def run(args):
        subprocess.run(list(map(str,args)),cwd=job,check=True,stdin=subprocess.DEVNULL)
    def js(script,*args):
        run([node,'--v8-pool-size=1','--max-old-space-size=480',HERE/(script+'.mjs'),*args])
    run([sys.executable,'-B',HERE/'sources.py'])
    js('compose',config)
    js('native-cli')
    js('review')
    for result in obj(job/'batch.json')['results']:
        js('capture',result['name'])
    js('studio-check')
    for step in ['build','audit']+(['previews'] if stills else []):
        open_file = [] if step=='build' else [job/(edition+'.blend')]
        run([blender,'-b','--factory-startup','--disable-autoexec','--offline-mode','-t','1',
             *open_file,'--python-exit-code','47','--python',HERE/'courtyard.py','--',step])


def package(job, config, edition, dest, stills):
    from sources import check as pin
    src = pin()
    assert obj(job/'sources.json')==src
    batch = obj(job/'batch.json')
    params = obj(config)
    review = obj(job/'plans.json')
    ui = obj(job/'studio.json')
    cli = obj(job/'cli.json')
    cold = obj(job/(edition+'.audit.json'))
    assert cold['cleanProcessReopen'] and not cold['missingImages'] and not cold['externalLibraries']
    assert not batch['routeGrant'] and not batch['worldChanged']
    assert not ui['externalRequests'] and not ui['pageAndConsoleErrors']
    assert ui['runtimeWebFiles']==src['webAssets'] and not ui['productionExport']
    assert cold['base']==src['base'] and cold['host']==src['authoringSource']
    members = {}
    def take(key,f,expected=None):
        assert f.is_file() and not f.is_symlink()
        assert key not in members and not key.startswith('/') and '..' not in key
        content = f.read_bytes()
        code = check(content)
        if expected is not None:
            assert code==expected,key
        members[key] = content
        return code
    take(edition+'.blend',job/(edition+'.blend'),cold['blendSHA256'])
    members['Forge/batch.json'] = dump(params)
    summary = []
    registry = {}
    for j,p,u,b,c,variant in zip(batch['results'],review,ui['projects'],cold['scenes'],cli,params['variants'],strict=True):
        name = j['name']
        assert re.fullmatch('[a-z][a-z0-9-]{1,23}',name)
        assert name==p['name']==u['name']==b['name']==c['job']==variant['name']
        assert u['import'] and u['download'] and u['fileInputUnchanged']
        assert c['validate'] and c['generate'] and p['nativeScenePlan'] and not p['errors'] and not p['held']
        assert c['districts']==p['districtSHA256']==j['districtSHA256']==u['recompiledSHA256']
        assert u['groupMembers']==b['sourceInstances']==j['grouped']==p['groupMembers']
        folder = job/name
        report = obj(job/'native-cli'/'.studio-build'/'scene-reviews'/name/'review.json')
        assert report['state']==p['gate'] and not report['releaseReady']
        project = obj(folder/'studio-export.project.json')
        assert project==obj(folder/'scene.project.json')
        assert project['prefabs'][0]['title']==variant['title']
        recipe = obj(folder/'g04.recipe.json')
        assert recipe['template']==params['template']
        assert all(recipe[k]==variant[k] for k in ('seed','density'))
        assert all(recipe['roadClearance'][k]==variant[k] for k in ('width','margin'))
        assert all(recipe['assetMix'][k]==variant[k] for k in ('greenery','props'))
        take('Forge/'+name+'.project.json',folder/'studio-export.project.json',u['downloadSHA256'])
        assert p['recipeSHA256']==j['recipeSHA256']
        take('Forge/'+name+'.recipe.json',folder/'g04.recipe.json',j['recipeSHA256'])
        data = obj(folder/'geometry.json')
        physics = obj(folder/'physics.json')
        assert check((folder/'geometry.json').read_bytes())==physics['sha256']
        assert data['districtSHA256']==j['districtSHA256']
        for key,component in data['registry'].items():
            assert registry.setdefault(key,component)==component
        info = {k:data[k] for k in ('name','bounds','start','hall','rows','way','manualPavilionLOD','routeGrant')}
        members['Metadata/'+name+'.json'] = dump(info)
        row = dict(name=name,recipeSHA256=j['recipeSHA256'],editorSHA256=u['downloadSHA256'],
                   districtSHA256=j['districtSHA256'],nativeGate=p['gate'],releaseReady=report['releaseReady'],
                   art=j['warnings'],placed=j['grouped'],triangles=b['triangles'])
        if stills:
            preview = job/(edition+'-'+name+'.png')
            row['stillSHA256'] = take('Preview/'+name+'.png',preview)
            assert preview.read_bytes()[:8] == b'\x89PNG\r\n\x1a\n'
        summary.append(row)
    members['Metadata/registry.json'] = dump(dict(base=src['base'],host=src['authoringSource'],
        sourceFiles=src['webAssets'],gameToBlender='(X,Y,Z) metres -> (X,-Z,Y) metres',records=registry))
    members['Metadata/checks.json'] = dump(dict(blender=cold,studio=ui,receipts=summary))
    with ZipFile(os.environ['WS_ARCHIVE']) as raw:
        for file in ('Quaternius-Nature.txt','Quaternius-Medieval_Village.txt'):
            suffix = '/web/licenses/'+file
            item, = [k for k in raw.namelist() if k.endswith(suffix)]
            take('Licenses/'+file,Path(os.environ['WS_WEB'])/'licenses'/file,check(raw.read(item)))
    take('README.zh-CN.txt',HERE.parent/'GUIDE.md')
    members['SHA256SUMS.txt'] = ''.join(check(v)+'  '+k+'\n' for k,v in sorted(members.items())).encode()
    assert sum(map(len,members.values()))<16*1024**2
    if dest.is_symlink() or dest.exists():
        raise FileExistsError(dest.name)
    with ZipFile(dest,'x',compression=ZIP_DEFLATED,compresslevel=3) as out:
        for key,content in sorted(members.items()):
            out.writestr(key,content)
    with ZipFile(dest) as verify:
        assert verify.testzip() is None and sorted(members)==verify.namelist()
        for name,content in members.items():
            assert verify.read(name)==content
    print(json.dumps(dict(packageSHA256=check(dest.read_bytes()),packageBytes=dest.stat().st_size,
                     archiveMembers=len(members),crcAndBytes=True,scenes=summary),indent=2))


def main():
    if not __debug__:
        raise SystemExit('Enable assertions')
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--job',type=Path,required=True,help='Private job folder. Must be new for generation.')
    parser.add_argument('--output',type=Path,required=True,help='New private zip file, outside source directories.')
    parser.add_argument('--config',type=Path,default=HERE/'batch.json')
    parser.add_argument('--stills',action='store_true')
    parser.add_argument('--package-only',action='store_true',help='Verify existing successful jobs without running Blender or Studio again.')
    args=parser.parse_args()
    os.umask(0o077)
    if args.job.is_symlink() or args.output.is_symlink():
        raise SystemExit('Use direct paths')
    job=args.job.resolve()
    output=args.output.resolve()
    assert output.parent.is_dir() and output.suffix=='.zip' and not output.exists()
    config=args.config.resolve(strict=True)
    edition=os.environ.get('WS_EDITION',BASE)
    assert re.fullmatch('[A-Za-z0-9-]{1,64}',edition)
    for key in ('WS_WEB','WS_ARCHIVE','WS_FORGE'):
        value=Path(os.environ[key]).resolve(strict=True)
        os.environ[key]=str(value)
        if value.is_dir():
            assert all(p!=value and value not in p.parents for p in (job,output))
    os.environ.update(WS_JOB=str(job),WS_EDITION=edition)
    if not args.package_only:
        generate(job,config,edition,args.stills)
    package(job,config,edition,output,args.stills)


if __name__=='__main__':
    main()
