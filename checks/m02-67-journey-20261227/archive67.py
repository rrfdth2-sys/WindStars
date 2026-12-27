"""Collect, re-check, extend and render the single living session without driving the game."""
from verify67 import *
from measure67 import measure,exportXYZ
from report67 import report
from export67 import export
from promote67 import promote
from plot67 import svg
import shutil
def sums(d):
 paths=sorted(q for q in d.rglob('*')if q.is_file() and q.name!='SHA256SUMS')
 assert not any('local.' in q.name or q.suffix=='.pyc'for q in paths)
 (d/'SHA256SUMS').write_text(''.join(f'{sha(q.read_bytes())}  {q.relative_to(d).as_posix()}\n'for q in paths))
def make(src,geo,dest,take=None):
 dest.mkdir(mode=0o700);export(src,dest/'raw',take)
 rows,m,e=evidence(dest/'raw');a=analyse(rows,m,e)
 (dest/'audit.json').write_text(json.dumps(a,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
 exportXYZ(dest,rows,m,e,a);g=measure(dest,rows,m,geo)
 (dest/'route.svg').write_text(svg(rows,a,m))
 (dest/'README.zh-CN.md').write_text(report(rows,m,e,a,g))
 print('Audited',a['ticks'],len(a['rejected']),'negative cases',a['tide'],a['final'],flush=True)
 return a,m
def install(dest):
 a=read(dest/'audit.json');m=read(dest/'raw/run.json');n=a['ticks']
 if (here/'raw/run.json').exists():promote(dest,here)
 for q in ['route.svg','route-xyz.csv.gz','actions-xyz.csv','clearance.json','README.zh-CN.md']:shutil.copyfile(dest/q,here/q)
 progress=here/'DEVELOPMENT_PROGRESS.md'
 key=f"## 第 {n} 步"
 if key not in progress.read_text():
  t=a['tide'];f=a['final'];typ={'prefix':'同进程实测范围','suspended':'原进程在步间暂停','finished':'会话已结束','error':'异常留档'}[m['kind']]
  status='联运已完成。'if a['fullJourney']else '全程 HOLD。'
  note='同一会话的末步已封存，不再追加实测。'if a['fullJourney']else '仅接受同一内存进程续接，暂停不等于停车。'
  with progress.open('a')as w:
   w.write(f"""
{key}　{typ}

* 已复核原连续会话前 {n} 次固定步的同数求解、身份、原车、物理保护和 8 个旧键。离线负例 {len(a['rejected'])} 项逐一检出。走路判定仍为可玩通过、严格全接地 FAIL。
* 潮汐空轨 {t['emptyRail']['metres']:.9f} 米，空升 {t['up']['metres']:.9f} 米，载人反向沿轨 {t['riderRail']['metres']:.9f} 米，载人下降 {t['down']['metres']:.9f} 米。末步沿轨速度 {f['train'][1]:.6f} 米/秒，井台垂速 {f['liftV']:.6f} 米/秒。{status}
* 原始步表 SHA-256 为 `{a['raw']}`。{note}详细状态、实测图和回放边界见[联运报告](README.zh-CN.md)。此前前缀分块及投影已逐字节核对。
""")
 sums(here)
if __name__=='__main__':
 if sys.argv[1]=='install':install(Path(sys.argv[2]))
 elif sys.argv[1]=='sums':sums(here)
 else:
  src,geo,dest=map(Path,sys.argv[1:4]);take=next((int(v)for v in sys.argv[4:]if v.isdigit()),None)
  a,m=make(src,geo,dest,take)
  if '--install'in sys.argv:install(dest)
