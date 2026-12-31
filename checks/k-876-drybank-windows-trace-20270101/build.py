"""Assemble only the private W01 playback set, from three locked archives + offline 1774c9e Web."""
import hashlib, io, json, sys, zipfile
from pathlib import Path
if not __debug__: raise SystemExit("assertions required")
HERE=Path(__file__).resolve().parent
dry,mobile,browser,diag,out=map(Path,sys.argv[1:])
name="WindStars-K876-DryBank-Windows-Trace-Private-20270101"
assert out.name==name+".zip" and not out.exists()
def sha(b):return hashlib.sha256(b).hexdigest()
def hpath(p):return hashlib.file_digest(p.open("rb"),"sha256").hexdigest()
def inv(d):return {k:sha(v) for k,v in sorted(d.items())}
def manifest(d):
    rows=[dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(d.items())]
    return sha(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode())
def fixed(k):return k!="index.html" and not k.startswith("assets/")
def sub(files,start):return {k[len(start):]:v for k,v in files.items() if k.startswith(start)}
def once(b,x,y,count=1):
    assert b.count(x)==count,(x,b.count(x),count)
    return b.replace(x,y)
def archive(p,pin):
    assert hpath(p)==pin
    z=zipfile.ZipFile(p)
    head,={n.split('/')[0] for n in z.namelist()}
    assert len(z.namelist())==len(set(z.namelist()))
    return lambda n:z.read(head+'/'+n),[n[len(head)+1:] for n in z.namelist() if not n.endswith('/')]
SRC="34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145"
STOCK="574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee"
BASE="cc236e9da085a8a5bcd39548bcda4fb121fad839e137cb1a6c6618355f1df717"
ART="b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091"
RT="a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99"
dp="45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef"
mp="e501ddf15b647c86055567bd56bb24957b9be76aeb1b41c4a56fd9879d9a7170"
bp="e965463cd50487c1c73fbcef39905921e80d28ab0b6191618b542e983fb55994"
read,_=archive(dry,dp)
am,items=archive(mobile,mp)
cb,_=archive(browser,bp)
assert len(items)==43 and not any(k.endswith(('.cmd','.apk','index.html','trace.mjs')) for k in items)
assert b'D876-A01' in am('candidate/overlay/frame-core.mjs')
spec=json.loads(read('Recovery/inventory.json'))
assert spec["manifest"]==STOCK and spec["source"]==SRC
with zipfile.ZipFile(io.BytesIO(read("Recovery/DryBank-Inputs.zip"))) as kit:
    code={n[16:]:kit.read(n) for n in kit.namelist() if n.startswith('candidate/coach/')}
assert len(code)==876 and sha(b''.join(n.encode()+b'\0'+v+b'\0' for n,v in sorted(code.items())))==SRC
travel=sha(code['src/perf-travel.ts'])
assert travel=='b59f9e34d01a99b5dae8d2bf9181a7105fb18b01527f4177d7e2d4c7a28b1d1c'
player={k:read(k) for k in spec['player']}
assert len(player)==120 and inv(player)==spec['player']
stock=sub(player,'web/')
runtime=sub(player,'runtime/')
assert len(stock)==101 and manifest(stock)==STOCK and len(runtime)==17 and manifest(runtime)==RT
base={p.relative_to(diag).as_posix():p.read_bytes() for p in diag.rglob('*') if p.is_file() and not p.is_symlink()}
assert len(base)==101 and manifest(base)==BASE
art={k:v for k,v in stock.items() if fixed(k)}
assert len(art)==70 and manifest(art)==ART and art=={k:v for k,v in base.items() if fixed(k)}
main="assets/index-Dwu4ngRO.js"
yard="assets/m02-unified-yard.local-C2LKv-hH.js"
assert sha(base[main])=="c7cf9237945a9106c458d570aaa03cf91b81f0546a20fe88c44ff624d9c858ed"
old=base[main].decode()
assert old.count('function Xf()')==old.count('const j2=Xf();')==1
native=old[old.index('function Xf()'):old.index('const j2=Xf();')]
assert 'windstars-frame-v1' in native and 'windstars-export-v1' not in native
desktop=(HERE/'desktop.js').read_text()
assert desktop.count('function Xf()')==1
changes=[
    (native,desktop,1),
    ('D876-A01','D876-W01',1),
    ('windstars.drybank876.trace1.','windstars.drybank876.wintrace1.',2),
    ('.drybank876-trace1','.drybank876-wintrace1',1),
    ('当前页面不支持安卓诊断，请在独立离线入口记录。','请使用本包的 Play-Trace 离线入口记录。',1),
    ('已选中原文，请长按复制。','已选中原文，按 Ctrl+C 复制。',1),
    ('请直接点按导出，或长按复制 JSON。','请直接点击导出，或复制 JSON。',1)]
