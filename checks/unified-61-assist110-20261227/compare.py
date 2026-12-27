"""Check new observations against pinned 61 inputs and original 110 samples."""
from join import *
from collections import Counter
import csv
def compare():
    refs=j(receipt/'proof-inputs.json')
    assert len(refs)==11
    for item in refs:
        directory=Z if item['ref'].startswith('d4fa') else N
        if item['path'].startswith('checks/unified-108-call59-'):directory=B
        b=(directory/item['path']).read_bytes()
        assert sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==item['blob']
    def readset(p):
        rows=[]
        for k in (1,2,3):
            with (p/f'native-{k}.tsv').open() as f:rows.extend(csv.DictReader(f,delimiter='\t'))
        return rows
    old=readset(assist);new=readset(receipt);deltas=Counter()
    assert len(old)==len(new)==1429
    for x,y in zip(old,new,strict=True):
        delta=int(y.pop('n'))-int(x.pop('n'))
        assert delta==(0 if x['run']=='fast' else 433) and x==y
        deltas[delta]+=1
    assert sha(compact(old))==sha(compact(new))
    n=j(receipt/'station.json');prev=j(prior.receipt/'native.json')
    for k in ['full','brake','leave','denials']:
        item=n[k]
        item['guard']['rawResult']=prev[k]['guard']['rawResult']
        assert item==prev[k]
    save(receipt/'comparisons.json',dict(observedRows=1429,stepShift=dict(deltas),matchesAllButStep=sha(compact(new)),
        stationSections=['full','brake','leave','denials'],stationDifference='rawResult digest only',inputs=11))
if __name__=='__main__':compare()

