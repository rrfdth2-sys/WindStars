"""Verify a versioned private download and repeat the delta derivation against a second reconstructed A06."""
from common import *
from derive import derive
from compose import make
from package import contents,verify,check_game
def main(first,local,copy,base,previous,second,actual,control,audit,where,downloads):
 assert not where.exists()and where.resolve()==where
 rec=load(HERE/'package.json')
 assert local.name==copy.name==NAME+'.zip'==rec['name'] and not local.samefile(copy)
 assert h(copy)==h(local)==rec['sha256']=='e4f13621c08c1b26c3420956e1de42e6b1ee0f8f548a484a3b559603808838b5'
 assert copy.stat().st_size==local.stat().st_size==rec['bytes']==96220 and copy.read_bytes()==local.read_bytes()
 for name in ['user.library-file-id','user.library-file-version']:
  val=os.getxattr(copy,name);assert val and val==os.getxattr(local,name)
  if name.endswith('version'):assert val==b'0'
 archived=verify(copy,rec['files']['SHA256SUMS'])
 assert manifest(archived)==rec['body']and inv(archived)==rec['files']and archived==contents(first)
 where.mkdir()
 rebuilt=where/'新文件夹 QA + 877'
 derive(base,previous,second,actual,control,rebuilt)
 make(rebuilt,audit,second/'android-kit/reader')
 assert contents(rebuilt)==archived
 for key in ('entry.json','derived.json'):
  assert h(rebuilt/key)==h(HERE/key)==h(first/key)
 game=rebuilt/PARENT
 assert tree(game)==tree(first/PARENT)
 assert all(not (first/PARENT/p).samefile(game/p)for p in prod(base))
 diag=rebuilt/NAME
 diag.rename(rebuilt/'rebuilt-delta-only')
 for k,b in archived.items():put(diag/safe(k),b)
 assert tree(diag)==archived
 run(diag,'sha256sum','--strict','--check','--quiet','SHA256SUMS')
 assert check_game(game,diag)==rec['cleanAndTrace']
 assert not (rebuilt/'.local').exists()and not (rebuilt/'Downloads').exists()
 cold=rebuilt/'cold-home';cold.mkdir()
 run(rebuilt,'node',HERE/'mock-boot.mjs',diag,cold,extra={'HOME':str(cold)})
 assert h(cold/'mock.json')==h(HERE/'mock.json')
 receipt=load(HERE/'dom.json')
 fixtures=sorted(downloads.glob('WindStars-Frame-*.json'))
 assert len(fixtures)==2 and all(h(p)==receipt['record']['rawSha256']for p in fixtures)
 parsed=json.loads(run(diag,'node','read-trace.mjs',fixtures[0],code=2).stdout)
 assert parsed['inputSHA256']==receipt['record']['rawSha256']and parsed['issues']==receipt['exitChecks']['issueList']
 assert parsed['status']=='HOLD'and parsed['gameplayIntervals']is None and parsed['simulatedPerElapsedSecond']is None
 assert tree(diag)==archived and tree(game)==prod(base)
 assert h(local)==h(copy)==rec['sha256']and h(previous)==W01 and h(base)==PZIP
 save(HERE/'readback.json',dict(version=0,versionAttributesAgree=True,sameBytes=True,separateArchiveInodes=True,
  bytes=copy.stat().st_size,sha256=h(copy),members=len(archived),body=manifest(archived),player=PZIP,
  playerMemberFilesCompared=123,hashesRechecked=True,inputInodesDistinct=True,originalsUnmodified=True,
  source=SOURCE,trace=rec['web'],readerSHA=h(diag/'read-trace.mjs'),routeSHA=h(cold/'mock.json'),
  independentObserver=A06,independentSourceRebuildMatchesDelta=True,
  archiveInFreshFolder=True,nonAsciiAndSpaces=True,verifiedOriginalAndSidecar=True,
  mathFixtureExcluded=True,actualDOMRecord=parsed['inputSHA256'],actualDOMStatus=parsed['status'],
  actualWindows='NOT RUN',fullGame='NOT RUN',hardwareFPS=None,apk=False))
 print('Independent library return, repeated build, adjacent player and JSON reader verified. No Windows or GPU run.')
if __name__=='__main__':main(*map(Path,sys.argv[1:]))
