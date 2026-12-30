"""In-memory counterexamples for the archived structural and timing checks."""
import pathlib,json,verify
from unittest.mock import patch
assert __debug__
verify.check()
baseline=verify.parse
rejected=[]
for name,index,key,bad in [('plain.csv',33,'fixed',99),('cave.csv',95,'queries',0),
 ('repeat.csv',77,'state16','0'*16),('repeat.csv',110,'gcOverlapUs',10**8),
 ('plain.csv',42,'nextStartGapUs',-1),('recording.csv',15,'previousFrameUs',0),
 ('recording.csv',61,'solver',77)]:
 def altered(filename):
  rows=baseline(filename)
  if filename==name:rows[index][key]=bad
  return rows
 with patch.object(verify,'parse',altered):
  try:verify.check()
  except AssertionError:rejected.append(key)
  else:raise AssertionError('accepted '+key)
raw=pathlib.Path.read_bytes
for name,key,bad in [('qa-test.json','idleRows',1),('evidence.json','beforeAfterDeliveryEqual',False),('decision.json','status','PASS')]:
 def altered(path):
  b=raw(path)
  if path.name!=name:return b
  d=json.loads(b)
  if name=='qa-test.json':d['cases'][0][key]=bad
  else:d[key]=bad
  return json.dumps(d).encode()
 with patch.object(pathlib.Path,'read_bytes',altered):
  try:verify.check()
  except AssertionError:rejected.append(key)
  else:raise AssertionError('accepted '+key)
print('Rejected',len(rejected),'counterexamples:',', '.join(rejected))
verify.check()
