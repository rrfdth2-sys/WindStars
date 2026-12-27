"""Standalone numerical report for the original instrumented 69 pass."""
import json,sys
from records import here,unpack,read
from verify import split,evidence,profile,summarize
def build():
 m,fs=split(unpack('instrumented'))
 summary=summarize(profile(m,fs));details=evidence(m,fs,unpack('census'))
 return summary,details
if __name__=='__main__':
 v,d=build()
 if '--write' in sys.argv:
  for k,r in [('profile',v),('detail',d)]:
   (here/(k+'.json')).write_text(json.dumps(r,separators=(',',':'),ensure_ascii=False)+'\n')
 assert d==read('detail.json') and v==read('profile.json')
 print(v['guard'],v['screen'],d['transitions'])
 print(v['groupOwnership'])
 for frame in v['views']:
  print(frame['tag'],frame['whole'],*(frame['lanes'][k]['tower'][:4]+[frame['lanes'][k]['towerCovered']]+frame['lanes'][k]['lower'][:4]+[frame['lanes'][k]['lowerCovered']] for k in ['main','mirror']))