new=old
for x,y,count in changes:new=once(new,x,y,count)
back=new
for x,y,count in reversed(changes):back=once(back,y,x,count)
assert back==old and 'windstars-frame-v1' not in new and new.count('windstars-export-v1')==1
srcY,dstY=changes[2][:2]
web=base.copy()
web[main]=new.encode()
web[yard]=once(base[yard],srcY.encode(),dstY.encode())
undo=web.copy()
undo[main]=back.encode()
undo[yard]=once(web[yard],dstY.encode(),srcY.encode())
assert undo==base and manifest(undo)==BASE
assert [k for k in sorted(web) if web[k]!=base[k]]==[main,yard]
assert not any(x in v for v in web.values() for x in
               (b'D876-A01',b'drybank876.trace1',b'drybank876-trace1',b'windstars-frame-v1',b'__boot=boot()',b'new globalThis.CPUOnly'))
assert new.count('windstars.drybank876.wintrace1.')==2 and new.count('drybank876-wintrace1')==1
assert SRC in new and 'DryBank-876' in new
wh=manifest(web)
cleanId='R8-63-DryBank-876-W01-Clean-20270101'
traceId='R8-63-DryBank-876-W01-Trace-20270101'
clean=once(player['play.mjs'].decode(),'R8-63-127K-CloudBrook-Dive-QA-Only',cleanId)
clean=once(clean,'Mirror K Cloud Brook Private 20261231','DryBank 876 W01 Clean',3)
trace=cb('app/trace.mjs').decode()
for x,y,n in [
    ("from './play.mjs'","from './control.mjs'",1),
    ('aade8792df3757ac7a3f66cb8e0491c335f3654b866ff53488359317aa43cf92',wh,1),
    ('R8-63-CloudBrook-Frame-876-20261231',traceId,1),
    ("join(homedir(),'Downloads','WindStars')","join(homedir(),'Downloads','WindStars','DryBank-876-W01')",1),
    ('CloudBrook 876 Trace','DryBank 876 W01 Trace',2),
    ('CloudBrook 876 measurement','DryBank 876 W01 measurement',1),
    ('if(fresh&&high){','if(high){',1),
    ("document.querySelector('#close').click();", """const adaptive=document.querySelector('#adaptive');
        if(!adaptive)throw Error('缺少自适应分辨率开关');
        if(adaptive.checked)adaptive.click();
        if(adaptive.checked)throw Error('请关闭自适应分辨率');
        document.querySelector('#close').click();""",1),
    ("document.querySelector('#quality').selectedIndex===2);","document.querySelector('#quality').selectedIndex===2&&!document.querySelector('#adaptive').checked);",1)
]:trace=once(trace,x,y,n)
save=once(cb('app/save-trace.mjs').decode(),'9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3',SRC)
save=once(save,"j.build==='CloudBrook-876'","j.build==='DryBank-876'&&j.recorder==='D876-W01'")
assert traceId not in clean and cleanId not in trace and 'handleTrace' not in clean
assert all('R8-63-CloudBrook' not in q and 'CloudBrook-Dive-QA-Only' not in q for q in (trace,clean))
result={k:cb(k) for k in ['Play-Trace.cmd','Play-Clean.cmd']}
result.update({'app/'+k:b for k,b in player.items() if k.startswith(('web/','runtime/'))})
result.update({'app/trace/'+k:v for k,v in web.items() if not fixed(k)})
result.update({'app/control.mjs':clean.encode(),'app/trace.mjs':trace.encode(),'app/save-trace.mjs':save.encode()})
result["START.zh-CN.txt"]=('\ufeff'+(HERE/'START.zh-CN.txt').read_text().replace('\n','\r\n')).encode()
assert len(result)==155
assert all('..' not in k and not k.startswith('/') and not k.endswith(('.apk','.key','.jks','.pem','.ts','.map')) for k in result)
result['SHA256SUMS']=(''.join(v+'  '+k+'\n' for k,v in inv(result).items())).encode()
with zipfile.ZipFile(out,"x",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for k,b in sorted(result.items()):
        slot=zipfile.ZipInfo(name+'/'+k,(2027,1,1,0,0,0))
        slot.create_system=0
        slot.external_attr=32
        z.writestr(slot,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(out) as z:
    assert z.testzip() is None and len(z.namelist())==len(result)
    for k,b in result.items():assert z.read(name+'/'+k)==b
evidence=dict(inputs=dict(dryBank=dp,androidDelta=mp,androidFiles=len(items),androidContainsWindows=False,desktopTemplate=bp),
  source=SRC,sourceFiles=len(code),travel=travel,raw=STOCK,cleanFiles=len(stock),runtime=RT,runtimeFiles=len(runtime),
  originalArt=ART,originalArtIdentical=len(art),diagnosticBase=BASE,baseFiles=len(base),
  recorder="D876-W01",trace=wh,traceFiles=len(web),unchangedFromBase=sum(v==base[k] for k,v in web.items()),undo=manifest(undo),
  changed={k:dict(before=sha(base[k]),after=sha(web[k]))for k in (main,yard)},
  profile=[cleanId,traceId],namespace=dstY,content="windstars.content.1.drybank876-wintrace1",
  transport=dict(before=sha(native.encode()),desktop=sha(desktop.encode())),
  launch=inv({k:b for k,b in result.items() if k.endswith(('.mjs','.cmd'))}),fileCount=len(result),
  package=dict(name=out.name,bytes=out.stat().st_size,sha256=hpath(out),manifest=sha(result['SHA256SUMS'])))
print(json.dumps(evidence,ensure_ascii=False,sort_keys=True,indent=1))
