"""Offline consistency checks for the redacted archive. Replays require separate authorized inputs."""
import hashlib,json,sys,re
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
H=Path(__file__).resolve().parent
def sha(f):return hashlib.sha256((H/f).read_bytes()).hexdigest()
def get(f):return json.loads((H/(f+'.json')).read_bytes())
def verify():
 files={}
 for line in (H/'SHA256SUMS').read_text().splitlines():
  code,k=line.split('  ',1)
  assert re.fullmatch('[A-Za-z0-9_.-]+',k) and k not in files and not (H/k).is_symlink()
  assert code==sha(k),k
  files[k]=code
 assert {'verify.py','web.json','near.json','stress.json','candidate.patch','README.zh-CN.md'}<=files.keys()
 src=get('source');base=get('identity');p=get('probes');on=get('candidate');off=get('off');rev=get('rollback')
 assert src['base']==base['baseline']==p['baseline']=='dca786730f968879a06f839a26b68c697d42f74e'
 assert src['probes']=='bccdebad36ed314b561183d7af50cb5aa4c36788'
 assert sha('candidate.patch')==on['patch']==rev['patch']
 assert len(on['changed'])==4 and on['flags']==37 and off['flags']==rev['flags']==36
 for u in [on,off,rev]:
  assert u['base']==base['source'] and u['files']==853 and u['fixed']==70 and u['webFiles']==101
  assert u['tsc'] and u['reverseVerified'] and u['storage']==30 and u['rejected']==6
 assert rev['identicalOfflineEntry'] and rev['sameAsStock']==101 and rev['candidate']==base['source']
 assert rev['launcher']==base['stockLauncher'] and rev['web']==base['web']
 assert get('prior-readback')['parent']==src['base'] and get('prior2-readback')['parent']==get('prior-readback')['sha']
 w=get('web');a,b=w['pair'];z=get('profile')
 assert a['web']==p['farA'] and b['web']==p['farB']
 for k in ['inputs','trajectory','matrices','interlockTrace','oldHash','entryStep','quality','fixed','solves','old']:
  assert a[k]==b[k]==z[k],k
 assert (a['routeQueries'],b['routeQueries'],w['reuse'],w['rechecked'])==(65664,520,215,[279])
 assert a['pipelineReads']-b['pipelineReads']==a['routeQueries']-b['routeQueries']
 assert all(v==0 for v in w['differentFrames'].values()) and all(v['changed']==0 for v in w['pixels'].values())
 assert z['survey']['whole']['n']==2611 and z['survey']['whole']['foreign']==6
 assert b['ms']['all']['step']['p95']>a['ms']['all']['step']['p95']
 for name,n in [('pilot',554),('stress',707),('near',743)]:
  r=get(name);u,v=r['records']
  assert u['source']==base['source'] and v['source']==on['candidate']
  assert u['legacy']==v['legacy'] and r['steps']==u['ticks']==v['ticks']==n
  assert {'h','cmd','status','input','out','pins','active','fallback','keys','solves'}<=set(r['checked'])
  if name!='near':
   assert [m['queries'] for m in r['route']]==[65664,520]
   assert [m['queries'] for m in r['stationary']]==[65664,216]
   assert r['stationary'][1]['ms']['step']['p95']>r['stationary'][0]['ms']['step']['p95']
 e=get('stress')['events']
 for zone in ('west','east','platform','mine-store','passenger-store','shaft','surface'):
  assert zone in e['entry-'+zone]['obstacle'] and not e['exit-'+zone]['obstacle']
 assert all(e[k]['firstQueries']==304 for k in ('point-store','point-through','pin-fault'))
 assert e['unavailable']['active']==7784 and e['unavailable']['cmd']=='brake-both'
 r=get('near');q=r['firstTick']
 assert r['noReuse'] and r['motionBefore']>0 and [m['queries'] for m in r['near']]==[225352,225352]
 assert q['dispatch']['n']==q['call']['n']+1 and q['dispatch']['cmd']['kind']=='request-point'
 assert q['intrusion-in-motion']['cmd']['kind']=='brake-both' and q['intrusion-in-motion']['speed']==0
 if 'flight.json' in files:
  t=get('flight');assert t['full'] and t['landing'] and t['crossing'][1][3]==1 and t['crossing'][2][3]==304
 if 'station.json' in files:
  t=get('station');assert t['blocked'] and t['unblocked'] and t['moving']>t['rest']==0 and not t['reuse'] and t['old']==8
 print('HOLD',len(files),'files checked')
if __name__=='__main__':verify()
