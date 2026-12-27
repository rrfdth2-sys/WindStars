"""Render the report from the current verified prefix. No inferred future positions."""
from verify67 import *
def triplet(p):return ' / '.join(f'{q:.6f}'for q in p)
def report(rows,m,e,a,g):
 n=len(rows);assert n==a['ticks']==g['steps']and m['rawSha256']==a['raw']
 c=a['coach'];w=a['walk'];t=a['tide'];f=a['final'];p=m['session'];k=a['corner']
 ms=lambda typ:t[typ]['metres']
 state=('已完成同会话联运，在潮汐廊正常下车。'if a['fullJourney']else
        '全程 HOLD。原进程暂停在两个完整物理步之间。'if a['kind']=='suspended'else
        '全程 HOLD。以下仅统计已核实的连续记录。')
 positions={**{u['s']:u['tick']for u in e['coach']},**{u['k']:u['n']for u in e['tape']}}
 stateText=('潮汐矿车正在空召，角色在松岭南站等候。' if f['calling'] else
           '角色已在原潮汐矿车上。' if f['mounted'] else '角色已安全下车。'if a['fullJourney']else '当前乘降状态以末步记录为准。')
 action=''.join(f"| {z['n']} | {z['text'] or z['k']} | {z['panel']} / {z['k']} |\n" for z in m['controls'])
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
 if a['mounted']:extra+=f"原车实际乘坐从第 {a['mounted'][0][0]} 步起。车体姿态反算的最大座位偏差为 {a['maxSeatError']*1000:.6f} 毫米。"
 if a['fullJourney']:extra+=f"潮汐廊出车后连续 48 步接地，可站、干燥，无胶囊重叠，原车可再次登乘。"
 if f['calling']:
  stop=next(v for k,v in m['station']['st']['stop']if k==m['station']['high']['id'])
  extra+=f"距松岭南轨道停车点尚余 {stop-f['train'][0]:.6f} 米。尚无该车载人下降或潮汐廊下车回执。"
 if n>=12331:
  extra+="第 12267 步空车升井到顶，12284 步上层锁销就位，12313 步上层闸门开启，12329 步恢复上轨通行，12331 步才重新产生沿轨位移。"

 return f"""# M02-67　银岭客车至潮汐廊联运

**{state}** {stateText} 截至第 **{n:,}** 步，全部记录来自同一角色、同一世界、同一原生进程，累计 {n:,} 次 Rapier 求解。角色已完成银岭原客车载人往返 **{c['occupied']:.6f} 米**，安全离车后沿既有路面步行 **{w['transfer']['metres']:.6f} 米**，在松岭南停稳 48 步并点击原召车键。

[实测图](route.svg) · [实际动作和 XYZ](actions-xyz.csv) · [可复用 XYZ 采样](route-xyz.csv.gz) · [逐步索引](raw/run.json) · [复算](audit.json) · [复核说明](REPLAY.zh-CN.md)

![按角色脚点、客车车体和潮汐矿车实体实测绘制的平面与高程图](route.svg)

## 末步与里程

* 潮汐矿车沿轨坐标 s = {f['train'][0]:.9f} 米，速度 {f['train'][1]:.6f} 米/秒。井台相对高度 {f['liftY']:.9f} 米，垂直速度 {f['liftV']:.6f} 米/秒。原控制器读数为 `{f['block']}`、`{f['liftPhase']}`、`{f['arm']}`。
* 角色 XYZ 为 {triplet(f['p'])} 米，矿车车体中心 XYZ 为 {triplet(f['body'])} 米。{extra}

| 运动 | 实测米数 | 位移步数 | 实际位移区间 |
| --- | ---: | ---: | --- |
{travel}

客车按原车累计行程差，矿车沿轨与井台分别按 s 和 Y 的逐步增量计算。停等、制动确认、换岔、开闭门和上下车不增加里程。升降不计入沿轨，空车不计入载人。两站地板高差不替代井台行程。

{pending}

## 一条连续的输入与物理记录

* 实际使用 [M02-63](https://github.com/rrfdth2-sys/WindStars/commit/54946666744e73fb7a04f08e4ecc4f8946621537) 云原生候选。唯一计入的第二轮标识为 `{p['id']}`，启动于 {p['started']}。采用真实游戏逻辑、角色、Rapier 碰撞和原控件回调。测试宿主模拟 DOM 输入，未启动浏览器或实机。固定步长 1/60 秒，一共覆盖 {a["seconds"]:.3f} 秒物理解算，游戏内时钟末值 {f["gameTime"]:.6f} 秒。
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

步号为操作前已完成的固定步。摇杆每步方向、按键边沿和点击可在压缩逐步表的 `input` 中核对。第 1584、3783 步检查座位输入隔离。第 3797 步按住前进并点按 Q，起身后静置至 3853 步再松开。步行不使用跳跃或飞行。

| 步 | 原控件或操作 | 输入标识 |
| ---: | --- | --- |
{action}

## 保护范围与恢复

[禁区复算](clearance.json)从原 63 几何以 0.02 米间距取样。安全位至松岭南的脚点对车场封闭引线 0–5.8 米的最小水平距离为 {g['groups']['transfer']['closedLead']['XZ']['min']:.6f} 米，扣除半步及采样余量为 {g['groups']['transfer']['closedLead']['XZ']['bound']:.6f} 米。原外端封闭，车场与井无接轨，新增轨道 0 米。角色未越封闭引线，无位置、车位或里程注入。原潮汐轨经过引线起点附近，第 15556 步车体中心距封闭引线采样点约 0.630 米，第 15797 步距横挡中心约 2.232 米。此为中心距，不能用作净空。原车沿西岔上轨受权空驶，未取得车场交接权。

[原 63 指纹](protected.json)覆盖 854 个源文件、120 个运行条目和 36 个重点文件。原 63/64/65/66/113/115、D、游记、105 CSS、83/85、正式图、B25、G、main、develop 和 PR 1–6 保持不变。分支仅增加本目录的脱敏记录。不生成 APK 或分发包。回退沿用原 63。
"""
