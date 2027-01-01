"""Bounded recorder measurements and arithmetic tests, without opening the game."""
from common import *
if __name__=='__main__':
 player,zip1,out=map(Path,sys.argv[1:])
 assert not out.exists()
 out.mkdir()
 name='app/trace/assets/index-Dwu4ngRO.js'
 old=archive(zip1,WROOT,W01,156,'73f1416d8a494e424c6c77334317aeb82c5f36ea13ebd5ee9ba7097f78df5772',lambda k:k==name)
 put(out/'pin-w01.js',old[name])
 result=run(out,'node',HERE/'measure.mjs',player/NAME,out,timeout=45)
 print(result.stdout.decode().strip(),flush=True)
 q=load(out/'windows.json')
 assert q['source']==SOURCE and q['recorder']==REC and q['issues']==['test-fixture'] and q['exportedDeviceFPS']is None
 assert q['slice']==load(HERE/'dom.json')['runtimeFragments']['recorder']
 assert len(load(out/'costs.json')['blocks'])==16
