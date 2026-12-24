"""A compile-only GLES smoke test. Stdin contains local expanded r180 shader text.
No canvas frames, original art, GLSL source or mesh payload are exported.
"""
import ctypes as c
import json
import sys

E = c.CDLL("libEGL.so.1")
G = c.CDLL("libGLESv2.so.2")
P = c.c_void_p
I = c.c_int
U = c.c_uint
B = c.c_char_p
PI = c.POINTER(I)


def fn(lib, name, result, *args):
    call = getattr(lib, name)
    call.restype = result
    call.argtypes = args
    return call


def ints(*args):
    return (I * len(args))(*args)


def check(value, stage):
    if not value:
        raise RuntimeError("EGL " + stage)
    return value


def compile_program(stages):
    prog = fn(G, "glCreateProgram", U)()
    for index, kind in enumerate((0x8B31, 0x8B30)):
        sh = fn(G, "glCreateShader", U, U)(kind)
        buf = B(stages[index].encode())
        fn(G, "glShaderSource", None, U, I, c.POINTER(B), PI)(sh, 1, c.byref(buf), None)
        fn(G, "glCompileShader", None, U)(sh)
        val = I()
        fn(G, "glGetShaderiv", None, U, U, PI)(sh, 0x8B81, c.byref(val))
        if not val.value:
            log = c.create_string_buffer(9000)
            fn(G, "glGetShaderInfoLog", None, U, I, PI, B)(sh, len(log), None, log)
            raise RuntimeError("stage %s %s" % (index, log.value.decode()))
        fn(G, "glAttachShader", None, U, U)(prog, sh)
        fn(G, "glDeleteShader", None, U)(sh)
    fn(G, "glLinkProgram", None, U)(prog)
    val = I()
    fn(G, "glGetProgramiv", None, U, U, PI)(prog, 0x8B82, c.byref(val))
    if not val.value:
        log = c.create_string_buffer(9000)
        fn(G, "glGetProgramInfoLog", None, U, I, PI, B)(prog, len(log), None, log)
        raise RuntimeError("link " + log.value.decode())
    fn(G, "glDeleteProgram", None, U)(prog)


def main():
    display = check(fn(E, "eglGetDisplay", P, P)(None), "display")
    check(fn(E, "eglInitialize", U, P, PI, PI)(display, None, None), "init")
    try:
        check(fn(E, "eglBindAPI", U, U)(0x30A0), "bind API")
        config, count = P(), I()
        attrs = ints(0x3033, 1, 0x3040, 0x40, 0x3038)
        ck = fn(E, "eglChooseConfig", U, P, PI, c.POINTER(P), I, PI)
        check(ck(display, attrs, c.byref(config), 1, c.byref(count)) and count.value, "config")
        ctx = check(fn(E, "eglCreateContext", P, P, P, P, PI)(
            display, config, None, ints(0x3098, 3, 0x3038)), "context")
        check(fn(E, "eglMakeCurrent", U, P, P, P, P)(display, None, None, ctx), "current")
        info = fn(G, "glGetString", B, U)
        programs = json.load(sys.stdin)
        for program in programs:
            compile_program(program)
        print(json.dumps({"version": info(0x1F02).decode(), "renderer": info(0x1F01).decode(),
                          "linked": len(programs), "test": "GLES compile + link only, no draw"}))
    finally:
        fn(E, "eglTerminate", U, P)(display)


if __name__ == "__main__":
    main()
