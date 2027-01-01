"""Separate browser evidence from call order and CPU list counts. No game execution."""
from pathlib import Path
from collections import Counter
import base64,gzip,json,hashlib,sys,io,zipfile
assertions=__debug__
if not assertions:raise RuntimeError('run with assertions')
root=Path(__file__).resolve().parent
web=root.parent/'p0-876-drybank-board-web-20270101'
old=root.parent/'p0-876-drybank-board-mounts-20270101'
stage=Path(sys.argv[1]) if len(sys.argv)>1 else None
sha=lambda b:hashlib.sha256(b).hexdigest()
def ref(local,path,check):
    b=((stage/local) if stage else path).read_bytes()
    assert sha(b)==check
    return json.loads(gzip.decompress(base64.decodebytes(b)))
trace=ref('old-web.gz.b64',web/'chromium.gz.b64','7d657ba8d3b90df3815a6fb5c8421c11e1e97438fd3fba038905b0fa80817d30')
cpu=ref('old-turn.gz.b64',old/'turn.json.gz.b64','e3f50780cdbcb061158a3ff4e3f0241d87072937a5ddc0884c78794f611c1e5f')
m=json.loads(trace['run/meta.json']);lines=trace['run/web.jsonl']
assert sha(lines.encode())==m['rawHash']
raw=list(map(json.loads,lines.splitlines()))
by=lambda k:[e for e in raw if e['kind']==k]
perf=lambda k:sorted([e for e in by('perf')if e['type']==k],key=lambda x:x['start'])
assert by('loadedJS')[0]['sha']==m['flags']['served']=='e34639ab891192c0a9ebbb4b6a3b4c5bdb5e933b5281803bdf3acddd602103d7'
ready=m['navReady'];w=by('witness')
assert len(by('ready'))==1 and by('ready')[0]['at']==ready and w[-1]['tag']=='finish'
lt=perf('longtask');af=perf('long-animation-frame')
t=max(lt,key=lambda v:v['duration']);frame=max(af,key=lambda v:v['duration'])
def end(x):return x['start']+x['duration']
def cut(x):return {k:round(v,3) for k,v in dict(**x,end=end(x)).items() if k in ('start','duration','end','renderStart','blocked')}
adjacent=[v for v in lt if frame['start']<=v['start']<end(frame)]
assert len(adjacent)==2 and adjacent[-1]==t
prev,peak=adjacent
assert 0<=frame['renderStart']-peak['start']<1 and abs(end(frame)-end(peak))<1
nextTask=lt[lt.index(t)+1]
assert end(t)<=nextTask['start']<end(nextTask)<=ready
owner=next(x for x in lt if x['start']<=w[0]['t']<w[-1]['t']<=end(x))
assert owner!=t and w[-1]['t']<t['start']<ready
observed=by('frame')[0]
assert observed['at']>ready and observed['step']==18
def dist(a,b):return round(b-a,3)
evidence=dict(clock='performance.now, ms, recorded B only',browser=m['version'],renderer=m['setup']['renderer'],
    execution=m['flags']['served'],mountEnd=w[-1]['t'],mountTask=cut(owner),
    gapBeforePeak=dist(w[-1]['t'],t['start']),peakLoaf=cut(frame),tasksStartingInLoaf=list(map(cut,adjacent)),
    renderStartMinusPeakStart=dist(t['start'],frame['renderStart']),loafEndMinusPeakEnd=dist(end(t),end(frame)),
    loafRenderPhase=dist(frame['renderStart'],end(frame)),nextTask=cut(nextTask),ready=ready,
    readyMinusPeakEnd=dist(end(t),ready),unassignedGapAfterNextTask=dist(end(nextTask),ready),
    firstPostReadySample={k:observed[k] for k in ['at','step','size','renderer']},
    longTaskFields=sorted(t),loafFields=sorted(frame),perfTypes=dict(Counter(v['type'] for v in by('perf'))),
    absent=['task JS stacks','LoAF scripts','per-call timestamps','WebGL compile/upload counts and durations',
            'GPU/compositor timing','rasterized first frame pass counts'])
assert 'scripts' not in frame and 'attribution' not in t
native={}
for key,q in cpu.items():
    a=json.loads(q);v=a['frames'][0];marks={p[0]:p[1] for p in a['labels']}
    assert v['steps']==6 and v['quality']==2 and v['size']==[1280,720]
    assert [sum(e[i] for e in v['passes'].values()) for i in [0,1]]==[v['renderer']['calls'],v['renderer']['triangles']]
    assert all(e[2]==0 for e in v['passes'].values())
    native[key]=dict(mode=a['mode'],passes=v['passes'],renderer=v['renderer'],firstRAFtoReturnMs=dist(marks['firstRAF'],marks['firstReturn']))
assert len(native)==3 and len(set(json.dumps(v['passes'])for v in native.values()))==1
if len(sys.argv)==3:
    archive=Path(sys.argv[2]);stamp=json.loads((root/'stock.json').read_bytes())
    with archive.open('rb') as h:assert hashlib.file_digest(h,'sha256').hexdigest()==stamp['stockZip']
    z=zipfile.ZipFile(archive);pref=archive.stem+'/web/assets/'
    inp={k:z.read(pref+k).decode()for k in ['index-xSwoJ4VJ.js','three-Bm3G5O4Q.js','p0-warm59-BAq2iGwY.js']}
    js=inp['index-xSwoJ4VJ.js']
    assert sha(js.encode())==stamp['staged']['assets/index-xSwoJ4VJ.js'][1]
    sequences=[('boot',['new Ip(','.installTerrain59(i,d,a),requestAnimationFrame(z5)']),
      ('firstRender',['v.simBegin()','v.fixed(),La(a1)','v.simEnd()','za(nl);','_.hasLocalMarker(R,Sl)','_.update(R,Sl,P.swim,_l)',
         'v.renderBegin()','M.reflect(i,a,','i.render(d,a)','J.active()&&J.observe','h>=2&&L.apply(i,','v.end(O)','L5&&(L5=!1,Sa()']),
      ('finish',['async function Sa(){await l2.confirm()', 'zl("loading")?.remove()', '.armSealedCells(x,s),document.body.dataset.ready="1"', 'queueSurface59('])]
    chain={}
    for name,marks in sequences:
        at=-1;locations=[]
        for p in marks:
            at=js.index(p,at+1);locations.append(at)
        chain[name]=locations
    stats={k:{v:s.count(v) for v in ['.compile(','.compileAsync(','.initTexture(','.initRenderTarget(','texImage2D','shaderSource(','linkProgram(','readPixels(']} for k,s in inp.items()}
    assert not any(stats['index-xSwoJ4VJ.js'].values())and stats['p0-warm59-BAq2iGwY.js']['.compile(']==1
    static=dict(tokenCountsOnly=stats,stockUnicodePositions=chain,sha256={k:sha(v.encode())for k,v in inp.items()})
else:static=json.loads((root/'startup.json').read_bytes())['static']
body=dict(web=evidence,nativeLists1280x720NoGPU=native,static=static)
if len(sys.argv)==3:print(json.dumps(body,indent=1))
else:
    assert body==json.loads((root/'startup.json').read_bytes())
    print('Verified browser time window and separate native lists. No attribution to a GPU call.')
