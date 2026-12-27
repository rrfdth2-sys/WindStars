"""Create only an isolated private archive. Use matching production trees, no profile, saves or source files."""
from north import *
from zipfile import ZipInfo,ZIP_DEFLATED
from io import BytesIO
from tempfile import TemporaryDirectory
from pathlib import PurePosixPath
from stat import S_ISREG
here=Path(__file__).resolve().parent
NAME='WindStars-R8-101-Stop55-Unified-D-Web-Private'
PROFILE='R8-101-Stop55-Isolated'
def summary_json(obj):return (json.dumps(obj,indent=2,ensure_ascii=False)+'\n').encode()
def inspect_launch(root,error=None):
    q=subprocess.run(['node','play.mjs','--verify'],cwd=root,env=env(root),capture_output=True,text=True,timeout=40)
    if error:
        assert q.returncode!=0 and error in q.stderr
        return q.returncode
    assert q.returncode==0 and not q.stderr and q.stdout.strip()=='OK 101 '+NEW
    return q.stdout.strip()
def records(a,b,old):
    assert a!=b and verify(a)==verify(b)==j(here/'build.json')
    assert h(a/'result.json')==h(b/'result.json')==h(here/'build.json')
    assert (a.parent/'delta.local.patch').read_bytes()==(b.parent/'delta.local.patch').read_bytes()
    assert inventory(a/'coach')==inventory(b/'coach') and len(inventory(b/'coach'))==854
    assert tree(inventory(a.parent/'reverse/coach'))==tree(inventory(b.parent/'reverse/coach'))==BASE
    assert h(old)==ZIP96 and inventory(a/'runner')==inventory(b/'runner')
    web=inventory(a/'runner/web');runtime=inventory(a/'runner/runtime')
    assert webhash(web)==NEW and webhash(runtime)==RUNTIME and len(web)==101 and len(runtime)==17 and sha(web['liora.glb'])==MODEL
    assert h(a/'manifest.json')==h(b/'manifest.json')==NEW and compact(manifest(web))==(a/'manifest.json').read_bytes()
    assets=dict(web=dict(files=len(web),bytes=sum(map(len,web.values())),sha256=NEW),runtime=dict(files=17,sha256=RUNTIME))
    boot=pin(a/'runner/play.mjs',LAUNCHER)
    assert ("return join(parent,'WindStars','"+PROFILE+"','Profile');").encode() in boot
    assert b'R8-96' not in boot
    with ZipFile(old) as prior:
        assert prior.testzip() is None and len(prior.namelist())==123
        get=lambda k:prior.read(old.stem+'/'+k)
        assert all(get('runtime/'+k)==data for k,data in runtime.items())
        original=json.loads(get('web.receipt.json'))
        assert original['web']['sha256']==W96 and original['runtime']['sha256']==RUNTIME
        cmd=get('Start-WindStars.cmd').replace(b'R8-96 Candidate',b'R8-101 Stop55')
        assert b'node.exe "%~dp0play.mjs" --high\r\n' in cmd and b'R8-96' not in cmd
        memo=get('START-HERE.txt').decode('utf-8-sig').replace('\r\n','\n')
    memo=memo.replace('R8-96 统一试玩 D 候选版（未发布）','R8-101 + 55 统一试玩 D 私测版（未发布）')
    memo=memo.replace('六境游记与原大世界，银岭站入口末板顺坡','北环矿车调速、干地离车与返登，六境游记和银岭客车')
    memo=memo.replace('R8-69 统一试玩 D','R8-96 统一试玩 D').replace(original['profile'],PROFILE).replace(W96,NEW)
    memo=memo.replace('推荐先走一小段','新玩家先走一小段')
    guide=(here/'PLAYER.zh-CN.md').read_text().strip()
    memo=memo.replace('银岭客车\n从草原',guide+'\n\n银岭客车\n从草原')
    assert memo.count(PROFILE)==3 and memo.count(NEW)==1 and 'R8-69' not in memo and memo.count(guide)==1
    assert '同一次游戏' in memo and '3.60 米起始站' in memo and '回乘并驶回正常车站' in memo
    assert memo.count('原 R8-96 统一试玩 D')==2
    touch=j(here/'touch.json');wide=j(here/'wide.json');silver=j(here/'silver.json')
    assert touch['web']==wide['metrics']['web']==silver['web']==NEW and touch['source']==wide['source']==silver['source']==SRC
    assert touch['launcher']==wide['metrics']['launcher']==LAUNCHER and touch['status']==wide['status']=='PASS'
    assert touch['closedLog']['unchanged']==wide['closedProfile']['unchanged'] and len(touch['closedLog']['unchanged'])==6
    assert silver['steps']==5063 and silver['integrity']['active']==[106,106] and not silver['integrity']['guardFallbacks']
    n=j(here/'north.json');stats=n['stats'];reg=j(here/'regression.json')
    assert n['status']=='NATIVE_COMPLETED' and stats['source']==SRC and stats['web']==NEW and not stats['original']
    assert stats['ticks']==stats['solves']==2861 and stats['saves']==6 and stats['ownKeys']==2
    assert reg['status']=='PASS' and reg['valid']==reg['deniedWhenLocked']==27
    subprocess.run([sys.executable,'-B',here/'recheck.py'],check=True,stdout=subprocess.DEVNULL)
    receipt=dict(name=NAME,state='UNPUBLISHED_PRIVATE_TEST_ONLY',profile=PROFILE,source=SRC,build=h(a/'result.json'),
       **assets,model=MODEL,launcher=LAUNCHER,flags=38,effective=55,
       tested='Offline Linux Chromium SwiftShader, 844x390 mobile controls. Two separate drives from a station test save. Silver Ridge native only.',
       limits='One dry location in this session only. Return to the cart before exiting. Reload restores the saved player location and resets the cart to its starting station.',
       rollback='Close the game and use the unmodified R8-96 D in its own directory. Keep profiles separate.',
       devices='Windows, macOS, physical GPU, Android and device frame rates unverified.')
    members={'web/'+k:v for k,v in web.items()}|{'runtime/'+k:v for k,v in runtime.items()}|{
       'play.mjs':boot,'Start-WindStars.cmd':cmd,'START-HERE.txt':memo.replace('\n','\r\n').encode('utf-8-sig'),
       'web.manifest.json':compact(manifest(web)),'web.receipt.json':summary_json(receipt)}
    assert len(members)==len({k.casefold() for k in members})==123
    for k in members:
        p=PurePosixPath(k)
        assert p.as_posix()==k and not p.is_absolute() and '..' not in p.parts
        assert not any(q in k.lower() for q in ('\\',':','.map','profile','leveldb','.local.json','/save.','checkpoint','node_modules/'))
    return receipt,members
