"""Project raw local observations to numeric evidence and verify all comparisons."""
import hashlib,math,json,sys
from pathlib import Path
assert __debug__
H=Path(__file__).resolve().parent
def load(k):return json.loads((H/(k+'.json')).read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def digest(s):return isinstance(s,str) and len(s)==64 and set(s)<=set('0123456789abcdef')
def source():
 a,b,c,d=map(load,('source','on','off','rollback'))
 assert a['commit']=='dca786730f968879a06f839a26b68c697d42f74e' and a['files']==853
 for f in [b,c,d]:
  assert f['base']==a['source'] and f['runtime']==a['runtime'] and f['webCount']==101
  assert f['tsc'] and f['reverse'] and f['storage']==30 and f['rejected']==6 and f['fixed96']==70 and f['reachable']==29
  assert f['patch']==sha(H/'candidate.patch')
 assert a['source']==d['source'] and a['web']==d['web'] and a['launcher']==d['launcher']
 assert d['identicalWeb'] and not c['identicalWeb'] and d['files']==853 and not d['changed']
 assert b['flags']==37 and c['flags']==d['flags']==36 and b['effective']==54 and c['effective']==d['effective']==53
 assert set(b['changed'])==set(c['changed'])=={'src/main.ts','src/sky.ts','src/world/footprint118.ts','tools/m04-69.mjs'}
 one,two=load('round1'),load('round2')
 assert one['equal'] and two['equal'] and one['base']==a['commit'] and two['base']==one['commit']
 assert two['ahead']==2 and two['behind']==0 and len(one['files'])==9 and len(two['files'])==12
 assert len(load('guards')['guards'])==36
 return b['web']
def project(path):
 j=json.loads(path.read_bytes())
 j['recordSha256']=sha(path)
 del j['init']['avatar']
 trace=path.with_name('trace.json')
 events=json.loads(trace.read_bytes())
 j['traceSha256']=sha(trace)
 for t in j['timing']:
  i=t['index']
  a,=[e for e in events if e['name']=='ws118-in-'+str(i)]
  b,=[e for e in events if e['name']=='ws118-out-'+str(i)]
  f,=[e for e in events if e['name']=='FireAnimationFrame' and e['tid']==a['tid']==b['tid'] and e['ts']<=a['ts']<=b['ts']<=e['ts']+e['dur']]
  t['microseconds']=[a['ts']-f['ts'],b['ts']-f['ts'],f['dur'],a['tts']-f['tts'],b['tts']-f['tts'],f['tdur']]
 for z in [a for t in j['trips'] for a in [t['init'],t['end']]]+j['timing']:
  assert math.hypot(z['pose'][0],z['pose'][2]-115)<.25
  del z['pose']
 return j
def stat(xs):
 if not xs:return None
 assert all(math.isfinite(x) and x>=0 for x in xs)
 return {k:round(v,3) for k,v in [('mean',sum(xs)/len(xs)),('p50',sorted(xs)[math.ceil(.50*len(xs))-1]),('p95',sorted(xs)[math.ceil(.95*len(xs))-1])]}
def stats(rows):
 return dict(n=len(rows),draw=stat([x['draw'] for x in rows]),tri=stat([x['tri'] for x in rows]),
  mirrorDraw=stat([x['draws']['reflection'][0] for x in rows]),mirrorTri=stat([x['draws']['reflection'][1] for x in rows]),
  mirrorWall=stat([x['ms']['reflection'] for x in rows]),submitWall=stat([sum(x['ms'].values()) for x in rows]),
  **{k:stat([x[k] for x in rows]) for k in ['render','sim','frame','raf']},
  **{k:stat([x['trace'][k] for x in rows]) if all(x['trace'][k] is not None for x in rows) else None for k in ['renderCPU','callbackCPU','callbackWall']})
def stable(f):
 assert f['pins'] and f['safe'] and not f['fallback'] and f['active']==106 and f['ground'] and f['old']==8 and f['q']==2 and not f['adaptive']
 assert f['steps']==f['fixed']==f['solverCalls']==6 and f['ownerSteps']>0 and f['colliders']>20000
def verify(d):
 assert d['digest']==source() and d['alive'] and not d['errors'] and not d['error'] and d['paths']==['A','B','A']
 assert digest(d['traceSha256']) and digest(d['recordSha256']) and digest(d['oldHash'])
 assert [c[0] for c in d['chain'][-2:]]==['terrain','footprint']
 u=d['init']
 assert u['offline'] and u['ground'] and u['world']=='风语草原' and u['size']==[480,300] and 'SwiftShader' in u['gpu']
 assert u['quality']==2 and not u['adaptive'] and u['old']==8 and u['bones']==65 and u['clips']==28
 assert u['vehicles']==5 and u['lifts']==2 and u['buffers']==[True,True] and u['prevented'] and u['total']==7784 and not u['routable']
 assert u['cap']=='m02.ridge-link.run.end' and u['switches']>=2 and not u['debug']
 assert [x['label'] for x in d['trips']]==['grass','water','away','east','back']
 p=['A1B','A1A2','BA2'];ls=['reflection','main','shadow','grade'];sizes=[[768,480],[480,300],[1536,1536],[480,300]]
 trips=[];fail=[];audit=[];allSamples=0
 for t in d['trips']:
  label=t['label'];plan=t['plan'];row=plan['row'];cmp=t['compares'];s=t['sides'];issues=t['issues']
  assert not t['error'] and t['visits']==['reflection','main','grade'] and len(s)==3 and t['baseCount']==30
  assert t['end']['ownerSteps']==t['step'] and t['end']['serial']==1+t['init']['serial']
  stable(t['init']);stable(t['end'])
  assert t['history']=={'pixels':0,'peak':0,'components':0,'alpha':0,'rows':None}
  assert plan['state']=={'east':'full','away':'empty'}.get(label,'partial')
  assert 0<=row<=480 and (plan['state']=='empty')==(row==480) and (plan['state']=='full')==(row==0)
  assert row==0 or t['channelGap']>.49
  if row==480:assert t['emptyGap']>.49 and s[1]['reflection']['calls']==s[1]['reflection']['tri']==0
  elif row:
   assert t['lowerGap']>3 and (not t['skipped'] or t['maxTop']<row-2)
  else:assert t['skipped']==0
  if issues:audit.append([label,issues])
  assert issues==(['subsequence'] if label=='away' else [])
  assert plan['skipped']-t['skipped']==int(label=='away')
  total=[sum(o[k]['calls'] for k in ls) for o in s]
  tri=[sum(o[k]['tri'] for k in ls) for o in s]
  assert sum(total)==t['end']['draw'] and sum(tri)==t['end']['tri']
  assert total[0]==total[2] and tri[0]==tri[2] and total[0]-total[1]==t['skipped']
  if row!=480:assert tri[0]-tri[1]==12*t['skipped']
  for k,size in zip(ls,sizes):
   v=cmp[k];parts=[o[k] for o in s]
   assert [v['width'],v['height']]==size and v['full']['texels']==math.prod(size)
   assert len({o.get('viewHash') for o in parts})==1
   assert all(digest(o['pixelHash']) and digest(o['rowHash']) for o in parts)
   assert parts[0]['rowHash']==parts[2]['rowHash']
   if k!='reflection':
    assert parts[0]['rowHash']==parts[1]['rowHash'] and len({(o['calls'],o['tri']) for o in parts})==1
   if k=='main':assert all(o['water']==1 for o in parts)
   if k=='reflection':
    assert v['sampled']['texels']==(480-row)*768 and v['outside']['texels']==row*768
    allSamples+=v['sampled']['texels']
   for pair,(a,b) in zip(p,[(0,1),(0,2),(1,2)]):
    full=v['full'][pair]
    assert (parts[a]['pixelHash']==parts[b]['pixelHash'])==(full['pixels']==0)
    inside=v['sampled'][pair] if k=='reflection' else full
    if k=='reflection':
     outside=v['outside'][pair]
     for n in ['pixels','components','alpha']:assert inside[n]+outside[n]==full[n]
     assert max(inside['peak'],outside['peak'])==full['peak']
     assert (parts[a]['sampleHash']==parts[b]['sampleHash'])==(inside['pixels']==0)
    if inside['pixels']:fail.append([label,k,pair,inside['pixels'],inside['peak']])
    for scope,mm in v.items():
     if scope in ('width','height'):continue
     x=mm[pair];np=x['pixels']
     assert 0<=np<=mm['texels'] and np<=x['components']<=4*np and 0<=x['alpha']<=np and 0<=x['peak']<=255
     assert (x['peak']==0)==(np==0)==(x['rows'] is None)
     if np:
      low=row if scope=='sampled' else 0;high=row if scope=='outside' else size[1]
      assert low<=x['rows'][0]<=x['rows'][1]<high
  trips.append(dict(view=label,row=row,step=t['step'],omitted=t['skipped'],total=total,tri=tri,
     mirror=[z['reflection']['calls'] for z in s],mirrorTri=[z['reflection']['tri'] for z in s],
     inside=[cmp['reflection']['sampled'][x]['pixels'] for x in p],outside=[cmp['reflection']['outside'][x]['pixels'] for x in p],
     main=[cmp['main']['full'][x]['pixels'] for x in p],shadow=[cmp['shadow']['full'][x]['pixels'] for x in p],
     grade=[cmp['grade']['full'][x]['pixels'] for x in p]))
 timed=d['timing'];assert len(timed)==24
 for i,row in enumerate(timed):
  assert row['index']==i and row['path']=='ABBABAAB'[i%8] and row['label']==['grass','water','away'][i//8]
  stable(row)
  a,b,f,x,y,z=row['microseconds']
  assert 0<=a<b<=f and 0<=x<y<=z
  assert row['trace']=={'renderCPU':(y-x)/1000,'callbackCPU':z/1000,'callbackWall':f/1000}
  assert abs(f/1000-row['frame'])<2 and (b-a)/1000<=row['render']+.2 and row['render']<=row['frame']
  assert all(0<=t<=row['render']+1 for t in row['ms'].values())
  assert row['order']==['reflection','main','grade'] and row['draw']==sum(v[0] for v in row['draws'].values()) and row['tri']==sum(v[1] for v in row['draws'].values())
  assert row['draws']['grade']==[1,2]
  if row['path']=='B':
   assert row['plan']['row']==trips[i//8]['row'] and row['plan']['state']==('empty' if i>=16 else 'partial')
   if i>=16:assert row['draws']['reflection']==[0,0]
  else:assert row['plan'] is None
  if i%8:assert timed[i-1]['serial']+1==row['serial']
 groups={k:{side:stats([x for x in timed if x['path']==side and (x['label']==k or k=='all')]) for side in 'AB'} for k in ['grass','water','away','all']}
 return dict(status='HOLD',pixelsExact=not fail,failures=fail,diagnostics=audit,checkedReflectionPerSide=allSamples,paths=d['paths'],pairOrder=p,trips=trips,shortNaturalRAF=groups)
if __name__=='__main__':
 if len(sys.argv)>1:
  d=project(Path(sys.argv[1]));verify(d);print(json.dumps(d,ensure_ascii=False,allow_nan=False,separators=(',',':')))
 else:print(json.dumps(verify(load('evidence')),ensure_ascii=False,allow_nan=False,indent=2))
