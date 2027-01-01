"""Materialize a small COPY/ADD stream for the unchanged 16:50 installation. No byte of the player is overwritten."""
from common import *
def diff(a,b):
 # Monotone edit stream. Minifier names often differ by just one byte.
 pos=tail=last=0
 pieces=[]
 src=0
 while pos<len(b) and src<len(a):
  if b[pos]!=a[src]:
   align=None
   # Match a nearby anchor first, with a longer anchor across larger edits.
   for size,step,up,limit in [(2,1,3,2),(3,1,6,6),(6,1,20,22),(8,1,64,66),(16,4,65536,2600)]:
    for i in range(pos,min(pos+up,len(b)-size+1),step):
     j=a.find(b[i:i+size],src,src+limit+size)
     if j>=0:
      if align is None or i+j<sum(align):align=(j,i)
      if i-pos>=sum(align)-src-pos:break
    if align:break
   if not align:break
   src,pos=align
   while pos>tail and src>last and a[src-1]==b[pos-1]:src-=1;pos-=1
  match=0
  for block in [4096,256,32,1]:
   while src+match+block<=len(a) and a[src+match:src+match+block]==b[pos+match:pos+match+block]:match+=block
  assert match>0
  pieces.append([base64.b64encode(b[tail:pos]).decode('ascii'),src-last,match])
  pos+=match;tail=pos;last=src+match;src=last
 if tail<len(b):pieces.append([base64.b64encode(b[tail:]).decode('ascii'),len(a)-last,0])
 back=bytearray();end=0
 for text,skip,match in pieces:
  back+=base64.b64decode(text);end+=skip;back+=a[end:end+match];end+=match
 assert bytes(back)==b
 return pieces