def make(members):
    out=BytesIO()
    with ZipFile(out,'w') as archive:
        for k,data in sorted(members.items()):
            info=ZipInfo(NAME+'/'+k,(2026,12,27,0,0,0));info.create_system=3;info.external_attr=0o100644<<16
            archive.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=9)
    return out.getvalue()
def unpack(archive,table,temp):
    with ZipFile(archive) as f:
        assert f.testzip() is None and f.namelist()==[NAME+'/'+k for k in sorted(table)]
        assert all(S_ISREG(i.external_attr>>16) and not i.flag_bits&1 for i in f.infolist())
        for k,b in table.items():assert f.read(NAME+'/'+k)==b
        f.extractall(temp)
    root=Path(temp)/NAME
    assert inventory(root)==table and j(root/'web.manifest.json')==manifest(inventory(root/'web'))
    return root
def run(a,b,old,dest):
    receipt,members=records(a,b,old)
    data=make(members)
    assert data==make(members)
    dest.mkdir(mode=0o700)
    archive=dest/(NAME+'.zip')
    put(archive,data)
    with TemporaryDirectory(dir=dest,prefix='check-') as temp:
        root=unpack(archive,members,temp)
        passed=inspect_launch(root);negative=[]
        for rel,error in [('web/index.html','游戏文件不完整或来自不同版本'),('runtime/index.js','本地浏览器启动组件校验失败')]:
            p=root/rel;v=members[rel]
            try:
                p.write_bytes(bytes([v[0]^1])+v[1:])
                negative.append([rel,inspect_launch(root,error)])
            finally:p.write_bytes(v)
        extra=root/'web/additional.txt'
        put(extra,b'extra')
        try:negative.append(['additional file',inspect_launch(root,'请先完整解压游戏目录')])
        finally:extra.unlink()
        assert inventory(root)==members and inspect_launch(root)==passed
    assert h(old)==ZIP96 and h(archive)==sha(data)
    side=dest/(archive.name+'.sha256')
    put(side,(sha(data)+'  '+archive.name+'\n').encode())
    subprocess.run(['sha256sum','-c',side.name],cwd=dest,check=True,capture_output=True)
    return dict(**receipt,archive=archive.name,bytes=len(data),sha256=sha(data),sidecar=h(side),members=len(members),crc=True,
        inventory=webhash(members),allBytesRoundTrip=True,repeatZipEqual=True,original96=h(old),independentBuildExact=True,
        nonGameFiles=5,verifiedBeforeAndAfterMutations=passed,negativeRejections=negative,playerGuide=h(here/'PLAYER.zh-CN.md'),
        memo=sha(members['START-HERE.txt']),startCommand=sha(members['Start-WindStars.cmd']))
if __name__=='__main__':print(json.dumps(run(*(Path(s).resolve() for s in sys.argv[1:])),indent=2,ensure_ascii=False))
