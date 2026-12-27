"""Render the report from the current verified prefix. No inferred future positions."""
from verify67 import *
def triplet(p):return ' / '.join(f'{q:.6f}'for q in p)
def connection(a,m):
 h=a.get('handover')
 if not h:return ''
 return f"""## 同一进程续接

[第 15,837 步暂停版本](https://github.com/rrfdth2-sys/WindStars/commit/{h['priorCommit']})的 [109 项回读](paused-readback.json)、[297 个原始分块及投影前缀](prefix-15837.json)已核对。原进程在 {h['at']} 暂停，于 {h['resume']} 继续。仅更新宿主时间窗，未更换角色、矿车、游戏世界或读档。原始日志摘要为 `{h['priorRaw']}`。暂停时与释放前核验了同一个现场，SHA-256 均为 `{h['snapshotAtRelease']}`。

| 步 | 沿轨 s（米） | 速度（米/秒） | 操作 |
| ---: | ---: | ---: | --- |
| {h['pausedStep']} | {h['fromTrain'][0]:.9f} | {h['fromTrain'][1]:.9f} | 在步间暂停，空召仍在运行 |
| {h['firstResumed']} | {h['toTrain'][0]:.9f} | {h['toTrain'][1]:.9f} | 续接第一步，角色原地等候 |

下一步没有新增输入，游戏时钟增加 1/60 秒，原矿车沿轨增加 {h['metres']:.9f} 米。原始步表和公开投影各自核对摘要。当前原始步表 SHA-256 为 `{a['raw']}`。"""

def passenger(rows,m,e,a,g):
 q=a.get('rider')
 if not q or not q.get('postCount'):return ''
 names={'high-seat-confirmed':'原车乘坐确认','reverse-to-high-deck':'反向停在高侧井台','high-ready':'井台允许操作','down':'低端闸门开放并允许通行','low-ready':'低端交接后静置','reverse-to-switch':'反向至信号点','signal-braked':'保持制动','main-locked':'主线岔锁定','picker':'打开目的地选择','target-low':'选定潮汐廊','reverse-to-low':'潮汐廊停车','low-parked':'停车复核','exit-low':'下车并接地','on-platform':'站台静置结束'}
 marks=[]
 for u in e['descent']:
  n=u['n'];r=rows[n-1];l=r['t']['l'];bodyXYZ=triplet(u['body'])
  marks.append(f"| {n} | {names.get(u['label'],u['label'])} | {u['train'][1]:.6f} | {l['y']:.6f} | {triplet(r['p'])} | {bodyXYZ} |")
 records='\n'.join(marks)
 paired=q['paired']['all']
 high=q['seated'];st=rows[high-1]['t']
 assert st['mounted'] and st['station']==m['station']['high']['id']
 summary=''
 if a['fullJourney']:
  f={z['label']:z for z in e['descent']};exit=f['exit-low'];z=f['on-platform'];foot=z['fullFoot']
  summary=f"""第 {exit['n']:,} 步完成下车，至第 {z['n']:,} 步又连续 48 步接地。末步离潮汐廊站台中心 {math.dist(z['p'],m['station']['low']['platform']['center'])*1000:.3f} 毫米，从脚点上方 0.1 米至 {foot['headroomM']:.1f} 米的射线范围内没有顶障，脚点至落脚面的垂直间隙为 {foot['gap']*1000:.3f} 毫米。地面干燥、胶囊已启用且没有重叠，原车可再次登乘。"""
 return f"""## 原车乘坐与井台

空召第 17,404 步完成最后的沿轨位移，第 17,405 步停稳并开放乘车。等待 12 步后点击原上车控件，17,418–17,448 步为上车过程。第 17,449 步进入乘坐状态，下一步井台读取到乘员。第 17,455 步再次确认原车、座位、高侧闸门和锁销，按下反向键。第 17,470 步开始反向位移。

第 17,456 步起另有 {q['postCount']:,} 条求解后观测，与逐步表逐条对应。使用车体旋转和局部座位偏移复算，最大座位误差 **{q['maxSeat'][0]*1000:.6f} 毫米**，在第 {q['maxSeat'][1]} 步。核对了 6 根闸杆、2 根锁销、4 个止轮器及 1 块井台。构件物理中心与可见构件的最大偏差为 {q['maxHardware'][0]*1000:.6f} 毫米，井台实测高程与控制器最大偏差为 {q['maxDeck'][0]*1000:.6f} 毫米。每次按键边沿均与真实物理步接收的队列比对。表内只列已发生的节点。

另将原车载人的 {paired['count']:,} 个观测与本次空召按沿轨位置和井台高度就近配对。每对均取两个真实车体中心，未插值或补步。最大配对距离为 {paired['maxM']*1000:.4f} 毫米，见载人第 {paired['loadedTick']} 步与空召第 {paired['emptyTick']} 步。该值含两次采样时刻的差异。

| 步 | 节点 | 沿轨 s（米） | 井台 Y 增量（米） | 角色 XYZ（米） | 矿车车体 XYZ（米） |
| ---: | --- | ---: | ---: | --- | --- |
{records}

{summary}

附加原始观察表 SHA-256 为 `{m['rawPostSha256']}`。"""

