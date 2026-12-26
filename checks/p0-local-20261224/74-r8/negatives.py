"""Run deliberately invalid evidence through the data checks, in memory, without altering any file."""
import sys
sys.dont_write_bytecode=True
from unittest.mock import patch
import audit,geometry,timing
assert __debug__
def cases(include_station=True):
    passed=[]
    def expect(name,mod,fn,path,edit,check):
        original=getattr(mod,fn)
        def broken(k):
            v=original(k)
            if k==path:edit(v)
            return v
        check()
        with patch.object(mod,fn,broken):
            try:check()
            except AssertionError:passed.append(name)
            else:raise AssertionError('missed '+name)
    def change(*path):
        def apply(v):
            for k in path[:-2]:v=v[k]
            v[path[-2]]=path[-1]
        return apply
    def on_run(name,edit):
        expect(name,timing,'obj','native.json',edit,timing.native)
    expect('rollback changed',audit,'read','off.json',change('sameWebBytesByName',99),audit.build)
    expect('collider omitted',audit,'read','inventory.json',change('B','nonForge',11167),audit.build)
    expect('lost running surface',geometry,'obj','geometry.json',change('B','faces','steel',1545),geometry.check)
    expect('lost barrier',geometry,'obj','geometry.json',change('B','faces','capsHeld',21),geometry.check)
    expect('unrestorable landing',geometry,'obj','geometry.json',change('B','deck','restored',False),geometry.check)
    on_run('missed solve',change(1,'realSteps',299))
    on_run('solver bypass',change(1,'solverBypass',1))
    on_run('divergent gameplay',change(2,'match','changed'))
    on_run('wrong raw digest',change(4,'file','changed'))
    expect('reduced quality',timing,'obj','entry-B1.json',change('quality',0),timing.web)
    expect('missing Q response',timing,'obj','entry-B2.json',change('rows',8,'anim','idle'),timing.web)
    if include_station:
        for name,edit in [('save mismatch',change('protectedKeys',7)),('retract accepted too soon',change('rows',10,'blocked',1)),
                          ('unprotected coach',change('checks','active',[7784])),('changed body count',change('rows',3,'bodies',1415))]:
            expect(name,audit,'read','station74.json',edit,audit.station)
    return passed
if __name__=='__main__':
    passed=cases()
    print('Rejected',len(passed),'changed records')
    print('\n'.join(passed))
