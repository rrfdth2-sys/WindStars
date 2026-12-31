"""Verify the two control streams and the one real browser session offline.
Success means the HOLD evidence is intact, never that D is suitable for use."""
from pathlib import Path
import gzip,base64,json,hashlib,math,itertools
assert __debug__
here=Path(__file__).resolve().parent
def b(f):return(here/f).read_bytes()
def sha(x):return hashlib.sha256(x).hexdigest()
def data(f):return json.loads(b(f+'.json'))
def delta(p,q):
 return dict(dy=round(q[1]-p[1],6),xz=round(math.hypot(q[0]-p[0],q[2]-p[2]),6))
def phases(items):return [[next(g)[0],k]for k,g in itertools.groupby(items,key=lambda x:x[1])]
stamp=data('build')
basis=data('basis')
assert stamp['base']==basis['stock']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert stamp['source']==basis['D']=='6d216453c11fc514327e0903eaa03cfe4e886a64887c1c096c25eac0c361ff6a'
assert stamp['base']==data('bake')['stockSource']
assert stamp['patch']==data('bake')['patch']==sha(b('ledge.patch')) and stamp['DOnly']==['src/cartography/props.ts']
assert all(stamp[key] for key in ['rollbackExact','reapplyExact','duplicateRejected','unchangedInputs','typecheck'])
assert basis['identical']==875 and stamp['verifiedDeps']==3234 and not stamp['flagsAdded']
g=data('geometry')
assert g['original']==data('feet')['mesh']==stamp['scenery']
result=dict(disposition='HOLD / OFF',native={})
for arm,j,lo,hi,end in [('early',30,127,300,396),('normal',48,153,204,300)]:
 m=data('native')[arm]
 raw=gzip.decompress(base64.b64decode(b(arm+'.jsonl.gz.b64').strip(),validate=True))
 assert sha(raw)==m['hash']
 rows=list(map(json.loads,raw.splitlines()))
 def of(k):return [a for a in rows if a[0]==k]
 f={r[1]:r for r in of('frame')};c={r[1]:r for r in of('contact')}
 assert m['frames']==m['fixed']==len(of('frame'))==len(of('contact'))==end
 assert list(f)==list(c)==list(range(1,end+1))
 assert m['dt']==1/60 and m['quality']==2 and m['resolution']==1 and not m['adaptive']and not m['errors']
 a=m['stock']
 assert a['source']==stamp['source']and a['manifest']==stamp['webD']and a['bones']==65 and len(a['clips'])==28
 assert a['vehicles']==5 and a['lifts']==2 and not a['tail']
 events=[r[1:7]for r in of('event')]
 assert len(events)==24 and events[:2]==basis['inputs'][:2]and all(r[0]==j for r in events[2:9])
 assert [v[1:]for v in events[2:9]]==[v[1:]for v in basis['inputs'][2:9]]
 assert events[9][0]==hi and events[9][2]=='world'
 assert not any(j<v[0]<hi for v in events)
 assert all(r[19]==100 and r[24:28]==[0,0,1,106]and r[29:31]==[0,1]for r in f.values())
 assert all(f[t][31]>f[t-1][31]for t in range(2,end+1))
 steps=phases((r[1],r[2])for r in f.values())
 assert [v[1]for v in steps]==['air','idle','start','sprint','jump','air','fall','land','idle','start','walk','brake','slash1','idle']
 assert steps[4][0]==j+1 and steps[8][0]==lo and not f[j+1][7] and f[steps[7][0]][7]
 assert f[end][7]and f[end][14]<0 and not f[end][17]
 win=range(lo,hi+1)
 assert all(f[i][2:4]==['idle','idle']and f[i][23]=='idle'and f[i][7]==1 and f[i][11:14]==[0,0,0]and f[i][34]==0 for i in win)
 assert all(c[i][2:5]==[1,1,0]and abs(f[i][9]-f[i-1][9]-c[i][5][1])<.000021 for i in win)
 worst=min(win[1:],key=lambda i:f[i][9]-f[i-1][9])
 turn=next(i for i,what,key,*rest in events if i>hi and key=='stick' and what=='pointerdown')
 assert turn==hi+30 and events[-4][:3]==[turn+13,'lostpointercapture','stick']
 (support,)=of('support')
 support=support[1];rock=support['geometry']
 assert rock['signature']==g['registeredSignature']and rock['enabled']and rock['fixed']and not rock['sensor']
 feet=data('feet')[arm]
 assert feet['hash']==support['cloudHash']
 boot={i:[x,y]for i,x,y in feet['boots']}
 assert all(len(l)==2 and all(part['n']==1414 for part in l)for l in boot.values())
 (terminal,)=of('terminal')
 _,pre,post,side,floor=terminal
 assert pre['step']==post['step']==end and post['queries']-pre['queries']==30 and pre['queries']==f[end][31]
 assert pre['buffers']==post['buffers']==[True,True]and not pre['fallback']and not post['fallback']
 geo=g['arms'][arm]
 assert len(side)==len(geo['sides'])==8 and len(floor)==len(geo['seats'])==7
 assert [s[:4]for s in geo['seats']]==[s[:4]for s in floor]
 assert geo['registered']['minimum']>0 and geo['original']['minimum']<-.05
 assert not any(geo['views'][k]for k in ('interceptActual','interceptProxy','actorHidden'))
 assert sum(abs(x[5])<.00002 for x in geo['sides'])==7
 assert geo['seats'][2][:2]==[-3.4,114.2]and geo['seats'][2][3]!=None and geo['seats'][2][7]==None
 assert geo['seats'][2][4]>.77>geo['seats'][2][8]and geo['seats'][3][3]==None
 span=delta(f[lo][8:11],f[hi][8:11])
 move=delta(f[turn][8:11],f[turn+13][8:11])
 out=dict(transitions=steps,neutral=[lo,hi],intervalSec=round((hi-lo)/60,6),displacement=span,
  idleGroundedZeroVelocity=len(win),worst=[worst,round(f[worst][9]-f[worst-1][9],6)],return13=move,
  events=len(events),registered=sorted(set(r[28]for r in f.values())),reads=pre['queries'],extra=30,views=geo['views'])
 result['native'][arm]=out
 if arm=='early':
  assert events[:9]==basis['inputs'] and basis['runs']['D']['hash']==m['hash']
  assert all(len(c[i][6])==1 and c[i][6][0][0]==1 and c[i][6][0][2][1]<math.cos(.92)for i in range(127,221))
  assert [i for i in win if not c[i][6]]==list(range(221,230))
  assert all(c[i][6][0][0] and c[i][6][0][2][1]>.77 for i in range(230,301))
  assert span['dy']<-.60 and worst==229 and c[worst][5][1]<-.31
  assert all(x['insideSamples']>0 for x in boot[300])and boot[300][0]['maxInward']>.08
  out.update(slopeDeg132=round(math.degrees(math.acos(c[132][6][0][2][1])),4),
   contacts=[[i,c[i][5][1],[x[2][1]for x in c[i][6]]]for i in [127,132,220,221,228,229,230,300]],
   feet132=boot[132],feet300=boot[300],floorChanged=geo['seats'][2])
 else:assert move['xz']>.17 and abs(span['dy'])<.001 and span['xz']<.002
