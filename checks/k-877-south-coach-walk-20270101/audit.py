"""Recheck source receipts and raw CPU-only runs. No game installation required for this audit."""
import sys,hashlib,json,math,lzma
from pathlib import Path
if not __debug__:raise SystemExit('require assertions')
root=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def get(n):return json.loads((root/n).read_bytes())
def write(n,b):
 with (root/n).open('xb') as dst:dst.write(b)
def dump(v):return (json.dumps(v,indent=1,ensure_ascii=False)+'\n').encode()
def dist(a,b):return math.hypot(a[0]-b[0],a[2]-b[2])
def pick(rows,k):return [x for x in rows if x['event']==k]
def one(rows,k):
 r,=pick(rows,k)
 return r
cases=('base','joined','before','guided')
if len(sys.argv)>1:
 assert len(sys.argv)==3 and sys.argv[1]=='--seal'
 src=Path(sys.argv[2])
 data={}
 for tag in cases:
  b=(src/tag/'cpu.jsonl').read_bytes()
  assert all(t not in b for t in [b'"/',b'"payload'+b'":',b'sqlite',b'libfile'+b'_'])
  x=lzma.compress(b,preset=6)
  name=tag+'.jsonl.xz'
  assert len(x)<95500
  write(name,x)
  data[tag]=dict(file=name,sha=sha(x),bytes=len(x),rawSHA=sha(b),size=len(b),lines=len(b.splitlines()))
 write('cpu-streams.json',dump(data))
index=get('cpu-streams.json')
assert set(index)==set(cases)
def load(tag):
 m=index[tag]
 assert m['file']==tag+'.jsonl.xz'
 raw=(root/m['file']).read_bytes()
 assert len(raw)==m['bytes'] and sha(raw)==m['sha']
 b=lzma.decompress(raw)
 assert len(b)==m['size']and sha(b)==m['rawSHA'] and b.endswith(b'\n')
 a=[json.loads(line)for line in b.splitlines()]
 assert len(a)==m['lines']
 return a
A,B,bad,broken=map(load,cases)
s=get('source.json');build=get('build.json');launcher=get('launcher.json')
assert s['oldSource']==s['reverted']=='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
assert s['oldWeb']=='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
assert s['source']==build['source']==launcher['source']=='94a55e144e25a955e7b8ee03349955dfe90514923c164a205b6e9fb9b6b83735'
assert build['manifest']==launcher['web']=='aa1a9a9b84ff0e7544be667bb69db53a90ce922565bc8abbad2a937077ad07da'
assert s['duplicateRefused'] and s['otherIdentical']==875 and len(s['changed'])==2
assert s['patch']==sha((root/'walk.patch').read_bytes()) and build['typecheck']
assert build['identicalAssets']==launcher['art']==70 and build['entries']==launcher['webFiles']==101 and launcher['directFiles']==121
assert build['flagsAdded']==[]and build['chunks']==build['reachable']==29 and build['pins']==103
mjs=(root/'native.mjs').read_text()
before=mjs[:mjs.index('// The CPU DOM fixture')]+mjs[mjs.index('const stockFetch'):]
invalid=before.replace("site.silver',layer:'L0',xyz:[spot[0]+144,spot[1]-9.479578680761199,spot[2]+12]","site.meadow',layer:'L0',xyz:[spot[0],spot[1]-18.2981,spot[2]-115]")
for case,driver in [(A,before),(B,mjs),(bad,invalid),(broken,before)]:
 pin=case[0]['pin']
 assert pin['driver']==sha(driver.encode())
 assert pin['web']==(s['oldWeb']if pin['control']else build['manifest'])
assert one(bad,'failure')['at']==0 and '存档保护' in bad[-1]['message']and not pick(bad,'solve')
assert one(broken,'failure')['at']==966 and 'closest' in broken[-1]['message']
assert not any(pick(x,'closed')for x in [bad,broken])
assert pick(broken,'solve')==pick(B,'solve')[:966]
assert pick(A,'solve')==pick(B,'solve')[:54]
assert one(A,'begin')['pin']['control'] and not one(B,'begin')['pin']['control']
assert one(B,'begin')['pin']['indexSHA']==build['indexSHA']
assert one(A,'begin')['fixtureSHA']==one(B,'begin')['fixtureSHA']==one(broken,'begin')['fixtureSHA']
assert one(A,'restored')['restored']==one(B,'restored')['restored']
a,b=(one(rows,'restored')['foot']for rows in (A,B))
assert {k:v for k,v in a.items()if k!='hint'}=={k:v for k,v in b.items()if k!='hint'}
assert a['hint']=='✧ 流灯茶棚 ↓ 311 m'and b['hint']=='换乘客车 · 地图 → 步行导航'
assert b['buttons']==['call'] and b['ride']=='walk' and '松岭南站' in b['rail'] and b['station']=='m02.tide-ledge.b'
assert not one(A,'menu')['choices']and not one(A,'menu')['panel']
for run,count,miss in [(A,54,[1,2,3]),(B,2586,[1,2,3,431])]:
 assert one(run,'begin')['empty']=={'keys':[]}and not pick(run,'failure')
 v=pick(run,'solve')
 assert len(v)==count
 end=one(run,'closed')
 assert not end['errors']and end['n']==count and end['frameCount']*6==count
 for i,row in enumerate(v,1):
  assert row['n']==i and row['solver']==[i,i,0]and row['walk'] and row['health']==100
  assert row['guards']==[7784,5,2] and row['buffers']==[True,True]
 assert [r['n']for r in v if not r['ground']]==miss==end['missing']
 assert all(t['trusted']==False for t in pick(run,'stick')+pick(run,'press'))
 assert end['oldKey']==one(run,'begin')['fixtureSHA']
 for read in (one(run,'restored')['save'],end['save']):
  assert read['quality']==2 and read['unlocked']==['windstars.base.site.meadow']
  assert not any(read[k]for k in ['stars','visits','items','quests'])
