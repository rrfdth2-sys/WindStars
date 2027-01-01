"""Produce and verify a private, reversible desktop overlay for one exact DryBank directory.
All shipped code comes from its pinned launcher, the verified QA port, and the new Vite output.
"""
from pathlib import Path
import sys,os,json,zlib,base64,hashlib,subprocess,shutil,zipfile
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
w=Path(sys.argv[1]).resolve()
app=w/'DryBank';rebuilt=w/'production/runner'
sha=lambda b:hashlib.sha256(b).hexdigest()
h=lambda p:sha(p.read_bytes())
def write(p,b):
 with p.open('xb')as f:f.write(b)
def js(d):return json.dumps(d,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()
def replace(s,b,a,count=1):
 assert s.count(b)==count,(s.count(b),b)
 return s.replace(b,a)
def digest(d):return sha(json.dumps([dict(name=n,bytes=len(v),sha256=sha(v))for n,v in sorted(d.items())],ensure_ascii=False,separators=(',',':')).encode())
def inventory(p):
 return {k.relative_to(p).as_posix():k.read_bytes()for k in p.rglob('*')if k.is_file()}
def call(argv,cwd):
 env=dict(PATH=os.environ['PATH'],TMPDIR=str(w),HOME=str(w),LANG='C.UTF-8')
 return subprocess.run(argv,cwd=cwd,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
assert h(w/'build.json')=='08a9754d65e5e4d167ed15e273c0b7f7c4ce1e23099d64b71a6dd77b9a46d14a'
meta=json.loads((w/'build.json').read_bytes())
assert h(app/'save-qa.mjs')=='6ddfc62f6c6e9b8497e5e3d2475dacabcde6d1577904795826e6393102fef0cd'
assert h(app/'save-port.mjs')=='9a8a5296cdd8d36a132ce6537a326b37fb6febbad6289e4780ad4a045d4e214b'
assert h(app/'play.mjs')=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
assert h(app/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
original=inventory(app/'web');expected=inventory(rebuilt/'web')
assert digest(original)==meta['priorWeb']and digest(expected)==meta['manifest']
assert len(expected)==len(original)==101 and inventory(app/'runtime')==inventory(rebuilt/'runtime')
changed=meta['changed']
assert len(changed)==15
files={}
block=24576
renames={Path(r['source']).name:Path(r['target']).name for r in changed if r['source']!=r['target']}
assert len(renames)==14
rows=[];merged=original.copy();references=0
for r in changed:
 src,dst=r['source'],r['target']
 old=merged.pop(src);target=expected[dst]
 assert dst not in merged and sha(old)==r['prior']and sha(target)==r['now']
 assert src=='index.html' or src.startswith('assets/')and src.endswith('.js')
 norm=old
 for before,after in renames.items():norm=norm.replace(before.encode(),after.encode())
 if norm==target:references+=1
 else:assert dst==meta['index']
 # Each block uses only the matching old Web asset as an external compression dictionary.
 pieces=[];restored=[]
 for i in range(0,len(target),block):
  d=old[max(0,i-1024):i+block+1024]
  c=zlib.compressobj(9,zdict=d);part=c.compress(target[i:i+block])+c.flush()
  pieces.append(base64.b64encode(part).decode())
  check=zlib.decompressobj(zdict=d);raw=check.decompress(part)+check.flush()
  assert check.eof and not check.unused_data and not check.unconsumed_tail
  restored.append(raw)
 merged[dst]=b''.join(restored)
 assert merged[dst]==target
 rows.append([src,dst,len(target),sha(target),pieces])
assert merged==expected and references==14
files['desktop-update.json']=js(rows)
assert len(files['desktop-update.json'])<84000
port=(app/'save-port.mjs').read_text()
port=replace(port,'Save-QA-20270101','Desktop-DryBank-P1',2)
port=replace(port,'// QA-only local receipt endpoint','// Isolated desktop local receipt endpoint')
files['desktop-save.mjs']=port.encode()
profile='R8-63-127K-DryBank-Desktop-P1-20270101'
s=(app/'save-qa.mjs').read_text()
s=replace(s,'Save QA DryBank','DryBank Desktop P1',3)
s=replace(s,'Isolated QA profile.','New, isolated desktop profile.')
s=replace(s,'R8-63-K-SaveQA-20270101-DryBank',profile)
s=replace(s,"import {installSavePort} from './save-port.mjs';","import {inflateSync} from 'node:zlib';")
s=replace(s,"'save-port.mjs'","'desktop-save.mjs'")
s=replace(s,h(app/'save-port.mjs'),sha(files['desktop-save.mjs']))
s=replace(s,"export const expected='"+meta['priorWeb']+"';","const baseWeb='"+meta['priorWeb']+"';\nexport const expected='"+meta['manifest']+"';")
s=replace(s,"hash(JSON.stringify(web)),expected","hash(JSON.stringify(web)),baseWeb")
s=replace(s,"export function validate(){","""export function desktopAssets(){
  assert.equal(hash(read(join(root,'Play-High.cmd'))),'"""+h(app/'Play-High.cmd')+"""','原版入口不匹配');
  const payload=read(join(root,'desktop-update.json'));
  assert.equal(hash(payload),'"""+sha(files['desktop-update.json'])+"""','本次桌面增量校验失败');""")
s=replace(s,"  return web;\n}",r"""  const index=new Map(web.map(f=>[f.name,f])),patched=new Map();
  const stride=24576,rows=JSON.parse(payload);
  assert.equal(rows.length,15);
  // Work in memory only, from files already authenticated by the original Web manifest.
  for(const [source,name,size,digest,blocks] of rows){
    assert(index.has(source)&&!patched.has(source));
    const prior=read(join(root,'web',source));
    assert.equal(hash(prior),index.get(source).sha256);
    index.delete(source);
    assert(!index.has(name)&&blocks.length===Math.ceil(size/stride));
    const next=Buffer.concat(blocks.map((part,i)=>{
      const offset=i*stride;
      const dictionary=prior.subarray(Math.max(0,offset-1024),offset+stride+1024);
      const b=inflateSync(Buffer.from(part,'base64'),{dictionary,maxOutputLength:stride});
      assert.equal(b.length,Math.min(size-offset,stride));
      return b;
    }));
    assert.equal(next.length,size);
    assert.equal(hash(next),digest);
    patched.set(name,next);
    index.set(name,{name,bytes:size,sha256:digest});
  }
  const files=[...index.values()].sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  assert.equal(files.length,101);
  assert.equal(hash(JSON.stringify(files)),expected,'桌面候选与本地原包不匹配');
  return {files,patched};
}
export function validate(){return desktopAssets().files}""")
s=replace(s,"  const files=validate(),web=join(root,'web');","  const {files,patched}=desktopAssets(),web=join(root,'web');\n  const {installSavePort}=await import('./desktop-save.mjs');")
s=replace(s,'const body=read(join(web,f.name));','const body=patched.get(f.name)??read(join(web,f.name));')
assert 'save-qa.mjs'not in s and 'SaveQA'not in s and 'fixture'not in s and 'addInitScript'not in s
assert s.count('desktop-save.mjs')==2
files['desktop.mjs']=s.encode()
files['Play-Desktop.cmd']=b'@echo off\r\ncd /d "%~dp0" || exit /b 1\r\nnode desktop.mjs --high\r\nif errorlevel 1 pause\r\n'
clean=w/'desktop-only'
assert not clean.exists()
clean.mkdir()
stock=['Play-High.cmd','play.mjs']+['web/'+f for f in original]+['runtime/'+n for n in inventory(app/'runtime')]
assert len(stock)==120 and not(set(stock)&set(files))
for n in stock:
 p=clean/n;p.parent.mkdir(exist_ok=True,parents=True)
 os.link(app/n,p) # Links only to newly staged test files, never to package originals.
for n,b in files.items():
 write(clean/n,b);write(app/n,b)
before={k:h(clean/k)for k in stock}
checks={}
for name,want in [('play.mjs',meta['priorWeb']),('desktop.mjs',meta['manifest'])]:
 proc=call(['node',name,'--verify'],clean)
 assert proc.returncode==0 and proc.stdout.strip()=='OK 101 '+want,proc.stderr[:320]
 checks[name]=proc.stdout.strip()
jscheck="""import {desktopAssets} from './desktop.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
const {files,patched}=desktopAssets();
for(const {name}of files)assert.deepEqual(patched.get(name)??readFileSync(join('web',name)),readFileSync(join(process.argv[1],name)));
console.log(files.length,patched.size);"""
proc=call(['node','--input-type=module','-e',jscheck,rebuilt/'web'],clean)
assert proc.returncode==0 and proc.stdout.strip()=='101 15',proc.stderr[:256]
# Corrupt just one byte of the extra layer in a second test directory. Restore and recheck the source hash.
bad=clean/'desktop-update.json'
bad.write_bytes(bad.read_bytes()[:-1]+b' ')
def reject(cwd,part):
 r=call(['node','desktop.mjs','--verify'],cwd)
 assert r.returncode and part in r.stderr,r.stderr[:180]
 assert not (cwd/'Profile').exists()
reject(clean,'本次桌面增量校验失败')
bad.write_bytes(files['desktop-update.json'])
assert h(bad)==sha(files['desktop-update.json'])
other=w/'wrong-package';other.mkdir()
for n,b in files.items():write(other/n,b)
for n in ['play.mjs','Play-High.cmd']:write(other/n,(w/'Seat'/n).read_bytes())
reject(other,'当前目录不是对应的原包')
assert {k:h(clean/k)for k in stock}==before
assert call(['node','desktop.mjs','--verify'],clean).stdout.strip()==checks['desktop.mjs']
assert sorted(inventory(clean))==sorted(stock+list(files))
record=dict(added={k:sha(v)for k,v in files.items()},storedBytes={k:len(v)for k,v in files.items()},stockIntact=len(before),profile=profile,output='Downloads/WindStars/Desktop-DryBank-P1',closedWorld=True,
 browserNotOpened=True,priorQA=h(app/'save-qa.mjs'),clickChannel='same handlers, separate output folder',memoryPatched=15,filenamesOnly=references,verified=checks,byteEqual=101,badDeltaRejected=True,wrongBaseRejected=True,rollback='stock untouched')
write(w/'overlay.json',(json.dumps(record,sort_keys=True,indent=1)+'\n').encode())
print('Verified 101 byte matches, 120 unchanged, 15 patched including 14 reference changes',sum(map(len,files.values())))
