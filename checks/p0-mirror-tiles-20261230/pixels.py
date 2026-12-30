"""Single-thread offscreen grass only. Reuse position, tint, sway, camera, range and GLSL."""
from ctypes import (CDLL,POINTER,c_int,c_char_p,c_uint,c_float,c_void_p,c_ubyte,c_ssize_t,
                    create_string_buffer,byref)
import json,sys,hashlib,os
from pathlib import Path
assert __debug__
os.environ.update(EGL_PLATFORM='surfaceless',LIBGL_ALWAYS_SOFTWARE='true',LP_NUM_THREADS='1',MESA_SHADER_CACHE_DISABLE='true')
E=CDLL('libEGL.so.1')
G=CDLL('libGLESv2.so.2')
I,U,P,C,F=c_int,c_uint,c_void_p,c_char_p,c_float
def call(lib,k,out,*args):
 f=getattr(lib,k);f.argtypes=list(args);f.restype=out
 return f
def egl(k,out,*args):return call(E,'egl'+k,out,*args)
def gl(k,out,*args):return call(G,'gl'+k,out,*args)
def intlist(*xs):return (I*len(xs))(*xs)
w,h=844,390
dis=egl('GetDisplay',P,P)(None)
assert dis and egl('Initialize',U,P,P,P)(dis,None,None)
assert egl('BindAPI',U,U)(0x30A0)
config=P()
num=I()
attrs=intlist(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3031,4,0x3038)
assert egl('ChooseConfig',U,P,P,P,I,P)(dis,attrs,byref(config),1,byref(num)) and num.value==1
ctx=egl('CreateContext',P,P,P,P,P)(dis,config,None,intlist(0x3098,3,0x3038))
surface=egl('CreatePbufferSurface',P,P,P,P)(dis,config,intlist(0x3057,w,0x3056,h,0x3038))
assert surface and ctx and egl('MakeCurrent',U,P,P,P,P)(dis,surface,surface,ctx)
info=gl('GetString',C,U)(0x1F01).decode()
assert 'llvmpipe' in info.lower(),info
def get(k):
 v=I();gl('GetIntegerv',None,U,P)(k,byref(v));return v.value
msaa,depth=get(0x80A9),get(0x0D56)
assert (msaa,depth)==(4,24)
# Resolve explicitly. Some surfaceless drivers expose no default read buffer.
def target(samples):
 obj=U();gl('GenFramebuffers',None,I,P)(1,byref(obj))
 gl('BindFramebuffer',None,U,U)(0x8D40,obj)
 for attach,fmt in [(0x8CE0,0x8058),(0x8D00,0x81A6)]:
  render=U();gl('GenRenderbuffers',None,I,P)(1,byref(render))
  gl('BindRenderbuffer',None,U,U)(0x8D41,render)
  if samples:gl('RenderbufferStorageMultisample',None,U,I,U,I,I)(0x8D41,samples,fmt,w,h)
  else:gl('RenderbufferStorage',None,U,U,I,I)(0x8D41,fmt,w,h)
  gl('FramebufferRenderbuffer',None,U,U,U,U)(0x8D40,attach,0x8D41,render)
 assert gl('CheckFramebufferStatus',U,U)(0x8D40)==0x8CD5
 return obj
readable=target(0)
multi=target(4)
assert (get(0x80A9),get(0x0D56))==(4,24)

def err():
 e=gl('GetError',U)()
 assert e==0,hex(e)
def sha(b):return hashlib.sha256(b).hexdigest()
def shader(kind,src):
 s=gl('CreateShader',U,U)(kind)
 c=C(src.encode())
 gl('ShaderSource',None,U,I,POINTER(C),P)(s,1,byref(c),None)
 gl('CompileShader',None,U)(s)
 status=I();gl('GetShaderiv',None,U,U,P)(s,0x8B81,byref(status))
 if not status.value:
  log=create_string_buffer(4096)
  gl('GetShaderInfoLog',None,U,I,P,P)(s,4096,None,log)
  raise ValueError(log.value)
 return s
