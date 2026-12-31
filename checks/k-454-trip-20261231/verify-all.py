"""Rebuild and audit only the public evidence. No browser, private source or profile needed."""
import sys,json,hashlib,runpy
from pathlib import Path
from seal import here,restore,read,render,store_once,sha
if not __debug__:raise RuntimeError('Run without -O')
def verify(end='second-end'):
 import audit
 # Regenerate the stopped-map driver and high-station driver from the original.
 # An existing byte-different output aborts rather than overwriting it.
 for name in ['prepare-second.py','prepare-high.py']:
  runpy.run_path(str(here/name))
 import second
 mapqa=runpy.run_path(str(here/'map-check.py'))['qa']
 seen=[]
 def collect(label,fn):
  summary=read(here/label/'summary.json')
  assert summary==fn(label),label
  record=read(here/label/'record.json')
  seen.append(dict(phase=label,frames=record['frames']['count'],observedFrameSHA256=record['frames']['hash'],
    touch=record['touch']['count'],observedTouchSHA256=record['touch']['hash'],reportSHA256=sha((here/label/'summary.json').read_bytes())))
  return summary
 for name in ['seat','back-on-platform','walked-to-mine','closed']:
  early=collect(name,audit.qa)
 restart=collect('map-hold',mapqa)
 hereB=read(here/end/'record.json')
 seq=[]
 while hereB:
  label=hereB['phase'];assert label not in seq
  seq.append(label)
  hereB=read(here/hereB['previous']/'record.json')if hereB['previous']else None
 for name in reversed(seq):late=collect(name,second.qa)
 assert early['web']==restart['web']==late['web'] and early['host']==restart['host']==late['host']
 assert early['source']==late['source'] and early['profile']!=late['profile']
 assert early['runExit']['exit']==1 and early['callAttempt']['travelClaimed']==False
 assert early['frameSteps'][-1]==7493 and early['warpButtonSteps']==[138] and not late['warpButtonSteps']
 assert late['priorSessionIndependent'] and late['originalProfileRestart']['restartIsNewSession']
 assert restart['restoredCallEnabled'] and not restart['travelClaimed'] and not restart['vehicleRequested']
 assert not late['originalProfileRestart']['changedFields'] and restart['restart']['restored']==late['originalProfileRestart']['restored']
 assert restart['nearestPreviousSample']['separationM']<.1
 assert early['dualBuffers'] and late['dualBuffers'] and not early['newTrackM'] and not late['newTrackM']
 assert early['guards']==late['guards']==[7784,5,2]
 assert early['solverBypasses']==late['solverBypasses']==0
 assert early['quality']==late['quality']=='fixed high' and early['viewport']==late['viewport']==[800,400]
 assert late['documents']==1 and early['documents']==1
 assert late['dispatch']['vehicle']==late['tideCart']['cartId'] and late['tideCart']['bodySamples']==1
 assert late['tideCart']['sixDirectChecksEverySample'] and late['compositeBusySamples']==0
 trip=late['tideCart']['lifts']
 assert len(trip)==1 and trip[0]['kind']=='empty' and trip[0]['reportedMotionWithPin']==0
 bSession=restore(end);aSession=restore('closed')
 assert aSession['once']['browser']==bSession['once']['browser']
 assert bSession['once']['driver']!=aSession['once']['driver']
 assert all(bSession['receipt'][k]==aSession['receipt'][k] for k in ['source','manifest','launcher','browser','viewport'])
 assert [q['key'] for q in bSession['touch']if q['kind']=='click']in (['rail/call'],['rail/call','rail/board'])
 if 'boarding'in late:
  assert late['boarding']['station']==late['upperArrival']['station']=='m02.silver-ridge.a'
  assert late['boarding']['speed']==0 and late['boarding']['brake']=='brake'
  assert late['boarding']['body']==late['dispatch']['body'] and late['boarding']['noNewVehicleAndNoDriveInput']
 if end=='second-end':
  assert bSession['once']['exit'] is None and late['runExit']['externalExit']==130
  assert late['upperPartial']['remainingRailM']>17 and not late.get('boarding') and not late.get('upperArrival')
 return dict(source=early['source'],manifest=early['web'],launcher=early['host'],independentRuns=True,singleEndToEnd=False,
   entry='Private play.mjs openWorld, isolated cloud Chromium high touch',quality=early['quality'],
   closedFirstRunObservedSteps=early['frameSteps'],intermediateMapAttempt=restart['stage'],lastRunObservedSteps=late['frameSteps'],
   primaryExit=early['runExit'],secondaryExit=late.get('runExit'),reachedUpper='upperArrival'in late,boarded='boarding'in late,
   emptyVerticalM=trip[0]['verticalM'],occupiedTravel='NOT RUN',walkAfterMine='NOT RUN',android='NOT RUN',windows='NOT RUN',hardwareFPS='NOT RUN',
   gameChanges=0,newRailM=0,dualBuffers=True,checkpoints=seen)
if __name__=='__main__':
 end=sys.argv[1]if len(sys.argv)>1 else 'second-end'
 report=verify(end);target=here/'verified.json'
 if sys.argv[2:]==['--write']:store_once(target,render(report))
 if target.exists():assert read(target)==report
 print('VERIFIED',end,len(report['checkpoints']),'ordered records, separate documents. No through-trip claim.')
