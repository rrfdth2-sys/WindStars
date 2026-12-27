"""Re-run the original frame, transfer and rim checks with the new range, controls and timing checks."""
from pathlib import Path
from hashlib import sha256
from tempfile import TemporaryDirectory
import json,subprocess,sys,os
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
def one(s,a,b):
    assert s.count(a)==1,a
    return s.replace(a,b)
def sha(b):return sha256(b).hexdigest()
def pin(p,wanted):
    b=p.read_bytes()
    assert sha(b)==wanted,p.name
    return b.decode()
def generate(up,t):
    assert pin(up/'geometry.json','f03c5f0de21eb08ab9885066326968404629f603d793b13f4e8b0e78cf15b652')
    (t/'geometry.json').write_bytes((up/'geometry.json').read_bytes())
    (t/'rim.py').write_text(pin(up/'rim.py','4bbc3cc85b024510df6689cb00c59c191d66d24386244c6f197ff5ac5c4b5319'))
    src=pin(up/'verify-touch.mjs','2daa640c0090f0c80dbb9084683d5661eb6393e3a7bcd645a5f134cbf5ffe1f2')
    for old,new in [
        ('cb05b8750c82b1ffe8fa986e4dfd3ae4fca1c7ba7528c4f409b94e5bac011ff1','2e8cc1ef5b3c5b629ae641b0e57fe12947c57be66a69c1536a778d50286117fe'),
        ('ce4df0b6fb2844ffc97d6037616c00df4b778c2e468402d2e438295154e63d58','1ff3ad1f1aaca6099be3cc66f4819f18a3c79f7580140de3cbb007c30052783b'),
        ('89974bbb809b5a5fbadf8421e2f61ff09eaca0cbc83dd7534006d98bef94acbc','72247a45f9129cc4b2c8b03d7efefad7f20bdf9a6e2b2ad8437164a2f9233369'),
        ('assert(Object.keys(w.images).length===5&&!w.imageErrors?.length)',"assert.deepEqual(Object.keys(w.images).sort(),['away','board','exit','landed','refused','stopped']);assert(!w.imageErrors?.length)"),
        ('station>=80.76&&station<=81.04','station>=78.32&&station<80.76'),
        ('refused.train[1]<80.76','refused.train[1]>77&&refused.train[1]<78.32'),
        ('w.distance>2.4','w.distance>=2.95&&w.distance<3.35'),
        ('const reboardDistance=distance(out.foot,ret.foot)',r"""const reboardDistance=distance(out.foot,ret.foot)
 assert(src.uiBytes===435&&w.uiCSS===src.uiCSS&&src.uiCSS==='b99270039b3c72021364d5f138268beae98242d75c7ad03ae82980d6c664cfcd')
 assert(w.web==='74ce97c5740d7641d5bda2ae892602940b5b1a0dea4cf8eccfed16569f2ae3aa')
 assert(w.source==='7e69463e4a0c7ab71e27ba3a51b743bebb2dbf6c3589ef5ef1ba20689d10aa3c')
 assert(w.session.starts===1&&w.session.peersAtLaunch===0&&!w.session.code)
 assert.deepEqual(src.contentChanges,['assets/m02-dual-entry.js'])
 assert.deepEqual(Object.keys(src.changedSource).sort(),['src/cartography/m02-dry-step.ts','src/cartography/m02-world-ride.ts','tools/m04-69.mjs'])
 assert.equal(src.changedSource['src/cartography/m02-world-ride.ts'],'02fe34eb2b2f3a44a85727c8a92c178fb01b1ff18aea5bcc3b07bbbde0d65233')
 const labelData=load('labels.json')
 assert.equal(createHash('sha256').update(labelData).digest('hex'),w.labelHash)
 const {labels,layouts}=JSON.parse(labelData)
 const text=q=>labels[q.shown]?.[0]??''
 const layout=q=>layouts[labels[q.shown][1]]
 const box=(r,b)=>r[0]>=b[0]-1&&r[1]>=b[1]-1&&r[2]<=b[2]+1&&r[3]<=b[3]+1&&r[2]>r[0]&&r[3]>r[1]
 const view=[0,0,844,390]
 const visible=(q,key)=>{
   assert(q&&q.shown>0)
   const h=layout(q)
   assert(h.visible&&h.lines>=1&&box(h.rect,view)&&box(h.ink,h.rect)&&h.color!==h.background)
   if(key){
     const b=h.controls[key]
     assert(b&&b.hit&&b.visible&&box(b.rect,view)&&b.rect[3]-b.rect[1]>=40)
     assert(h.rect[3]<=b.rect[1]||b.rect[3]<=h.rect[1]||h.rect[0]>=b.rect[2]||h.rect[2]<=b.rect[0])
     return b
   }
 }
 assert(rows.every((q,i)=>!q.interventions&&q.weather===0&&(!i||q.now>rows[i-1].now)))
 assert(rows.every(q=>Number.isInteger(q.shown)&&q.shown>=0&&q.shown<labels.length))
 for(const evt of w.events){
   const q=rows.find(q=>q.serial===evt.serial)
   assert.equal(evt.train[0],'m02.silver-foothills')
   if(q.shown)assert.equal(text(q),evt.text)
 }
 const point=n=>rows.find(q=>q.step===n)
 const approach=e['north-approach']
 const slow=rows.find(q=>text(q).includes('前方试停 · 请减速'))
 const cue=rows.find(q=>text(q).includes('建议制动 · 停稳再查'))
 const stopped=rows.find(q=>text(q)==='已停稳 · 点下车检查左侧干地')
 assert(slow&&cue&&stopped&&slow.step<cue.step&&cue.step<=approach.step&&approach.step<stopped.step)
 assert(slow.command==='DRIVE'&&cue.command==='DRIVE'&&cue.v>0&&stopped.v===0&&stopped.command==='PARK')
 visible(slow,'brake');visible(cue,'brake');visible(stopped,'exit');visible(point(stable.step),'exit')
 visible(point(ground.step),'board');visible(point(back.step),'board');visible(point(refused.step),'exit')
 const button=visible(point(approach.step),'brake')
 const one=(kind,key,a,b)=>{
   const inputs=w.inputs.filter(x=>x[0]>=a&&x[0]<=b&&x[1]===kind&&x[2]===key)
   assert.equal(inputs.length,1)
   const item=inputs[0];assert(item[3]&&item[4]==='touch');return item
 }
 assert(w.inputs.every((item,i)=>Number.isFinite(item[8])&&(!i||w.inputs[i-1][8]<=item[8])))
 const release=one('pointerup','forward',seat.step,stable.step)
 const down=one('pointerdown','brake',seat.step,stable.step)
 const brake=one('click','brake',seat.step,stable.step)
 assert(release[0]>=approach.step&&down[0]>=release[0]&&brake[0]>=down[0]&&brake[0]<stopped.step)
 assert(brake[8]>=down[8]&&down[8]>=release[8]&&release[8]>=approach.now)
 assert(Math.hypot(down[6]-button.center[0],down[7]-button.center[1])<=2)
 assert.deepEqual(w.inputs.filter(x=>x[1]==='pointerdown'&&x[0]<grant[0]&&x[2]!=='exit').map(x=>x[2]),['board','forward','brake','speed'])
 assert(w.inputs.filter(x=>x[1]==='click'&&x[2]==='brake').length===2)
 assert(rows.filter(q=>q.step>=cue.step&&q.step<=release[0]).every(q=>q.command==='DRIVE'&&q.v>0))
 assert(rows.filter(q=>q.step>brake[0]&&q.step<=grant[0]).every(q=>q.command==='PARK'&&q.arm==='brake'))
 const atRelease=point(release[0]),atClick=point(brake[0])
 assert(atRelease&&atClick)
 const revCue=rows.find(q=>q.step>again.step&&q.v<0&&text(q).includes('建议制动'))
 assert(revCue)
 visible(revCue,'brake')
 const normal=rows.find(q=>q.step>revCue.step&&text(q).endsWith('后退'))
 assert(normal&&drive.step-normal.step>=72)
 const reverseRelease=one('pointerup','back',again.step,refused.step)
 const reverseBrake=one('click','brake',again.step,refused.step)
 assert(reverseRelease[0]>=drive.step&&reverseBrake[0]>=reverseRelease[0])
 const negStop=e['final-park']
 assert(negStop.command==='PARK'&&negStop.reason==='BRAKE'&&!negStop.station&&negStop.train[2]===0)
 const negClick=one('click','exit',negStop.step,refused.step)
 assert(refused.busy&&!refused.board&&refused.command==='PARK'&&!refused.station)
 assert(rows.filter(q=>q.step>=negStop.step).every(q=>q.phase==='ride'&&q.busy&&!q.capsule&&!q.board&&q.v===0&&q.revision===3))
 // Recompute the untouched level-track drag and brake ramp, sampled from actual releases.
 const stop=(start,click,end)=>{
   let x=point(start).s,v=Math.abs(point(start).v),sign=Math.sign(point(start).v),error=0,count=0,zero=null
   assert(sign!==0)
   for(let n=start+1;n<=end;n++){
     const f=Math.min(1,Math.max(0,n-click)/60/.23)
     v=Math.max(0,v-(.19+.072*v+2.35*f)/60)
     x+=sign*v/60
     if(v===0)zero??=n
     const q=point(n)
     if(!q)continue
     assert(q.phase==='ride'&&q.arm===(n<=click?'coast':'brake'))
     error=Math.max(error,Math.abs(sign*v-q.v),Math.abs(x-q.s));count++
   }
   assert(zero!==null&&count>=2&&error<3e-9)
   return {start,click,zero,end,estimatedM:x,observations:count,maxResidual:error}
 }
 const forward=stop(release[0],brake[0],stopped.step),reverseCheck=stop(reverseRelease[0],reverseBrake[0],negStop.step)
 const hud=w.walkHUD
 assert(!hud.rail&&hud.runLines===1&&hud.hits===5&&hud.copyHidden&&hud.copyDisplay==='none'&&!hud.copyBoxes)
 assert(box(hud.runBox,view)&&box(hud.runInk,hud.runBox)&&hud.step>=far.step&&hud.step<back.step)
 const prompts={slowAt:slow.step,slowM:slow.s,firstCue:cue.step,firstCueM:cue.s,driverCue:approach.step,driverM:approach.train[1],
   release:release[0],brake:brake[0],brakeM:atClick.s,brakeClickMS:brake[8]-approach.now,simulationSeconds:(brake[0]-approach.step)/60,
   firstReady:stopped.step,exitClick:grant[0],reverseCue:revCue.step,reversePlain:normal.step,negativeClick:negClick[0],
   slowFrames:rows.filter(q=>q.step<=release[0]&&text(q).includes('前方试停')).length,
   cueFrames:rows.filter(q=>q.step<=brake[0]&&text(q).includes('建议制动')).length}
 const hMax=Math.max(...feet.map(q=>Math.hypot(q.x-ground.actor[0],q.z-ground.actor[2])))
 assert(w.farHorizontal>=2.90&&hMax>=w.farHorizontal-1e-6&&hMax<3.35)
 assert(Math.max(...feet.slice(1).map((q,i)=>distance(xyz(q),xyz(feet[i]))))<.45)
 assert(feet.some(q=>!q.board&&!q.carActive))
 const physics={forward,reverse:reverseCheck}"""),
        ('station,parkedFrames:atRest.length','station,prompts,physics,hMax,parkedFrames:atRest.length')
    ]:src=one(src,old,new)
    (t/'verify-touch.mjs').write_text(src)
    negative=pin(up/'negative-touch.mjs','04df57e77909b3f07c69384f5c15815a639283916677d5ad8b106de5e6f428c7')
    negative+="""
trial('Missing walking CSS',w=>w.uiCSS='missing')
trial('Stale copy button',w=>w.walkHUD.copyBoxes++)
trial('Hidden brake cue',table(q=>+q.step===JSON.parse(original('touch.json')).events.find(e=>e.name==='north-approach').step,'shown','0'))
trial('Wrong target',w=>w.inputs.find(x=>x[1]==='pointerdown'&&x[2]==='brake')[6]+=75)
trial('Early brake click',w=>w.inputs.find(x=>x[1]==='click'&&x[2]==='brake')[0]=0)
trial('Wrong damping',table(q=>q.arm==='coast'&&+q.v>2.5&&+q.s>76,'v','1.2'))
trial('Second session',w=>w.session.starts++)
trial('Changed train id',w=>w.events.find(e=>e.name==='ground').train[0]='other')
trial('Missing refusal',w=>w.events.find(e=>e.name==='adjacent-refused').text='')
trial('Altered weather reading',table(q=>q.phase==='exit','weather','2'))
"""
    (t/'negative-touch.mjs').write_text(negative)
