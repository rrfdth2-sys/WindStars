"""Recompute wall clock, render-main CPU and named waits separately, in microseconds."""
import math,statistics,collections
def stats(s):
    s=sorted(s)
    return [round(statistics.median(s),3),s[math.ceil(.95*len(s))-1],s[-1],sum(s)]
def overlap(a,b,x,y):return max(0,min(b,y)-max(a,x))
def union(ranges):
    out=[]
    for a,b in sorted(ranges):
        if a>=b:continue
        if not out or a>out[-1][1]:out.append([a,b])
        else:out[-1][1]=max(out[-1][1],b)
    return out
def ranges(f):
    pairs={'cb':('@start','@end'),'pre':('@start','mirror.start'),'render':('mirror.start','grade.end'),
           'grade':('grade.start','grade.end'),'handoff':('mirror.end','main.start'),
           'toGrade':('main.end','grade.start'),'tail':('grade.end','@end')}
    for lane in ['mirror','main']:
        pairs[lane]=[lane+'.start',lane+'.end']
        if lane+'Data' not in f:continue
        for phase,a,b in [('enter','start','matrix'),('matrix','matrix','matEnd'),('prepare','matEnd','project'),
                          ('project','project','projectEnd'),('finish','projectEnd','sort'),('sort','sort','sortEnd'),
                          ('background','sortEnd','shadow'),('shadow','shadow','shadowEnd'),('color','shadowEnd','end')]:
            pairs[lane+'.'+phase]=[lane+'.'+a,lane+'.'+b]
    return pairs
def spans(f,waits):
    marks={**f['clock'],'@start':[0,0],'@end':f['callback']}
    def time(a,b):
        x,c=marks[a];y,d=marks[b]
        assert 0<=x<=y and 0<=c<=d
        return [y-x,d-c,sum(overlap(x+f['start'],y+f['start'],p,q)for p,q in waits)]
    return {k:time(*vals)for k,vals in ranges(f).items()}
def select(d):
    fs=d['frames']
    turn=[f for f in fs if f['point'] and f['point']<=8]
    walk=[f for f in fs if f['walk']]
    return dict(full=fs,turn=turn,walk=walk,allTurn=[f for f in fs if f['i']<=turn[-1]['i']],
                crossing=[f for f in turn if f['point'] in (3,5,7)])
def throughput(fs):
    steps=sum(f['meter']['steps'] for f in fs);elapsed=sum(f['rafNext'] for f in fs)
    contiguous=fs[-1]['i']-fs[0]['i']+1==len(fs)
    return dict(n=len(fs),steps=steps,solver=sum(f['meter']['solverCalls'] for f in fs),
        raf=stats(f['rafNext']for f in fs),actualEntry=stats(f['nextStart']for f in fs if f['nextStart'] is not None),
        rate=round(steps*1e6/60/elapsed,8)if contiguous else None)
def summary(d):
    ww=union((w[0],w[0]+w[1])for w in d['waits'])
    hasGPU=d['mode']!='control'
    allFrames=d['frames']
    def group(fs):
        stages=[spans(f,ww) for f in fs]
        keys=stages[0].keys() if fs==allFrames else ['cb','render','mirror','main']+(['main.shadow','main.color','mirror.color','main.project','main.matrix','main.sort']if hasGPU else [])
        s={k:[stats(r[k][a]for r in stages) for a in range(3 if hasGPU else 2)]for k in keys}
        times=throughput(fs)
        times.update(stages=s,sim=stats(f['game']['sim']for f in fs),programs=sorted(set(f['meter']['programs']for f in fs)))
        if hasGPU:
            times['shadow']=[sum(f['mainData']['work'][i]for f in fs)for i in [0,1]]
            times['coveredPct']=round(100*s['render'][2][3]/s['render'][0][3],4)
        return times
    result={label:group(fs)for label,fs in select(d).items()}
    if hasGPU:
        def describe(ws):
            return dict(count=len(ws),wall=sum(w[1]for w in ws),cpu=sum(w[2]for w in ws),
                        lt1ms=sum(w[1]<1000 for w in ws),ge1s=sum(w[1]>=1000000 for w in ws))
        result['wait']={'all':describe(d['waits'])}
        for k in ('space','sync','other'):
            result['wait'][k]=describe([w for w in d['waits']if w[3]==k])
        for k in ('program','shader',None):
            result['wait'][k or 'otherSync']=describe([w for w in d['waits']if w[3]=='sync' and w[4]==k])
        result['overlap']={}
        for k in ('MakeCurrent','RunTask','OnAsyncFlush','OnDestroySharedImage'):
            spansGPU=union((w[0],w[0]+w[1])for w in d['service'] if w[3]==k)
            result['overlap'][k]=sum(overlap(a,b,x,y) for a,b in spansGPU for x,y in ww)
        result['serviceCPU']={key:round(1e6*ticks/((hi-lo)*d['host']['hz']),4)for key,(lo,hi,n,ticks,gap) in d['host']['spans'].items()}
        result['shadowMotion']=dict(
            sameMap=sum(f['mainData']['map'][2]for f in allFrames),
            lightMoved=sum(f['mainData']['lightMoved']is True for f in allFrames),
            shadowCalls=sorted(set(f['mainData']['work'][0] for f in allFrames)))
    if d['mode']=='detail':
        groups={}
        for f in allFrames:
            for kind,v in f['detail']['groups'].items():
                acc=groups.setdefault(kind,[0]*10)
                for i,n in enumerate(v):acc[i]+=n
        result['drawGroups']=groups
        result['stamped']=sum(len(f['detail']['stamped'])for f in allFrames)
        result['longestShadowDraw']=max(([f['i']]+f['detail']['max'] for f in allFrames),key=lambda a:a[-1])
        result['topStamps']=sorted(([f['i'],*entry,*[v-u for u,v in zip(f['clock']['main.draw'+str(entry[0])],f['clock']['main.done'+str(entry[0])])]]
             for f in allFrames for entry in f['detail']['stamped']),key=lambda a:a[-2],reverse=True)[:5]
    return result
def frameTable(d):
    import csv,io
    b=io.StringIO()
    keys=['cb','render','mirror','main','grade']
    measured=d['mode']!='control'
    if measured:
        keys+=[k+'.'+s for k in ('mirror','main')for s in ('matrix','prepare','project','sort','shadow','color')]
    w=csv.writer(b,lineterminator='\n')
    w.writerow(['serial','input','dragPX','W','startUs','nextRafUs','nextEntryUs','fixed','steps','solverCalls','simUs','draw','triangles','shadowCalls','shadowTriangles']
       +[k+'.'+m+'Us' for k in keys for m in (['wall','cpu','wait']if measured else ['wall','cpu'])])
    waits=union((x[0],x[0]+x[1])for x in d['waits'])
    for f in d['frames']:
        m=f['meter'];s=spans(f,waits)
        w.writerow([f['i'],f['point'],f['offset'],f['walk'],f['start'],f['rafNext'],f['nextStart'],m['fixed'],m['steps'],m['solverCalls'],f['game']['sim'],m['draw'],m['tri'],
                   *f.get('mainData',{}).get('work',[None,None])]+[v for k in keys for v in s[k][:(3 if measured else 2)]])
    return b.getvalue()
if __name__=='__main__':
    from pathlib import Path
    import json,sys
    for p in map(Path,sys.argv[1:]):
        d=json.loads(p.read_bytes())
        p.with_suffix('.csv').write_text(frameTable(d))
        p.with_suffix('.stats.json').write_text(json.dumps(summary(d),separators=(',',':'))+'\n')
