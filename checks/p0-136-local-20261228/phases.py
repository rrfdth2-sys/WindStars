"""Read counters already on disk. The historical input is the unmodified 134 baseline only."""
import sys,json
from pathlib import Path
from reduce import load
assert __debug__
here=Path(__file__).resolve().parent
root,earlier=map(Path,sys.argv[1:])
old=load(here,'identity')['web']
new=load(here,'on')['web']
def series(dir,web,census=False):
    init=load(dir,'init')
    assert init['web']==web and init['init']['sample']==4 and init['init']['depth']==24
    if census:
        data=[load(dir,'row-'+str(i)) for i in range(11)]
    else:
        data=load(dir,'timed')[:9]
    rows=[]
    for row in data:
        state=row['state'];f=state['f']
        assert f['pins'] and state['safe'] and f['solverCalls']==f['steps']==6
        frame,sim,render=(round(f[k],3) for k in ('frame','sim','render'))
        gap=round(frame-sim-render,3)
        rows.append([row['x'],f['serial'],frame,sim,render,gap])
    return dict(web=web,size=init['size'],rows=rows)
base=earlier/'clockA'
src=earlier/'source'
x=series(src,old,True)
view=load(src,'owners')
life=dict(view['life'])
events=[e for e in load(src,'row-3')['events'] if e['kind']=='new' and e['owner']==-1]
assert len(events)==12
assert all(life[e['id']]['dead'] and life[e['id']]['first']==147 and life[e['id']]['sub']==0 and life[e['id']]['n']==1 for e in events)
deletes=[load(src,'row-'+str(i))['deletes'] for i in range(11)]
assert deletes==[0]*9+[12,12]
late=load(base,'measure')['meter']['late']
assert all(k==1 for k,n in late) and [n for k,n in late]==[e['n']for e in events]
assert sum(n for k,n in late)==1236648
result=dict(columns=['inputPx','serial','meterFrameMs','meterSimMs','meterRenderMs','outsideSimAndRenderMs'],
            priorOriginal=series(base,old),original=series(root/'clockA',old),candidate=series(root/'clockB',new),
            priorOriginalCensus=x,priorCensusDeletes=deletes,priorUnknownAllocAndLateGrassLengths=[n for k,n in late],
            priorCensusHasEnd=(src/'end.json').exists(),priorOriginalClockHasEnd=(base/'end.json').exists())
print(json.dumps(result,indent=1))
