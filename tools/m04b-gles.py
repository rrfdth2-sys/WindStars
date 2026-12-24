"""Offline Mesa OpenGL ES 3 linker. One 1×1 pbuffer. No renderer or screenshots."""
from ctypes import CDLL, POINTER, c_char_p, c_int, c_uint, c_void_p, byref, create_string_buffer
import sys
import json
import hashlib

egl = CDLL('libEGL.so.1')
gles = CDLL('libGLESv2.so.2')
P, I, U, S = c_void_p, c_int, c_uint, c_char_p


def bind(lib, name, ret, *args):
    f = getattr(lib, name)
    f.restype = ret
    f.argtypes = list(args)
    return f


def attrs(*items):
    return (I * (len(items) + 1))(*items, 0x3038)


def shader(stage, src):
    buf = S(src.encode('utf-8'))
    obj = bind(gles, 'glCreateShader', U, U)(stage)
    bind(gles, 'glShaderSource', None, U, I, POINTER(S), P)(obj, 1, byref(buf), None)
    bind(gles, 'glCompileShader', None, U)(obj)
    check(obj, 'Shader', 0x8B81)
    return obj


def check(handle, kind, status):
    success = I()
    bind(gles, 'glGet' + kind + 'iv', None, U, U, POINTER(I))(handle, status, byref(success))
    if success.value != 1:
        log = create_string_buffer(4096)
        bind(gles, 'glGet' + kind + 'InfoLog', None, U, I, P, P)(handle, len(log), None, log)
        raise RuntimeError(kind + ' failure ' + log.value.decode())


def compile_pair(data):
    v, f = shader(0x8B31, data['vertex']), shader(0x8B30, data['fragment'])
    program = bind(gles, 'glCreateProgram', U)()
    for s in [v, f]:
        bind(gles, 'glAttachShader', None, U, U)(program, s)
    bind(gles, 'glLinkProgram', None, U)(program)
    check(program, 'Program', 0x8B82)
    attrs = {}
    for key in ['position','normal','color','mineralLift','instanceMatrix','instanceColor']:
        loc = bind(gles, 'glGetAttribLocation', I, U, S)(program, key.encode())
        if key in ('instanceMatrix','instanceColor'):
            assert (loc >= 0) == (data['name'] == 'celadon')
        else:
            assert loc >= 0, key
        attrs[key] = loc
    assert bind(gles, 'glGetUniformLocation', I, U, S)(program, b'gradientMap') >= 0
    for s in [v, f]:
        bind(gles, 'glDeleteShader', None, U)(s)
    bind(gles, 'glDeleteProgram', None, U)(program)
    # Three's standard comments include Greek mathematical symbols. Only
    # the generated directive must be a single ASCII identifier.
    assert data["material"].isascii() and data["material"].isidentifier()
    for stage in ('vertex', 'fragment'):
        assert '#define SHADER_NAME ' + data['material'] + '\n' in data[stage]
    hashes = {stage: hashlib.sha256(data[stage].encode('utf-8')).hexdigest() for stage in ('vertex','fragment')}
    return dict(name=data['name'], material=data['material'], pointLightCapacity=data['pointLights'],
                shaderSHA256=hashes, attributes=attrs, linked=True)


def run():
    programs = json.load(sys.stdin)
    assert len(programs) == 2
    d = bind(egl, 'eglGetDisplay', P, P)(None)
    assert d and bind(egl, 'eglInitialize', U, P, P, P)(d, None, None)
    assert bind(egl, 'eglBindAPI', U, U)(0x30A0)
    config, n = P(), I()
    assert bind(egl, 'eglChooseConfig', U, P, P, P, I, P)(d, attrs(0x3033,1,0x3040,0x40), byref(config), 1, byref(n))
    assert n.value == 1
    surface = bind(egl, 'eglCreatePbufferSurface', P, P, P, P)(d, config, attrs(0x3057,1,0x3056,1))
    context = bind(egl, 'eglCreateContext', P, P, P, P, P)(d, config, None, attrs(0x3098,3))
    eq = bind(egl, 'eglMakeCurrent', U, P, P, P, P)
    assert context and surface and eq(d, surface, surface, context)
    try:
        info = bind(gles, 'glGetString', S, U)
        result = dict(status='PASS_NATIVE_GLES_LINK', version=info(0x1F02).decode(), renderer=info(0x1F01).decode(),
                      scope='Expanded Three GLSL ES, Q0 settings, software compiler. No frame draw, browser or device result.',
                      programs=[compile_pair(program) for program in programs])
        print(json.dumps(result))
    finally:
        eq(d, None, None, None)
        bind(egl, 'eglDestroySurface', U, P, P)(d, surface)
        bind(egl, 'eglDestroyContext', U, P, P)(d, context)
        bind(egl, 'eglTerminate', U, P)(d)


if __name__ == '__main__':
    run()
