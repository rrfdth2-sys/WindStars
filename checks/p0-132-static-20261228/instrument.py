"""Reuse the audited high launcher and unmodified serial lock of P0-129.
Generate the private harness next to the isolated run folders."""
from pathlib import Path
import sys,hashlib,os
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
old=here.parent/'p0-129-draw-20261228'
out=Path(sys.argv[1])
out.mkdir(exist_ok=True)
def read(k,sha):
    data=(old/k).read_bytes()
    assert hashlib.sha256(data).hexdigest()==sha
    return data.decode()
def edit(s,a,b):
    assert s.count(a)==1,a
    return s.replace(a,b)
def write(name,text):
    f=out/name
    assert not f.is_symlink() and (not f.is_file() or f.stat().st_nlink==1)
    f.write_text(text)
write('serial.py',read('serial.py','a45591b9527edca99fa1e053a98c48b141c61e899a4dc76192380159dd91b842'))
bench=read('bench.mjs','6e0fd9622c3c78dd7e95a3bcebf60aa2d3d078f7d977035077b479a7cb08be0f')
bench=edit(bench,"assert(['clock','census','pixels'].includes(mode));","assert(!rx&&['clock','pixels'].includes(task)&&size==='956x474');")
bench=edit(bench," const ui=window.__THREE_DEVTOOLS__", " if(mode==='pixels'){\n"+(here/'buffers.js').read_text()+"\n  }\n  const ui=window.__THREE_DEVTOOLS__")
bench=edit(bench,"if(mode==='census'&&o.isScene&&!w.proto){","if(mode==='pixels'&&o.isScene&&!w.proto){")
bench=bench[:bench.index("      if(args.length===1&&args[0]?.isMesh){")]+"      if(args[0]?.isInstancedMesh)w.watch132(args[0]);\n"+bench[bench.index("      return add.apply(this,args);"):]
bench=edit(bench," const end=await page.evaluate(()=>{"," if(mode==='pixels')save('stream',await page.evaluate(()=>window.__draw129.stream));\n const end=await page.evaluate(()=>{")
bench=edit(bench,"if(w.proto)w.proto.add=w.add;","if(w.proto){w.proto.add=w.add;w.ready132()}")
uploads=sys.argv[2:]==['uploads']
assert uploads or len(sys.argv)==2
if uploads:
    bench=bench.replace("mode==='pixels'","mode==='clock'")
    bench=edit(bench,"assert(!rx&&","assert(mode==='clock'&&!rx&&")
write('bench.mjs',bench)
clock=read('clock.mjs','50d871bde0983b25f14dca53fbc8d363fcbda1e87f540d80e1fec91afad52ad4').replace('__p0Draw129','__p0Static132')
clock=edit(clock,";ctrl.fine=path==='B'","")
clock=edit(clock,';ctrl.fine=true','')
clock=edit(clock,'Math.min(294,Math.floor(width*.44));','Math.min(336,Math.floor(width*.44));')
clock=edit(clock,'Math.round(extent*(i+1)/(n+1))','Math.round(294*(i+1)/n)')
if uploads:
    clock=edit(clock,"    let sample=null;",(here/'uploads.js').read_text()+"\n    let sample=null;")
    clock=edit(clock,"      sample={index,path,phase,order:[]};","      startGL();sample={index,path,phase,order:[]};")
    clock=edit(clock,"      const s=sample;sample=null;","      const s=sample;s.gl=finishGL();sample=null;")
write('clock.mjs',clock)
if uploads:sys.exit()
pixels=read('pixels.mjs','d8465866f45d194fca06284d745bbdb1134fc8939598d05539b95315f0da755c')
pixels=pixels[:pixels.index(' // Keep private references')]+(here/'audit.js').read_text()+pixels[pixels.index(' const px=t=>'):]
pixels=pixels.replace('__p0Draw129','__p0Static132').replace('p0-129/','p0-132/')
pixels=edit(pixels,";ctrl.fine=side.path==='B'","")
pixels=edit(pixels,';ctrl.fine=true','')
pixels=edit(pixels,"   lane=side[name];","   lane=side[name];const oldBuffers=w.inventory132();")
pixels=edit(pixels,"   const extra=name==='main'?side.shadow:null;","   lane.static=w.delta132(oldBuffers);\n   const extra=name==='main'?side.shadow:null;")
pixels=edit(pixels,"       lane[k]++;","       lane[k]++;\n       if(j<2)lane.uniformBytes=(lane.uniformBytes||0)+(a[4]||a[2].length-(a[3]||0))*4;")
pixels=edit(pixels,"const after=w.read();","const after=w.read();after.buffers=w.inventory132();after.control=JSON.parse(JSON.stringify(ctrl));")
pixels=pixels[:pixels.index(" assert(rows.every(d=>d.graph.other")]+" assert(rows.every(d=>d.graph.other===0&&d.sides[1].main.audit.packed>0),'world and batch audit');\n}\n"
write('pixels.mjs',pixels)
