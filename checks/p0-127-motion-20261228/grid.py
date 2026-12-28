"""Use integer milliseconds only for the controlled observer's initial rAF
origin. The shipped game and each subsequent 100ms interval stay untouched."""
from pathlib import Path
from run import sha,sub
assert __debug__
def stabilize(source):
 return sub(source,'a.now=t+100000','a.now=Math.round(t)+100000')
def origin():
 s=Path(__file__).with_name('web.mjs').read_text()
 assert sha(s.encode())=='f308c67941b87cb3540b45c630f4ad503358bcf3d0124412f57009d1ea01f1ba'
 return stabilize(s)
def make(out,mode):
 if mode=='field':
  import field
  data=stabilize(field.source())
 else:
  assert mode in ('full','brakeWest','emergency','probe')
  data=origin()
 f=out/('grid-'+mode+'.mjs')
 with f.open('x')as stream:stream.write(data)
 return f
