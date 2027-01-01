"""Private changed source only, plus the original offline mount results. No assets or personal storage."""
from assemble import *
from export import pack
import difflib
def make(root,stage,seed,release,interfaces,rise):
    r,proj=load(root)
    snapshot=r.read(stage/'source.json')
    p1=r.by(root/'job/brook/coach')
    candidate=r.by(stage/'job/brook/coach')
    assert ref.P1==r.dig(p1) and snapshot['compiler']==r.dig(candidate)
    clean=dict(p1)
    with tempfile.TemporaryDirectory(dir=stage.parent,prefix='patch-')as d:
        place=Path(d)
        for k in (ref.MANAGE,MAIN,GUIDE,HOST,LAND):put(place/k,p1[k])
        r.apply(place,(ref.HERE/'preview.patch').read_bytes(),'-R')
        clean[ref.MANAGE]=(place/ref.MANAGE).read_bytes()
        assert r.dig(clean)==ref.BASE
        targets={k:candidate[k]for k in candidate if k not in clean or candidate[k]!=clean[k]}
        assert sorted(targets)==sorted((ref.MANAGE,MAIN,GUIDE,HOST,LAND,LIB,TYPES))
        pieces=[]
        for k,v in sorted(targets.items()):
            a=clean.get(k,b'').decode().splitlines(True)
            b=v.decode().splitlines(True)
            assert (not a or a[-1].endswith('\n'))and b[-1].endswith('\n')
            pieces+=list(difflib.unified_diff(a,b,fromfile='a/'+k if a else'/dev/null',tofile='b/'+k,n=3))
        patch=''.join(pieces).encode()
        r.apply(place,patch,'--check');r.apply(place,patch)
        assert r.by(place)==targets and r.dig(clean|targets)==snapshot['compiler']
        r.apply(place,patch,'--check',ok=False)
        r.apply(place,patch,'-R')
        assert r.by(place)=={k:clean[k]for k in targets if k in clean}
    name='WindStars-DryBank-Unified-A03-Source'
    items={'unified.patch':patch}
    for k in ['pc','mobile']:
        body=(seed/(k+'.table')).read_bytes()
        assert sha(body)==snapshot['bodySHA'][k]
        items[k+'.table']=body
    for rel in ['android','overlay']:
        for k,b in r.by(stage/'qa/trace/candidate'/rel).items():
            if b!=r.by(root/'qa/trace/candidate'/rel)[k]:items['diagnostic/'+rel+'/'+k]=b
    for k,b in r.by(release/'AndroidProject').items():
        if k not in ['settings.gradle','app/build.gradle']:continue
        items['project/'+k]=b
    items.update({'reader/'+k:b for k,b in r.by(interfaces/'reader').items()})
    assert fingerprint(rise)==RISE
    with zipfile.ZipFile(rise)as z:items['inputs/rise.patch']=z.read('rise.patch')
    items['RECOVER.zh-CN.md']=('''# A03 私有增量
本增量只供原 DryBank 持有人。未包含全图、依赖、APK 或玩家档。请按 Git 分支 feature/p0-876-unified-source-20270101 下 checks/p0-876-unified-source-20270101/REPLAY.zh-CN.md，在独立空目录从已校验的四件输入加本增量离线复建。运行 replay.py 会同时检查两份路牌校验值和两种 Web 输出。
unified.patch 是相对干净 876 个文件的完整编译源码修补，内含 P1，切勿再次叠加。与驾驶版相同的 674 字节驾驶 CSS 在 Web 产出时追加，不要手动再加。构建期需为 Android 替换的仅是运行时签名及相应整表摘要，诊断构建脚本已处理。五个挂点与一项无位置两端相同。
diagnostic 为相对 A02 变更的宿主和观测器源，project 为工程配置。reader/read-trace.mjs 只读取显式指定的一份 A03 JSON。需要实机授权后才能做设备验收。此文件不是手机安装包或桌面游戏增量。
''').encode()
    items['CONTENTS.sha256']=''.join(sha(v)+'  '+k+'\n'for k,v in sorted(items.items())).encode()
    p=release/(name+'.zip')
    result=pack(p,{name+'/'+k:v for k,v in items.items()})
    return dict(bundle=result,files=r.hashes(items),compiler=snapshot['compiler'],reversed=ref.BASE,changed=sorted(targets),
       cleanFiles=len(clean),patchedFiles=len(candidate),duplicateRejected=True)
if __name__=='__main__':
    args=[Path(p).resolve()for p in sys.argv[1:]]
    receipt=make(*args);emit(args[3]/'delta.json',receipt);print(receipt['bundle'])
