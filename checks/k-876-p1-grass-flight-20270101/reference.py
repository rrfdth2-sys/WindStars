"""Read the historical measurements once. Only the meadow flight columns enter this check."""
import json,hashlib,sys
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
def sha(p):return hashlib.sha256(p).hexdigest()
def blob(p):return hashlib.sha1(b'blob '+str(len(p)).encode()+b'\0'+p).hexdigest()
here=Path(__file__).resolve().parent
old=json.loads((here/'origin.json').read_bytes())['old']
directory=Path(sys.argv[1])
if sys.argv[1]=='-':
 # Read the two source texts from a pipe, keeping the exact final newlines.
 samples,report=sys.stdin.buffer.read().split(b'\x1e',1)
 metrics=Path(sys.argv[2]).read_bytes()
else:
 samples,metrics,report=[(directory/k).read_bytes()for k in ('samples.json','metrics.json','README.zh-CN.md')]
assert sha(samples)==old['sampleSHA256'] and blob(samples)==old['samplesBlob']
assert sha(metrics)==old['metricSHA256'] and blob(metrics)==old['metricsBlob']
assert blob(report)=='1c8e3cd08c5f2a3504e7fedbefb12e2dc2780b24'
a=json.loads(samples);b=json.loads(metrics)
w,=[x for x in a['windows']if x['id']==old['run']]
m,=[x for x in b['runs']if x['id']==old['run']]
assert not {'x','y','z','pos','xyz','yaw','p','position'}.intersection(a['columns'])
columns=['serial','steps','ownerSteps','active','colliders','fullIndexes','fallbackFlag']
rows=[[r[a['columns'].index(k)] for k in columns]for r in w['rows']]
keys='id quality mode scene task n steps builds ownerDelta indexDelta startEdge active world fallbackFrames fallback transition camera'.split()
note,=[s.split('另一次')[0]for s in report.decode().splitlines() if s.startswith('2. 草原键盘')]
result=dict(sampledCommit=old['commit'],source=old['directory']+'/README.zh-CN.md',reportBlob=blob(report),
 columns=columns,rows=rows,sourceNote=note,metrics={k:m[k]for k in keys})
assert result==json.loads((here/'reference.json').read_bytes())
print('OK meadow k571flight 34 original samples')
