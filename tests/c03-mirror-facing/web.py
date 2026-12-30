"""One locked local Web trace using e417e2e's actual recorded browser gesture and launcher."""
from pathlib import Path
import gzip, json, hashlib, os, sys, subprocess
if not __debug__:raise RuntimeError('Run with assertions')
T=Path(__file__).resolve().parent
OLD=T.parent/'c03-mirror-pair'
M=Path(os.environ['M']).resolve()
os.umask(0o077)
def sha(b):return hashlib.sha256(b).hexdigest()
def change(s,a,b):
    assert s.count(a)==1
    return s.replace(a,b)
def prepare():
    raw=gzip.decompress((T.parents[1]/'checks/c03-mirror-pair-20261230/web.json.gz').read_bytes())
    assert sha(raw)=='ffb199e41e2786ce369fa594aef2b24fe8c2b823e2518ac3d44d657599080ee6'
    source=json.loads(raw)
    ev=[v for v in source['events'] if v['type']!='lostpointercapture']
    assert all(v['trusted'] and v['source']=='touch' and v['step']==66 for v in ev)
    assert [v['type'] for v in ev]==['pointerdown','pointermove','pointerdown','pointerup','pointerup']
    assert ev[-1]['at']==ev[-2]['at']
    points={k:[v['x'],v['y']] for k,v in zip(('center','stick','dodge'),ev)}
    timing=[round(v['at']-ev[0]['at'],2) for v in ev[:4]]
    assert timing==[0.0,8.8,24.0,78.5]
    r=(OLD/'once.sh').read_bytes()
    assert sha(r)=='354f03203aa1c7f57be7cc069fd94576f220fd59efd3ae5c6de466adda252189'
    s=(OLD/'touch.mjs').read_text()
    assert sha(s.encode())=='1c870693a0d44e23ee7248e9d9fa33e8bcb872fff46557fe3e003f25790a80ff'
    proof=json.loads((M/'isolated/web1/proof.json').read_bytes())
    assert proof['source']=='8b7396bb30e449b3fdefc0d3b15ec060dfff3b54a83808c0c7313fdd9ae982b5'
    s=change(s,source['manifest'],proof['manifest'])
    s=change(s,'8043d952d7e8f9cc781fc7dd9b6d1f5be2808c005354d3cf2b5096fd4d4e46e3',proof['launcher'])
    s=change(s,'const rows=[],events=[],points={}','const rows=[],events=[],points={},pictures={}')
    s=change(s,'const {p,anim,age,busy,grounded,renderer,charge}', 'const {p,anim,age,busy,grounded,renderer,charge,modelYaw,controlYaw,pose}')
    s=change(s,'step:snap.steps,p,anim,age,grounded,charge,','step:snap.steps,p,anim,age,grounded,charge,modelYaw,controlYaw,pose,')
    s=change(s,'    rows.push(row)', '''    rows.push(row)
    // Read two complete unedited game canvases after input. Never slow the input to fit a frame.
    if(events.some(e=>e.type==='pointerup'&&e.key==='dodge')){
      const key=anim==='dodge'&&age>=.1?'dodge':anim==='idle'&&pictures.dodge?'idle':null
      if(key&&!pictures[key])pictures[key]={step:row.step,url:canvas.toDataURL('image/png')}
    }''')
    s=change(s,'return {initial,rows,events}', 'return {initial,rows,events,pictures}')
    s=change(s,'  const t=performance.now(),schedule=[]', '''  const timing='''+json.dumps(timing)+''',points='''+json.dumps(points)+'''
  for(const [k,v] of Object.entries(points))assert.deepEqual([start.points[k].x,start.points[k].y],v)
  marks.push(['previousRelativeMs',timing])
  const t=performance.now(),schedule=[]
  const until=i=>wait(Math.max(0,timing[i]-(performance.now()-t)))''')
    for i,ms in enumerate((9,12,55),1):s=change(s,'await wait('+str(ms)+')','await until('+str(i)+')')
    s=change(s,'    const result={manifest,driver,engine,viewport', '''    for(const [k,x] of Object.entries(record.pictures||{})){
      const bytes=Buffer.from(x.url.split(',')[1],'base64')
      delete x.url
      x.sha256=sha(bytes)
      writeFileSync(join(out,k+'.png'),bytes,{flag:'wx',mode:0o600})
    }
    const result={manifest,driver,engine,viewport''')
    return r,s.encode()
if __name__=='__main__':
    r,code=prepare()
    target=M/'web-observer'
    target.mkdir()
    (target/'once.sh').write_bytes(r)
    (target/'touch.mjs').write_bytes(code)
    print('Web readback driver SHA256',sha(code),flush=True)
    assert Path(os.environ['CHROMIUM_BIN']).is_file()
    subprocess.run(['bash',target/'once.sh'],check=True)
