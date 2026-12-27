"""P0-89. Export only paired measurements and controls. No snapshots, models or save data."""
from pathlib import Path
import io,csv,math,json,base64,zlib,hashlib,sys
if not __debug__:raise SystemExit('assertions required')
D=Path(__file__).resolve().parent
def read(p):return json.loads(Path(p).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def packed(d):return json.dumps(d,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def save(p,d):p.write_text(json.dumps(d,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
shared='i step input phase seat ground deck cabin cap p feet hp hold brake lock door fixed blocked legs v dist s body point parts bodies actual validExtras gateLive old secure total guardEpoch solves'.split()
core='i input phase seat ground deck cabin cap hp lock door fixed blocked legs parts actual validExtras gateLive old secure total guardEpoch solves bodies'.split()
pair='active reason masked bypass restored trees checks selected cohort members live leaves woken retired scans'.split()
only='released failure coach'.split()
columns=core+['mmFwd','mmSide','dUm','speedUm','walkUm']+[k+v for v in ['83','85'] for k in pair]+only
strings={'input','phase','seat','reason83','reason85','failure'}
def put(k,v):return (v or '') if k in strings else (-1 if v is None else int(v))
def delta(raw,sign):
    # Delta-code numeric columns to keep the text packet small. Recover canonical CSV before hashing.
    values=[0]*len(columns);lines=raw.decode().splitlines()
    assert lines[0]==','.join(columns)
    stream=io.StringIO();stream.write(lines[0]+'\n')
    for line in lines[1:]:
        fields=line.split(',');assert len(fields)==len(values)
        for i,k in enumerate(columns):
            if k in strings:continue
            n=int(fields[i]);fields[i]=str(n+sign*values[i]);values[i]=n if sign<0 else int(fields[i])
        stream.write(','.join(fields)+'\n')
    return stream.getvalue().encode()
def export(a,b):
    A,B=read(a),read(b)
    assert A['status']==B['status']=='FINISHED'
    assert A['fixture']==B['fixture']=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
    assert A['version']=='83' and B['version']=='85'
    assert A['inputs']==B['inputs'] and A['moves']==B['moves']
    ident=read(D/'identity.json')
    stream=io.StringIO()
    w=csv.DictWriter(stream,fieldnames=columns,lineterminator='\n')
    w.writeheader();transcript=hashlib.sha256();idx={}
    for x,y in zip(A['marks'],B['marks'],strict=True):
        for k in ('i','name','buttons'):assert x[k]==y[k],(x['name'],k)
        name=x['name'];idx[name]=dict(step=x['i'],buttons=x['buttons'])
        for k in ['travel','legs','v','seat','s','hold','body','point','player','ground','permitted','same','donor','receiver','shaft','peakGap','queued','brake']:
            assert (x['t'] or {}).get(k)==(y['t'] or {}).get(k),(name,k)
    for u,pin in zip([A,B],ident,strict=True):
        assert u['source']==pin['source'] and u['web']==pin['web']
    prev=None
    for n,(x,y) in enumerate(zip(A['rows'],B['rows'],strict=True),1):
        for k in shared:assert x.get(k)==y.get(k),(n,k,x.get(k),y.get(k))
        assert x['i']==x['step']==x['solves']==n and not x.get('hold')
        transcript.update(packed([x.get(k) for k in shared])+b'\n')
        vals={k:put(k,x.get(k)) for k in core}
        for u,v in ((x,'83'),(y,'85')):
            for k in pair:vals[k+v]=put(k+v,u.get(k))
        for k in only:vals[k]=put(k,y.get(k))
        for k,v in zip(['mmFwd','mmSide'],x['feet'],strict=True):vals[k]=round(v*1000)
        vals['dUm']=round(x.get('dist',0)*1e6);vals['speedUm']=round(x.get('v',0)*1e6)
        vals['walkUm']=round(math.dist(x['p'],prev)*1e6) if prev and x['cap'] and x.get('seat','walk')=='walk' else 0
        prev=x['p']
        w.writerow(vals)
    raw=stream.getvalue().encode()
    (D/'paired.delta.csv.zlib.b64').write_bytes(base64.encodebytes(zlib.compress(delta(raw,-1),9)))
    h=dict(observations=n,fixture=A['fixture'],columnsCompared=shared,stateSHA256=transcript.hexdigest(),csvSHA256=sha(raw),inputs=A['inputs'],moves=A['moves'],marks=idx)
    for u in [A,B]:
        data={}
        for m in u['marks']:
            data[m['name']]={k:m['local'][k] for k in ['stepBuilds','explicit','demand','deferred','why']}
            data[m['name']].update({k:m['s'][k] for k in ['fullIndexes','live','nearby','controllers']})
        end=u['marks'][-1]
        for mark in u['marks']:
            if mark['name'] in ['home','closed','idle240','rest','reclosed']:
                data[mark['name']].update(dict(solver=[mark['solver'][k] for k in ('indexed','activated','invalidated','remaining')],
                    guard=[mark['g'][k] for k in ('vehicles','lifts','epoch','checks','plans','covered','fallbacks')],
                    dock=[mark['c'][k] for k in ('opens','closes','refusals','validations','rebinds','epoch')]))
        h[u['version']]=dict(adapter=u['adapter'],local=data,travel=end['t']['travel'],coach=end.get('b'),motion=end['m'])
    save(D/'pair.json',h)
def unpack(h):
    raw=delta(zlib.decompress(base64.b64decode((D/'paired.delta.csv.zlib.b64').read_bytes())),1)
    assert sha(raw)==h['csvSHA256']
    r=csv.DictReader(io.StringIO(raw.decode()))
    assert r.fieldnames==columns
    return [{k:(v if k in strings else int(v)) for k,v in row.items()} for row in r]
def verify(h,rows):
    n=len(rows);assert n==h['observations']
    M=h['marks'];at=lambda k:M[k]['step']
    event=lambda k:rows[at(k)-1]
    pressed=[(k[1],k[2]) for k in h['inputs'] if k[0]=='click']
    assert [k for k,v in pressed]=='passenger deploy retract sit depart return stand retract retract deploy retract'.split()
    j=0
    for v in h['inputs']:
        if v[0]=='click':
            assert v[2]==j
            continue
        key,num=v;assert num>0 and all(r['input']==key for r in rows[j:j+num])
        j+=num
    assert j==n
    for m in h['moves']:
        if m['name'] in ['aisle','window','doorway','plate','safe']:assert m['error']<135 and m['move']>150
        assert m['ground'] and m['error']<160
    dep=pressed[4][1]+1;home=at('home');closed=at('closed');again=pressed[-2][1]+1;close2=pressed[-1][1]+1
    assert closed==pressed[8][1]+1 and at('idle84')==closed+83 and at('idle240')==closed+239
    assert n==close2+83 and at('rest')==at('outside')+120 and at('again-platform')==again-1
    assert event('start')['mmFwd'] in range(-13000,-12600) and event('outside')['mmFwd'] in range(-12960,-12640)
    for name,physical,members,epoch,count in [('arrived',1,1,0,21793),('open',15,15,1,21808),('outbound',16,16,2,21809),('home',15,15,3,21808),('closed',1,1,4,21793),('reopened',15,15,5,21808),('reclosed',1,1,6,21793)]:
        r=event(name)
        assert (r['actual'],r['members85'],r['cohort85'],r['parts'])==(physical,members,epoch,count),name
    for hole in ['idle84','idle240','again-platform','reclosed']:assert M[hole]['buttons']==['deploy']
    assert not M['rest']['buttons']
    assert event('aisle')['cabin']==event('window')['cabin']==event('stood')['cabin']==1
    assert event('plate')['deck']==event('safe')['deck']==1 and event('plate')['cabin']==event('safe')['cabin']==0
    for i in (1,2):
        r=event('refusal'+str(i));assert r['blocked']==i and r['door'] and r['actual']==15
    for i,r in enumerate(rows,1):
        assert r['i']==r['solves']==i and r['old']==8 and r['secure']==1 and r['hp']==100 and r['guardEpoch']==1 and r['total']==7784 and r['bodies']==1414
        assert r['reason85']==r['failure']=='' and r['active85']==106 and r['masked85']>0 and r['bypass85']==0 and r['restored85']==i
        assert r['woken85']==r['retired85']==0
        if i<dep:
            assert r['reason83']=='' and r['active83']==106 and r['masked83']==r['masked85'] and r['bypass83']==0 and r['restored83']==i
        else:
            assert r['reason83']=='new-attachment' and r['active83']==7784 and r['masked83']==0 and r['bypass83']==i-dep+1 and r['restored83']==dep-1
            assert r['cohort83']==1 and r['members83']==15
        if dep<=i<home:
            assert r['seat']=='seated' and r['cap']==r['door']==0 and r['lock']==r['gateLive']==r['coach']==1 and r['validExtras']==14 and r['actual']==16
        if i>=home:
            assert r['gateLive']==r['lock']==r['speedUm']==0 and r['released']==1 and r['dUm']==event('home')['dUm'] and r['legs']==3
        if closed<=i<again or i>=close2:
            assert r['actual']==1 and r['validExtras']==0 and r['cap']==1 and r['seat']=='walk' and r['blocked']==2
            assert r['members85']==1 and r['live85']==r['leaves85']==r['leaves83']==r['coach']==r['door']==r['fixed']==0
        if closed<=i<=at('idle240') or i>=close2:
            assert r['parts']==21793 and r['ground']==r['deck']==1 and not r['cabin'] and r['input']==''
        if at('outside')<i<=at('rest'):assert r['ground']==r['cap']==1 and r['input']==''
    assert 56_210_000<event('home')['dUm']<56_230_000
    windows={'first84':(closed,closed+83),'first240':(closed,closed+239),'later156':(closed+84,closed+239),
       'exit':(closed+240,at('outside')),'outside120':(at('outside')+1,at('rest')),
       'approach':(at('rest')+1,again-1),'second84':(close2,n),'stand':(pressed[6][1]+1,at('stood')),
       'walkOff':(at('stood')+1,closed-1),'normalReturn':(home,closed-1)}
    result={}
    for name,(lo,hi) in windows.items():
        rr=rows[lo-1:hi];assert len(rr)==hi-lo+1
        delta=lambda k:rr[-1][k]-rows[lo-2][k]
        result[name]=dict(lo=lo,hi=hi,steps=len(rr),ground=sum(r['ground'] for r in rr),deck=sum(r['deck'] for r in rr),
            maxWalkUm=max(r['walkUm'] for r in rr),walkMm=round(sum(r['walkUm'] for r in rr)/1000),
            trees=[delta('trees'+v) for v in ('83','85')],checks=[delta('checks'+v) for v in ('83','85')],
            restored=[delta('restored'+v) for v in ('83','85')],selected85=sorted(set(r['selected85'] for r in rr)),
            mask85=sorted(set(r['masked85'] for r in rr)),parts=sorted(set(r['parts'] for r in rr)))
    assert [r['i'] for r in rows if not r['ground']]==list(range(305,326))+list(range(4744,4765))
    assert all(rows[i-1]['ground'] and rows[i-1]['cap'] for i in range(closed,at('rest')+1))
    assert all(r['parts']==21793 and r['selected85']==47 and r['checks85']>rows[r['i']-2]['checks85'] for r in rows[closed-1:again-1])
    assert [r['i'] for r in rows[closed-1:] if r['masked85']!=rows[r['i']-2]['masked85']]==[4139]
    assert h['83']['travel']==h['85']['travel'] and h['85']['travel']['motion83']['surveys']==3 and h['85']['travel']['motion83']['surveyMiss']==0
    assert h['85']['motion']['starts']==h['85']['motion']['ends']==3 and h['85']['motion']['revokes']==h['85']['motion']['refused']==0
    assert h['85']['coach']['released']==h['85']['coach']['sealed']==1 and h['85']['coach']['checks']==2205
    for v in ('83','85'):
        data=h[v]['local']
        for name,m in data.items():
            assert m['fullIndexes']==event(name)['trees'+v]==1+m['explicit']+m['stepBuilds']
            if 'guard' in m:
                assert m['guard'][:3]==[5,2,1] and m['guard'][-1]==0
                assert m['guard'][3]==event(name)['checks'+v]
                assert m['solver'][0]==9581 and m['solver'][2]==0
    data=h['85']['local']
    assert data['idle240']['solver']==[9581,3521,0,6060] and data['rest']['solver']==[9581,3541,0,6040]
    assert data['reclosed']['dock']==[2,2,2,2637,6,6]
    assert data['stood']['why']['castRayAndGetNormal']-data['home']['why']['castRayAndGetNormal']==26
    assert data['idle240']['why']['periodic']-data['safe']['why']['periodic']==4
    assert data['idle240']['explicit']-data['safe']['explicit']==1
    assert result['stand']['trees']==[28,27] and result['exit']['trees']==[314,5]
    assert result['first84']['trees']==result['second84']['trees']==[85,2] and result['first240']['trees']==[241,5]
    return result
if __name__=='__main__':
    assert len(sys.argv) in (1,3)
    if len(sys.argv)==3:export(*sys.argv[1:])
    h=read(D/'pair.json')
    results=verify(h,unpack(h))
    if len(sys.argv)==3:save(D/'windows.json',results)
    assert results==read(D/'windows.json')
    for k,d in results.items():print(k,d['steps'],'trees',d['trees'],'restored',d['restored'],'ground',d['ground'])

