"""Independent verification using only the compact archived evidence and the previous reference."""
import base64,gzip,hashlib,json,pathlib,re,sys
if not __debug__:raise RuntimeError('use assertions')
P=pathlib.Path(__file__).resolve().parent
prev=P.parent/'p0-876-drybank-board-mounts-20270101'
stamp=prev/'raw.json.gz.b64'
h=lambda data:hashlib.sha256(data).hexdigest()
fmt=lambda obj:json.dumps(obj,ensure_ascii=False,indent=1)+'\n'
unpack=lambda data:json.loads(gzip.decompress(base64.decodebytes(data)))
assert h(stamp.read_bytes())=='6b24f1dfa1cc747694bbbc061b084dd4e7c6047a1bd0cf06d363afdfea34d6a5'
ref=json.loads(unpack(stamp.read_bytes())['released-generate'])['guideData']
appearance=[{k:v for k,v in r.items()if k!='image'}for r in ref['graphics']]
I=json.loads((P/'integrity.json').read_bytes())
build=json.loads((prev/'build.json').read_bytes())
assert I['base']['served']==build['original']==I['boards']['original']
assert I['boards']['served']==build['candidate'] and I['before']==I['after']=='OK 101 '+build['manifest']
assert I['equalFiles']==100 and I['changed']==['assets/index-xSwoJ4VJ.js']
assert len(I['rejects'])==8 and I['offVariants']==7
pack=len(sys.argv)==3 and sys.argv[1]=='--collect'
assert pack or len(sys.argv)==1
data=pathlib.Path(sys.argv[2]) if pack else None
def container(name,files):
    target=P/(name+'.gz.b64')
    if pack:
        payload={k:(data/k).read_text() for k in files}
        body=json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode()
        target.write_bytes(base64.encodebytes(gzip.compress(body,compresslevel=9,mtime=0)))
    raw=unpack(target.read_bytes())
    for text in raw.values():
        assert not re.search(r'/home/|/workspace|/mnt/|libfile[_]|BEGIN\s+[^\n]*PRIVATE',text)
    return raw
def evaluate(notes):
    of=lambda k:[q for q in notes if q['tag']==k and 'error' not in q]
    a=of('stamp');c=of('choice');p=of('panel');end=of('finish')
    digest=len(a)==1 and a[0]['actual']==a[0]['expected']==ref['stamp']['key'] and a[0]['bytes']==ref['stamp']['bytes']
    complete=len(c)==6 and [v['record']for v in c]==ref['records'] and all(v['count']==6 and v['owned']and v['same']for v in c)
    graphics=len(p)==len(appearance)and [r['graphics']for r in p]==appearance
    initial=len(end)==1 and end[0]['hidden'] and end[0]['count']==5 and end[0]['signs']
    checks={'matchingInput':digest,'allSixDecisions':complete,'graphicsWithoutFontRaster':graphics,'fiveInitiallyHidden':initial,
        'sixGetsZeroRays':len(of('get'))==6 and not of('ray'),'noErrors':not any(q.get('error')for q in notes)}
    return dict(checks=checks,passed=all(checks.values()),gets=len(of('get')),rays=len(of('ray')),panels=len(p),choices=len(c))
raw=container('locations',['v8.json','v8-empty.json'])
test,control=[json.loads(raw[k])for k in ('v8.json','v8-empty.json')]
assert test['sha']==control['sha']==build['candidate']
positive=evaluate(test['checks']);negative=evaluate(control['checks'])
assert positive['passed'] and not negative['passed'] and not negative['checks']['matchingInput']
assert negative['rays']==216 and negative['panels']==negative['gets']==control['copyCount']==0
assert all(o['count'] is None and not o['owned'] for o in control['checks']if o['tag']=='choice')
result={'prior':build['candidate'],'V8Only':{'observed':positive,'emptyGeometryCopy':negative}}
leaseFile=P/'lease.json'
if pack:
    leaseFile.write_bytes((data/'run'/'lease.json').read_bytes())
lease=json.loads(leaseFile.read_bytes())
assert lease['driver']==h((P/'game.mjs').read_bytes())and lease['integrity']==h((P/'integrity.json').read_bytes())
assert lease['attempts']<=1
if not lease['ran']:
    result.update(web='NOT RUN',reason=lease['status'],decision='HOLD / OFF')
