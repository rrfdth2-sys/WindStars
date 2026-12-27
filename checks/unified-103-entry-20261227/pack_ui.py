"""Apply verified UI-only CSS after the original stylesheet. No game rebuild or profile intake."""
from baseline import *
from audit import check
from io import BytesIO
from stat import S_ISREG
from pathlib import PurePosixPath
from tempfile import TemporaryDirectory
from zipfile import ZipInfo,ZIP_DEFLATED
import os,subprocess
os.umask(0o077)
NAME='WindStars-R8-103-Unified-D-Web-Private'
HTML='web/index.html'
ORIGINAL='5d643dccf445aac2a7181126842628d8bc9aaf6a6fc2a83eb2eb42a59c1f26ae'
PATCH='b99270039b3c72021364d5f138268beae98242d75c7ad03ae82980d6c664cfcd'
def pretty(x):return (json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
def once(text,old,new):
    assert text.count(old)==1
    return text.replace(old,new)
def table(path):
    with ZipFile(path) as z:
        assert len(z.namelist())==123 and not z.testzip()
        result={}
        for i in z.infolist():
            a,s=i.filename.split('/',1)
            assert a==path.stem and not i.flag_bits&1 and S_ISREG(i.external_attr>>16)
            p=PurePosixPath(s)
            assert p.as_posix()==s and not p.is_absolute() and '..' not in p.parts
            assert not any(part in s.lower() for part in ('\\',':','.map','profile','leveldb','.local.json','/save.','checkpoint','node_modules/','.env','.pem','.key','.ts','.tsx','.java','.keystore','.jks'))
            result[s]=z.read(i)
        assert len({s.casefold() for s in result})==123
        return result
def web(t):return {k[4:]:v for k,v in t.items() if k.startswith('web/')}
def generate(old):
    assert h(old)==ORIGINAL
    t=table(old);base=j(here/'baseline.json')
    receipt=json.loads(t['web.receipt.json'])
    assert receipt['state']=='UNPUBLISHED_PRIVATE_TEST_ONLY' and base['zip']==ORIGINAL
    assert sha(t['web.manifest.json'])==base['web']==receipt['web']['sha256']
    assert t['web.manifest.json']==manifest(web(t))
    assert sha(t['play.mjs'])==base['launcher']==receipt['launcher']
    assert sha(t[HTML])=='62c3cb3ad2dd8dc7199e10871a3cf4d2c547070d8039d39805c03c89afcfd363'
    css=(here/'walk.css').read_bytes()
    rec=j(here/'entry.json')
    assert check(rec)['status']=='PASS' and rec['css']==sha(css)==PATCH
    assert b'</style' not in css and b'url(' not in css and b'@import' not in css
    insert=b'    <style>'+css+b'</style>\n'
    assert t[HTML].index(b'rel="stylesheet"')<t[HTML].index(b'  </head>')
    new=t.copy()
    new[HTML]=once(t[HTML],b'  </head>',insert+b'  </head>')
    assert once(new[HTML],insert,b'')==t[HTML]
    new['web.manifest.json']=manifest(web(new))
    digest=sha(new['web.manifest.json'])
    new['play.mjs']=once(t['play.mjs'],base['web'].encode(),digest.encode())
    assert once(new['play.mjs'],digest.encode(),base['web'].encode())==t['play.mjs']
    start=t['START-HERE.txt'].decode('utf-8-sig').replace('\r\n','\n')
    start=once(start,'R8-101 + 55 统一试玩 D 私测版（未发布）','R8-103 统一试玩 D 私测版（未发布）')
    start=once(start,'开始\n1.', '103 使用 101 + 55 的游戏内容。启动器和隔离资料沿用 R8-101 Stop55 名称。下方的 OK 101 表示 101 个 Web 文件。\n\n开始\n1.')
    start=once(start,'按箭头沿坡走向风梳双岩，停稳后转动镜头，让景点留在画面中，等到观察完成。再开星图确认已访进度，继续沿指引去霞荫花湾。','先按 S 沿草坡走几步，再按箭头向西，前往风梳双岩。提示转身时松开移动键。按住鼠标右键向左拖动，出现「保持视角」后停住。等指引改为「绕到花湾」，再按 M 展开游记，确认「已访 1/6」和「风梳双岩」。')
    start=once(start,'只有北环一小处干地做过这次站外试验。','仅在北环一处安全干地验证了站外下车与同会话返登。')
    start=once(start,'在 844 × 390 横屏上，离车走出几步后顶部的性能记录和复制诊断按钮可能互相挤压。游玩无需使用这两个按钮。','步行时可忽略顶部的「性能记录 10秒」。需要诊断时启动记录，完成后才会显示复制按钮。')
    start=once(start,'此候选尚未发布。','此候选尚未发布。高画质空档已实走到风梳双岩。诊断按钮的样式在原包同次会话内临时对照通过，封包后另做字节与启动器校验。')
    start=once(start,base['web'],digest)
    assert all(k in start for k in ('同一次游戏','3.60 米起始站','回乘并驶回正常车站','北环一处安全干地','同会话返登','没有新增找车传送或车辆存档','已访 1/6','node play.mjs --high','R8-96'))
    new['START-HERE.txt']=start.replace('\n','\r\n').encode('utf-8-sig')
    receipt.update(name=NAME,web=dict(files=101,bytes=sum(map(len,web(new).values())),sha256=digest),
        launcher=sha(new['play.mjs']),originalZip=ORIGINAL,originalWeb=base['web'],uiStyle=PATCH,
        entryCheck='One fresh high-quality offline Linux Chromium session on the extracted base. Walk to the first meadow viewpoint and tour visit observed. Temporary CSS applied, removed and reapplied. Final archive checked offline without another browser run.')
    new['web.receipt.json']=pretty(receipt)
    delta={k:[sha(t[k]),sha(new[k])] for k in sorted(t) if new[k]!=t[k]}
    assert sorted(delta)==['START-HERE.txt','play.mjs','web.manifest.json','web.receipt.json',HTML]
    assert len(web(t))==101 and sum(k.endswith('.js') for k in web(t))==30
    assert len([k for k in t if k.startswith('runtime/')])==17
    assert new['Start-WindStars.cmd']==t['Start-WindStars.cmd'] and b'node.exe "%~dp0play.mjs" --high\r\n' in new['Start-WindStars.cmd']
    return new,receipt,delta
def make(t):
    buf=BytesIO()
    with ZipFile(buf,'w') as f:
        for k,b in sorted(t.items()):
            info=ZipInfo(NAME+'/'+k,(2026,12,27,0,0,0));info.create_system=3;info.external_attr=0o100644<<16
            f.writestr(info,b,compress_type=ZIP_DEFLATED,compresslevel=9)
    return buf.getvalue()
def verify_launch(root,expected,fail=False):
    r=subprocess.run(['node','play.mjs','--verify'],cwd=root,env={'PATH':os.environ['PATH'],'HOME':str(root),'LANG':'C.UTF-8'},
         capture_output=True,text=True,timeout=30)
    if fail:
        assert r.returncode!=0 and '游戏文件不完整或来自不同版本' in r.stderr
        return r.returncode
    assert r.returncode==0 and r.stdout.strip()=='OK 101 '+expected and not r.stderr
    return r.stdout.strip()
def write_new(p,data):
    with p.open('xb') as f:f.write(data)
def run(old,dest):
    t,receipt,delta=generate(old)
    data=make(t)
    assert make(t)==data
    dest.mkdir(mode=0o700)
    p=dest/(NAME+'.zip')
    write_new(p,data)
    assert table(p)==t and h(p)==sha(data)
    with TemporaryDirectory(dir=dest) as directory:
        with ZipFile(p) as z:z.extractall(directory)
        game=Path(directory)/NAME
        def exact():return {f.relative_to(game).as_posix():f.read_bytes() for f in game.rglob('*') if f.is_file()}==t
        assert exact()
        passed=verify_launch(game,receipt['web']['sha256'])
        index=game/HTML
        try:
            index.write_bytes(index.read_bytes()+b'\n')
            reject=verify_launch(game,receipt['web']['sha256'],True)
        finally:index.write_bytes(t[HTML])
        assert exact() and passed==verify_launch(game,receipt['web']['sha256'])
    assert h(old)==ORIGINAL and h(p)==sha(data)
    write_new(dest/(p.name+'.sha256'),(h(p)+'  '+p.name+'\n').encode())
    return dict(status='PRIVATE_ONLY',archive=p.name,bytes=len(data),sha256=h(p),members=len(t),
       verified=passed,htmlTamperRejected=reject,repeatZipEqual=True,crcAndExtractedEqual=True,webUnchanged=100,
       gameJSUnchanged=30,runtimeUnchanged=17,changed=delta,receipt=receipt,inventory=sha(manifest(t)))
if __name__=='__main__':
    op,source,target=sys.argv[1:]
    if op=='make':print(pretty(run(Path(source),Path(target))).decode(),end='')
    else:
        assert op=='verify'
        old,p=Path(source),Path(target);r=j(here/'zip.json')
        assert p.name==r['archive'] and h(p)==r['sha256'] and p.stat().st_size==r['bytes']
        t,receipt,delta=generate(old)
        assert table(p)==t and r['inventory']==sha(manifest(t)) and r['receipt']==receipt and r['changed']==delta
        print('PASS exact',len(t),h(p))