def junction(g):
 parts=g['activeLine']['parts'];lines=[]
 for label,s in parts.items():
  word='空车正向'if label=='empty'else '载人反向'
  lines.append(f"* {word}在第 {s['first']}–{s['last']} 步核对 {s['count']} 点，原轨最近样点索引从 {s['fromIndex']} 到 {s['toIndex']}，距最近样点最大 {s['worstM']*1000:.3f} 毫米。")
 return '引线起点与在役上轨共切，单看水平投影无法证明轨道归属。在沿轨 85–110 米范围把实车中心下移 0.63 米至轨道基准，逐步对照原 63 上轨几何，结合西岔实锁、横挡、原车控制权和无接轨状态核查。最近样点距离包括采样间隙。\n\n'+'\n'.join(lines)

def locking(a):
 b=a.get('interlocks')
 if not b:return ''
 tags={'highDeck':'载人停在高侧井台','highReady':'井台允许操作','deckCustody':'井台接管车辆','stopClamped':'四个止轮器夹紧','gatesClosed':'六根闸杆关闭','pinsRetracted':'两端锁销收回','downStart':'首次向下位移','downEnd':'实际下降结束','lowerPin':'低端锁销就位','lowerGate':'低端闸门开启','lowerPermit':'恢复低端通行','lowerMove':'首次低端反向位移','reverseBrake':'反向制动观测','signalStop':'在信号点停车','mainLocked':'主线实锁','lowTarget':'潮汐廊目标生效','lowPark':'潮汐廊停车','exit':'开始下车','walkAgain':'恢复步行胶囊'}
 order=' → '.join(f'{v}（{b["milestones"][k]}）'for k,v in tags.items()if k in b['milestones'])
 gates={'ridgeJoin':'松岭连接处','highPort':'井台高侧接口','lowPort':'井台低侧接口'}
 rows=[]
 for name,q in b['ports'].items():
  side,gate=name.split('-');mode='空车' if side=='empty' else '载人'
  rows.append(f"| {q['n']} | {mode} · {gates[gate]} | {q['limit']:.6f} | {q['previous']:.6f} → {q['s']:.6f} | {q['speed']:.6f} | {triplet(q['body'])} |")
 listRows='\n'.join(rows)
 end='本次尚未触发下降操作。' if not order else order+'。'
 result='';r=b['reverseBrake']
 if r:result=f"反向制动观测 {r['observations']} 次，s = {r['s']:.2f} 米，车速为 {r['v']:.2f} 米/秒。"
 return f"""## 轨道接口与物理闭锁

过界步按前后两次真实沿轨坐标夹住接口的位置判定。每次通过均复核通行许可、实锁方向、原车实体和井轨交接权。速度带方向。下表中的两个井口分别位于井台停车位置两侧。原召车控制器在空车抵达后保留最后一个分段值 `upper`。载人所处位置以实际沿轨坐标、井台侧别及地层为准。

| 步 | 状态与接口 | 接口 s（米） | 前一步 → 本步 s（米） | 速度（米/秒） | 车体 XYZ（米） |
| ---: | --- | ---: | --- | ---: | --- |
{listRows}

**原车载人闭锁顺序**　{end}{result}
"""

