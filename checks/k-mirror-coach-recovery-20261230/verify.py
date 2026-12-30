"""Offline positive and negative checks. Supply an authorized APK optionally."""
import json,os,sys,subprocess,tempfile
from pathlib import Path
from recover import config,apply_patch,patch,inventory,sha,stamp,need,ROOT
os.umask(0o077)

def run(*args,fail=None):
    q=subprocess.run([sys.executable,'-B',str(ROOT/'recover.py'),*args],capture_output=True,text=True)
    if fail:
        need(q.returncode!=0 and 'STOP / '+fail in q.stderr,'failure guard: '+fail)
        return fail
    need(q.returncode==0,q.stderr)
    return q.stdout.strip()

def verify(apk=None):
    m,art=config()
    test={'kind':'offline recovery verification','audit':run('audit'),'patches':[],'rejected':[]}
    with tempfile.TemporaryDirectory()as tmp:
        d=Path(tmp)
        src=d/'private';src.mkdir()
        for s in m['stages'][1:]:
            stats=subprocess.check_output(['git','apply','--no-index','--numstat',patch(s)],cwd=src,text=True)
            stat=[line.split('\t')for line in stats.splitlines()]
            need(len(stat)==len(s['changes']),'changed files')
            test['patches'].append(dict(stage=s['id'][:7],files=len(stat),adds=sum(int(a[0])for a in stat),deletes=sum(int(a[1])for a in stat),sha256=sha(patch(s).read_bytes())))
        j=m['stages'][1]
        added={k:v['after']for k,v in j['changes'].items() if v['before']is None}
        need(len(added)==9,'new file set')
        apply_patch(src,patch(j),only=added)
        need({k:sha(b)for k,b in inventory(src).items()}==added,'new file hashes')
        apply_patch(src,patch(j),only=added,reject=True)
        apply_patch(src,patch(j),True,added)
        need(not inventory(src),'new files rollback')
        test.update(newFiles=len(added),newHashes='verified',newDuplicate='rejected',newRollback='exact')
        # This intentionally incomplete tree contains no game code.
        (src/'tools').mkdir(exist_ok=True);(src/'src').mkdir(exist_ok=True)
        (src/'tools/m04-69.mjs').write_bytes(b'');(src/'src/game.ts').write_bytes(b'')
        before=inventory(src);dest=d/'out'
        test['rejected'].append(run('apply',src,dest,fail='unrecognized complete source tree'))
        need(inventory(src)==before and not dest.exists(),'changed invalid source')
        wrong=d/'bad.bin';wrong.write_bytes(b'not an apk')
        test['rejected'].append(run('assets',wrong,dest,fail='not the pinned original APK'))
        need(not dest.exists(),'output on invalid APK')
        if apk:
            from recover import catalog,write_new
            import zipfile
            test['originalAPK']=run('apk',apk)
            test['extract']=run('assets',apk,dest)
            test['rejected'].append(run('assets',apk,dest,fail='destination exists'))
            test['rejected'].append(run('apply',apk,d/'game',fail='need the original coach source root'))
            need(catalog(inventory(dest))==art and not (d/'game').exists(),'overwrote output')
            with zipfile.ZipFile(apk)as z:
                files={k[7:]:z.read(k)for k in z.namelist() if k.startswith('assets/') and not k.endswith('/')}
            need(stamp(catalog(files))==m['stages'][0]['web'],'original APK entry list')
            runroot=d/'original';(runroot/'web').mkdir(parents=True)
            write_new(runroot/'web',files)
            test['rejected'].append(run('web',runroot,fail='wrong Web build'))
            test['originalAPKHash']=sha(apk.read_bytes())
            test['originalWebHash']=stamp(catalog(files))
            test['assetCount']=len(art);test['assetBytes']=sum(v['bytes'] for v in art)
            test['assetCatalog']=stamp(art)
        test.update(fullSourceApply='NOT RUN / original source unavailable',build='NOT RUN',targetEntry='NOT RUN',android='NOT RUN')
    return test

if __name__=='__main__':
    if len(sys.argv)>2:raise SystemExit('usage: verify.py [original.apk]')
    data=verify(Path(sys.argv[1]).resolve()if len(sys.argv)==2 else None)
    prior=ROOT/'evidence.json'
    if prior.is_file():
        report=json.loads(prior.read_bytes())
        if len(sys.argv)==2:need(data==report,'offline receipt mismatch')
        else:need(all(report[k]==v for k,v in data.items()if k!='rejected') and report['rejected'][:len(data['rejected'])]==data['rejected'],'recovery record mismatch')
    print(json.dumps(data,indent=2,ensure_ascii=False))
