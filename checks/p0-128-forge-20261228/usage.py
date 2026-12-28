"""Diagnostic-only count of actual native queries by originating game callsite.
Run under the same controlled workload. No output from this run enters timing."""
import sys,os
from pathlib import Path
import driver
from run import sub,sha
def make(template,base,game,d,kind):
 m=driver.configure(template,base,game,d,kind)
 s=(d/'yard.mjs').read_text()
 s=sub(s,"        if(!trace121)return;",'''        if(id.endsWith('/world/sealed-cells.ts')){
          once('state.queries++;','state.queries++;globalThis.__count132?.(name);')
          once('state.fullIndexes++;fullTree=true;\\n      return result;\\n    } finally {',
               'state.fullIndexes++;globalThis.__count132?.("tree");fullTree=true;\\n      return result;\\n    } finally {')
          return s;
        }
        if(!trace121)return;''')
 s=sub(s,'  if(trace121)globalThis.__probe121={',r'''  const usage132=new Map(),count132={tree:0,scene:0};
  globalThis.__count132=method=>{
    const frames=new Error().stack.split('\n').slice(2)
      .filter(x=>x.includes('/src/')&&!/\/src\/world\/(local-index|sealed-cells|solver-regions)\.ts/.test(x))
      .map(x=>x.trim().replace(/^at /,'').replace(/(file:\/\/)?\/[^() ]+\/src\//,'')).slice(0,4);
    const stage=report.ticks<48?'before':report.ticks<201?'depart':report.ticks<253?'throw':report.ticks<313?'run':'stop';
    const k=JSON.stringify([stage,scope121,method,frames]);
    usage132.set(k,(usage132.get(k)??0)+1);
    count132[method==='tree'?'tree':'scene']++;
  };
  if(trace121)globalThis.__probe121={''')
 s=sub(s,"  const tail=prev121();",'''  const tail=prev121();
  delete globalThis.__count132;
  flush('calls.local.json',{total:count132,data:[...usage132].map(([k,n])=>[...JSON.parse(k),n])});
  assert.equal(count132.tree,tail[0]-beg121[0]);
  assert.equal(count132.scene,tail[1]-beg121[1]);''')
 (d/'yard.mjs').write_text(s);m['driver']=sha(s.encode())
 return m
driver.run.make=make
if __name__=='__main__':driver.run.run(*map(Path,sys.argv[1:]))
