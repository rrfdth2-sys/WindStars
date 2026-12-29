"""Audit relaunch of the disposable E profile. Export no stored values or positions."""
from score import *
import runpy,math
test=runpy.run_path(str(Path(__file__).with_name('check-browser.py')))
def check(r):
 p=r/'realE-fresh-local';proof=test['read'](r/'webE/proof.json')
 first=test['real'](p,proof)
 created=test['read'](p/'fresh.json')
 q=test['read'](p/'reopen.json')
 assert q['mode']=='reopen'and q['pass']and q['closed']and q['code']==0 and not q['errors']
 assert q['engine']==first['version'] and q['boot']==first['launcher'] and q['audit']==first['observer']
 assert q['command']=='node play.mjs --high'and q['start']>=created['end']
 assert len(q['states'])==1
 a,b=created['states'][-1],q['states'][0]
 assert b['ground']and b['free']and b['closed']and not b['fallback']and not b['lost']
 assert b['guard']==a['guard']==[5,2,7784,106,True,True]and b['canvas']==a['canvas']==[844,390]
 assert b['save']['region']==a['save']['region'] and b['save']['quality']==a['save']['quality']==b['quality']==2
 assert not any([b['adaptive'],b['save']['adaptive'],a['save']['adaptive']])
 delta=math.dist(a['position'],b['position'])
 assert delta<.12 and abs(q['reloadDistance']-delta)<.000001
 assert q['assetCount']>=70
 return dict(method='Fresh natural E profile, then a separate launch through the same high CLI. No profile import or gameplay state writes. Position error measured after the next launch settled in the same saved region.',
   originTrace=first['opaqueTraceHash'],reopenTrace=filehash(p/'reopen.json'),launcher=q['boot'],web=proof['manifest'],observer=q['audit'],engine=q['engine'],
   status='REOPENED',processExit=0,secondsIncludingLaunch=test['elapsed'](q),quality=2,adaptive=False,regionMatched=True,grounded=True,free=True,
   guard=b['guard'],reloadDistanceM=round(delta,8),assets=q['assetCount'],requests=test['network'](q),navigatorOffline=b['offline'])
if __name__=='__main__':print(json.dumps(check(Path(sys.argv[1])),indent=2))
