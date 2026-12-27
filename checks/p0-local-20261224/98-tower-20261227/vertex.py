"""Standalone GLES3 vertex witness. No browser, no app or pixel capture, no asset files written."""
from ctypes import *
from pathlib import Path
import os,json,sys,subprocess,hashlib,struct
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
os.environ.update(EGL_PLATFORM='surfaceless',LIBGL_ALWAYS_SOFTWARE='1',LP_NUM_THREADS='1',MESA_SHADER_CACHE_DISABLE='true')
def h(x):return hashlib.sha256(x).hexdigest()
def source():
 rd,wr=os.pipe()
 with os.fdopen(rd,'rb') as read:
  env={**os.environ,'WS_VERTEX_PIPE':'1','WS_VERTEX_FD':str(wr)}
  proc=subprocess.Popen(['node',str(here/'vertex.mjs'),*sys.argv[1:3]],pass_fds=(wr,),env=env)
  os.close(wr);raw=read.read();assert proc.wait()==0
  return json.loads(raw)
data=source()
assert data['A']['fragment']==data['B']['fragment']
E=CDLL('libEGL.so.1');G=CDLL('libGLESv2.so.2')
u,i,f,ptr,b,sz,cp=c_uint,c_int,c_float,c_void_p,c_ubyte,c_ssize_t,c_char_p
def bind(lib,k,ret,*types):
 fn=getattr(lib,k);fn.restype=ret;fn.argtypes=types;globals()[k]=fn
def ints(*a):return(i*len(a))(*a)
def floats(a):return(f*len(a))(*a)
for name,args in {'GetDisplay':(ptr,ptr),'Initialize':(u,ptr,ptr,ptr),'BindAPI':(u,u),'ChooseConfig':(u,ptr,ptr,ptr,i,ptr),
 'CreatePbufferSurface':(ptr,ptr,ptr,ptr),'CreateContext':(ptr,ptr,ptr,ptr,ptr),'MakeCurrent':(u,ptr,ptr,ptr,ptr),
 'Terminate':(u,ptr)}.items():bind(E,'egl'+name,*args)
display=eglGetDisplay(None);assert display and eglInitialize(display,None,None) and eglBindAPI(0x30a0)
cfg=ptr();n=i()
assert eglChooseConfig(display,ints(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3038),byref(cfg),1,byref(n)) and n.value==1
surf=eglCreatePbufferSurface(display,cfg,ints(0x3057,1,0x3056,1,0x3038));ctx=eglCreateContext(display,cfg,None,ints(0x3098,3,0x3038))
assert surf and ctx and eglMakeCurrent(display,surf,surf,ctx)
for name,args in {'GetString':(cp,u),'GetError':(u,),'CreateProgram':(u,),'CreateShader':(u,u),'ShaderSource':(None,u,i,ptr,ptr),
 'CompileShader':(None,u),'AttachShader':(None,u,u),'GetShaderiv':(None,u,u,ptr),'GetProgramiv':(None,u,u,ptr),
 'GetShaderInfoLog':(None,u,i,ptr,ptr),'GetProgramInfoLog':(None,u,i,ptr,ptr),'LinkProgram':(None,u),
 'BindAttribLocation':(None,u,u,cp),'TransformFeedbackVaryings':(None,u,i,ptr,u),'UseProgram':(None,u),
 'GenBuffers':(None,i,ptr),'BindBuffer':(None,u,u),'BufferData':(None,u,sz,ptr,u),'BindBufferBase':(None,u,u,u),
 'VertexAttribPointer':(None,u,i,u,b,i,ptr),'EnableVertexAttribArray':(None,u),'GetUniformLocation':(i,u,cp),
 'UniformMatrix4fv':(None,i,i,b,ptr),'UniformMatrix3fv':(None,i,i,b,ptr),'Enable':(None,u),'BeginTransformFeedback':(None,u),
 'EndTransformFeedback':(None,),'DrawArraysInstanced':(None,u,i,i,i),'DrawArrays':(None,u,i,i),'MapBufferRange':(ptr,u,sz,sz,u),
 'UnmapBuffer':(b,u)}.items():bind(G,'gl'+name,*args)