else:
    assert lease['attempts']==1 and lease['exclusive'] and lease['released']
    raw=container('chromium',['run/meta.json','run/web.jsonl'])
    m=json.loads(raw['run/meta.json']);stream=raw['run/web.jsonl']
    assert h(stream.encode())==m['rawHash']
    rows=[json.loads(k)for k in stream.splitlines()]
    by=lambda k:[v for v in rows if v['kind']==k]
    signal=evaluate(by('witness'))
    captures=m['shots']
    main=by('loadedJS')
    exact=len(main)==1 and main[0]['sha']==build['candidate'] and main[0]['bytes']==I['boards']['bytes']
    phases=by('frame')
    gameFrames=[v for v in phases if v['step']>0]
    safe=all(v['pins']==[True,True]and not v['guardFallback']and not v['bypass'] and v['step']==v['solved']==v['restored']
             and v['bodies']==627 and v['vehicles']==5 and v['lifts']==2 and v['safe'] and v['bones']==65 and v['clips']==28
             and v['quality']==2 and not v['adaptive']and v['size']==[844,390] and not v['busy'] for v in gameFrames)
    perf=by('perf');ready=m.get('navReady')
    def worst(kind,field,boot):
        events=[e for e in perf if e['type']==kind and field in e and (not boot or (ready and e['start']<ready))]
        q=max(events,key=lambda n:n[field],default=None)
        if q:return {k:q[k] for k in ['start','duration','blocked'] if k in q}
    windows={k:{'task':worst('longtask','duration',boot),'animation':worst('long-animation-frame','duration',boot),
        'blocked':worst('long-animation-frame','blocked',boot)} for k,boot in [('startedBeforeReady',True),('wholeObservedPage',False)]}
    events=by('input')
    keys=[(x['key'],x['type'])for x in events if x['type']in ('keydown','keyup')]
    opening=next((x for x in events if x['type']=='keydown'and x['key']=='KeyM'),None)
    reveal=next((x for x in by('menu')if x['open']and opening and x['updated']>=opening['received']and x['title'].startswith('自由传送')),None)
    painted=next((x for x in by('menuWindow') if reveal and x['updated']==reveal['updated']and x['current']),None)
    touch=[x['key']for x in events if x['type']=='click' and x['trusted']]
    exposure={'firstKey':opening,'menuOpened':reveal,'afterTwoRafs':painted,'firstInput':[x for x in perf if x['type']=='first-input'][:2]}
    if reveal:exposure['inputToMenuMutationMs']=round(reveal['updated']-opening['stamp'],3)
    if painted:exposure['inputToNextOpportunityMs']=round(painted['next']-opening['stamp'],3)
    near=m.get('near')or{};landing=m.get('landing')or{}
    first=m.get('surface')or{}
    normal=bool(first and first['level'].startswith('L0')and first['grounded'] and abs(first['p'][2]-115)<.12)
    travelled=bool(landing and landing['grounded'] and landing['level'].startswith('L-1')and abs(landing['p'][0]+144)<.6 and landing['route'].startswith('✧ '))
    walked=bool(near and near['grounded'] and near['anim']=='idle'and near['route']=='' and -129<near['p'][0]<-121)
    controls=all((k,t)in keys for k in ['KeyD','ShiftLeft']for t in ['keydown','keyup'])and 'windstars.base.strata.crystal'in touch
    safeExit=m.get('closed')and m.get('pageClosed')and not m.get('held') and not m['errors'] and not m.get('launcherErrors')and lease['code']==0
    graphics=bool(m.get('setup',{}).get('webgl2')and m['setup']['quality']==2 and m['setup']['size']==[844,390])
    settings=bool(m.get('fresh')and m.get('pages')==1 and m.get('flags',{}).get('servedEntries')==1)
    gates=dict(releaseBody=exact,noPause=not by('paused'),cache=signal['passed'],high=graphics,isolated=settings,
        normal=normal,landing=travelled,trusted=controls,walked=walked,guards=bool(gameFrames)and safe,closed=bool(safeExit),
        screenshot=bool(captures),stockAfter=lease.get('stockAfter')==I['before'])
    result.update(web='RUN',browser=m.get('version'),setup=m.get('setup'),gates=gates,cache=signal,navReady=ready,
        launchMs=m.get('launchMs'),windows=windows,firstInput=exposure,frameCount=len(phases),step=m.get('steps'),
        actor={k:m.get(k)for k in ['surface','landing','near','restored']},
        shots=captures,events=len(events),keySequence=keys,clicks=touch,elapsedS=lease['elapsedS'],
        decision='automated checks passed, review pixels / OFF'if all(gates.values())else'HOLD / OFF')
if pack:(P/'summary.json').write_text(fmt(result))
else:
    assert (P/'summary.json').read_text()==fmt(result)
    for line in (P/'SHA256SUMS').read_text().splitlines():
        digest,key=line.split('  ',1)
        assert pathlib.Path(key).name==key and h((P/key).read_bytes())==digest,key
print(result['decision'],result.get('gates',result.get('reason')))