web=data('web');lease=data('lease')
assert lease['code']==0 and lease['exclusive']and lease['released']and lease['attempts']==len(lease['sessions'])==1
assert lease['driver']==sha(b('touch.mjs')) and web['expected']==stamp['webD']
assert web['fresh']and web['closed']and web['pages']==1 and web['errors']==web['pressedAtEnd']==web['launcherErrors']==0
raw=b('web.jsonl')
rows=list(map(json.loads,raw.splitlines()))
events=[r for r in rows if r['kind']=='event']
frames=[r for r in rows if r['kind']=='frame']
shots=[{k:v for k,v in r.items()if k!='wall'}for r in rows if r['kind']=='capture']
assert len(events)==web['events']==14 and len(frames)==web['frames']==51
assert shots==web['shots']and [s['label']for s in shots]==['slope','angle']
assert all(r['trusted']and r['device']=='touch'and r['type']!='pointercancel'for r in events)
assert [(e['step'],e['type'],e['key'])for e in events[:9]]==[(i+66,t,k)for i,t,k,*rest in basis['inputs']]
assert all(r['key']=='world'for r in events[9:])and min(e['step']for e in events[9:])==246
assert web['jumpTick']-web['startTick']==18 and web['sawJump']and not web['sawClimb']and not web['sawGlide']
assert all(r['safe']and r['hp']==100 and not r['guardFallback']and r['pins']==[True,True]and r['quality']==2 and not r['adaptive'] and r['size']==[844,390]and r['renderer']['calls']>0 for r in frames)
wf={r['step']:r for r in frames}
assert list(wf)==list(range(54,355,6))
assert all(r['grounded']and r['anim']==r['pose']=='idle'for i,r in wf.items()if i>=198)
def section(i,j):return [i,j,delta(wf[i]['p'],wf[j]['p'])]
worst=min(range(204,355,6),key=lambda i:wf[i]['p'][1]-wf[i-6]['p'][1])
assert section(198,240)[2]['dy']<-.1 and section(198,354)[2]['dy']<-.59
assert data('web-geometry')['rows']==len(frames)and data('web-geometry')['registered']['minimum']>0
result['web']=dict(hash=sha(raw),events=len(events),frames=len(frames),transitions=phases((r['step'],r['anim'])for r in frames),
 firstIdleToEnd=section(198,354),beforeLook=section(198,240),afterLook=section(258,354),
 worstSix=section(worst-6,worst),heights=[[i,round(wf[i]['p'][1],6)]for i in (174,198,240,246,252,282,288,294,354)],
 registered=sorted(set(r['colliders']for r in frames)),lookOnly=[events[9]['step'],events[-1]['step']])
print(json.dumps(result,indent=1))
