"""Fixed boxes only. Use an independent surfaceless GLES framebuffer. Never save images."""
from ctypes import *
import json
def raster(env,out):
 import numpy as np
 # Bind the current EGL context and the same linked programs as vertex.py.
 globals().update({k:v for k,v in env.items()if k in ('G','data','P','f','b','i','u','ptr','cp','h','floats','buffers','bind','driver') or k.startswith('gl')})
 for name,args in {'Disable':(None,u),'GenFramebuffers':(None,i,ptr),'BindFramebuffer':(None,u,u),
  'GenRenderbuffers':(None,i,ptr),'BindRenderbuffer':(None,u,u),'RenderbufferStorageMultisample':(None,u,i,u,i,i),
  'FramebufferRenderbuffer':(None,u,u,u,u),'CheckFramebufferStatus':(u,u),'GetIntegerv':(None,u,ptr),
  'BlitFramebuffer':(None,i,i,i,i,i,i,i,i,u,u),'ReadPixels':(None,i,i,i,i,u,u,ptr),'Viewport':(None,i,i,i,i),
  'ClearColor':(None,f,f,f,f),'Clear':(None,u),'DepthFunc':(None,u),'Uniform3f':(None,i,f,f,f),'Uniform1f':(None,i,f),
  'DrawElements':(None,u,i,u,ptr),'DrawElementsInstanced':(None,u,i,u,ptr,i)}.items():bind(G,'gl'+name,*args)
 globals().update({k:v for k,v in env.items()if k.startswith('gl')})
 glDisable(0x8c89);glEnable(0xb71);glDepthFunc(0x203);glEnable(0xb44)
 geo=data['unit']
 for j,k in enumerate(['position','normal']):
  a=floats(geo[k]);assert len(a)==72
  glBindBuffer(0x8892,buffers[j]);glBufferData(0x8892,sizeof(a),a,0x88e4)
  glVertexAttribPointer(j,3,0x1406,0,0,None)
 idx=(c_ushort*36)(*geo['index']);idxbuf=u();glGenBuffers(1,byref(idxbuf));glBindBuffer(0x8893,idxbuf.value)
 glBufferData(0x8893,sizeof(idx),idx,0x88e4)
 F,R=0x8d40,0x8d41
 def fb(width,height,samples):
  result=u();glGenFramebuffers(1,byref(result));glBindFramebuffer(F,result.value)
  for attach,fmt in [(0x8ce0,0x8058),(0x8d00,0x81a6)]:
   rb=u();glGenRenderbuffers(1,byref(rb));glBindRenderbuffer(R,rb.value)
   glRenderbufferStorageMultisample(R,samples,fmt,width,height);glFramebufferRenderbuffer(F,attach,R,rb.value)
  assert glCheckFramebufferStatus(F)==0x8cd5 and not glGetError()
  for key,value in [(0x80a9,samples),(0xd56,24),(0xd55,8)]:
   v=i();glGetIntegerv(key,byref(v));assert v.value==value,(key,v.value,value)
  return result.value
 targets={}
 def render(view,side,width,height,samples,corrupt=False):
  key=(width,height,samples)
  if key not in targets:targets[key]=(fb(*key),fb(width,height,0) if samples else None)
  src,dst=targets[key];glBindFramebuffer(F,src);glViewport(0,0,width,height);glClearColor(0,0,0,0);glClear(0x4100)
  for p,loc in P.values():
   glUseProgram(p)
   for j,k in enumerate(['projection','view','shadow']):glUniformMatrix4fv(loc[j],1,0,floats(view[k]))
   for uniform,x in [(b'opacity',1),(b'fogDensity',.004)]:glUniform1f(glGetUniformLocation(p,uniform),x)
   for name,val in [(b'ambientLightColor',(.55,.6,.65)),(b'directionalLights[0].color',(2.,1.9,1.8)),
    (b'directionalLights[0].direction',(.36,.8,.48)),(b'fogColor',(.3,.45,.6))]:
    glUniform3f(glGetUniformLocation(p,name),*val)
  calls=0;instances=0
  for batch in view['draws']:
   grouped=bool(side=='B' and batch['B'])
   p,loc=P['B' if grouped else 'A'];glUseProgram(p)
   color=batch['color'] if not corrupt else (1.,0.,1.)
   glUniform3f(glGetUniformLocation(p,b'diffuse'),*color)
   n=len(batch['A']);instances+=n
   for arrays in ([batch['B']] if grouped else batch['A']):
    for j,v in enumerate(arrays):(glUniformMatrix4fv if j<2 else glUniformMatrix3fv)(loc[3+j],n if grouped else 1,0,floats(v))
    if grouped:glDrawElementsInstanced(4,36,0x1403,None,n)
    else:glDrawElements(4,36,0x1403,None)
    calls+=1
  if samples:
   glBindFramebuffer(0x8ca9,dst);glBlitFramebuffer(0,0,width,height,0,0,width,height,0x4000,0x2600);glBindFramebuffer(F,dst)
  pixels=np.empty((height,width,4),dtype=np.uint8);glReadPixels(0,0,width,height,0x1908,0x1401,pixels.ctypes.data)
  assert glGetError()==0
  return pixels,calls,instances
 rows=[];positive=False
 for view in data['passes']:
  if not view['draws']:continue
  dim=(1280,720,4) if view['k']=='main' else ((768,480,0) if view['tag']=='high' else (512,320,0))
  a,na,n=render(view,'A',*dim);c,nc,m=render(view,'B',*dim)
  assert n==m==na
  covered=int(np.count_nonzero(a[:,:,3]))
  if view['tag']=='ridge-down':
   bad=render(view,'B',*dim,True)[0]
   assert covered>1000 and not np.array_equal(a,bad)
   positive=True
  same=np.array_equal(a,c)
  rows.append(dict(tag=view['tag'],lane=view['k'],target=dim,A=na,B=nc,triangles=n*12,covered=covered,
   hashA=h(a),hashB=h(c),changed=0 if same else int(np.count_nonzero(np.any(a!=c,axis=2))),
   peak=0 if same else int(np.max(np.abs(a.astype('int16')-c.astype('int16'))))))
 assert positive and sum(r['A']for r in rows)==6301 and sum(r['B']for r in rows)==3004
 result=dict(scope='Standalone fixed tower only. No surrounding scene, moving parts, terrain or final water composition. Diagnostic lighting. No frames persisted.',
  driver=driver,covered=sum(r['covered']for r in rows),changed=sum(r['changed']for r in rows),colorFaultDetected=positive,passes=rows)
 print('isolated raster',len(rows),result['covered'],result['changed'])
 with out.open('x')as f0:json.dump(result,f0,indent=2);f0.write('\n')
