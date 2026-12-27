from analyze import *
def small(path):
 r=read(path/'record.json')
 for k,s in r['images']:assert sha((path/(k+'.png')).read_bytes())==s
 x=report(r)
 x['rawHash']=sha((path/'record.json').read_bytes())
 x['startSteps']=r['startSteps']
 for phase,z in x['observedFrames'].items():
  x['observedFrames'][phase]={k:v['median'] for k,v in z.items()}
 if x.get('fixedTiming'):
  for phase,q in x['fixedTiming'].items():
   if phase!='whole':q['segments']={k:v for k,v in q['segments'].items() if k in ['interlock','native','safety','yardReadback','skipped','yardUI']}
 return x
if __name__=='__main__':
 print(json.dumps(small(Path(sys.argv[1])),ensure_ascii=False,indent=1))
