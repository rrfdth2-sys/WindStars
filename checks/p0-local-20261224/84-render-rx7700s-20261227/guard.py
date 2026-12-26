"""Windows exclusive, bounded runner. No key values, desktop capture, user profile or process termination."""
import ctypes as C
import os, sys, time, subprocess, json, pathlib
from ctypes import wintypes as W
K,U=C.windll.kernel32,C.windll.user32
K.CreateMutexW.restype=W.HANDLE
K.GetTickCount.restype=W.DWORD
def idle():
    t=(W.DWORD*2)(8,0)
    if not U.GetLastInputInfo(C.byref(t)): raise RuntimeError('idle unknown')
    return round((K.GetTickCount()-t[1])%2**32/1000,2)
def ac():
    s=(C.c_ubyte*12)()
    return bool(K.GetSystemPowerStatus(C.byref(s))) and s[0]==1
def clock():
    a,b,c=C.c_ulonglong(),C.c_ulonglong(),C.c_ulonglong()
    if not K.GetSystemTimes(C.byref(a),C.byref(b),C.byref(c)): raise RuntimeError('load unknown')
    return a.value,b.value+c.value
def block(reason): raise SystemExit('HOLD '+reason)
if not __debug__: block('safety checks required')
if len(sys.argv)!=4 or sys.argv[2] not in ('r1','r2','r3'): block('usage: guard.py BUNDLE r1|r2|r3 GPU_PEAK')
gpu=float(sys.argv[3])
if not 0<=gpu<25: block('GPU busy or unavailable')
if not ac() or idle()<120: block('AC / user idle')
base=pathlib.Path.cwd().resolve()
ab=base.parent
project=ab.parent
locks=[project/'checks/p0/work/p0-browser.lock',project.parent/'M02-Train-UX/evidence/map-p021/m02-browser.lock',project.parent/'M03-Exploration-Art/checks/m03-frame-matrices/private/host/checks/p0/work/p0-browser.lock']
if any(p.exists() for p in locks): block('other performance lock')
lock=K.CreateMutexW(None,1,'Local\\WindStars_P0_84_RX7700S')
if not lock or K.GetLastError()==183: block('already running')
s0,t0=clock()
time.sleep(1.1)
s1,t1=clock()
load=round(100-100*(s1-s0)/(t1-t0),2)
if load>40 or idle()<120 or not ac(): block('CPU / input / AC')
print('host gate',json.dumps(dict(idle=idle(),gpu=round(gpu,2),cpu=load,ac=ac())),flush=True)
child=subprocess.Popen(['node','visit.mjs',sys.argv[1],sys.argv[2],str(round(gpu,2)),str(load),str(idle())],stdin=subprocess.PIPE,creationflags=subprocess.CREATE_NO_WINDOW)
start=time.monotonic()
while child.poll() is None:
    try: child.wait(timeout=.65)
    except subprocess.TimeoutExpired:
        if idle()<8 or not ac() or any(p.exists() for p in locks) or time.monotonic()-start>155:
            print('HOLD input, AC, competing lock or deadline',flush=True)
            child.stdin.close()
            break
sys.exit(child.wait())