def run(up,data,mode):
    assert mode in ('check','record','syntax')
    with TemporaryDirectory(prefix='ws103-touch-check-') as name:
        t=Path(name);generate(up,t)
        for k in ['verify-touch.mjs','negative-touch.mjs']:subprocess.run(['node','--check',t/k],check=True)
        if mode=='syntax':return
        for k in ['build.json','drivers.json','touch.json','labels.json',*[p.name for p in data.glob('touch-*.tsv')]]:
            src=here if k=='build.json' else data
            (t/k).write_bytes((src/k).read_bytes())
        check=json.loads(subprocess.check_output(['node',t/'verify-touch.mjs']))
        rim=json.loads(subprocess.check_output([sys.executable,'-B',t/'rim.py']))
        neg=subprocess.check_output(['node',t/'negative-touch.mjs']).decode().splitlines()
        assert neg[0]=='Original ACCEPTED' and all(s.endswith(' REJECTED') for s in neg[1:])
        assert abs(check['out']['profileMinRimGapMM']-rim['outMM'])<1e-4
        assert abs(check['ret']['profileMinRimGapMM']-rim['backMM'])<1e-4
        result=dict(status='PASS',**check,secondMethod=rim,rejected=neg[1:])
        if mode=='record':
            with (data/'audit.json').open('x') as f:json.dump(result,f,ensure_ascii=False,indent=2);f.write('\n')
        else:assert result==json.loads((data/'audit.json').read_text())
        print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=='__main__':
    up=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else here.parent/'unified-101-stop55-20261227'
    data=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else here
    run(up,data,sys.argv[3] if len(sys.argv)>3 else 'check')
