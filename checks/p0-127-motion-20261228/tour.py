"""Run the unchanged launcher and its own wall clock with a separate round-trip observer."""
from pathlib import Path
import sys,json,hashlib,math
from run import sha,sub,j
from verify import digest
assert __debug__
ROOT=Path(__file__).resolve().parent
HIGH='m02.silver-ridge.a'
LOW='m02.tide-ledge.b'
def source():
 f=ROOT/'live.cjs'
 assert sha(f.read_bytes())=='81ea9e62fff859671f563785169c8867e55727d80f33a42244dea5b7a51a27c5'
 s=f.read_text()
 s=sub(s,"const tide=['brake','away'].includes(mode)","const tide=mode==='tour';assert(tide)")
 s=sub(s,'const save=()=>','''rec.driveAudit=sha(read(join(__dirname,'tour.cjs')))
const save=()=>''')
 s=sub(s,'id=e.code||el?.dataset?.m02||el?.id','id=e.code||el?.dataset?.m02||el?.dataset?.m02Shaft||el?.dataset?.m02Destination||el?.id')
 s=sub(s,"     train:j('m02DualTrains')[2],call:", """     highLift:j('m02LiftRide'),points:j('m02TideSwitch'),site:d.m02Station,target:d.m02Target,stop:d.m02StopMode,
     reverse:j('m02TideReverseBrake'),receipt:j('m02ShaftDismount'),cap:d.m02AvatarCollider==='true',
     train:j('m02DualTrains')[2],call:""")
 s=s[:s.index("   if(mode==='brake'){")]+"""   await require('./tour.cjs')({page,state,advance,rec,save,out})
  }
"""+s[s.index("  assert(['index.html'"):]
 return s
def make(d):
 audit=d/'live-tour.cjs';driver=d/'tour.cjs'
 assert not(audit.exists()or driver.exists())
 driver.write_bytes((ROOT/'tour.cjs').read_bytes());audit.write_text(source())
 return audit
def export(dest,file):
 r=j(file);d=file.parent
 assert r['pass']and r['closed']and r['disconnected']and not r['errors']and r['code']==0 and r['assetCount']>=89
 assert r['mode']=='tour'and r['command']=='node play.mjs --high'and r['engine']=='158.0.8127.0'
 assert r['audit']==sha((d/'live-tour.cjs').read_bytes())==sha(source().encode())
 assert r['driveAudit']==sha((d/'tour.cjs').read_bytes())==sha((ROOT/'tour.cjs').read_bytes())
 accepted={'fe941781e329c7e0771bddf425aab3e9789a9be20b48fe9fb928f717746600b7':7784,
  '0854774e1af7ae8620148afce3e1b2e242d218c3cd40973ede8a27e85b3b5549':5069,
  '98e68d631bb61b172671c55c1fa945e51b446c9d84f1d6cc6c45906b2b49be94':7784}
 total=accepted[r['boot']]
 s=r['states'];e=s[-1]['events']
 assert [a['label']for a in s]=='start moving high seated deck ready down low-dock signal main target low out stable'.split()
 g={a['label']:a for a in s}
 allowed=['call','board','lift','main','auto',LOW,'exit']
 clicks=[v[2]for v in e if v[1]=='click'and v[3]and v[4]=='touch']
 assert clicks==allowed
 assert [v[1]for v in e if v[2]=='KeyS'and v[3]]==['keydown','keyup']*3
 assert all(x['n']<=y['n']for x,y in zip(s,s[1:]))
 for v in s:
  assert v['quality']==2 and not(v['adaptive']or v['lost']or v['fallback'])and v['offline']and v['closed']
  assert v['guard']==[5,2,total,106,True,True]and v['preserved']==8 and v['rig']==[65,28]and v['canvas']==[844,390]
  assert v['call']['live']and not v['call']['fault']and v['train'][0]=='m02.ridge-tide'and v['owner']=='m02.ridge-tide'
  if v['phase']=='ride':assert not v['cap']and not v['free']
 assert g['start']['canCall']and g['moving']['call']['calling']and g['high']['site']==HIGH and g['high']['canBoard']
 assert g['seated']['highLift']['rider']and g['seated']['phase']=='ride'
 a=g['ready']['highLift'];assert a['ready']and a['deckFit']and a['rider']and a['brake']=='brake'and a['side']=='high'
 a=g['down']['highLift'];assert a['dy']<0 and not a['permit']and not any(a['pins']+a['gate'])and a['owner']=='m02.ridge-tide.loaded'
 a=g['low-dock']['highLift'];assert a['permit']and a['pins'][0]and a['gate'][0]and a['align'][0]and a['side']=='low'
 assert g['signal']['reverse']['observations']==1 and g['signal']['locked']=='west'and not g['signal']['points']['real']['occupied']
 assert g['main']['locked']=='main'and g['target']['target']==LOW and g['target']['stop']=='MANUAL'
 assert g['low']['site']==LOW and g['low']['train'][2]==0
 assert g['out']['train']==g['stable']['train']and g['stable']['n']>=g['out']['n']+60
 for v in [g['out'],g['stable']]:
  assert v['phase']=='walk'and v['free']and v['cap']and v['ground']and v['canBoard']and v['receipt']['capsuleEnabled']and v['receipt']['id']==LOW
  assert math.dist(v['position'],v['receipt']['xyz'])<.08
 t=r['tour']
 assert t['frames']>3000 and t['motions'][0]>480 and t['motions'][1]>480 and not t['faults']and min(t['switchSamples'])>40
 out={k:r[k] for k in ['command','start','end','boot','engine','assetCount','audit','driveAudit','pass','closed','disconnected','errors']}
 out.update(raw=sha(file.read_bytes()),quality=2,canvas=s[0]['canvas'],guard=s[0]['guard'],renderer=s[0]['graphics'],legacy=8,
   note='Original persistent launcher. Fresh temporary profile with same copied fixture. Natural browser clock. Observations are rendered frames and milestones, not a complete fixed-step trace. No device FPS inference.',
   observations={k:v for k,v in t.items()if k!='pace'},events=[v for v in e if v[3]],
   states=[{k:v.get(k)for k in ['n','label','phase','site','target','stop','train','locked','ground','free','cap','canBoard','inventory','full','queries']}for v in s],
   frames={k:sha((d/('tour-'+k+'.png')).read_bytes())for k in ('entry','high','deck','west','low')})
 dest.write_text(json.dumps(out,indent=1,ensure_ascii=False)+'\n')
 print('verified',t['frames'],t['motions'],t['switchSamples'],s[-1]['n'])
if __name__=='__main__':export(*map(Path,sys.argv[1:]))
