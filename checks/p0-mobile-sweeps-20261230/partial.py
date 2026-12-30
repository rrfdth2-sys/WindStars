"""Emit only a guarded scalar distance comparison. Nothing mutates the reference tree."""
from pathlib import Path
import hashlib,difflib,sys,json
flag='VITE_WS_PRIVATE_P0_SWEEP_PARTIAL'
file='src/world/sealed-cells.ts'
def change(s,x,y):
 assert s.count(x)==1
 return s.replace(x,y)
def trial(root,edit=change):
 src=(root/file).read_text()
 assert hashlib.sha256(src.encode()).hexdigest()=='95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5'
 src=edit(src,'  function beforeStep(edit=false) {','''  const partialSweep=import.meta.env.VITE_WS_PRIVATE_P0_SWEEP_PARTIAL==="1";
  function beforeStep(edit=false) {''')
 src=edit(src,'        const b=Math.max(cell.min[1]-Y,y-cell.max[1],0);','''        // All remaining squared distances are nonnegative. Strict >
        // preserves equality, the original rounding order and rr padding.
        const xx=a*a;
        if(partialSweep&&xx>rr)continue;
        const b=Math.max(cell.min[1]-Y,y-cell.max[1],0);
        const xy=xx+b*b;
        if(partialSweep&&xy>rr)continue;''')
 src=edit(src,'        if (a*a+b*b+c*c<=rr) {','        if (xy+c*c<=rr) {')
 return {file:src},flag
if __name__=='__main__':
 root=Path(sys.argv[1]);data,_=trial(root)
 if len(sys.argv)>2:print(json.dumps(data))
 else:sys.stdout.writelines(difflib.unified_diff((root/file).read_text().splitlines(True),data[file].splitlines(True),'a/'+file,'b/'+file))
