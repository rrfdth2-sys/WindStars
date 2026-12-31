"""Challenge semantic checks on in-memory copies only. Do not change recorded evidence."""
import sys,contextlib,io,json,copy,pathlib
assert __debug__
root=pathlib.Path(__file__).resolve().parent
ns={'__file__':str(root/'verify.py')}
assert len(sys.argv)==1
with contextlib.redirect_stdout(io.StringIO())as ok:
 exec(compile((root/'verify.py').read_text(),ns['__file__'],'exec'),ns)
assert ok.getvalue()==(root/'summary.json').read_text()
load0,pack0=ns['load'],ns['pack']
def break_case(tag,mutate,runner):
 originals={k:copy.deepcopy(ns[k])for k in ('bed','field','seen')}
 seq=pack0('walk.jsonl');info=load0('danger.json')
 ns['pack']=lambda k:seq if k=='walk.jsonl'else pack0(k)
 ns['load']=lambda k:info if k=='danger.json'else load0(k)
 def row(label,step):return next(r for r in seq if r[0]==label and r[1]==step)
 mutate(row,info)
 try:runner()
 except AssertionError: print('REJECTED',tag)
 else:raise AssertionError(tag+' unexpectedly accepted')
 finally:ns.update(originals,load=load0,pack=pack0)
route=lambda:ns['route']('walk')
check=ns['refusal']
break_case('swim-mode-dropped',lambda r,a:r('medium',300).__setitem__(2,0),route)
break_case('rise-button-wrong',lambda r,a:r('hud',289).__setitem__(3,'跃'),route)
break_case('body-overlap',lambda r,a:ns['bed']['measured']['walk'][283].__setitem__(3,1),route)
break_case('slash-clip-missing',lambda r,a:r('frame',713).__setitem__(23,'idle'),route)
break_case('unexpected-visit',lambda r,a:r('store',345)[10]['visits'].append('unexpected'),route)
break_case('buffer-drop',lambda r,a:r('frame',522).__setitem__(26,0),route)
break_case('unsafe-acceptance',lambda r,a:a['visits.jsonl'][0].update(accepted=True),check)
break_case('rejection-wrote-save',lambda r,a:a['visits.jsonl'][0]['denied'].update(main='changed'),check)
