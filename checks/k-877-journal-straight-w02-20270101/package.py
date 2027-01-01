"""Create a bounded W02 sidecar only. Retains the player's Web, originals, user directory and profiles."""
from common import *
NAMES={'Play-Trace.cmd','identity.json','trace.mjs','read-trace.mjs','web.delta','START.zh-CN.txt','SHA256SUMS'}
def contents(base):
 src=tree(base/NAME);claims=load(HERE/'entry.json')
 assert inv(src)==claims['locks']and set(src)==NAMES-{'START.zh-CN.txt','SHA256SUMS'}
 assert not any(k.endswith(('.apk','.exe','.dll','.jar','.key','.jks','.map','.ts','.wasm'))for k in src)
 src['START.zh-CN.txt']=b'\xef\xbb\xbf'+(HERE/'START.zh-CN.txt').read_text(encoding='utf-8').replace('\n','\r\n').encode()
 src['SHA256SUMS']=''.join(v+'  '+k+'\n'for k,v in inv(src).items()).encode()
 assert set(src)==NAMES and sum(map(len,src.values()))<150000
 return src
def verify(p,pin):
 with zipfile.ZipFile(p)as z:
  assert z.testzip()is None and z.namelist()==[NAME+'/'+k for k in sorted(NAMES)]
 result=archive(p,NAME,h(p),7,pin)
 assert set(result)==NAMES
 return result
def check_game(game,side):
 before=inv(tree(game))
 assert before['SHA256SUMS']==PINS and len(before)==123
 plain=run(game,'node','play.mjs','--verify').stdout.decode().strip()
 assert plain=='OK 101 '+RAW
 trace=json.loads(run(side,'node','trace.mjs','--verify').stdout)
 assert trace['web']==load(HERE/'derived.json')['output'] and trace['ok'] and trace['source']==SOURCE
 assert trace['profile']==PROFILE and trace['version']==REC
 graph=json.loads(run(side,'node','--experimental-vm-modules',HERE/'graph.mjs',side).stdout)
 assert graph['trace']['reachable']==29 and graph['trace']['static']==114 and graph['trace']['dynamic']==25
 assert inv(tree(game))==before
 return dict(originalPlayerVerification=plain,sidecar=trace,graph=graph,playerUnchanged=True)
def pack(base,dest):
 src=contents(base)
 result=check_game(base/PARENT,base/NAME)
 out=dest/(NAME+'.zip')
 with zipfile.ZipFile(out,'x')as z:
  for name,data in sorted(src.items()):
   e=zipfile.ZipInfo(NAME+'/'+name,(2027,1,1,0,0,0))
   e.create_system=0;e.external_attr=32
   z.writestr(e,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
 assert out.stat().st_size<120000
 pin=sha(src['SHA256SUMS'])
 assert verify(out,pin)==src
 receipt=dict(name=out.name,sha256=h(out),bytes=out.stat().st_size,members=len(src),files=inv(src),body=manifest(src),
  source=SOURCE,web=result['sidecar']['web'],requiredOriginal=PZIP,requiredPlayer=RAW,cleanAndTrace=result,fullGameIncluded=False)
 save(HERE/'package.json',receipt)
 print(out.name,out.stat().st_size,h(out),pin)
if __name__=='__main__':pack(*map(Path,sys.argv[1:]))
