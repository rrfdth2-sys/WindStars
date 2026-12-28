"""Use the 63 control with the exact reduced private Forge roster."""
from pathlib import Path
import sys,re
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'p0-127-motion-20261228'))
import run
assert __debug__
original=run.make
def configure(template,base,game,d,kind):
 meta=original(template,base,game,d,kind)
 if kind=='journey':
  # The M02-67 host reads an external UTC window between ticks.
  # Never inherit a historical expired window or change the controls.
  import datetime,os
  window=os.environ['WS_WINDOW_UTC']
  until=datetime.datetime.fromisoformat(window.replace('Z','+00:00'))
  assert until>datetime.datetime.now(datetime.timezone.utc)
  (d/'window.utc').write_text(window+'\n')
  meta.update(window=window)
 if meta['flags'].get('VITE_WS_PRIVATE_P0_FORGE_128')=='1':
  src=(d/'yard.mjs').read_text()
  assert 'total:5069,shared:349,track:1190,civil:3528,walk:174,strips:175' in (game/'coach/src/world/p0-forge128.ts').read_text()
  src,n=re.subn(r'\b7784\b','5069',src)
  assert n>=6,n
  (d/'yard.mjs').write_text(src)
  meta.update(driver=run.sha(src.encode()),protected=[106,5069],totalPins=n)
 return meta
run.make=configure
if __name__=='__main__':run.run(*[Path(x).resolve() for x in sys.argv[1:7]],*sys.argv[7:])
