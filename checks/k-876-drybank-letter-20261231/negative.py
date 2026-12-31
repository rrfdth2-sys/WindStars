"""Offline negative controls on disposable copies of the test receipt. No game, storage or network access."""
from audit import check,here,lzma,json,pack,sha

def run():
    src=here/'cpu'/'receipt.json.xz'
    raw=src.read_bytes()
    reference=json.loads(lzma.decompress(raw))
    original=check(reference)
    assert original['rewardTransitions']==1
    def reject(title,path,where,change):
        files=reference.copy()
        rows=list(map(json.loads,files[path].splitlines()))
        row,=[x for x in rows if where(x)]
        change(row)
        files[path]=''.join(json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n'for v in rows)
        assert files[path]!=reference[path]
        try:check(files)
        except AssertionError:print('Rejected:',title)
        else:raise RuntimeError('Accepted invalid evidence: '+title)
    reject('reward out of range','earn/orders.jsonl',lambda x:x['stage']=='negative',
           lambda row:row.update(notices=['unexpected grant']))
    reject('missing item at first acquisition','earn/stores.jsonl',lambda x:x['n']==581,
           lambda row:row['slot']['counts'].update(items=0))
    reject('duplicate on revisit','earn/journal.jsonl',lambda x:x['name']=='read-again',
           lambda row:row['slot']['counts'].update(quests=2))
    reject('profile substituted at second start','restart/stores.jsonl',lambda x:x['type']=='open',
           lambda row:row['file'].update(sha256='0'*64))
    reject('missing task after restart','restart/stores.jsonl',lambda x:x['n']==0 and x['type']=='setItem',
           lambda row:row['slot']['fields'].update(quests=sha(pack([]))))
    reject('new claim prompt after restart','restart/orders.jsonl',lambda x:x['stage']=='down',
           lambda row:row.update(prompt='收取旅人的信'))
    reject('compatibility mirror changed','restart/stores.jsonl',lambda x:x['type']=='close',
           lambda row:row['keys'][1][2].update(sha256='0'*64))
    reject('unearned transfer during restart','restart/orders.jsonl',lambda x:x['stage']=='open',
           lambda row:row.update(stage='map'))
    assert src.read_bytes()==raw
    print('Verified eight offline negative controls.')
if __name__=='__main__':run()
