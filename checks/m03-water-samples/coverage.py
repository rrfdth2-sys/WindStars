"""Surfaceless software GLES coverage oracle. Reads real vertex, index and matrix data from a pipe only."""
import ctypes as c
import json, hashlib, sys

mesh = json.load(sys.stdin)
E, G = c.CDLL('libEGL.so.1'), c.CDLL('libGLESv2.so.2')
P, I, U, F, B, S = c.c_void_p, c.c_int, c.c_uint, c.c_float, c.c_ubyte, c.c_char_p
def bind(lib, name, result, *args):
    fn = getattr(lib, name)
    fn.restype, fn.argtypes = result, args
    return fn
def egl(name, result, *args):
    return bind(E, 'egl' + name, result, *args)
def gl(name, result, *args):
    return bind(G, 'gl' + name, result, *args)
def ints(*v):
    return (I * len(v))(*v)
def floats(v):
    return (F * len(v))(*v)
width, height = 512, 320
display = egl('GetDisplay', P, P)(None)
assert display and egl('Initialize', U, P, P, P)(display, None, None)
assert egl('BindAPI', U, U)(0x30A0)
cfg, n = P(), I()
# RGBA8, pbuffer, GLES2, zero sample buffers.
attr = ints(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3032,0,0x3031,0,0x3038)
assert egl('ChooseConfig', U, P,P,P,I,P)(display,attr,c.byref(cfg),1,c.byref(n)) and n.value
surf = egl('CreatePbufferSurface', P,P,P,P)(display,cfg,ints(0x3057,width,0x3056,height,0x3038))
ctx = egl('CreateContext', P,P,P,P,P)(display,cfg,None,ints(0x3098,2,0x3038))
assert ctx and surf and egl('MakeCurrent', U,P,P,P,P)(display,surf,surf,ctx)
string = gl('GetString', S,U)
def param(key):
    v=I()
    gl('GetIntegerv', None,U,P)(key,c.byref(v))
    return v.value
report = dict(renderer=string(0x1F01).decode(),version=string(0x1F02).decode(),samples=param(0x80A9),
              sampleBuffers=param(0x80A8),subpixelBits=param(0x0D50),size=[width,height],views=[])
assert report['samples']==report['sampleBuffers']==0 and report['subpixelBits']>=4
program = gl('CreateProgram', U)()
for kind, text in [(0x8B31, b'precision highp float;attribute vec3 v;uniform mat4 proj,mv;void main(){vec4 p=mv*vec4(v,1.);gl_Position=proj*p;}'),
                   (0x8B30, b'precision mediump float;void main(){gl_FragColor=vec4(1.);}')] :
    shader=gl('CreateShader',U,U)(kind)
    gl('ShaderSource',None,U,I,P,P)(shader,1,c.byref(S(text)),None)
    gl('CompileShader',None,U)(shader)
    gl('GetShaderiv',None,U,U,P)(shader,0x8B81,c.byref(n))
    assert n.value
    gl('AttachShader',None,U,U)(program,shader)
gl('LinkProgram',None,U)(program)
gl('GetProgramiv',None,U,U,P)(program,0x8B82,c.byref(n))
assert n.value
gl('UseProgram',None,U)(program)
gl('Viewport',None,I,I,I,I)(0,0,width,height)
for key in (0x0B44,0x0B71,0x0BE2,0x0BD0,0x0C11):
    gl('Disable',None,U)(key)
pos = floats(mesh['position'])
idx = (c.c_ushort * len(mesh['index']))(*mesh['index'])
assert len(idx)==36 and len(pos)==72 and max(idx)<24
loc = gl('GetAttribLocation',I,U,S)(program,b'v')
gl('EnableVertexAttribArray',None,U)(loc)
gl('VertexAttribPointer',None,U,I,U,B,I,P)(loc,3,0x1406,0,0,pos)
proj,mv = [gl('GetUniformLocation',I,U,S)(program,key) for key in (b'proj', b'mv')]
assert min(proj,mv,loc)>=0
uniform=gl('UniformMatrix4fv',None,I,I,B,P)
draw=gl('DrawElements',None,U,I,U,P)
clear=gl('Clear',None,U)
read=gl('ReadPixels',None,I,I,I,I,U,U,P)
pixels=(B*(width*height*4))()
def capture(calls):
    clear(0x4000)
    for _, matrix in calls:
        uniform(mv,1,0,floats(matrix))
        draw(4,len(idx),0x1403,idx)
    read(0,0,width,height,0x1908,0x1401,pixels)
    assert gl('GetError',U)()==0
    raster=bytes(pixels)[::4]
    assert not set(raster)-{0,255}
    return dict(calls=len(calls),triangles=len(calls)*12,pixels=raster.count(255),hash=hashlib.sha256(raster).hexdigest()),raster
for view in mesh['views']:
    uniform(proj,1,0,floats(view['projection']))
    data=dict(label=view['label'])
    data['original'],a=capture(view['calls'])
    data['filtered'],b=capture([v for v in view['calls'] if not v[0]])
    data['rejected'],r=capture([v for v in view['calls'] if v[0]])
    data['changed']=sum(x!=y for x,y in zip(a,b))
    report['views'].append(data)
egl('MakeCurrent',U,P,P,P,P)(display,None,None,None)
egl('DestroyContext',U,P,P)(display,ctx)
egl('DestroySurface',U,P,P)(display,surf)
egl('Terminate',U,P)(display)
print(json.dumps(report,separators=(',',':')))