driver=glGetString(0x1f01).decode();version=glGetString(0x1f02).decode()
assert 'llvmpipe' in driver.lower() and 'OpenGL ES 3' in version
vary=[b'gl_Position',b'vViewPosition',b'vNormal',b'vFogDepth',b'vDirectionalShadowCoord[0]']
def program(side):
 p=glCreateProgram();ok=i();log=create_string_buffer(2048)
 for k,t in [('vertex',0x8b31),('fragment',0x8b30)]:
  shader=glCreateShader(t);src=cp(data[side][k].encode())
  glShaderSource(shader,1,byref(src),None);glCompileShader(shader);glGetShaderiv(shader,0x8b81,byref(ok))
  if not ok.value:glGetShaderInfoLog(shader,2048,None,log);raise ValueError(log.value[:420])
  glAttachShader(p,shader)
 for j,k in enumerate([b'position',b'normal']):glBindAttribLocation(p,j,k)
 glTransformFeedbackVaryings(p,len(vary),(cp*len(vary))(*vary),0x8c8c);glLinkProgram(p);glGetProgramiv(p,0x8b82,byref(ok))
 if not ok.value:glGetProgramInfoLog(p,2048,None,log);raise ValueError(log.value[:420])
 names=['projectionMatrix','viewMatrix','directionalShadowMatrix[0]']+(['modelMatrix','modelViewMatrix','normalMatrix'] if side=='A' else ['ws98Model[0]','ws98View[0]','ws98Normal[0]'])
 loc=[glGetUniformLocation(p,x.encode()) for x in names]
 assert min(loc)>=0,loc
 return p,loc
P={side:program(side) for side in ['A','B']}
buffers=(u*3)();glGenBuffers(3,buffers)
for j,k in enumerate(['position','normal']):
 a=floats(data[k]);assert len(a)==108
 glBindBuffer(0x8892,buffers[j]);glBufferData(0x8892,sizeof(a),a,0x88e4)
 glVertexAttribPointer(j,3,0x1406,0,0,None);glEnableVertexAttribArray(j)
target=0x8c8e
glBindBuffer(target,buffers[2]);glBufferData(target,36*274*15*4,None,0x88e1);glBindBufferBase(target,0,buffers[2])
glEnable(0x8c89);assert glGetError()==0
def capture(v,side,corrupt=False):
 p,loc=P[side];glUseProgram(p)
 for j,k in enumerate(['projection','view','shadow']):glUniformMatrix4fv(loc[j],1,0,floats(v[k]))
 glBeginTransformFeedback(4)
 size=0;calls=0
 for batch in v['batches']:
  n=len(batch['A']);size+=n*36*15*4
  for triple in (batch['A'] if side=='A' else [batch['B']]):
   count=1 if side=='A' else n
   for j,a in enumerate(triple):
    values=floats(a)
    if corrupt and not calls and j==1:values[12]+=1.
    (glUniformMatrix4fv if j<2 else glUniformMatrix3fv)(loc[3+j],count,0,values)
   if side=='A':glDrawArrays(4,0,36)
   else:glDrawArraysInstanced(4,0,36,n)
   calls+=1
 glEndTransformFeedback();assert glGetError()==0
 addr=glMapBufferRange(target,0,size,1);assert addr
 blob=string_at(addr,size);assert glUnmapBuffer(target) and glGetError()==0
 return blob,calls
rows=[]
for view in data['passes']:
 if not view['batches']:continue
 a,na=capture(view,'A');c,nc=capture(view,'B')
 assert len(a)==len(c)==na*36*15*4 and len(set(a))>80
 if not rows:
  bad,_=capture(view,'B',True);assert bad!=c
 mismatch=sum(a[j:j+4]!=c[j:j+4]for j in range(0,len(a),4)) if a!=c else 0
 rows.append(dict(tag=view['tag'],lane=view['k'],singles=na,instanced=nc,vertices=na*36,differentFloats=mismatch,A=h(a),B=h(c)))
assert sum(r['singles'] for r in rows)==4391 and sum(r['instanced'] for r in rows)==1094
result=dict(scope='Standalone GLES transform feedback on packed tower instances only, order from 96. Original index-expanded 36 vertices, no rasterization. One directional light, PCF soft shadow, zero normal bias, fog. No WebGL or game FPS inference.',
 driver=driver,version=version,vertexA=h(data['A']['vertex'].encode()),vertexB=h(data['B']['vertex'].encode()),
 sameFragment=h(data['A']['fragment'].encode()),outputs=[x.decode() for x in vary],faultDetected=True,
 vertices=sum(r['vertices']for r in rows),differentFloats=sum(r['differentFloats']for r in rows),passes=rows)
if len(sys.argv)>4:
 from raster import raster
 raster(globals(),Path(sys.argv[4]))
assert eglMakeCurrent(display,None,None,None) and eglTerminate(display)
print(driver,version,len(rows),result['vertices'],result['differentFloats'])
with Path(sys.argv[3]).open('x') as out:json.dump(result,out,indent=2);out.write('\n')
