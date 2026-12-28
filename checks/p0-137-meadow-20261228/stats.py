"""Compare fixed input samples and continuous RAF spans without discarding unsampled frames."""
from reduce import j,sample
from pathlib import Path
import json,sys
def collect(d):
    rows=d['frames']
    points={r['point']:r for r in rows if r['point']!=None}
    assert list(points)==list(range(16))
    def sel(lo,hi):return [points[i]for i in range(lo,hi+1)]
    def span(lo,hi):return [r for r in rows if points[lo]['serial']<=r['serial']<=points[hi]['serial']]
    groups={'cold':sel(1,2),'return':sel(3,3),'repeat':sel(4,7),'hot':sel(3,7),'turn':sel(1,8),
            'walk':sel(9,15),'walkingNoCross':[p for p in sel(9,15) if not p['enter']],
            'walkingCross':[p for p in sel(9,15)if p['enter']],
            'crossTurn':[r for r in sel(1,8)if r['enter']],
            'allInputs':sel(1,15),'allTurnRAF':span(1,8),'hotRAF':span(3,7),'fullRAF':span(1,15)}
    def summarize(entries):
        stats={k:sample([row[k]for row in entries])for k in ('cbCPU','cbWall','rafNext','renderCPU','acquireCPU','residual')}
        stats['steps']=sum(r['steps']for r in entries)
        stats['solver']=sum(r['solve']for r in entries)
        stats['simSeconds']=round(stats['steps']/60,6)
        contiguous=entries[-1]['serial']-entries[0]['serial']+1==len(entries)
        stats['rate']=round(stats['simSeconds']*1000/stats['rafNext']['sum'],8) if contiguous else None
        stats['gl']={k:sum(r['gl'][k]for r in entries)for k in entries[0]['gl']}
        stats['acquired']=sum(len(r['enter'])for r in entries)
        stats['reused']=sum(int(m[2])for r in entries for m in r['enter'])
        stats['disposed']=sum(len(r['disposed'])for r in entries)
        stats['prepared']=sum(int(bool(r['stage']))for r in entries)
        stats['prepCPU']=sum(r['prepUs'][0]for r in entries)/1000
        stats['dropCPU']=round(sum(r['dropCPU'] for r in entries),3)
        stats['maxSpare']=max(len(r['spare']) for r in entries)
        stats['maxSpareBytes']=max(sum(t[2]for t in r['spare']) for r in entries)
        stats['enterUploads']=sum(n for r in entries for _,oid,_,n,_ in r['uploaded'] if oid in [m[1]for m in r['enter']])
        return stats
    return {k:summarize(v)for k,v in groups.items()}
def report(a,b):
    first=collect(a);nextRun=collect(b)
    flags=[]
    for k in ['cold','hot','repeat','turn','walk','walkingNoCross','walkingCross','allInputs','allTurnRAF','hotRAF','fullRAF']:
        for t in ['cbCPU','cbWall','rafNext','renderCPU']:
            for metric in ['p95','max']:
                if nextRun[k][t][metric]>first[k][t][metric]:flags.append(k+'.'+t+'.'+metric)
    if not nextRun['hot']['reused'] or nextRun['hot']['acquireCPU']['sum']>=first['hot']['acquireCPU']['sum']:flags.append('noBenefit')
    for k in ['hotRAF','allTurnRAF','walk','fullRAF']:
        if nextRun[k]['rate']<first[k]['rate']:flags.append(k+'.rate')
    return {'A':first,'B':nextRun,'regressions':flags,'status':'HOLD' if flags else 'REVIEW'}
if __name__=='__main__':
    c=Path(__file__).resolve().parent
    print(json.dumps(report(j(c/'trackA.json'),j(c/'trackB.json')),separators=(',',':')))