def derive(base,previous,prepared,actual,control,folder):
 assert not folder.exists()and folder.parent.is_dir()and folder.resolve()==folder
 original=prod(base)
 raw=sub(original,'web/');runtime=sub(original,'runtime/')
 assert len(raw)==101 and manifest(raw)==RAW and len(runtime)==17 and manifest(runtime)==RT
 assert {k:b for k,b in original.items()if k not in ('SHA256SUMS','README.zh-CN.txt')}==tree(actual/'WindStars-Journal-Straight-20270101')
 assert digest(tree(prepared/'inputs/coach'))==SOURCE==load(actual/'source.json')['source']
 assert h(prepared/'compilation/build/observed.json')==h(actual/'production/observed.json')=='0aaa0f748ad326faf82644ce2ef3f0074cd78020d8245466a09812ab3d692827'
 ref=actual/'source/coach'
 assert all((ref/k).read_bytes()==v for k,v in tree(prepared/'inputs/coach').items())
 origin=tree(prepared/'AndroidProject')
 assert len(origin)==107 and digest(origin)==A06TREE
 a6=sub(origin,ASSETS)
 assert len(a6)==101 and manifest(a6)==A06
 fixed={k:b for k,b in raw.items()if k!='index.html'and not k.startswith('assets/')}
 assert len(fixed)==70 and manifest(fixed)==ART and all(a6[k]==v for k,v in fixed.items())
 evidence=load(control/'build.json')
 assert h(control/'build.json')=='436312f422ef27d38eeb937c754d7ecbaa77e5bee398f24c60a4916ea59ed7bf'
 assert h(control/'desktop.js')==evidence['transport']['desktop']=='c836d334658cf9bfcaab20b326ef302d38194104a0bee4a93fb9edcdc8e9203d'
 old=archive(previous,WROOT,W01,156,'73f1416d8a494e424c6c77334317aeb82c5f36ea13ebd5ee9ba7097f78df5772',lambda k:k in evidence['launch']or k=='app/trace/assets/index-Dwu4ngRO.js')
 assert all(sha(old[k])==v for k,v in evidence['launch'].items())
 assert evidence['raw']!=RAW and evidence['source']!=SOURCE
 assert evidence['raw'].encode()in old['app/control.mjs']and evidence['trace'].encode()in old['app/trace.mjs']
 assert b'D876-W01'in old['app/save-trace.mjs'] and evidence['source'].encode()in old['app/save-trace.mjs']
 assert (control/'desktop.js').read_bytes()in old['app/trace/assets/index-Dwu4ngRO.js']
 body=a6[ENTRY].decode();assert body.count('function Kf()')==body.count('const j2=Kf();')==1
 native=body[body.index('function Kf()'):body.index('const j2=Kf();')]
 assert 'windstars-frame-v1'in native and 'windstars-export-v1'not in native
 port=once(once((control/'desktop.js').read_text(), 'function Xf()', 'function Kf()'),'DryBank-876-W01',DEST)
 changes=[(native,port,1),('D877-A06',REC,1),('windstars.drybank877.trace6.',PREFIX,2),
  ('.drybank877-trace6','.drybank877-wintrace2',1),
  ('当前页面不支持安卓诊断，请在独立离线入口记录。','请使用本包的 Play-Trace 离线入口记录。',1),
  ('已选中原文，请长按复制。','已选中原文，按 Ctrl+C 复制。',1),
  ('请直接点按导出，或长按复制 JSON。','请直接点击导出，或复制 JSON。',1)]
 target=a6.copy();new=body
 for x,y,n in changes:new=once(new,x,y,n)
 target[ENTRY]=new.encode()
 x,y,n=changes[2]
 target[YARD]=once(a6[YARD],x.encode(),y.encode())
 undo=target.copy();back=new
 for x,y,n in reversed(changes):back=once(back,y,x,n)
 undo[ENTRY]=back.encode();undo[YARD]=once(target[YARD],PREFIX.encode(),changes[2][0].encode())
 assert undo==a6 and [k for k in sorted(target)if target[k]!=a6[k]]==[ENTRY,YARD]
 assert all(s not in v for v in target.values()for s in (b'windstars-frame-v1',b'drybank877.trace6',b'drybank877-trace6',b'D877-A06',b'D876-W01',b'__W01S',b'spanProbe:',b'__boot=boot()',b'new globalThis.CPUOnly'))
 for s in (SOURCE,REC,APP,'windstars-export-v1','ws-frame-receipt','targetStart','targetEnd','drawingBufferWidth','drawingBufferHeight','chromiumMajor','风写在松梢','一滴过双檐','月耳菌上的夜哨','云环逐隼','芦汀见鹿'):
  assert s in new,s
 assert new.count(PREFIX)==2 and all(target[k]==v for k,v in fixed.items())
 stem=lambda n:re.sub(r'-[\w-]{8}\.js$','',n)
 index={stem(k):k for k in raw}
 assert len(index)==len(raw)and sorted(index)==sorted(stem(k)for k in target)
 mapping={k:index[stem(k)]for k in target if target[k]!=raw.get(k)}
 assert len(mapping)==16 and mapping[ENTRY]==BASE
 ops={k:[src,diff(raw[src],target[k])] for k,src in sorted(mapping.items())}
 ins=sum(len(base64.b64decode(op[0]))for _,chunks in ops.values()for op in chunks)
 stream=zlib.compress(compact(ops),9)
 assert len(stream)<80000 and len(compact(ops))<3000000
 print('delta',len(stream),'expanded',len(compact(ops)),'inserted bytes',ins,flush=True)
 folder.mkdir()
 for k,b in original.items():put(folder/PARENT/safe(k),b)
 assert tree(folder/PARENT)==original
 for k in ('app/trace.mjs','app/save-trace.mjs'):put(folder/'w01'/Path(k).name,old[k])
 put(folder/NAME/'web.delta',stream)
 meta=dict(source=SOURCE,raw=RAW,observerBase=A06,output=manifest(target),version=REC,app=APP,profile=PROFILE,
   traceEntry=ENTRY,sourceEntry=BASE,namespace=PREFIX,download=DEST,
   playerFolder=PARENT,manifestSHA=PINS,runtime=RT,art=ART,delta=sha(stream),changed=len(ops),
   target=rows(target),required=inv({k:original[k]for k in ['Play-High.cmd','play.mjs','desktop-save.mjs','README.zh-CN.txt']}))
 save(folder/NAME/'identity.json',meta)
 rec={k:v for k,v in meta.items()if k not in ('required','target')}
 rec.update(playerZIP=PZIP,oldZIP=W01,oldSource=evidence['source'],oldPlayer=evidence['raw'],oldRecorder=evidence['trace'],
  oldWouldRejectBase=True,actualPlayerFiles=121,sourceFiles=877,observerReversed=manifest(undo),
  identitySHA=h(folder/NAME/'identity.json'),webFiles=len(target),webBytes=sum(map(len,target.values())),
  artIdentical=len(fixed),CSSUnchanged=all(target[k]==v for k,v in raw.items()if k.endswith('.css')),
  identicalToPlayer=101-len(mapping),identicalToObserver=99,
  names=mapping,deltaBytes=len(stream),inflatedBytes=len(compact(ops)),literalBytes=ins,
  slices=sum(len(items)for _,items in ops.values()),recorderSHA=sha(target[ENTRY]),
  originalW01Port=h(control/'desktop.js'),desktopPort=sha(port.encode()),
  adapterOnlyChangedNameAndFolder=True,androidPortRemoved=True,spansInstalled=False,gameplaySourceChanged=False,
  settingsAndControlsInherited=True,recorderDefault=False,gpuRequestedDefault=False)
 assert rec['CSSUnchanged'] and rec['output']=='df0ae8ce603bb15ffccc67c020e5bd297dabf13fe4c8e64f4c6ae43341c0bd66'
 save(folder/'derived.json',rec)
 print('D877-W02',rec['output'],rec['recorderSHA'],flush=True)
if __name__=='__main__':derive(*map(Path,sys.argv[1:]))
