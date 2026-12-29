"""Audit the first completed E CLI and E short ride before making comparisons."""
from score import *
import runpy
here=Path(__file__).resolve().parent
check=runpy.run_path(str(here/'check-browser.py'))
def only(r):
 info=check['read'](r/'webE/proof.json')
 baseline=check['read'](here/'observers.json')
 assert filehash(here/'observers.patch')==baseline['patch']
 q=check['real'](r/'realE-fresh-local',info)
 s,observed=check['controlled'](r/'screenE-rider',info,'rider')
 assert q['observer']==baseline['files']['live.cjs']['tested']
 assert s['observer']==baseline['files']['web.mjs']['tested']
 assert q['version']==s['engine']
 assert q['visual']['quality']==s['quality']==2
 assert q['web']==s['web']==info['manifest']
 assert q['measuredFrames']>0 and q['sumOfRecordedSolves']==q['solvesByCounter']
 return dict(base='63de75b59f15aaf1cebbc80daa60313360e010ab',scope='E only. Fresh real time contains screenshots and UI, frame meter over elapsed seconds. Rider callbacks are controlled, 6 solves each. No FPS from controlled input.',fresh=q,rider=s)
if __name__=='__main__':print(json.dumps(only(Path(sys.argv[1])),indent=2))