def program(row):
 p=gl('CreateProgram',U)()
 for kind,src in [(0x8B31,'attribute vec3 position; uniform vec3 cameraPosition; uniform mat4 projectionMatrix,viewMatrix;\n'+row['vs']),(0x8B30,row['fs'])]:
  s=shader(kind,'precision highp float;\n'+src)
  gl('AttachShader',None,U,U)(p,s)
 for j,name in enumerate([b'position',b'tint',b'sway']):gl('BindAttribLocation',None,U,U,C)(p,j,name)
 gl('LinkProgram',None,U)(p)
 status=I();gl('GetProgramiv',None,U,U,P)(p,0x8B82,byref(status))
 assert status.value
 gl('UseProgram',None,U)(p)
 return p
gl('Viewport',None,I,I,I,I)(0,0,w,h)
gl('Enable',None,U)(0x0B71)
gl('DepthFunc',None,U)(0x0203)
gl('Disable',None,U)(0x0B44)
gl('ClearColor',None,F,F,F,F)(0,0,0,0)
for j in range(3):gl('EnableVertexAttribArray',None,U)(j)
err()
def draw(root,row):
 gl('BindFramebuffer',None,U,U)(0x8D40,multi)
 p=program(row);err()
 gl('Clear',None,U)(0x4100)
 def loc(name):
  j=gl('GetUniformLocation',I,U,C)(p,name.encode());assert j>=0,name;return j
 for k,val in [('viewMatrix',row['view']),('projectionMatrix',row['projection'])]:
  gl('UniformMatrix4fv',None,I,I,c_ubyte,P)(loc(k),1,0,(F*16)(*val))
 for k,val in [('cameraPosition',row['eye']),('walker',row['walker'])]:
  gl('Uniform3f',None,I,F,F,F)(loc(k),*val)
 for k,val in [('time',row['time']),('day',1)]:gl('Uniform1f',None,I,F)(loc(k),val)
 gl('Uniform4f',None,I,F,F,F,F)(loc('gust'),0,0,0,0)
 err()
 # Non-indexed actual Three attributes in their original Float32 bit layout.
 drawn=0
 for key,n in row['rows']:
  data=(root/'pixels'/(key+'.bin')).read_bytes()
  count=len(data)//28
  assert len(data)==count*28 and 0<n<=count and n%3==0
  buf=U()
  gl('GenBuffers',None,I,P)(1,byref(buf))
  gl('BindBuffer',None,U,U)(0x8892,buf)
  gl('BufferData',None,U,c_ssize_t,P,U)(0x8892,len(data),data,0x88E4)
  for j,(size,offset)in enumerate([(3,0),(3,count*12),(1,count*24)]):
   gl('VertexAttribPointer',None,U,I,U,c_ubyte,I,P)(j,size,0x1406,0,0,offset)
  err()
  gl('DrawArrays',None,U,I,I)(4,0,n);drawn+=n//3
  err()
  gl('DeleteBuffers',None,I,P)(1,byref(buf))
 err()
 gl('BindFramebuffer',None,U,U)(0x8CA9,readable)
 gl('BlitFramebuffer',None,I,I,I,I,I,I,I,I,U,U)(0,0,w,h,0,0,w,h,0x4000,0x2600)
 gl('BindFramebuffer',None,U,U)(0x8D40,readable)
 gl('ReadBuffer',None,U)(0x8CE0)
 err()
 out=create_string_buffer(w*h*4)
 gl('ReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,out)
 err()
 gl('DeleteProgram',None,U)(p)
 cover=w*h-out.raw[3::4].count(b'\x00')
 assert cover>0
 return drawn,cover,out.raw
A,B=[Path(k).resolve()for k in sys.argv[1:3]]
la,lb=[json.loads((k/'poses-private.json').read_text())for k in(A,B)]
assert len(la)==len(lb)==12
rows=[]
for a,b in zip(la,lb):
 assert a==b
 ta,n,x=draw(A,a)
 tb,m,y=draw(B,b)
 assert ta==tb and n==m
 delta=0 if x==y else sum(x[i:i+4]!=y[i:i+4]for i in range(0,len(x),4))
 rows.append(dict(i=a['i'],drawn=ta,covered=n,left=sha(x),right=sha(y),differentPixels=delta))
 assert not delta
report={'scope':'grass-only offline pbuffer, identical 3D camera, full submitted grass draw ranges, fixed day 1 and gust 0, animated time and matched walker, no other layers, postprocessing or hardware claim','renderer':info,'size':[w,h],'msaa':msaa,'depth':depth,'rows':rows}
print(json.dumps(report,indent=2))