def report(rows,m,e,a,g):
 n=len(rows);assert n==a['ticks']==g['steps']and m['rawSha256']==a['raw']
 c=a['coach'];w=a['walk'];t=a['tide'];f=a['final'];p=m['session'];k=a['corner']
 ms=lambda typ:t[typ]['metres']
 state=('同一会话联运可玩通过。'if a['fullJourney']else
        '全程 HOLD。原进程暂停在两个完整物理步之间。'if a['kind']=='suspended'else
        '全程 HOLD。以下仅统计已核实的连续记录。')
 positions={**{u['s']:u['tick']for u in e['coach']},**{u['k']:u['n']for u in e['tape']}}
 stateText=('潮汐矿车正在空召，角色在松岭南站等候。' if f['calling'] else
           '角色已在原潮汐矿车上。' if f['mounted'] else ''if a['fullJourney']else '当前乘降状态以末步记录为准。')
 action=''.join(f"| {z['n']} | {z['text'] or {'board':'上车','exit':'下车','auto':'选择目的地'}.get(z['k'],z['k'])} | {z['panel']} / {z['k']} |\n" for z in m['controls'])
 for loop in m['downControls']:
  if 'click'in loop and loop['click'] not in ('auto','exit'):
   action+=f"| {loop['n']} | {loop.get('text')or loop['click']} | rail / {loop['click']} |\n"
  if 'key'in loop:action+=f"| {loop['n']} | "+('按下'if loop['down']else '松开')+f" | {loop['key']} |\n"
 action='\n'.join(sorted(action.splitlines(),key=lambda s:int(s.split('|')[1])))
 marks=[('站外站稳',24),('银岭泊位',666),('空车到站',1358),('窗座',1584),('东端',2685),('回站开门',3783),('站起',3813),('安全位',4138),('收板确认',4141),('原坡脚',4344)]
 marks.extend((label,positions[key])for label,key in [('东侧转北','A2'),('北端','B2'),('转西','C2'),('北侧外缘','D2'),('转向西南','E2'),('外侧高地','F2'),('步道外侧','G2'),('步道东点','Outer2')])
 marks.append(('离地一步',6581))
 marks.extend((label,positions[key])for label,key in [('步道内侧','Lip2'),('站前步道','Mid2'),('松岭南站','High'),('站稳召车','ready')])
 way='\n'.join(f'| {i} | {label} | {triplet(rows[i-1]["p"])} |'for label,i in marks)
 lines=[]
 for label,key in [('潮汐空驶','emptyRail'),('空车上升','up'),('原车载人反向','riderRail'),('载人下降','down')]:
  r=t[key];spans='、'.join(f'{u}–{v}'for u,v in r['ranges'])or '尚未发生'
  lines.append(f"| {label} | {r['metres']:.9f} | {r['moving']} | {spans} |")
 for label,key in [('客车空驶','calling'),('客车载人去程','outbound'),('客车载人返回','inbound')]:
  r=c[key];u,v=r['ranges'][0];lines.insert({'calling':0,'outbound':1,'inbound':2}[key],f"| {label} | {r['metres']:.9f} | {r['moving']} | {u}–{v} |")
 travel='\n'.join(lines)
 pz=m['pauses'][-1] if m['pauses']else None
 pending=(f"""本次暂停发生在第 {n} 步之后，时间为 {pz['at']}。**暂停只冻结宿主，不产生游戏停车、制动或到站回执。** 只有原内存进程可继续此证据链。原步表 SHA-256 为 `{pz['rawSHA']}`，完整现场 SHA-256 为 `{pz['snapshotSHA']}`。续接前须核对[该次现场](raw/run.json)与原日志分块，恢复后脚本会在下一步前复核完整状态及此前步表哈希。进程若丢失，记录止于本步，禁止另开补齐。""" if a['kind']=='suspended' else
 '该前缀来自运行中的原进程，截止步仅表示核算范围，不构成停车或到站凭证。'if a['kind']=='prefix' else
 '运行已结束，严格接地结果不因联运完成而更改。')
 extra=''


 if f['calling']:
  stop=next(v for k,v in m['station']['st']['stop']if k==m['station']['high']['id'])
  extra+=f"距松岭南轨道停车点尚余 {stop-f['train'][0]:.6f} 米。尚无该车载人下降或潮汐廊下车回执。"
 if n>=12331 and not a['fullJourney']:
  extra+="第 12,267 步空车升井到顶，12284 步上层锁销就位，12313 步上层闸门开启，12329 步恢复上轨通行，12331 步才重新产生沿轨位移。"

 runtime=a['runtime']
 top=(f"潮汐原车空召 **{ms('emptyRail'):.6f} 米**，升井 **{ms('up'):.6f} 米**。同车载人反向 **{ms('riderRail'):.6f} 米**，下降 **{ms('down'):.6f} 米**，在潮汐廊停车、下车并连续站稳 48 步。" if a['fullJourney'] else '')
 top+='步行可玩通过。第 6,581 步离地，下一步恢复，严格逐步接地仍为 FAIL。'
 integrity=f"按每步时钟差计，{runtime['clockAdvanced']:,} 步各增加 1/60 秒，另有 {runtime['clockFrozenCount']:,} 步时钟保持原值，全部位于第 1,559–3,813 步的客车乘坐和起身阶段。每步的 Rapier 求解计数都增加一次。角色相邻两次脚点最大位移为 {runtime['peakActorStep']:.6f} 米，出现在第 {runtime['peakActorAt']:,} 步。"
 if a['fullJourney']:
  integrity+=f"第 {n:,} 步结束时，原宿主已核对 {m['terminal']['originalParts']} 个原始分块，合成副本保存 {m['end']['saves']} 次、写入 {m['end']['writes']} 次，只涉及合成存档的当前槽与兼容槽。原存档逻辑只在对应内容有变化时写入。8 个原键逐值未变。"
 return f"""# M02-67　银岭客车至潮汐廊联运

**{state}** {stateText}截至第 **{n:,}** 步，全部记录来自同一角色、同一世界、同一原生进程，累计 {n:,} 次 Rapier 求解。角色已完成银岭原客车载人往返 **{c['occupied']:.6f} 米**，安全离车后沿既有路面步行 **{w['transfer']['metres']:.6f} 米**，在松岭南停稳 48 步并点击原召车键。

{top}

[实测图](route.svg) · [实际动作和 XYZ](actions-xyz.csv) · [可复用 XYZ 采样](route-xyz.csv.gz) · [逐步索引](raw/run.json) · [复算](audit.json) · [复核说明](REPLAY.zh-CN.md)

![按角色脚点、客车车体和潮汐矿车实体实测绘制的平面与高程图](route.svg)

## 末步与里程

* 潮汐矿车沿轨坐标 s = {f['train'][0]:.9f} 米，速度 {f['train'][1]:.6f} 米/秒。井台相对高度 {f['liftY']:.9f} 米，垂直速度 {f['liftV']:.6f} 米/秒。井台状态为 `{f['liftPhase']}`，牵引或制动状态为 `{f['arm']}`。
* 角色 XYZ 为 {triplet(f['p'])} 米，矿车车体中心 XYZ 为 {triplet(f['body'])} 米。{extra}

| 运动 | 实测米数 | 位移步数 | 实际位移区间 |
| --- | ---: | ---: | --- |
{travel}

客车按原车累计行程差，矿车沿轨与井台分别按 s 和 Y 的逐步增量计算。停等、制动确认、换岔、开闭门和上下车不增加里程。升降不计入沿轨，空车不计入载人。两站地板高差不替代井台行程。

{pending}

{connection(a,m)}

{passenger(rows,m,e,a,g)}

{locking(a)}
## 一条连续的输入与物理记录

* 实际使用 [M02-63](https://github.com/rrfdth2-sys/WindStars/commit/54946666744e73fb7a04f08e4ecc4f8946621537) 云原生候选。只计入第二轮，标识为 `{p['id']}`，启动于 {p['started']}。采用真实游戏逻辑、角色、Rapier 碰撞和原控件回调。测试宿主模拟 DOM 输入，未启动浏览器或实机。固定步长 1/60 秒，一共覆盖 {a["seconds"]:.3f} 秒物理解算，游戏内时钟末值 {f["gameTime"]:.6f} 秒。
* {integrity}
* 仅在启动时按原读档流程恢复一次。档内坐标相对所属区域，原 `world.restore` 返回的世界坐标为 {triplet(m["bootstrap"]["position"])} 米，确认可站后使用。此后调用角色或物理胶囊的 `warp` 均会使验收失败。
* 进站步行从第 24 步至 666 步，三维 {w['approach']['metres']:.6f} 米、水平 {w['approach']['xz']:.6f} 米。走入车内 {w['enter']['metres']:.6f} 米。返站后起身，观察 40 步，再走出车门至安全位 {w['leave']['metres']:.6f} 米。各项按脚点逐步积分，乘降过渡另列。
* 银岭车场 `m02.ridge-tide.exchange` 的独立客车 `m02.ridge-tide.exchange.car.passenger` 始终保有同一组 5 个身份句柄，车场矿车 `m02.ridge-tide.exchange.car.mine` 保持原位。第 1589–3782 步行车闭锁，东端车速归零仍未开门。第 3783 步终点对齐 0.4983 毫米后停稳开门。两次占用收板均被拒，离开后才收回。原操作保护阻止座位中按键进入行动队列。
* 潮汐服务 `m02.ridge-tide` 的本段站点为松岭南 `m02.silver-ridge.a` 和潮汐廊 `m02.tide-ledge.b`。原车 `m02.ridge-tide.loaded` 自第 5 步由潮汐廊原位的唯一等尺寸实体识别，句柄编号 {p['tideFrom']['body']}。第 6979 步进入原召车范围，与 UI 公布的实体严格相同。第 7134 步点击后，7135 步空车服务接管，7337 步西岔锁定。第 9199 步抵达井台坐标，9248 步发布转运状态，9249 步才开始实际上升。
* 角色、物理世界、角色胶囊、输入、原轨道宿主和骨架对象逐步比对。5 车、2 井、7784 项受管对象、106 活动、双挡架和 8 个旧存储键逐步核验。生命值 100。83 保护完成 3 个周期，无撤销或拒绝，85 车厢保护检查 {a['guard85']['checks']} 次，无故障。只有合成存储副本被写入。
* 空召中客车的 `receiver` 为假，表示另一服务占用时不准操作客车。仍逐步确认银岭原车停稳关门、无人、无交接权，横挡 {p['crossbar']['id']} 保持原位、启用、非传感。首轮错误地要求许可一直为真，在第 7135 步由观察器退出。[首轮记录](one-hold.json)不参与任何里程、制图或续接。

## 已实走的地面路线

**步行可玩通过，逐步全接地 FAIL。** 从安全位到松岭南，{w['transfer']['count']} 步有 {w['transfer']['ground']} 步接地。第 6542 步至步道东点，保持方向连续斜向西北。第 6581 步脚点离地，原控制器和游戏接地均为假，垂速 −0.1635 米/秒。第 6582 步恢复，从离地步到恢复步下降 {k['dropToRecoveryMM']:.4f} 毫米。该步脚点至向下射线首个表面高差 {(k['p'][1]-k['floorY'])*1000:.3f} 毫米，不能当作下落距离。无攀爬、飞行、游泳、重叠或救援定位。

| 固定步 | 实到地点 | 角色 X / Y / Z（米） |
| ---: | --- | --- |
{way}

## 实际点击顺序

步号为操作前已完成的固定步。原生宿主对静态按钮没有解析文字时，表中以「上车」「下车」说明动作，按实际 board、exit 控件与下一步输入复核。摇杆每步方向、按键边沿和点击可在压缩逐步表的 `input` 中核对。第 1584、3783 步检查座位输入隔离。第 3797 步按住前进并点按 Q，起身后静置至 3853 步再松开。步行不使用跳跃或飞行。

| 步 | 原控件或操作 | 输入标识 |
| ---: | --- | --- |
{action}

## 保护范围与恢复

[禁区复算](clearance.json)从原 63 几何以 0.02 米间距取样。安全位至松岭南的脚点对车场封闭引线 0–5.8 米的最小水平距离为 {g['groups']['transfer']['closedLead']['XZ']['min']:.6f} 米，扣除半步及采样余量为 {g['groups']['transfer']['closedLead']['XZ']['bound']:.6f} 米。原外端封闭，车场与井无接轨，新增轨道 0 米。角色未进入封闭引线，未注入位置、车位或里程。原潮汐轨经过引线起点附近，空召第 15556 步车体中心距封闭引线采样点约 0.630 米，第 15797 步距横挡中心约 2.232 米。此为中心距，不能用作净空。原车由西岔上轨授权，未取得车场交接权。

{junction(g)}

[原 63 指纹](protected.json)覆盖 854 个源文件、120 个运行条目和 36 个重点文件。原 63/64/65/66/113/115、D、游记、105 CSS、83/85、正式图、B25、G、main、develop 和 PR 1–6 保持不变。分支仅增加本目录的脱敏记录。不生成 APK 或分发包。回退沿用原 63。
"""