assert one(A,'closed')['save']['mirror']==one(B,'closed')['save']['mirror']
seq=pick(B,'press')
assert [r['key']for r in seq]=='map navigation start-guide map navigation end-guide map navigation restart-guide map navigation clear return map navigation rejoin map navigation end-menu real-passenger'.split()
assert seq[-1]['text']=='召唤客车'
keys='换乘银岭客车'
menu=pick(B,'menu')
assert all('已访 0/6'in m['heading']for m in menu)
assert '120 米'in menu[0]['choices'][0] and '勿穿轨'in menu[0]['choices'][0]and keys in menu[0]['choices'][0]
assert [m['disabled']for m in menu]==[True,False,True,False,True,True]
assert all(m['panel']for m in menu[:-1])and not menu[-1]['choices']
assert '松岭南站 · 东坡绕行'in menu[4]['choices'][1]and keys in menu[4]['choices'][0]
resumed=pick(B,'resumed')
assert resumed[0]['hint']==resumed[2]['hint']=='↘ 沿站坪走向东口 · 8 m'
assert resumed[1]['hint']==b['hint']and '往双石方向下坡'in resumed[4]['hint']
assert all(not r['busy']and r['cap']and '偏离'not in r['hint']for r in pick(B,'frame'))
hints=list(dict.fromkeys(f['hint'].split(' · ')[0][2:]for f in pick(B,'frame')if f['hint'][:1]in '↑↗→↘↓↙←↖'))
assert len(hints)==13 and hints[9]=='绕过车场北端'
active=None
for e in pick(B,'stick'):
 if e['type']=='pointerdown':assert active is None;active=e['id']
 else:assert active==e['id']
 if e['type']=='pointerup':assert e['x']==e['z']==0;active=None
assert active is None
assert len(pick(B,'at'))==len(pick(B,'walk'))==15
assert all(t['ground']for t in pick(B,'at'))
q=one(B,'platform')
first=next(r for r in pick(B,'frame')if r['toast']==q['toast'])
assert q['offer']==first['offer']==['call','stop','passenger']
assert q['toast']=='银岭站台 · 可点「召唤客车」'and not q['problem']
assert first['ground']and first['safe']and first['layer']=='L+1'
assert not any(f['coach']for f in pick(B,'frame')if f['n']<=seq[-1]['n'])
r=one(B,'summoned');assert first['n']<q['n']<seq[-1]['n']<r['n']
assert r['coach']['phase']=='calling'and r['coach']['deck']and r['coach']['travel']>0 and r['offer']==['stop']
start=one(B,'route-start')
p=[t['p']for t in v]
assert p[start['n']-1]==start['p'] and p[q['n']-1]==q['p']
def length(i,j,fn=dist):return sum(fn(a,b)for a,b in zip(p[i-1:j-1],p[i:j]))
edges=[start['n'],pick(B,'at')[4]['n'],pick(B,'at')[10]['n'],q['n']]
segs=[length(i,j)for i,j in zip(edges,edges[1:])]
assert abs(sum(segs)-q['walkM'])<1e-8 and 119<q['walkM']<120
assert length(q['n'],r['n'])==0 and max(math.dist(a,b)for a,b in zip(p,p[1:]))<.22
assert v[431]['ground'] and not v[430]['ground']and v[429]['ground']
out=dict(scope='CPU-only DOM host, production module, synthetic v2 start, 60 Hz, no trusted browser input',
 before=dict(solves=54,p=a['p'],control=a['rail'],station=a['station'],hint=a['hint'],choices=one(A,'menu')['choices']),
 candidate=dict(solves=len(v),frames=end['frameCount'],start=b['hint'],initialStation=b['station'],control=b['rail'],initialMenu=menu[0]['choices'],rejoinMenu=menu[4]['choices'],
 poses=edges,segmentsXZ=segs,metresXZ=q['walkM'],metres3D=length(start['n'],q['n'],math.dist),chordXZ=dist(start['p'],q['p']),hints=hints,
 actions=len(seq),stickEvents=len(pick(B,'stick')),arrivalAt=first['n'],arrived=first['toast'],platform=q['p'],availableAtPrompt=first['offer'],marker=r['marker'],pressed=seq[-1]['n'],summoned=r,
 strictGround='FAIL',missing=end['missing'],startupDeltaM=p[0][1]-p[5][1],edgePosition=p[430],edgeRecovered=432,
 nextMinusPreY=p[431][1]-p[429][1],health=100,bothBuffersHeld=True,visits=[],stars=[],rewardDelta=0,oldKeyUnchanged=True,wayfindingWritten=bool(end['save']['navigation'])),
 excluded=[bad[-1],broken[-1]])
print(json.dumps(out,indent=1,ensure_ascii=False))
