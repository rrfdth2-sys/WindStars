# WindStars · 项目进度总账

## 2027-01-01 15:12（UTC+8）｜统一P1＋地形独立玩家包已私发并完成离线复建

- [be19a30](https://github.com/rrfdth2-sys/WindStars/commit/be19a30f8080b15793810cffd1eea344c9933c92) [交付报告](https://github.com/rrfdth2-sys/WindStars/blob/be19a30f8080b15793810cffd1eea344c9933c92/checks/k-876-unified-terrain-delivery-20270101/README.zh-CN.md) 11件回读，blob `f38b19bb4df2f930adfcd09847c98d9f7278b144`。玩家包WindStars-DryBank-Complete-Terrain-20270101.zip 17,941,103B SHA `a0d0bba49fcb71071a00702ad0a1675597af08f988893f1b95389ea857be8b0c`；开发恢复包WindStars-DryBank-Terrain-Offline-20270101.zip 88,385,107B SHA `2be7ef59d08e98e380ddba5b25ad4e45cd8571169f61c16c84e169d89b729a6d`。两私有原件与独立Library取回的名称与长度/全字节、ZIP路径CRC和摘要树一致，临时回读副本标签设定自动审查拒绝未重试/未绕行，原上传标签通过。独立开发包5110输入+两项最小补丁、逆撤与重复应用拒绝、离线重建123玩家件逐字节同；70原美术、两个目录 `node play.mjs --verify` 均 OK101，来源e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947、Web0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56。原121运行文件+说明与SHA，独立Profile手动导入，不覆盖旧包/档。15:11已通过私聊原生附件交付单一玩家ZIP，确认消息及附件回执。引用975639d同构建真实Web出生、五层地图、短走；原7.3cm离地严格FAIL保留，历史47.79–63.60%仅地形构造，硬件FPS/Windows/Android及全铁路NOT RUN。导览A05不混入；安卓A04源已对齐，未发APK。72.5/100实查71%。原图、画质、冻基、主干PR、C03、真档、联锁双挡架保留，新轨0m。

## 2027-01-01 15:05（UTC+8）｜Android A04 源与统一地形版同版；A05 导览分项独立 HOLD

- [6df2c99](https://github.com/rrfdth2-sys/WindStars/commit/6df2c99d549e5f300098a75a0042ff6803f07afc) [报告](https://github.com/rrfdth2-sys/WindStars/blob/6df2c99d549e5f300098a75a0042ff6803f07afc/checks/p0-876-android-guide-20270101/README.zh-CN.md) 30/30件回读，blob `8dce4a80afae68f7812c4d3461d744c14dbd6d9b`。独立私有增量WindStars-DryBank-Terrain-Android-Source-A04-A05.zip 152084B SHA `db482fd47c58e550907715b19bf18d65fb15983d37737bda3b1c11f3aaea2824`，67项独立回读。A04游戏源e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947精确同桌面P1+地形；诊断Web1fe823081b4d77516aa1a5b94b652e95e8299b7648f2e0c71e7b2ce1f9b23b9c，107项工程摘要e337dae25c95cc54b71539eef14d8b13ed6b2cd1b685007945087dadb2bc8e39。A04/A05各22菜单28记录页面19模拟生命周期16Java类、两路导出分块读回、36/42旧键模拟保护旧读取0；各101Web70原美术驾驶样式同，独立应用键、诊断OFF，无PC文件桥。A05独立源b13e31e4efa78b971ff45111f12a9501ad1e010ab85bfb41ec95c9a639b415d1，12816B可逆补丁含导览挂点复用和近牌原方向非空HUD，102锁保留。5牌1合法空、4,316,556B属性/变换/定义摘要一致、8类拒绝及损坏还原268查询。两原生路线各373步63点49,719查询，补35个空白方向，其余字段同，5块512×236画布像素摘要一致；正面25离线检查线18先碰角色，移镜后25无前方网格，再转开牌离主画面；最终GPU像素/可读性NOT RUN。单构造线程CPU621.687→71.978ms（-88.42%），整场原始就绪20.36→22.51s且插桩/负载差异，整体收益HOLD。桌面须用精确e1974c08、guide-seed.patch及target.py对桌面目标重封表，不移植Android表；进一步真实可读和HUD确认，现不延误已验证统一P1+地形玩家包。所有Android真实APK/安装/权限选择器/硬件FPS/Windows未测，独立源不签APK。72.5/100实查71%，原图/画质/冻结/主干PR/玩家档/联锁双挡架不动，0新轨。

## 2027-01-01 15:01（UTC+8）｜统一 P1 地形构造加速已直接实装，默认启用

- [975639d](https://github.com/rrfdth2-sys/WindStars/commit/975639dc8f66adef76825b399c35bfeead3766c0) [报告](https://github.com/rrfdth2-sys/WindStars/blob/975639dc8f66adef76825b399c35bfeead3766c0/checks/k-876-unified-terrain-20270101/README.zh-CN.md) 26件回读，blob `9b71a6e09bc44dbec136ebd73aee8bbae037a271`；源码节点7a3d63fc44363453ccb33f264db4262d06b437c4。确切P1源0d63fb28实际应用74b4b8c原2064B terrain.patch+一处源码锁，`src/land.ts` 和 `tools/m04-69.mjs`两件，其他874字节同。源876摘要 `e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947`、Web101摘要 `0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56`、121运行件摘要5bd72a5832ad18b521ff1334e0a6ac3292bc6c7e3422991fd8e85965010eda79；两次独立离线构建121件字节同，70美术、17运行件、P1保存/驾驶/角色相同，TS/30存储含6拒绝过、102锁57旗29可达块同。主地块1,966,300原请求→323,300实际求值(-83.56%)，单25992B双精度清空表；280900随机着色、种子、100近远LOD/23外延、529半格开口415角点零封堵、11888边界高度零差、五处碰撞/10观察与历史A/B/A匹配；15边界用例。原生64步四地图往返含越界/乘车拒绝守卫通过。高档844×390真实Chromium/SwiftShader、7可信键触控，54草原出生、60地图五层触点碧峡栈道、62离地0.073174m严格FAIL，68/74接地，80–86步键盘短走0.322685m停稳；8观测、原89加载，零回退/旁路，原双挡架/接收端同。此前构造时间-63.60%/-47.79%是独立试件，非当前设备FPS，未重复计时、像素/Windows/Android/FPS NOT RUN。无新玩家包或恢复包，保留旧P1和逆补丁，新候选默认开启查表。72.5/100、额度72%。继续最终单包归档，不因其他待测功能无限等待；未合导览牌或其他HOLD性能项。原地图、画质、主干PR、冻结、C03、用户档、联锁双挡架不变，0新轨无APK。

## 2027-01-01 14:41（UTC+8）｜按用户实装令统一 P1 预览已构建；高站空车召回部分实测

- [fb1e4f5](https://github.com/rrfdth2-sys/WindStars/commit/fb1e4f5a08d1559072b11828c4e0a3e843cb5646) [报告](https://github.com/rrfdth2-sys/WindStars/blob/fb1e4f5a08d1559072b11828c4e0a3e843cb5646/checks/k-876-drybank-integrated-20270101/README.zh-CN.md)，37项回读，blob `b56bbc5fefdd550a0b85c9a748ec51cabc56e307`，构建节点4a460294c26d0b5531b028a58984540dc88f7427。原876实际源合P1预览存档修复src/core/manage.ts、驾驶CSS和锁摘要tools/m04-69.mjs，客车窗座起立可见性原已有并与454818c同。876源摘要0d63fb280655f4cac9121263348ceba125bb8c8e6b4596a9f05242f5ed1a525a，101 Web摘要56ad4787075031ca8a31047f2cab6220ed1aef0fef4189e48b5647e9421d96b0，70美术17运行组件同、102锁57旗无新增；TS/30存储检查6拒绝通过，另空目录提取5110文件离线复建123玩家文件逐字节同。17,939,503B一体玩家ZIP SHA95108436f9d9389510c1401f8334a5f660fd284c2a588d6474e9d004b59674aa；88,349,438B独立恢复ZIP SHA7392383b14f97f596851025e10989291d3e9bab9e5b5e704ae6e58f4f658f04b，双Library回读同。独立Profile不读取真旧档、手动导出/导入，原包保留。高档800×400真实Web第72步接地出生、六可信触控、210步导入导出可点击但未点，475秒超时后续地图及乘降实绘HOLD；同一新版原生254步五层地图/低站坐稳拒传/下车恢复/步行0.6043m回草原通过（非真实触控）。性能试件未混入，继续合入明确有效的启动性能候选。
- [6b9e715](https://github.com/rrfdth2-sys/WindStars/blob/6b9e715a7215ca378117b542db44073c546d5a09/checks/k-876-p1-coach-transfer-20270101/README.zh-CN.md) blob `c046a7a1bbb6974bf945628b9f489e0260ee5587` 原P1驾驶QA高档新局真实触控高站走9.253m、召唤原低站矿车空驶34.283m，西岔锁闭→井台锁销/双门/止轮器正确，升19.252m，1018移动步170采样、车和井台高度差<1mm，运动中许可、带销移动0；高站角色等待0位移。1280.5s到限尚差39.183m升高和95.017m轨程；乘员0m，接客/载人回程、同会话双车换乘HOLD，未重跑先前客车长测。564样本间距≤6、50可信触控，初始7.27cm短暂离地严格FAIL保留，随后地面步行接地。两项均无同机FPS/Android/Windows实测、未生成APK；原画质、正式图、主干PR、冻基、联锁双挡架、真玩家档保持，新轨0m。72.5/100，实查74%。

## 2027-01-01 14:02（UTC+8）｜常规模拟查询归因 PASS；无稳定新优化试件 HOLD

- [a7f1361](https://github.com/rrfdth2-sys/WindStars/commit/a7f1361c839cda872c464e73a04f04f2f16b5efe) [报告](https://github.com/rrfdth2-sys/WindStars/blob/a7f1361c839cda872c464e73a04f04f2f16b5efe/checks/p0-876-drybank-query-cost-20270101/README.zh-CN.md) 23件回读，blob `7cf6fe5e96c1e6fcc4e2a66d2fb54606d1546266`。原876高档1280×720非光栅原生354×1/60步，线程CPU7575.522ms、单步P50/P95 18.264/40.121ms；求解40.78%、覆盖守卫13.27%、封闭扫掠10.10%、查询及角色控制器19.89%、完整刷新2.43%，互斥不重复加。每步79车场障碍+8岔臂占用+30轨头射线=117固定查询，前两组占15.14%已包含查询，局部索引仅0.99%包含。354步245已有覆盖/109重算；独立72步21次planFrame占14.16%非主样本。10次按需均由站台落脚读取触发，步行54步8次占其CPU9.30%，步行最慢3步刷新占38.61%，但全段最慢18步按需为0；不能全归因。原Web渡风台高档与原生草原路线起点差异，59窗口54计数一致、60接地布尔一致，差异保留。旧车场扫描、岔占用、站台见证/覆盖/细格已有不稳、倒退或漏障碍证据，不重试，不改产品。无Web新实绘、Windows、Android、GPU、实际FPS。当前本地电脑离线，72.5/100、实查77%；继续联合双车换乘，P0转真机源件准备与统一身份，不把CPU计时当帧率。原画质、地图、主干PR、冻基、C03、用户档、联锁双挡架原样，新轨0m、无APK。

## 2027-01-01 13:49（UTC+8）｜草原前飞超过旧25.2m故障距离，真实Web零全量回退 PASS

- [4685157](https://github.com/rrfdth2-sys/WindStars/commit/4685157933a315f689b24bb0638fbcabddad122a) [报告](https://github.com/rrfdth2-sys/WindStars/blob/4685157933a315f689b24bb0638fbcabddad122a/checks/k-876-p1-grass-flight-20270101/README.zh-CN.md) 17件回读，blob `335632120defb7dd61ad2236a969b4bd1c3bf61a`。原P1驾驶QA新档高档800×400 SwiftShader真实触控5组15可信事件，草原自然出生、起飞72、满杆102–222净前飞29.575m、204/210样本夹24.477/26.176m跨旧25.2m、反推/俯冲/收翼456接地、再走2.387m。起飞至落地384物理步全部恢复求解，6.4s模拟、水平净29.103m/路径36.851m；48,927查询、8索引重建（5周期1落地按需、2显式同跨格时窗，未定因），封闭区活跃106/7784始终，零全量回退/旁路/封闭区唤醒与退回。82个采样间距6步、全局16重建/486恢复，落后全采接地。旧57.1中档Windows键盘34间隔204步内23帧全量回退，当前等长起飞窗口4重建零回退；旧无逐帧坐标/输入时刻，不能称精确同轨同机A/B，软件反推排队16.218s非手机延迟。原101 Web70美术一致、89实载、5车2井、双挡架/接收端安全；星光+1未验持久不加门。原7.3cm离地FAIL保留，跨区长飞/耗尽能量/Windows/Android/FPS NOT RUN。72.5/100不变，实际78%。未变更产品、主干PR、正式地图、画质、冻结基线、联锁及玩家档，新轨0m，无APK。

## 2027-01-01 13:34（UTC+8）｜地下传送地被首回调归因；草簇复用试件 HOLD OFF

- [269021f](https://github.com/rrfdth2-sys/WindStars/commit/269021f94d400e876767195b432796c53808c94b) [报告](https://github.com/rrfdth2-sys/WindStars/blob/269021f94d400e876767195b432796c53808c94b/checks/p0-876-drybank-ground-travel-20270101/README.zh-CN.md) 20件回读，blob `2944bb2ee7e65067965d7ab26e8c189999170163`。原876独立高档非光栅真实入口，三臂每55个快照；首次洞窟49格28,036,680B、夜镜地湖42格24,995,292B均从未生成，地湖首帧0提交但抬头20格，洞窟7→20格，不能按地下或零提交省建。相同XZ林脊/洞窟往返已复用全部49格，地被经过0.1–0.3ms；每臂273次建格、182独立坐标，91次重建都在地表返回，50,720,376B累计非额外驻留。单一1492B试件精确原随机/三档颜色/三角顺序，合成14守卫及3,018,866随机序、150,925,068B属性同。两次地下地被线程CPU A/B/A 2047.297/3262.560/1478.142ms，B对两A均值+85.087%，经过+90.165%；B运行前固定步已慢、主机负载0.11→7.32→9.01，不能因果归因。三臂玩法、地被属性及通道有序55/55、镜面22/22同；全场跨进程旧A主列表亦仅13/55同，不称像素等效。地下常规22回调CPU P50/P95 105.022/147.602→197.745/429.667→117.172/240.730ms；无稳定净收益保留原版 OFF，不继续草生成微试。实绘、Windows、Android、GPU、FPS均NOT RUN。72.5/100不变，实际额度80%。原画质、地图、主干PR、冻基、C03、用户档、联锁双挡架不动，新轨0m、无APK。

## 2027-01-01 13:29（UTC+8）｜渡风台真实触控短飞、收翼滑翔及落地步行 PASS（长前飞未测）

- [8616b24](https://github.com/rrfdth2-sys/WindStars/commit/8616b24596c7259ce79ee9f453144b86dcb2e37c) [报告](https://github.com/rrfdth2-sys/WindStars/blob/8616b24596c7259ce79ee9f453144b86dcb2e37c/checks/k-876-p1-wing-20270101/README.zh-CN.md) 16件回读，报告blob `0c85f7472ee1cbe010d297283d2968167f58f924`。原已交付P1驾驶QA、原4367ee0自然测试档合法冷启，高档800×400 WebGL2 SwiftShader，4组12可信触控；普通跳跃2.313m自然落地，192步起飞、240收翼、252最高43.481m（升高3.469m），306步落地后再行2.571m，飞行水平净位移1.650m，未注入/传送。飞行含着陆114物理步，114求解恢复、零旁路/全量回退，封闭区活跃106/7784不变，14349查询/14208局部读取，2周期刷新+1落地按需。60实绘采样间隔6步，首采前及帧间接触未采。旧R8-57.1中档草原前飞约25.2m时106→7784及23回退帧原日志核实，58.1四文件15改段当前源唯一命中；本次台内短飞不替代原路径、长飞/跨岛/耗尽能量 NOT RUN，旧7.3cm离地严格FAIL保留。876源、101 Web及70美术同，89实载、两个挡架实体、接收端关闭。设备FPS/Windows/Android未测。72.5/100不变，实查剩余80%。继续P0地下传送地被性能独立候选，联合线按原25.2m安全开阔草原走廊复验历史回退，不重复短飞或奖励。主干、PR、冻基、原图、联锁、真玩家档均未动，新轨0m，无APK。

## 2027-01-01 13:12（UTC+8）｜渡风台同一原测试档冷启动及步行复访 PASS

- [4367ee0](https://github.com/rrfdth2-sys/WindStars/commit/4367ee01bc31bfe2602e09d470be22d75ccee8f4) [报告](https://github.com/rrfdth2-sys/WindStars/blob/4367ee01bc31bfe2602e09d470be22d75ccee8f4/checks/k-876-p1-wind-cold-20270101/README.zh-CN.md) 14文件回读，blob `ea318180aae4d626f68dca37b0adc022f4b0ef18`。原cef8e16同一自然独立档完整关闭后保留，4056B短日志末次536/25B主兼容摘要同，原QA fresh=false、未导入/复制/重建；真实高档800×400 WebGL2，原位置0.463m恢复、渡风台到访和030星光、1/7及1/30同。去8.1156m离圈至7.660m，回7.6534m，累计15.7689m，二次进奖励圈无重复，二次重开地图仍保留。60去重观测全接地、最大6步、7触摸21可信事件，5次读和2次主档更新/退出后日志一致、兼容摘要同；主档位置时钟正常变化，不称整档不变。旧首次传送7.3cm离地FAIL保留。软件事件等待9.27/8.18s不是硬件输入延迟/帧率，Android/Windows/真实玩家/全部七站和联运未测。原101项和70美术同，正式地图/画质/主干PR/冻结/玩家档/联锁双挡架原样，新轨0m无APK。72.5/100，实查82%。

## 2027-01-01 13:09（UTC+8）｜W01可选设备分项诊断离线通过，地下传送首回调地被为独立热点

- [8228c020](https://github.com/rrfdth2-sys/WindStars/commit/8228c020f5dda926667af4cbb2ba782c55f77b4c) [报告](https://github.com/rrfdth2-sys/WindStars/blob/8228c020f5dda926667af4cbb2ba782c55f77b4c/checks/p0-876-drybank-w01-spans-20270101/README.zh-CN.md) 16文件回读，报告blob `d7850c5c73076747cc6532f336512e3fe99b37a2`。现有W01优先，DevTools采样不保证精确逐帧通道边界；可选S1默认OFF补同帧固定步逐次、地被、倒影/世界/调色经过、矩阵、投影、列表和排序、阴影/提交。原始帧距/长任务/输入/不支持GPU状态留存，子父重叠不可相加，GPU为条件整段，不伪造真实线程CPU。40片段/数据负例及101模拟路由99项不变，两个响应+1067/+640B；原156件校验同，原W01无新增执行。合成记录198帧+72,450B，新增读钟29–42次/回调，合成差约7.568–11.423μs非真机上限；实际浏览器/Windows/Android/GPU/画面与性能NOT RUN，未发新采样请求。既有0036ea5三原样本地下传送首回调地被经过1262.207/915.912/929.280ms，占相应回调71.28/67.57/69.20%，未重复测量，优先检查落地重建而非已HOLD每帧查表。原图、主干PR、冻结、用户档、画质和联锁双挡架不动，0新轨无APK。72.5/100，实查82%。

## 2027-01-01 13:00（UTC+8）｜P1驾驶QA真实渡风台到访、拾星及离开复访闭环 PASS

- [cef8e16](https://github.com/rrfdth2-sys/WindStars/commit/cef8e16630c57ab81fd26d35ee2c19ce06b09f66) [报告](https://github.com/rrfdth2-sys/WindStars/blob/cef8e16630c57ab81fd26d35ee2c19ce06b09f66/checks/k-876-p1-wind-island-20270101/README.zh-CN.md) 14文件回读，blob `6304d52fcb25674089359b52f397f96380b1b2ec`，已交付同QA高档800×400 Chromium SwiftShader新隔离进度、仅初始合法地图L+1 X−71.6/Z−79.2。落地距离中心6.811m，初始到访与星光0；第140步实走触发渡风台到访、194步拾030星光，地图循星0/7→1/7，星光1/30。步行离开两触发圈(7.196m)后回中心，三段6.728+7.116+7.653=21.497m，506重开地图仍1/7、1/30，无重复提示/奖励写入。主档510/536B、兼容23→25B，真实持久存储主档/兼容字段已写读回，未浏览器冷启验证。77去重显示观测、36可信触摸，最大邻间6步；92步离地、98接地相差0.073311m，严格全程接地FAIL不放宽，后69观察接地。龙翼原满值只提示未证明实际补满。未全7站/30星、原用户档迁移/联运/Windows/Android硬件FPS未测；原101项、70美术、原图画质、冻结、主干PR、档、联锁双挡架同，0新轨无APK。预览72.5/100，实查83%。

## 2027-01-01 12:44（UTC+8）｜P1 驾驶触控独立QA增量已交付

- [a9e4a21](https://github.com/rrfdth2-sys/WindStars/commit/a9e4a211a48fcca73199523e6539434be4a6cc77) [报告](https://github.com/rrfdth2-sys/WindStars/blob/a9e4a211a48fcca73199523e6539434be4a6cc77/checks/k-876-drybank-p1-driving-qa-20270101/README.zh-CN.md)，两次提交21文件回读，报告blob `a8325c5ab7689927063a72aa76c82afa3256b56c`。原DryBank876+P1四文件输入，QA独立新Profile和内存CSS 674B，供用户的私有ZIP 9,148B SHA256 `6bdf95e59194e58b904df7e1d4355356fa6d8f6b3cadf911c34e581199a955af` 已新目录独立回读，17离线负例全拒，原124项撤回同；101有效Web与f65e95d逐字同，100项和70美术、所有JS未变。真实高档800×400 Chromium一次新档，11个触摸33可信事件目标同，草原出生/设置导出导入可命中(未实际点)/合法潮汐地图/原矿车1.800m零速登坐下车恢复，驾驶中心288/342/427/512、停靠112×44，5关键相位联锁双挡架同、89请求。旧P1迁移和驾驶1.5m分别有据但未拼接；本轮不发车、不复测迁移与升井，旧7.3cm严格FAIL/7步采样FAIL仍保留。Windows批处理、Android、真机FPS未测。12:44私发增量说明，原P1/原图/冻结/存档/主干PR/双挡架保持，新轨0m、无APK。72.5/100，实查84%。

## 2027-01-01 12:42（UTC+8）｜运行时场景矩阵局部减少29.53%，地下尾部回退 HOLD

- [0036ea5](https://github.com/rrfdth2-sys/WindStars/commit/0036ea5986517c6cce12a5d9cc8fad32f76b131a) [报告](https://github.com/rrfdth2-sys/WindStars/blob/0036ea5986517c6cce12a5d9cc8fad32f76b131a/checks/p0-876-drybank-frame-cpu-20270101/README.zh-CN.md) 23项回读，blob `f5b19782f9c9320a7a3fec07d1a61ef991897f5f`。原876每区22常规回调3固定步，高档1280×720 CPU提交/真实Rapier但无GPU；初筛模拟71.224/54.672ms，矩阵25.049/11.701，投影21.510/10.736（草原/洞窟）。14,786节点35组6,944直接平移网格候选，79遍548,576对写满原矩阵及237回退。无跨帧复用，29变更守卫1,928对对象，6同进程视图45,392有序列表等同，目标组局部4.430→3.122ms(-29.53%)。三轮54状态、轨迹、动作、碰撞、查询、各通道绘制面数同；跨进程全场0/54指纹及0/10摘要原版之间也不同，未定位，不称像素等效。草原CPU P50/P95 A141.314/267.969→B121.643/184.621→A131.495/286.457ms；地下93.305/176.016→91.773/141.281→91.886/134.696，B相对后A P95+4.89%、墙钟+4.43%；总CPU−14.43%中矩阵仅解释25.74%差额，HOLD OFF，不再重复该云端试验。真实WebGL、GPU、Windows及Android NOT RUN。原119项、画质、正式地图、冻结、主干PR、用户档、安全联锁双挡架保持，0新轨、无APK；预览72.5/100，实查84%。

## 2027-01-01 12:25（UTC+8）｜P1 停靠文案按键剩余横移修复实景 PASS

- [f65e95d](https://github.com/rrfdth2-sys/WindStars/commit/f65e95d091451416b9b9bdbb9967b773e93957aa) [报告](https://github.com/rrfdth2-sys/WindStars/blob/f65e95d091451416b9b9bdbb9967b773e93957aa/checks/k-876-drybank-p1-berth-label-20270101/README.zh-CN.md)，32项回读，blob `64a7b6fbdd8d755e4ab49a0f134a556b785a23a3`。7617ec1追加385B、原P1组合816B，可逆CSS仅保留六字宽度；四横屏含432×280，120组1000可信DOM事件，旧后退边缘误点前进/前进边缘画布复现，候选32次边缘持按原键、文案变化零位移，设置取消等过。实际独立800×400高档WebGL原矿车往返1.500m，21触点105事件150显示采样，124在座四键中心288/342/427/512固定，停靠112×44px，文案四次变化不裁剪，后退左界2.01px原位松手正确；两次转辙零速无许可、主动停靠取消再选、齿轮及下车恢复。旧开局7.3cm离地FAIL原样，本局102→109步间隔>6严格FAIL，随后143采样接地；未重跑升井/全联运/迁移，双指与取消仅DOM，Android/Windows/FPS未测。原124项、70美术及游戏JS同，一项CSS资源变化。生产默认OFF，原图画质、主干PR、冻基、用户档、联锁双挡架不变，0新轨无APK。预览72.5/100，实查85%。

## 2027-01-01 12:19（UTC+8）｜地形候选真实浏览器启动及落脚通过，截图超时保留 HOLD

- [8ecff64f](https://github.com/rrfdth2-sys/WindStars/commit/8ecff64f44ab9ee56d483766386cbb890e1199a0) [报告](https://github.com/rrfdth2-sys/WindStars/blob/8ecff64f44ab9ee56d483766386cbb890e1199a0/checks/p0-876-drybank-land-live-20270101/README.zh-CN.md)，9项逐项回读，报告blob `15fe75eb01cec0e2bc5f622f6d10b07fb31c1041`。原3ed22fc独立QA一次真实Chromium158 SwiftShader WebGL2高档844×390，原101校验、89请求、候选主模块内存命中一次，首末表3233格，100双LOD/23外延、529开口、开端碰撞与随机同原；共同出生三个步号21字段与原d1c3662一致，不冒充同批速度或像素对照。导航至ready74.281s，高档接地提交首次74.719s、构造2.406s、M至DOM512.3ms、点碧峡至接地2.352s，约7.3cm短暂下落后7接地待机观测，17变化步样本安全/联锁双挡架同。最长39.823s任务在地形完成15.208s后启动，不能归因栈/上传/绘制，截图105s超时、接缝与HUD实际像素未证明、短走按保护条件NOT RUN，无重试。真实硬件性能/同批A/B仍NOT RUN，生产HOLD OFF，继续以实际运行CPU热点为优先，停止软绘启动循环。原包、主干PR、冻基、正式图、用户档、双挡架不动，0新轨无APK。72.5/100，实查86%。

## 2027-01-01 12:10（UTC+8）｜岔道误触修复实景短程 PASS；地形加载独立设备入口就绪

- [7617ec1](https://github.com/rrfdth2-sys/WindStars/commit/7617ec1cc7b7bfa5aba92cd1d71b3831703d5901) [报告](https://github.com/rrfdth2-sys/WindStars/blob/7617ec1cc7b7bfa5aba92cd1d71b3831703d5901/checks/k-876-drybank-p1-shaft-row-20270101/README.zh-CN.md) 29项回读，报告blob `8b96db500a5d6d302a802a43b964af3364ba1409`。独立原P1仅style.css 13行可逆：岔道独立上排，原120px移位消除。三尺寸640×360、800×400、844×390 DOM夹具72组/576可信事件（非游戏），原偏移均复现；候选显隐主键不动、双指取消/设置/停靠等通过。实际WebGL2高档完整游戏800×400，s=2.218991m出现后四主键原位松手不误停，手动停靠主动点开/取消、两次转辙期间许可关且零速、倒车隐藏不移位、设置及下车恢复，1.500m往返，18触摸90事件140显示样本。到站短标签仍移15px，原位松手正常、边缘NOT RUN。初始地图落地0.07317m一次短暂离地与原P1相同，严格全采样接地原断言FAIL，之后132采样接地。70美术、全部游戏JS与原124项保持；候选仅独立CSS、默认OFF，升井复跑、完整联运、Android/Windows硬件FPS NOT RUN。
- [3ed22fc](https://github.com/rrfdth2-sys/WindStars/commit/3ed22fc687db004510970ee061130262e37a4efa) [报告](https://github.com/rrfdth2-sys/WindStars/blob/3ed22fc687db004510970ee061130262e37a4efa/checks/p0-876-drybank-land-web-20270101/README.zh-CN.md) 24文件回读，报告blob `a4621875fee756bbdc96359140e4e57ebc34c716`。原876地形候选私有QA增量12,439B SHA256 `246da3ff15a64db3b888c49cce11c4ba029d64f679bd568dc11351e5e47bfda7`，10成员及两个CLI入口独立取回回读。原101 Web项100逐字同，主模块内存替换区1869→2649B，原件前后校验、10完整性负例、7非启用值、8参数拒绝及11事件计算负例通过，安装文件无写。一次实绘锁遇忙exit73未启动，不重复六次原生；真实WebGL、首屏和地标、设备与GPU/FPS NOT RUN，HOLD OFF，未叠P1/路牌。Windows本机仍离线，原图画质、冻结、联锁双挡架、主干及PR、用户档原样，0新轨无APK。预览72.5/100，实查87%。

## 2027-01-01 11:55（UTC+8）｜原生地表构造高度复用 PASS，独立候选待设备验证

- [74b4b8ce](https://github.com/rrfdth2-sys/WindStars/commit/74b4b8ce44bf0ab7e52bffed52ca677fe6087325) [报告](https://github.com/rrfdth2-sys/WindStars/blob/74b4b8ce44bf0ab7e52bffed52ca677fe6087325/checks/p0-876-drybank-land-20270101/README.zh-CN.md) 31项回读，报告blob `1b02e1ce786058d7665badfa0747809262396c1b`。原876独立land.ts 2,064B可逆候选，仅同步视觉地块一张57×57 Float64表，主块高度读取1,966,300→323,300（-83.56%，少1,643,000），底层公式1,864,787→327,127（-82.46%），同坐标Object.is零异，随机、非整数岩性、外延与物理流送保持。A/B/A地形4.134→1.505s（−63.60%），B/A/B 3.848→2.009s（−47.79%），平均总就绪分别快5.112/0.939s且单次慢0.240s，不能全归因；RSS均值+13.109/+6.332MiB，临时表独立可回收。六次CPU场景100近/100远/23外延属性、索引、材质变换摘要相同，529开口零封堵，首帧4755绘制/6,625,766面一致；三次64步10观测、四次合法传送含返草原，五稳定点接地、碰撞和流送摘要相同。非真实WebGL像素/GPU，Windows/Android/帧率未测；旧30.775s长任务未归因。默认OFF/HOLD，不叠加P1、导览或其他试件。原画质、地图、冻基、主干PR、用户档、联锁与双挡架不动，0新轨、无APK。72.5/100，实查88%。

## 2027-01-01 11:50（UTC+8）｜P1 真实 Web 载人升井单程 PASS，转辙触控错位待修

- [2a0fa51](https://github.com/rrfdth2-sys/WindStars/commit/2a0fa51c4e8dd87d78e106c0d3fa53e42b4aa6ee) [报告](https://github.com/rrfdth2-sys/WindStars/blob/2a0fa51c4e8dd87d78e106c0d3fa53e42b4aa6ee/checks/k-876-drybank-p1-lift-20270101/README.zh-CN.md)，28文件回读，报告blob `bec8c1ec13acf1cf4d684bf71bd610f272aee064`。原P1高档真实WebGL2 800×400、自适应关，独立自然档仅一次合法地图入低站，原矿车坐稳、行驶34.283m、转辙锁闭后授权、原车载人升58.435m（井台/碰撞体/乘员）；3019非零移动步，轨向0，带销移动/运动开门/运动行车许可计数0，上侧5479销定/5509开门/5527许可，5539仍同车原座停稳。914观测最大间隔6步，55可信触控事件。未独立采集门闭合传感器/夹紧/全程动态净空。
- 上升耗时570.580s，剩486.752s低于自设下降时间预算，停止在上侧，下降、返站、下车、步行均NOT RUN，往返HOLD，高站乘降点另约95.017m。首局额外点击保留，不拼接。两局在s=2.219m出现岔道面板时前进键中心x304→184（120px），原位松手会触发额外点击落在手动停靠；第二局随按钮移位再松手，无额外点击。原产品未改，先最小触控布局/按压归属修复与真实负例，独立候选；其他尺寸、Android/Windows硬件FPS均NOT RUN。原120+4文件不变，0新轨、双挡架、冻结、主干/PR、正式图和用户档原样，无APK。预览 **72.5/100**，实查88%。

## 2027-01-01 11:31（UTC+8）｜地下路口方向候选原生通过，首帧长任务仍待设备归因

- [7531afe](https://github.com/rrfdth2-sys/WindStars/commit/7531afe1477bfcf1d1aaa0a0997202f7be0f0b69) [报告](https://github.com/rrfdth2-sys/WindStars/blob/7531afe1477bfcf1d1aaa0a0997202f7be0f0b69/checks/p0-876-drybank-board-hud-20270101/README.zh-CN.md) blob `f517c7e2bcbae28568cce6c58c8aaf24a6b78a08`，17项及三份上游证据回读。独立原876 `src/main.ts` 536B可逆差量保留原 `mineHint(p)` 非空提示，原49真实浏览器记录回放20背侧空白恢复、29不变、21分支/12视角及TS通过，无新增逐帧射线/物理调用。受控遮挡反例证明四角入镜仍可能不可读，因此保守保留原方向，正面可能HUD和牌同显，动态遮挡、正面可读、候选真实WebGL均NOT RUN、发布HOLD OFF；未叠加预计算/P1，不改原画质与游戏。
- 首帧现有Long Task 30,775ms起25,978.2ms，动画帧renderStart相差0.3ms，路牌完成后7,273.7ms发生，就绪在峰值结束318.5ms后。窗口重合不能相加，未记录函数栈/上传/GPU，不能判着色器、Rapier或GPU瓶颈，queueSurface59明确在ready后。停止重复启动软绘，待实际设备trace；不动主干/冻基/地图/用户档/联锁双挡架，0新轨、无APK。预览 **72.5/100**，实查90%。

## 2027-01-01 11:20（UTC+8）｜P1 高画质真实 Web 矿车停靠→离车→菌檐游记短程 PASS

- [a683da6](https://github.com/rrfdth2-sys/WindStars/commit/a683da66e9a68ae108a9fb07827dcabfd0017b93) [报告](https://github.com/rrfdth2-sys/WindStars/blob/a683da66e9a68ae108a9fb07827dcabfd0017b93/checks/k-876-drybank-p1-rail-20270101/README.zh-CN.md)，25项回读，blob `86567a04f71c9260c60cfe974f1d27c1f85b1cad`。同一新P1高档WebGL2软件绘制全图，仅一次合法地图入潮汐廊站（97步接地）；157在座、211真点下车时0.627m/s被拒绝仍在座，滑行0.126m刹停，倒回1.800m原站433步零速制动，481步原下车站稳，距车参考2.020m，碰撞/摇杆/攻击恢复，547步走出1.36m登乘范围上车撤销，无另一服务抢占。原车往返0.602m。离车步行67.185m岔口+22.764m菌檐两处观察及返回，总89.949m，2834已收录「一滴过双檐」，3002重开导航见「再访双檐」，会话游记非永久奖励、未点击再访。787事件、494观测接地、175可信触摸、18点击/17摇杆完整，最大观测跨6步，不称严格逐步接地；生命100，求解恢复同、无旁路，双挡架/接收闭锁/5车2井/0-5.8m禁接区保持。首局环境断连HOLD，第二局独立空档从归档恢复，数据不拼接。原120+4文件及70美术同，退出锁释放。未测P1完整双车联程、载人升降、Windows/Android实机、用户档和硬件FPS，无APK、0新轨，原包/地图/冻结/主干/PR/联锁双挡架保留。预览 **72.5/100**，实查Work/Codex 91%。

## 2027-01-01 11:03（UTC+8）｜路牌缓存真实高档浏览器命中 PASS，正面可读性未验，发布 HOLD

- [801c3cd](https://github.com/rrfdth2-sys/WindStars/commit/801c3cd6b28d36473898f73bf42caf85ea8d50a2) [报告](https://github.com/rrfdth2-sys/WindStars/blob/801c3cd6b28d36473898f73bf42caf85ea8d50a2/checks/p0-876-drybank-board-web-20270101/README.zh-CN.md) blob `3656fae776027a79bfc636cca55c5da794ab5fe9`，23项回读。原876独立高画质Chromium158/SwiftShader WebGL2，89真实加载，单主模块内存替换，4,316,556B指纹、6取表全命中（含合法null）、回退0，五牌位置/朝向/几何/材质参数同原算法，字体栅格未跨运行时比。34可信输入，正常出生、合法传送辉晶洞窟、跑到距牌6.145m、站稳关/开，49地下样本HUD原规则，绘制±2/面±14。原牌背侧约3.189m，HUD切换截图通过但正面文字不可辨，原有HUD同层10m隐藏时存在牌不可读，不是缓存所致。58观察/346步、原碰撞/求解/安全边界保留。
- 导航→ready 57.072s、路牌观测441.1ms，最长30.775s Long Task约在路牌完成7.27s后、首次M→DOM697.6ms；仅软件绘制候选一次，无真实硬件/原版浏览器A/B，不能推断启动净收益或FPS；后续需设备分段、保留原缓存HOLD/OFF。独立 QA 增量 DryBank-876-Boards-QA.zip 12,367B SHA `a9e51845a3e7fcc6e28e1488e8c67054cfe991eced65de381fb6e2d82bcf7cc7` 私有回读8项通过，原101项事后校验、原包不改，明确不混P1；原版/候选可选入口、错版拒绝、运行指纹不符原路。未生成APK、0新轨，主干、冻基、正式地图、原档、联锁双挡架保留。预览 **72.5/100**，实查Work/Codex 92%。

## 2027-01-01 10:53（UTC+8）｜同一 P1 小差量实测旧版自然非空档→确认恢复→完全冷启动 PASS，已私发用户

- [267a589](https://github.com/rrfdth2-sys/WindStars/commit/267a589b29300f5667ed25ad5f4b90d353307c71) [报告](https://github.com/rrfdth2-sys/WindStars/blob/267a589b29300f5667ed25ad5f4b90d353307c71/checks/k-876-drybank-p1-cold-20270101/README.zh-CN.md)，14项回读，blob `0ddc745692cdeade67f29ecf502f085dc87763e0`。原454818c独立SaveQA自然从出生经地图到流灯古镇，观景点2到访1，旧档续原摇杆11.453m拾星1、震动开→关，原菜单导出749B正文563B同，原文件退出后完整。P1核原差量29,287B SHA同、101原/101候选、70固定美术同；独立空白P1原设置真实选档预览、确认前主/兼容/位置及备份不动，确认先490→491B原档保存再491B备份且导入563B原正文，自动重载落脚0.0021m、兼容26B。完整关闭浏览器后同独立P1 Profile fresh=false 冷启差0.0027m，2观景点/1到访/1星光、震动关、491B备份和26B兼容保持；真摇杆出2.005m回2.171m，46冷启位置样本接地、11进入领取范围，不重复奖励，自动保存正常。446事件127去重物理步，原双挡架/接收闭锁与高档观测，旧导出文件完整。首段导航偏好键断言原失败保留，驱动只允许旧端该键名、不读值、同测试旧档续，非改游戏。
- 已用原私有增量附件向用户交付（消息于10:53送出），文件名 WindStars-DryBank-Desktop-P1-Delta-20270101.zip，29,287B SHA `64a998b097fcea18b7340221f4352bee14a9c948b0d2e07b6f16200e2754b475`；需原104.6MB DryBank 876新解压副本，Add四件同级 Play-Desktop.cmd，独立Profile，旧文件须主动导入。普通旧Play-High直接导出、真实Windows/Edge、Android、实际玩家档迁移与FPS仍NOT RUN。未重新编译/重包；0新轨，无APK，主干、正式地图、冻基、用户档、安全联锁双挡架保持。因设备与完整交付门仍不满足，固定进度 **72.5/100**，实查 Work/Codex 93%。

## 2027-01-01 10:35（UTC+8）｜地下导览挂点预计算原生 PASS，发布 HOLD

- [9b693874](https://github.com/rrfdth2-sys/WindStars/commit/9b69387468623d40dca0309fcd86be6299e8d4db) [报告](https://github.com/rrfdth2-sys/WindStars/blob/9b69387468623d40dca0309fcd86be6299e8d4db/checks/p0-876-drybank-board-mounts-20270101/README.zh-CN.md) blob `4ec268baf42d2fba08e92a897184ae6fac32075e`，25 项回读。原876贴墙268次→0，A/B/A构造平均2539.580→259.336ms（-89.79%），B/A/B 2056.048→108.781ms（-94.71%），含输入校验；总就绪25.397→19.627s及22.807→20.065s，其他阶段波动不可全归因，最长间隔仍6.76–9.15s。原6定义离线原算法5牌1合法null；4,316,556B几何等完整指纹，27项异常回退，岩壁平移新算法原路268次重算6牌，无交集0牌，正常五牌位置、法向、几何/材质/Canvas摘要同。原CPU高档A/B/A各235步40观察、合法传送辉晶洞窟步行至6.677m，19m可见、10m HUD、开关及主画面2绘制与原一致，碰撞/角色/求解/双挡架原同。原HUD在部分采样隐藏时牌未产生主画面提交，是原有语义，未修。
- 私有可逆差量9,553B SHA-256 `a520f31194cf2bab3d704835b53ab80ef7c6fda4fdfc04d66c1278da02dd1a7e` 独立复建及Library回读一致；严格对应原Web入口，默认OFF，原启动器原清单不允许覆盖。真实浏览器/GPU/屏幕像素/硬件启动/FPS/地下旧档与 L-2 路线 NOT RUN，不将 CPU 启动耗时当真机。原交付包、地图、画质、冻基、主干/PR、档、联锁与双挡架不变；0新轨、无APK。预览 **72.5/100**，实查 Work/Codex 94%。

## 2027-01-01 10:22（UTC+8）｜独立桌面存档 P1 候选真实高档 Web PASS，待完整冷启动

- [1562f6b](https://github.com/rrfdth2-sys/WindStars/commit/1562f6b25bb3306324770446625490b6fcf17795) [报告](https://github.com/rrfdth2-sys/WindStars/blob/1562f6b25bb3306324770446625490b6fcf17795/checks/k-876-drybank-desktop-preview-20270101/README.zh-CN.md) blob `6e55537981c522aa413ec3a92f3386a37c6b4f64`，24 项逐一回读。只改 `src/core/manage.ts`：读取期间禁用二次选档，异常恢复按钮，有效新预览清旧失败/取消提示，保留导出错误及真正冲突。原菜单禁WebGL对照 10 次确认前 347B/23B 同、不生成备份，确认/并发拒绝、一次主动下载、防覆盖/复用拒绝。原高画质完整 WebGL2 新 P1 入口真实 36 可信触控、3 可信文件变更、89 实际加载；导出 670B 正文490B，真实镜头震动开→关，无效/取消后主/兼容 490B/23B 同；确认先保存491B→备份491B→导入490B，自动重载接地误差约1mm、偏好开，原备份导出671B正文关。退出两文件仍同。未测 P1 完整冷启动、自然跨版拾星、实际玩家档、Windows/Android，不能与旧入口 3aa6cc8 拼接宣称全通过。
- P1 私有小差量 ZIP 29,287B SHA-256 `64a998b097fcea18b7340221f4352bee14a9c948b0d2e07b6f16200e2754b475`，Library 内独立回读通过；基于对应原 DryBank 876 包 4 个新增文件，`Play-Desktop.cmd` 单独 Profile、原 `Play-High.cmd` 及原档保留，不扫描旧 Profile、不自动导入。候选源摘要 `c8a619c21827407fa3c4d51792795da5fc941d608651bffab60b87bb9d20f83b`，Web `bc7f199266391203cc86571ac11913f7cdd2c73a2b9fce0e4076f295886365a9`，101 Web 中 86 原同、14 引用更新，主重新编译，70 固定美术及17运行库原同，102源码锁57开关、TS与30存档检查通过。独立新目录重建，移除4项原120文件同。保留候选待冷启动补验，无 APK或重打大包；新轨0m，冻基/主干/原玩家档/地图/联锁双挡架不变。预览 **72.5/100**，实查 Work/Codex 95%。

## 2027-01-01 10:05（UTC+8）｜启动长任务归因，单次让步 HOLD；地下导览贴墙可预计算

- [ca140695](https://github.com/rrfdth2-sys/WindStars/commit/ca140695157f92bd54110a98f32384c4cf85a967) [报告](https://github.com/rrfdth2-sys/WindStars/blob/ca140695157f92bd54110a98f32384c4cf85a967/checks/p0-876-drybank-startup-20270101/README.zh-CN.md) blob `f6b4afdef7fdbc7c01d8abcb6661dc0d3cf4c1d5`，18 项回读。原高档 876 同源 CPUOnly 1280×720；原 A 最长回调间隔 8.664/10.337s，候选 B 4.240s，另一实际钟 A 8.639s→B 4.734s，但就绪 20.132s→22.335s，故 **HOLD OFF**，非设备 FPS。保留原世界构造顺序、首步和按钮就绪守卫；功能匹配通过，早期强制 DOM 事件原/未护试件 ReferenceError 并非已证真实触控故障。原首帧实际钟 6 固定步不改；旧冻结/轨道/碰撞/角色不动。
- 新热点：单次地下导览构造 1666.895ms，268 次 Three 岩壁贴墙射线 1635.821ms（98.136%），6 定义中 5 牌、1 无合法位置；5 牌离地表出生 244.306–339.358m，均初始不可见。刚体 25、碰撞 479 构造前后相同。不是 Rapier，未删除路牌；下一步在几何、变换、定义、算法版本相符时预计算，未知/不匹配原算法回退，保留负结果与同层导航/HUD。实际 Chromium/Windows/Android/旧档均 NOT RUN。进度 **72.5/100**，实查额度 97%，未占实绘锁，余盘约 222MiB，无 APK、0 新轨，主干、冻结、用户档、正式地图、联锁及双挡架不变。

## 2027-01-01 09:57（UTC+8）｜独立 SaveQA 完整跨版本真实 Web 恢复、重启、奖励去重 PASS

- [3aa6cc8](https://github.com/rrfdth2-sys/WindStars/commit/3aa6cc84f9978fbb0b9f1d809df802aa4119b8b8) [报告](https://github.com/rrfdth2-sys/WindStars/blob/3aa6cc84f9978fbb0b9f1d809df802aa4119b8b8/checks/k-876-drybank-confirm-20270101/README.zh-CN.md)：19 项逐项回读，报告 blob `e1b2bd65e7e10698908ec4f46c883b83f33bb89c`。454818c→DryBank 876 原高画质 WebGL2 独立 SaveQA，4 次浏览器启动关闭、79 可信触控、每次 89 实际加载文件；旧版原摇杆步行 11.454m 拾星 1，原菜单导出 690B，正文 508B，与原档摘要相等。新版原文件选择、无效导入/预览取消不改 491B 主档及 23B 兼容；确认先更新当前存档、备份 488B，再导入原 508B 正文，页面自动重载接地误差 0.00220m；完整关闭重开误差 0.00280m，星光及观景点各 1、24B 兼容原同，走出 2.194m、返回 2.308m、进拾取范围 11 样本无重复奖励，导入前备份原菜单导出 668B 验正文一致。
- 同一新版测试档原地图自由传送流灯古镇落地站稳，观景点增至 2、星光仍 1、到访 1，冷启动原地图显示「循星之旅 1/7 银月门」。不是七站全通、铁路或道具使用。旧脚本区域坐标误比及附加导航偏好键断言原始失败保留，后续独立核对，非改游戏。有效预览后旧校验失败/取消文案可能残留（`src/core/manage.ts`），独立微修待验。实际玩家档、普通产品启动器迁移、Windows/Android、APK 均未测；原游戏/档、冻结、正式地图、碰撞、联锁、主干、PR 和双挡架不变，0 新轨。完整预览仍 **72.5/100**（交付尚为部分），09:57 实查 Work/Codex 97%。

## 2027-01-01 09:40（UTC+8）｜铁路固定件结构复核 HOLD，W01 离线读取器通过

- [e26ebab](https://github.com/rrfdth2-sys/WindStars/commit/e26ebab85652725082458629293fd39674fec831) [报告](https://github.com/rrfdth2-sys/WindStars/blob/e26ebab85652725082458629293fd39674fec831/checks/p0-876-drybank-rail-structure-20270101/README.zh-CN.md)：14 项回读，报告 blob `915286590abb2a92b20bc1cb130cd111ead41a38`。原版 DryBank 876 两铁路根每相机 800 次提交：498 件已试 P0-132 区域实例，88 批原生实例轨道，175 活动/安全，29 分区散件，10 其他固定件。9 根独立重复轨枕两相机最多省 16/3932（0.407%，面数不变），不重复实施；P0-132 曾验证无重复矩阵上传但转镜仅 3/6 更快，且有 1/255 像素差，HOLD 原版。镜面与铁路交集 800 笔，不相加；非 GPU 耗时。
- W01 原 155 项核对，新离线读取器 20 项时序/负例通过；可取得整帧 GPU 计时（若支持且有效），当前缺分通道 GPU/线程 CPU。设备 P50/P95、像素、新旧 A/B、Windows、Android 均 NOT RUN。未改交付包或原游戏。停同类实例化，等待真实 W01 记录，再决定何处攻关。预览仍 **72.5/100**，09:40 实查 Work/Codex 99%。主干、冻结基线、用户档、C03、联锁、双挡架原样；新轨 0 m，未生成 APK。

## 2027-01-01 03:03（UTC+8）｜独立桌面存档导出→新版原菜单预览 PASS，夜间检查点

- [183cd3c](https://github.com/rrfdth2-sys/WindStars/commit/183cd3cf487f1e68be0a8d4cdc9b72bb32d75670) [报告](https://github.com/rrfdth2-sys/WindStars/blob/183cd3cf487f1e68be0a8d4cdc9b72bb32d75670/checks/k-876-drybank-desktop-qa-20270101/README.zh-CN.md)：原454818c和DryBank 876启动器独立QA只新增3个文件，原各120运行/101Web/70资源保留。受信主页面原可见按钮主动点击门控、一次性随机凭据、同源原封装校验、固定本地新文件/防覆盖/回读成功才确认，无网络上传、与W01诊断独立。禁WebGL隔离Chromium合成夹具旧版原菜单真点击导出542B，关闭后文件完整；新版原文件选择→预览1观景点1星光→取消，347B主档与23B兼容档不变，未授权/复用/重名拒绝。15,282B私有八项增量独立回读，未重打大包。
- 未点确认恢复并重启、未测真实游戏/玩家档或Windows/Android实机，不拼接上轮原生旧档当完整迁移，无正式部署。保留原Profile，诊断JSON不是存档。原图/画质/游戏代码/存档协议键/冻基/联锁双挡架/主干PR不动，0m新轨，无APK。固定完整预览72.5/100；两既有工作线均已收口，额度实查6%，剩余关键为真实设备采样、实机存档/联程，不再重复同质云端试验。后续等设备记录或有额度且明确高价值工作时接续。

## 2027-01-01 02:53（UTC+8）｜湖岸渲染主负担归因及夜间阶段收尾

- [0eadafd](https://github.com/rrfdth2-sys/WindStars/commit/0eadafdedcc826d8ef4812a2efeda0bbbf2a1fde) [只读报告](https://github.com/rrfdth2-sys/WindStars/blob/0eadafdedcc826d8ef4812a2efeda0bbbf2a1fde/checks/p0-876-drybank-lake-submit-20261231/README.zh-CN.md)：原DryBank高档泳步307，主1775笔/2137472面、镜面2102笔/2344638面、阴影54笔/510659面、调色1笔/2面；总3932笔/4992771面。ridge-tide与exchange.physical-lab两组铁路合1600笔/310568面，占40.69% draw；CommonTree_5 112笔/1027786面；Forge镜面453132面/主62064；既有不同投影或阴影重复对象不等于可删。三个视角单通道对象ID及排除蒙皮/实例后精确重复键均0。CPU清单与旧实绘63共同步号提交/面/角色/碰撞同，累计查询差64–65次；非硬件耗时。
- 唯一空地被格试件50/74/74笔减少、最多1.88%，三角面不减，独立启动排序与粒子盒差，像素等效/净耗时未证，HOLD/OFF，不进入交付。不再为零面笔数微调；W01实机沿同路线分别采镜面/主场景、铁路小件、求解阶段与墙钟P95，在设备支持时核GPU计时有效性。完整地图/画质保持；无真实FPS结论。
- 截止02:53两既有工作线均完成隔离证据。7项历史档回读、W01双入口验证、星泉105.866m及铜轨216.043m往返、上浮提示真实触控零错位等已归档；正式综合预览仍是原交付692fa1d，固定72.5/100（11PASS、7PARTIAL、2未达标）。实际共享额度6%，不再派重复测试，待实机记录或可用额度后继续高价值缺陷。主干/PR/冻基/正式地图/画质/原玩家档/联锁/双挡架保持，0新轨，无APK、无Android及Windows硬件帧率声称。

## 2027-01-01 02:50（UTC+8）｜454818c → DryBank 自然生成隔离测试档兼容

- [9cc2c4a](https://github.com/rrfdth2-sys/WindStars/commit/9cc2c4a4658514df8e7fb764433e12d898ab9dfc) [原始报告](https://github.com/rrfdth2-sys/WindStars/blob/9cc2c4a4658514df8e7fb764433e12d898ab9dfc/checks/k-876-drybank-save-upgrade-20270101/README.zh-CN.md)：独立旧454818c CPU原控件生成新档，第220步获得1星光，246正常退出；原自然档设只读、全部键值原样复制至新目录，新876按相同原键恢复，首次自动保存前493B主档11字段/24B兼容摘要同，1/30星光、28步站稳差1.5mm，续走1.287m不重复奖励，79步接地，最终仅位置变且兼容档零重写。旧路线保留87离地及22墙标志，退出站稳，合计325求解无旁路。未读取或修改任何用户旧档。
- 两版本游戏存档前缀实际相同，但两个Windows启动器各自独立Profile，不会直接继承。设置虽有导入入口，源码检查两原包桌面导出缺X-WindStars-Save凭据，未实测浏览器迁移；诊断JSON不能作存档。保留旧包与原Profile，不手工改键、复制浏览器目录或覆盖玩家档。当前仅CPU隔离原键读回PASS；真实浏览器跨包/Android/实际旧玩家档/其他旧版NOT RUN，交付门仍PARTIAL，固定72.5/100不变。主干/PR/正式图/画质/冻基/联锁双挡架保持，0新轨无APK。

## 2027-01-01 02:39（UTC+8）｜最新 DryBank Windows/Web 性能诊断 W01 独立交付

- [dfd1295](https://github.com/rrfdth2-sys/WindStars/commit/dfd1295131ab4c693566f73e273e95f1a090b45b) [报告](https://github.com/rrfdth2-sys/WindStars/blob/dfd1295131ab4c693566f73e273e95f1a090b45b/checks/k-876-drybank-windows-trace-20270101/README.zh-CN.md)：最新DryBank 876原包、1774c9e诊断Web和daf8788独立桌面入口复用，清洁Web逐字节相同，诊断Web仅入口导出适配/版本/独立前缀与停车键两模块，99/101未动、70美术资源同、逆向恢复诊断101项；W01源码摘要34267cc…、清洁574e2a40…、诊断b4f00f4b…，记录默认关、GPU计时默认关。私有ZIP 19,835,058B、SHA ab3f017068bf1bbd0a067d23b1dd5db04d3dbf1d9d7694d9959d13dc2bc88b51，独立下载字节同、155清单、双101项启动校验与cmd静态核对通过，已交用户。
- 原编译HTML/CSS与记录器在禁WebGL独立Chromium真实10次点击、自然10s、显示/Blob下载、防重名覆盖、失败回显；测试页模拟地图观测/落地，不是真实游戏帧率。14合成旧键值未变、旧值访问0、15读取/写入皆新前缀。清洁/记录独立新Profile，原包保留。实际Windows双击/高画质全场/硬件FPS/Android真机NOT RUN。
- 操作：新目录解压，Node22/24和Edge/Chrome，Play-Trace.cmd，地表/地下各10秒站立3s、走2s退2s、转镜3s，导出JSON至Downloads/WindStars/DryBank-876-W01供分析。未混水中HOLD补丁，无APK、无主干合流、无关闭PR、原图/画质/冻结/存档/联锁双挡架原样，0新轨。完整可玩预览72.5/100，硬件性能门不加分。

## 2027-01-01 02:28（UTC+8）｜水中 HUD 修复候选真实触控/排版分项 PASS

- [4473524](https://github.com/rrfdth2-sys/WindStars/commit/44735246957a4b26cf371bdaa83662d76fd0fc05) [报告](https://github.com/rrfdth2-sys/WindStars/blob/44735246957a4b26cf371bdaa83662d76fd0fc05/checks/c03-drybank-rise-display-20261231/README.zh-CN.md)：75c7ebc 同一候选高档844×390 Chromium实际出生→织藻浅滩→泳潜升返浅，42泳样本27跃/15升、提示与控件错位0；338步升与提示同步出现、428步同步撤下，21可信触摸均释放。三原图核验及12文字范围无所测溢出/重叠，提示字号小真机可读性待验；344、356两样本潜深比标示水柱0.1m高，原公式未改、未检查水底接触，不能判为穿模。实际游泳画面提交3889–3938、三角面4952210–5019942；仅软件渲染/高档场景计数，非硬件帧率。
- 浏览器关闭API未获成功回执，保留会话HOLD、候选OFF；外层退出0且事后无残留目录/进程、锁释放。私有1312579B三原图异目录核验，产品无新增变更。不改正式地图/冻结角色/画质/玩家档/联锁双挡架/主干PR、0m新轨、无APK。其他尺寸/地下/真机/完整回归未测；固定72.5/100不变。

## 2027-01-01 02:25（UTC+8）｜铜轨步行线索往返验证

- [acf0e96](https://github.com/rrfdth2-sys/WindStars/commit/acf0e96ba6293b503430ce96d4dc0d7370ffd4db) [报告](https://github.com/rrfdth2-sys/WindStars/blob/acf0e96ba6293b503430ce96d4dc0d7370ffd4db/checks/k-876-drybank-copper-20270101/README.zh-CN.md)：DryBank 铜轨是步行路标，不是独立乘车线。原新档月脉矿口一次合法地图传送，原摇杆沿铜轨→辉晶洞窟→沉钟遗迹→夜镜地湖，湖岸出现星泉水道提示，再原路返回地表。往返216.043m、3220移动位置样本接地，1112样本位于轨条间；无撞墙、涉水、飞行、乘车；实际F仅普通互动提示。3292+85=3377求解步，重启同档三处到访各一条，续走0.704m；任务物品星光0。与星泉水道和此前铁路验收为独立档，不冒称同局联程。
- 不改产品、正式地图、画质、存档、联锁双挡架、主干/冻结/PR，0m新轨、无APK。真实浏览器可见路标、可信触控、设备FPS均 NOT RUN。完整预览72.5/100；本轮关闭重复原生线索专项，转最新DryBank实际性能测试入口。

## 2027-01-01 02:16（UTC+8）｜星泉水道完整往返及永久到访

- [ed5117d](https://github.com/rrfdth2-sys/WindStars/commit/ed5117de2263a9a035f58d103090439117cb1f34) [原始报告](https://github.com/rrfdth2-sys/WindStars/blob/ed5117de2263a9a035f58d103090439117cb1f34/checks/k-876-drybank-starwater-20270101/README.zh-CN.md)：DryBank 新档原地图一次至夜镜地湖，正常入水，石幕表面直行20步被阻，潜水穿幕（551→552步）→上浮→星泉密殿990步写入到访→原路潜水返程（1613→1614）→返岸及保存→完全关闭同隔离档第二进程，两处永久记录保持，原位恢复后走1.005m。2049+85=2134物理步，往返105.866m、游泳72.971m，返岸回差0.063m，HP100；两次离水约0.15s自动接地。仅该轨迹采样最小顶部距幕底0.230/0.290m，不代表全水域净空或画面无穿插。无任务/道具额外奖励，信件到密殿的全线未测。
- 首轮重启检查因测试器错误套用地上106活动件假设中止，保留断点；复核改为原注册初值+唤醒−退场守卫，地下229，两个独立新档往返2049步原始数据逐字节同。原游戏源码无改动，守卫及双挡架有效，0新轨无APK。可信 Web/Windows/Android/水下重启/真实FPS NOT RUN。固定完整预览72.5/100，不把原生到访升级为全面奖励门。

## 2027-01-01 02:08（UTC+8）｜真实水中 HUD 缺陷最小修复候选

- [75c7ebc](https://github.com/rrfdth2-sys/WindStars/commit/75c7ebc5287ab21aa3183af4047254e2600cb9e3) [完整报告](https://github.com/rrfdth2-sys/WindStars/blob/75c7ebc5287ab21aa3183af4047254e2600cb9e3/checks/c03-drybank-rise-hint-20261231/README.zh-CN.md)：最小 `src/main.ts` HUD 逻辑，仅在原按钮判定为升时提示上浮；浅水提示下潜、回浅撤提示。原已实绘63游样本同源投影错位52→0，原控制回调 A/B 各314步的144游泳步错位82→0、正确上浮提示均62，19输入/313状态/6档观察一致，18只读边界覆盖。完整未舍入骨骼摘要存在差异，独立前147步最大旋转差6.16e-13rad，后147步未逐分量校核，不宣称全程逐位相同。
- 两次离线构建101文件清单一致、70美术资源逐字节同，原876文件源树可精确回退；14,502B私有差分10项异目录回读并正反复建。候选实绘/可信触摸/排版/硬件尚 NOT RUN，生产 HOLD/OFF，未替换用户交付包。原正式地图、冻结角色、存档、轨道联锁、双挡架保持，无主干合流、无APK、0m新轨。固定完整预览72.5/100；仅候选通过本地验证，未升级验收门。

## 2027-01-01 02:02（UTC+8）｜听风楼真实 Web 最终补测 HOLD，转设备

- [3c3dea4](https://github.com/rrfdth2-sys/WindStars/commit/3c3dea41cd1faf0c021a8b547949c44b8b789148) [设备复测入口与实录](https://github.com/rrfdth2-sys/WindStars/blob/3c3dea41cd1faf0c021a8b547949c44b8b789148/checks/k-876-drybank-letter-reopen-20270101/README.zh-CN.md)：同一 DryBank 正常新档高画质可信触控到听风楼，门前站稳后成功开门（20个可信事件、34个采样）。开门等待要求42步，67.102s内仅12步，停在第253步；同段软件渲染较上一轮每步0.619s→1.789s，2.89倍，提前结束并释放锁。无游戏拒绝证据；未进入楼梯、领取、重读、完整重启均 NOT RUN。a7a0a28 原生奖励及同档重启去重 PASS 与92d2975实际Web二层保持分立，不拼接宣称全程。
- 留下独立测试账户、原 Play-High.cmd、实地操作与任务/物品0→1→1→1核验说明；不清理任何玩家 Profile。结束云端同路径反复实绘，待硬件条件满足。无生产源码改动，保持原画质、正式地图、玩家档和冻结基线、铁路联锁双挡架、0m新轨、无APK。固定完整预览72.5/100，Windows/Android真实帧率未测。

## 2027-01-01 01:45（UTC+8）｜真实高画质 Web 水陆触控补验

- [d1c3662](https://github.com/rrfdth2-sys/WindStars/commit/d1c3662d4ce9423d95e098c406f0881d143a9af9) [实录](https://github.com/rrfdth2-sys/WindStars/blob/d1c3662d4ce9423d95e098c406f0881d143a9af9/checks/c03-drybank-shore-web-20261231/README.zh-CN.md)：原 DryBank 同场可信触控，正常出生→织藻浅滩干地→步行涉水→游泳→下潜约1.80m→上浮→返岸→步行→松杆待机。第685步返岸姿态、691步接地、727步普通步行、781步待机，返程9.205m。123画面样本、26输入事件。63个游泳样本中52个提示“升”但键仍“跃”，确认文案与实际控件有时间差；未观测潜深超过水深。会话操作时限后新手势未收到可信按下，独立再起步/普攻/像素贴脚 NOT RUN，整段 HOLD，不能归因产品卡控。关闭API超时后进程和临时目录清理，锁释放。
- SwiftShader 110 个传送后采样 654 步、913.769s 墙钟，推进率0.01193；该软件绘制成本不等于硬件帧率。原档隔离、六项进度与兼容镜像不变。游戏源码、正式地图、画质、冻结角色、玩家档、联锁、双挡架不改，新轨0m，无APK。完整预览固定72.5/100，无真机性能提升证据。

## 2027-01-01 01:20（UTC+8）｜DryBank 既有任务与水陆动作补验

- 完整可玩预览固定 20 门仍为 **72.5/100**（11 PASS、7 PARTIAL、2 未达标），未提升真机性能门。交付源仍为 692fa1d，原画质、正式地图、原玩家存档、冻结基线、联锁及双挡架保持。
- [听风楼 Web / 银月门原生](https://github.com/rrfdth2-sys/WindStars/blob/92d2975072b51261d7ae57630e7278f96e2d44e2/checks/k-876-drybank-letter-web-20261231/README.zh-CN.md)（92d2975）：真实高档 Chromium 开门、上木梯 3.600m，14.462m 步行，127/127 采样接地；等待松杆超时，距书桌 6.117m，领取/重读/浏览器重启 NOT RUN，HOLD。仅测试驱动候选等待 200→300 秒，语法及反向恢复通过，尚未复测。另新档银月门原生 359+254 步开门北行 8.601m、完全重启同档南行 5.684m，开门标记仅一条；非同局联程、非 Web 持久化。
- [水陆转接原生](https://github.com/rrfdth2-sys/WindStars/blob/eb32e3b5beea57182e6972207f1be81ff3b766b8/checks/c03-drybank-shore-20261231/README.zh-CN.md)（eb32e3b）：两局 744+680 求解，339/317 游泳步，1.562/1.797m 潜深，正常上浮、上岸、普攻，第二局滑翔收翼落地再跑。1398 个复算位置无地形胶囊相交，危险深水传送拒绝、档不误写；拒绝后短走末步 brake，未观察到 idle。6 步潜深显示超过水深（连续函数与碰撞网格差），保留缺陷，不声称画面贴合。共享实绘锁忙，真实浏览器触控/Android/Windows NOT RUN。
- 两项仅新增隔离验收证据，游戏内容未变；无 APK、无主干合流、无 PR 关闭、禁接段挡架保留、新轨 0m。当前高价值缺口为真实 Web 水陆控制及非空奖励重启，避免两线争抢单一实绘锁。

## 2027-01-01 · 00:55 DryBank听风楼永久任务与奖励ID一次性 / 原生CPU PASS

- [a7a0a28](https://github.com/rrfdth2-sys/WindStars/commit/a7a0a282a2f36b32ae55f7d11dce6ecdd350f8f8) [报告](https://github.com/rrfdth2-sys/WindStars/blob/a7a0a282a2f36b32ae55f7d11dce6ecdd350f8f8/checks/k-876-drybank-letter-20261231/README.zh-CN.md) bloba2b7d0b4d010a079123f349da39781ba9b9d41b7，3次隔离提交回读。最新DryBank原生产逻辑正常新档一次合法地图→开木门→上楼→书桌。第474步距桌6.186m交互拒绝档同，第580步1.864m提示，第581真实F领取“旅人的信”一次写入任务 windstars.base.hearth.beacon、道具 windstars.base.hearth.beacon.reward。首760步及同隔离文件重启59步，共819步，605移动步全部接地、23.994m步行、楼梯3.600m净升，HP100，早期传送/重启各3离地步随后恢复。离桌再回730重读、重启29再读不重复发奖，不用传送绕楼。
- CPU宿主真实存储setItem→隔离文件，新进程读取同文件，结束及交接时SHA均一致，主档621B SHA9a226485…、兼容23B SHA8ff43eb2…，重启位置同，初始化位置短暂改后关图保存同摘要。仅任务和道具ID存在，未找到该奖励背包展示/使用入口，不称已验证实际可用。星光0、解锁维持1、三访问领取前已发生。渲染锁忙未启动浏览器，真实Web触屏/浏览器重启、Android、Windows、旧档/硬件FPS NOT RUN。无源码或包变化、正式地图/碰撞/联锁双挡架、冻结/主干/玩家档原样、新轨0m、无APK。72.5/100保持，实查15%。

## 2027-01-01 · 00:54 DryBank界石D最后局部代理 / HOLD、OFF，停止此方向

- [9b7de1b](https://github.com/rrfdth2-sys/WindStars/commit/9b7de1bb5b8dd1b10b5eb5859a48f716b4fff503)，[原始报告](https://github.com/rrfdth2-sys/WindStars/blob/9b7de1bb5b8dd1b10b5eb5859a48f716b4fff503/checks/c03-drybank-ledge-d-20261231/README.zh-CN.md) blob30f60922ad6f920751e1434698c458cc22024821，31项回读。D从原A独立构建，只匹配该石形状、位置、旋转生成132顶点260三角面单一固定代理，未叠B/C。+36原生跳/落/回走普攻正常，+18站姿无输入仍2.883s下移61.19cm、单步31.21cm；真实高档Chromium 14可信触摸、51实绘样本，198→354站姿下滑60cm，前后无输入仍下滑，镜头不是根因。鞋采样最深8.59cm入原石、陡面剑技承托一处误准。原原版误攀仍已知问题。
- 根因报告控制器及游戏均触地、全速归零，而计算相对位移持续下移，31.21cm接近0.31吸地，未断言Rapier内部具体分支；D局部简化不解决根本问题，不改全局阶段/阈值、不伪造触地、不弱化验收。D/C/B均不合，保留已交DryBank，停止界石局部几何试验。私有571219B、47项异目录回读；实际Web反例已存、渲染锁释放，Windows、Android及完整剑技NOT RUN。模型、原画质、正式图、冻结、主干、旧档、联锁及双挡架原样、0新轨，无APK。72.5/100不增，实查15%。

## 2027-01-01 · 00:38 DryBank云环逐隼高画质触屏与重启 / 限定PASS

- [b383125](https://github.com/rrfdth2-sys/WindStars/commit/b3831250d566e46ea0535f391ee1bcdf44bddbec) [报告](https://github.com/rrfdth2-sys/WindStars/blob/b3831250d566e46ea0535f391ee1bcdf44bddbec/checks/k-876-drybank-aerie-20261231/README.zh-CN.md) blob508f717d4147450bcc3659dedfe70110ee92dfc6，3次隔离提交回读。最新DryBank源34267cc…/Web574e2a40…，原包原高档，136世界采样、115可信触摸相关事件、21点击、2完整摇杆手势。首次新档地图合法浮光港，步行观察/答题/回港 11.504m，97/97步行样本接地，传送后第146一离地样本下一采样落稳。742收录、766导航确认重访，点击重访主动结束、795仍显示已收录，第二圈未完成。重开浏览器同临时档位置XZ差0，浮光港visits=1保留，游记恢复首次入口为既有会话内设计，非永久印记。星光道具任务扩展0，解锁始终1，无重复奖励，主档退出与重启后仅clock不同、兼容镜像同。
- 五处游记静态均页面内布尔状态、v2档无这些标记、未直接奖励。此前原版月耳鸮/菌檐/风栖坡/溪风涧旧证据版本分开；当前新版本仅云环1处真实Web触控，其余4处本轮NOT RUN，不拼合。原120启动/101Web/70原资源、57开关/102锁，独占锁释放、退出全包同；不改源码、不变画质地图/冻结档案/双挡架联锁、主干新轨0m，无APK，Android/Windows及硬件FPS NOT RUN。72.5/100维持，实际额度16%。

## 2027-01-01 · 00:31 DryBank界石C真实实绘正例及陡坡反例 / HOLD、OFF

- [d68acd7](https://github.com/rrfdth2-sys/WindStars/commit/d68acd7b9765813b485b30948a6749c22c82d9a3)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/d68acd7b9765813b485b30948a6749c22c82d9a3/checks/c03-drybank-stone-20261231/README.zh-CN.md) blob 0aab993e5db2279d2cdf7cb59faf673f1ca2a3fc，33项回读。DryBank原A与C高档真实Chromium受信触屏，两局各29指针事件、首9相对输入一致；A左冲后误攀、120步空中按跳126滑翔；C起跳120、198落地222待机、转镜及384行走408挥剑432/438待机，多点释放、原画质/627刚体19636注册体、双挡架同。未验证早跳陡面实绘。
- 原生同输入相对+18早跳路线A误攀后滑翔，C正常跳但在72.5°陡石面127–300步显示idle/grounded且速度0，2.883s横移11.16cm下滑54.10cm；132步双脚采样最小距石面24.44/8.96cm，后续个别点2.46cm低于局部顶面。不能称理想落脚。非实验级微差，而是可见站姿下滑反例。保留原DryBank，不合C，不叠B，不弱化验收。C原522面原资源/模型65骨28动画同，30探测与原实际镜头证据保留，实绘锁释放。私有161770B、47项回读及正反补丁核验。真实安卓/Windows及全角度实绘NOT RUN；正式图、冻结4f11028、主干、旧档、联锁双挡架保持，0新轨、无APK。72.5/100不增、实际17%。

## 2027-01-01 · 00:20 DryBank独立安卓逐帧诊断源合流完成 / DEVICE HOLD

- [1774c9e](https://github.com/rrfdth2-sys/WindStars/commit/1774c9e5a58766dc1c99aac8d7ee3a5c51ff49a3)，[交付](https://github.com/rrfdth2-sys/WindStars/blob/1774c9e5a58766dc1c99aac8d7ee3a5c51ff49a3/checks/k-876-drybank-trace-20261231/DELIVERY.zh-CN.md) blob a2b9b981fdf3109d29f14594193d52210d128609、[实测](https://github.com/rrfdth2-sys/WindStars/blob/1774c9e5a58766dc1c99aac8d7ee3a5c51ff49a3/checks/k-876-drybank-trace-20261231/README.zh-CN.md) blob 23699435a07eee859c92cfff84e6945b1e53fc7d，4次隔离提交回读。只用最新DryBank基线34267cc…/574e2a40…与已验2b13ed3/daf8788诊断工具，独立应用 art.windstars.drybank876.trace1，默认记录/GPU OFF，独立玩家及诊断通道、无自动上传。107项工程摘要ef45d275c070f5664989a77ab46bea5090596f837c84bb0543fefb0e45cae064，101诊断Web清单cc236e9da085a8a5bcd39548bcda4fb121fad839e137cb1a6c6618355f1df717、70资源与原版同。Java16类编译、28DOM/19系统模拟通过。
- 原生218步同局地图蓝萤庭/回光密道正常干地，30个受控回调450字段一致，28057/9568B两个部分记录经真实JS→Java传输类逐字一致，13模拟旧键0访问，记录身份/错源/错误ID拒绝，不能推算真机FPS。私有增量226920B、43项，SHA256 e501ddf15b647c86055567bd56bb24957b9be76aeb1b41c4a56fd9879d9a7170；独立下载42内部摘要及107工程文件复建逐字相同，配套已交DryBank底包；可按README单命令准备源件。Android封装/安装共存/WebView真实触控/系统文件写入再读/硬件FPS NOT RUN，尚无APK。正式地图/画质/冻基/主干/PR/存档/联锁双挡架保留，新轨0m。72.5/100不增，实查18%。之后须明确用户批准时才发独立包并实机采样。

## 2027-01-01 · 00:05 C03 最新876原角色实际触控与界石误攀 / 原版功能实证、候选HOLD

- [99e1b9a](https://github.com/rrfdth2-sys/WindStars/commit/99e1b9acfade01f7d25c18e7eaf350fb7794eef1) [报告](https://github.com/rrfdth2-sys/WindStars/blob/99e1b9acfade01f7d25c18e7eaf350fb7794eef1/checks/c03-cloudbrook-876-controls-20261231/README.zh-CN.md) blob0b04940996cfc7f804b96baa1a7dc2a21468b33d、38项回读。原550da8e角色65骨28动画169202面，高档Chromium 38实绘观察12可信触摸事件，84跳、162下刺168落地、204待机216持杆228走、246第二指攻击252–270挥剑276/282恢复，持杆位移0.471m，无报错。原生跑跳/闪避/普攻/技能Q切换/蓄力取消/失焦和恢复输入通过。原空地678步控制记录同，44,070组骨变换最大旋转差1.19e-12rad。
- 界石真实模型最东与世界盒偏差0.56052m，原版左冲第51/204步离模型侧碰，误攀后按跳变滑翔，后来仍落地恢复，非永久锁死。B收紧盒候选仍有空边/误攀，明确否决。C保留原522三角面封闭网格只替换该一件固定碰撞，两个正常输入路径共731步末无采样穿入，最近胶囊净距0.012m，跳起、落地、继续操作；其余19,635个碰撞描述一致、TS通过。C候选HOLD/OFF，贴脚、斜坡滑、镜头、真触控及全向翻越未验，不入产品。私有394477B、88项回读18证据重建，无生产/4f11028冻基/实际档/原画质/正式地图/铁路联锁/双挡架变化，新轨0m，无APK。72.5/100不变，实际19%。继续仅验证C候选相关真实体验，不叠B。

## 2026-12-31 · 23:56 DryBank 地湖修复完整候选 / 五层44地标原生PASS、独立私包交付

- [692fa1d](https://github.com/rrfdth2-sys/WindStars/commit/692fa1d6ac7d09ae0341f8dae4adf3def902e9fe) [完整交付回执](https://github.com/rrfdth2-sys/WindStars/blob/692fa1d6ac7d09ae0341f8dae4adf3def902e9fe/checks/k-876-drybank-20261231/DELIVERY.zh-CN.md) blob4d9bf95763daceb9499bde671fe4752a8a870fa3、4次隔离提交回读。唯一修复1e9443c、无新增源变动。修复树34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145，101Web清单574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee。私有ZIP 104604866B、SHA256 45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef，129外层文件，独立下载逐字一致且两版各120启动文件离线重建同，原70资源/17runtime、102锁57旗保持，原876私包完整留存，Play-High.cmd Node22/24 Chrome/Edge。Windows实际运行NOT RUN。
- 同一修复源两局独立空档去重覆盖44/44地标（此前5+新增39，L−2 6、L−1 6、L0 20、L+1 4、L+2 8）；新增3802解算步、1551摇杆事件、41地图记录，短走回走40.912m，最短0.3945m、最大回差0.1954m，站稳后无离地/涉水/换层/扣血。2非法点拒绝位置主档兼容镜像同，33到访仍保留。下载后独立254步矿车在座第119步传送明确拒绝，正常下车走0.6043m后同一目标获准落草原。原有该修复树真实高档Chromium只蓝萤庭/回光密道2点PASS，42 NOT RUN，不混原版成绩；锁忙未重跑。无旧档实测、长联程重新跑、Windows/Android/hardware FPS。
- 固定20门首个完整可玩预览**72.5/100（11 PASS、7 PARTIAL、2未达标）**：地图第3门由2.5→5，依据同一候选五层完整具名地标落脚/短探索/回走及跨层守卫原生闭环、两个实际Web修复点；不等于地图每坐标或逐点Web真机验收，完整生态奖励、路线探索和长程Web分别仍有欠口。地图15/15、铁路15/20、角色12.5/15、景观15/20、性能7.5/20、交付7.5/10。其余门不变。实际额度20%。原画质/正式地图/冻结/主干/PR/档案/联锁双挡架保留，新轨0m，无APK。

## 2026-12-31 · 23:34 876独立 Android 逐帧诊断源码 / OFF、DEVICE HOLD

- [2b13ed3](https://github.com/rrfdth2-sys/WindStars/commit/2b13ed35da114268ecc9b569a229fe8566586240)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/2b13ed35da114268ecc9b569a229fe8566586240/checks/p0-cloudbrook-876-mobile-trace-20261231/README.zh-CN.md) blob be4b3976ed1349581eea67b29bafb525e2887f34，2次提交34项回读。采用已有授权原生宿主源/原补丁恢复，不从APK反推；独立包名 art.windstars.cloudbrook876.trace1，原生产876高档完整地图及自由传送，独立localStorage/IndexedDB/停车/寻路键，路径27读、9写或删，旧键访问0，合成4哨兵保留。Java ECJ/API35编译16类、101 Web/70静态资源校验。无APK。
- 默认OFF，10秒/传送落地记录、查看/导出JSON、后台停止、无桥复制提示；无自动上传。原生CPU无光栅受控回调草原10.054s/72回调432步、晶洞10.043s/82回调492步，154行15字段原计量对齐，83316/95252B JSON经Node MessageChannel和真实Java传输类逐字匹配；28 DOM模拟、19 JVM模拟系统回调检查PASS。受控时间不表示手机帧率。真实WebView消息、可信手机触控、Android文件选择器/再打开及荣耀GT Pro性能未验。
- 私有可逆增量131481B / SHA256 922c891a845f636218adb0ea1cc31f4186557b7c935e7e02b9e240e2fc715c4f、48项独立回读重建；沿用550da8e底包，尚未合入正在回归的独立地湖小修。未构建/签发/安装APK，不碰真实用户档、地图、原画质、冻结、主干、联锁及挡架，0新轨。70分不变，实际额度22%。下次需明确批准独立包，然后真机导出同ID/逐字回读、取消和切后台。没有硬件样本不反复猜测性能。

## 2026-12-31 · 23:25 876五层44地标清查，修复2处地下悬空 / 隔离候选

- [1e9443c](https://github.com/rrfdth2-sys/WindStars/commit/1e9443c0cd71ecdfabccd6f46a0b95cfc9e7e00b)，[逐点](https://github.com/rrfdth2-sys/WindStars/blob/1e9443c0cd71ecdfabccd6f46a0b95cfc9e7e00b/checks/k-876-regions-20261231/README.zh-CN.md) blob8e84c3f599444ac8ee3410c0c5b58ddd030dde30、[修复](https://github.com/rrfdth2-sys/WindStars/blob/1e9443c0cd71ecdfabccd6f46a0b95cfc9e7e00b/checks/k-876-regions-20261231/DIVE.zh-CN.md) blob010b2f2e489c5be8c99157335f8a8b62cbbd9a4d，82项回读。原876两局独立CPU真实原地图按钮覆盖44点：L−2 4/6、L−1 6/6、L0 20/20、L+1 4/4、L+2 8/8，总42 PASS、2 HOLD（蓝萤庭/回光密道各80步离地），无未测；通过42点短走最小0.3867m、回差最大0.1954m，四个空白点含2拒绝，真正靠近时正常到访，主档未访问真实用户。原版高档真实Web实点地表与天弦星庭2处并回草原，地湖空白点实际画布拒绝，其余只读列表。
- 两行差异仅改 `src/perf-travel.ts`，地下带高度的潜水地标执行既有角色站高检查，保留同层/载具保护/支撑/原搜索半径，无碰撞或地图变更。蓝萤庭、回光密道改落附近20/15m合法干地；候选原生610解算步，5具名地标、2空白点含拒绝，前两点均走0.604m回差0.133m。候选同一高档真实Chromium触控40事件、49接地观测帧，两地分别走0.391m，主档仅位置与时钟变化、23B兼容镜像同、零旁路、双挡架。两局独立不可当原版44通过；实际用户旧档/改后全44、真机、完整Web长联程未验。
- 候选源 34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145，Web构建574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee，120启动文件/101 Web/70原资源、17 runtime、102锁57有效旗。反撤与重应用、TS通过。旧私有交付包不替换，正式地图/画质/冻结/存档/联锁/主干/PR双挡架不变，0新轨，无APK。70分不提前增加，待候选全点及代表性相关回归；实际额度23%。

## 2026-12-31 · 23:09 P0 固定钢轨同帧提交试验 / HOLD、OFF

- [64c7d37](https://github.com/rrfdth2-sys/WindStars/commit/64c7d37493441a7d11ac158b21a82a3bbdc3ee15)，[原始报告](https://github.com/rrfdth2-sys/WindStars/blob/64c7d37493441a7d11ac158b21a82a3bbdc3ee15/checks/p0-cloudbrook-876-static-draw-20261231/README.zh-CN.md) blob 39caf1858dd6e96e0ef22aae3131ea890807cbd5，22项回读。876高档8机位无光栅命令对照：S43右转5356→4451（−16.90%），边缘4595→3985（−13.28%），出生4837不变，八机位三角面保持一致，23,861分发入口及89,216矩阵标量核对一致。JS同帧复放而非实际Web/GPU。
- 右转九组A/B/A主画面及倒影JS分发P50配对差+0.912/+1.340ms，23个独立边界夹具21通过、2例自发光/雾效不更新材质版本号导致旧状态。未证明净改善或与原画质像素一致，不入生产、停止重复调批大小；实绘锁忙后立即退出，Web像素、GPU驱动、Windows/Android NOT RUN。私有998,168B 38项回读与8份公开记录复算；原画质、物理、地图、冻结、档案、联锁、双挡架保持，0新轨、无APK。70/100不增、实查24%。

## 2026-12-31 · 22:46 CloudBrook 876 同一新档双车连续联程 / 原生生产逻辑 PASS

- [376d23f](https://github.com/rrfdth2-sys/WindStars/commit/376d23f31c83a1836eea0f8ceb28fadf7486090d)，[原始报告](https://github.com/rrfdth2-sys/WindStars/blob/376d23f31c83a1836eea0f8ceb28fadf7486090d/checks/k-876-through-20261231/README.zh-CN.md)（blob a16979dda1261e4d0ced89c8e785287272a0749d，9 次隔离提交，81 项回读）。同一新档、仅第25步起点地图选点，27,086连续物理解算步、451.43模拟秒、91真实生产输入指令（CPU DOM适配，非浏览器触屏）；无再次传送、重启、车辆状态注入、跨进程接续、求解旁路或回退。
- 银岭原客车空召18.739m，载客往返37.479m；0.520m全踏板（含中央0.420m）双向接地；东坡干路步行119.710m水平/123.323m含坡，随后正常召回另一台原矿车。空载升井58.435m及空车轨程129.300m，高站上车后载人行轨129.300m、井台下降58.435m；每趟升降3019移动步全核对制动/门闭/双销退/牵引零/通行禁令。低站停稳下车，步行74.865m（含菌檐17.938m），第26878步收录“已收录 · 一滴过双檐”、27066重开图见“再访双檐”。
- 两处各1步短暂离地、下一步恢复，HP100，不能称严格全程接地。仅诊断快照brake/rider滞后，实际控制与联锁正常。首轮DOM适配在召车前终止，另起空档完成全程，未拼接。源树9040000a…、生产Web清单df1be56e…与私发876一致，无源码、画质、原地图、档案、冻结、主干、PR、挡架变化，0新轨无APK。
- 这是重要同构建功能联运里程碑，不等于全线路、完整同局Web触屏、载人再上升、持久化/旧档、Android、Windows和硬件帧率；固定20门仍70/100，铁路15/20，待剩余实际交互/区域覆盖及完整回归闭环，不按已录步数抬分。当前实查27%，继续有效阶段收尾。

## 2026-12-31 · 22:44 P0 原 S43 固定下部合并试件 / HOLD、OFF

- [fd830f5](https://github.com/rrfdth2-sys/WindStars/commit/fd830f56874186c849ea6abf1276f03ab4e7b24d) [原始报告](https://github.com/rrfdth2-sys/WindStars/blob/fd830f56874186c849ea6abf1276f03ab4e7b24d/checks/p0-cloudbrook-876-s43-static-20261231/README.zh-CN.md)（blob f24d81bf6f370502902544b9ed812687d090b79f，24 项远端回读）。448 件固定轨底和轨腰合为 112 个分段代理，76 个边缘件和所有轨头、锁销、运动体、993 个原可见网格保留。收板求解启用数 5805→5469，晶洞 5934→5598。
- 高档同输入原生 A/B/A：各 1221 步乘降、253 步跨区；乘降固定步线程 CPU 合计 18791.744/17665.570/18049.342 ms（较双 A 均值 −4.10%）；跨区 4894.313/5740.339/4850.023 ms（+17.82%），单步 P95 32.001/40.146/31.380 ms（+26.68%）。独立道岔夹具完成解锁、横移、锁定及迟到障碍/失锁拒绝。角色侧扫出现 12 mm 接触边界反例；实际控制器对应走行最大偏移 2.70 mm、无穿入、一步墙面标记差异。不能宣称全等或稳定收益，原版保留，不推广，不计入进度。
- 完整查询索引临时启用 19631–19657 件为冷区覆盖，非额外全场碰撞求解，原恢复顺序和掩码保留。私有可逆补充包 272435 B、44 项独立回读，未改画质/正式地图/冻结/存档/双挡架，新轨 0 m，未签 APK。Web、Windows、Android、GPU、触屏及完整载人跨井 NOT RUN。首个完整预览维持 70/100；停止本试件细调。

## 2026-12-31 · 22:18 P0 完整世界碰撞清点及冷区755内嵌螺栓试件 / HOLD、OFF

- [45d96e4](https://github.com/rrfdth2-sys/WindStars/commit/45d96e413d49473a2c33235021f74b13ef398bb9)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/45d96e413d49473a2c33235021f74b13ef398bb9/checks/p0-cloudbrook-876-collision-catalog-20261231/README.zh-CN.md) blobeb2eba7fc026c0363be874e150aa3caf092fa8ef、28项回读。原876高档原生实际草原/晶洞总注册19636/19662，铁路均18744，627刚体，Forge受管7784中活跃106/201（路线未达旧205），求解时全场启用5810/5934。恢复时查询集合19631/19657；未窥Rapier内部树。138场景固定代理均有承托/阻挡/镜头反例；无同位姿同参数完全重复项。逐件反例10068，其中铁路9324；剩余唯一试件755完全嵌垫板同格螺栓省注册，均为原冷区休眠，保留可见52211实例及17跨格件。755外部首命中等价但内部多命中计数不同，且求解热区未减少。三轮各253步高档短走/跨层状态一致，A/B/A线程CPU6028.065/6256.794/5900.633ms，B较A均值+4.90%，落地首帧+17.60%，不证明净益；保持OFF结束此方向。私有可逆补充3,192,379B SHA9b1922f8e269b494595beeb02ccf34937a9ca5f072ef54e373729bdf106e1180，53项正反补丁/九分类复算回读。原正式地图、画质、冻基、档案、主线/PR、联锁双挡架不改，0新轨无APK；试件全乘降/突发障碍/长制动/Web像素/硬件NOT RUN。70/100不增，实查30%。后续关注实际当前启用的800件原S43固定件、1156换乘静态件，不再做冷态注册删减。

## 2026-12-31 · 22:10 最新876银岭原客车真实高档触屏乘降/观景/刷新 PASS（首局单列HOLD）

- [f477254](https://github.com/rrfdth2-sys/WindStars/commit/f4772542793df5b79c9cb0d54689c5415bd406b8)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/f4772542793df5b79c9cb0d54689c5415bd406b8/checks/k-876-coach-20261231/README.zh-CN.md) blobd514c3539c56947fcf7f6204ff75af61660763f8，37证据文件回读、876源码102锁/57有效开关/120试玩文件/101 Web/70原静态相符。高档800×400触屏Chromium。首局原车18.739m召回停稳开门、踏板实际全跨0.520m含中段42cm，踏板中段设置0漂移；因控制器过道既有阈值超时停止、218接地采样96触控，保留HOLD。唯一接续独立正常重启同测试档，102步召车798停靠0速，810开门、924–966过踏板、1122窗座许可、1134过道设置、1158点落座1206坐稳、1218齿轮、1242/1272观景切换（非像素机位比较）；九步行/战斗控件在座不可见和不可命中，起身恢复，1512–1548反跨踏板、1650站台、1692门板收、1704重开2070重坐、正常刷新到同站台差约0.003m、恢复9控件与召车许可。该接续347接地观测、95可信触控、实际步行9.516m，旁侧矿车不动、同一客车，求解旁路/回退0，23B兼容镜像不变，位置安全点摘要一致；两局不拼连续PASS。本轮无载客发车，客车座席非空进度刷新、完整876同局联运/旧档/Android/Windows真实FPS均NOT RUN，不改源码、图、画质、联锁、主线/冻基/档案/挡架，0新轨无APK。70/100不增，实查31%；优先同876原生连续双车联运证据，避免重跑已经通过的独立触控短验。

## 2026-12-31 · 21:50 在线ASUS真机准入 HOLD / 876诊断真实Web可信录制导出PASS

- [536a1ff](https://github.com/rrfdth2-sys/WindStars/commit/536a1ff46ff466a75f8948d0ba66e7153f4f6538)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/536a1ff46ff466a75f8948d0ba66e7153f4f6538/checks/p0-cloudbrook-876-device-gate-20261231/README.zh-CN.md) bloba9eb9ee69bef5726e3a6ec6f2202486557d1aace，13项回读。指定在线桌面连接成功，ASUS TUF A16 FA617NT Win11/RX7700S状态OK，1920×1200/165Hz、接电；两次可用内存3.496GiB/3164MiB（约3.09GiB）均低于6GiB，CPU单点40%/最忙GPU引擎37%，会话空闲未确定，另集显状态Error但游戏选卡未证。Windows硬件测试HOLD，不传包、不启动、不关闭/清理任何软件、不碰驱动、用户档或手机。云端单次独占测试247.644s高档800×450 SwiftShader，合成点击拒绝/真实点击记录导出，草原11.839s2回调12步，晶洞落地32.378s1回调6步，三条记录与BENCH55步号与计时<0.002ms差，原文与JSON3471/2504B逐字回读，GPU未获得有效值、GC不支持null，样本不足且软件排队极慢，不能估帧率或迁移到设备。共享锁释放；实际Windows选卡、硬件FPS、Android、连续行走/落座NOT RUN。无代码或正式地图、画质、档案、冻结基线、主线/PR、联锁、双挡架修改，0新轨无APK。70/100不增，实查33%。以后只有内存≥6GiB且闲置/接电/无重负载再实测，避免重复重试；性能可继续非必要物理根源分析，但不强行删必要碰撞。

## 2026-12-31 · 21:41 P0 云溪876同帧停顿诊断独立预览 / 原生接口PASS，真实设备待验

- [daf8788](https://github.com/rrfdth2-sys/WindStars/commit/daf878889d3f5b1e05b7306fe8511be6045c13df)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/daf878889d3f5b1e05b7306fe8511be6045c13df/checks/p0-cloudbrook-frame-876-20261231/README.zh-CN.md) blobc0b8ce53fb41c4460b1ae6a6f8713c4be775d280，28项回读。原876基础复用FULL_PERF/BENCH55、4源码变换，Play-Clean原101项逐字同、无新增钩，Play-Trace默认不录有分支不能称绝对零开销。原生10003.326ms记录48回调/276固定步、46游戏样本对齐2星图暂停，独立A/B/A状态/碰撞/求解均同；记录组较A2线程CPU−0.749%墙钟+0.418%，A1负载偏高，非硬件性能或因果。512行记账额外CPU行组间P50/P95 17.000/52.254µs，25接口/16写盘测试，GPU/浏览器事件替身，真实记录与时序校验通过；支持才记录GPU/GC/长任务，无支持null，不把CPU提交当GPU。私有19,899,271B SHA256 e965463cd50487c1c73fbcef39905921e80d28ab0b6191618b542e983fb55994，168项独立回读、31项诊断输出重编逐字同。原游戏画质/模型/地图/碰撞/存档/冻基/主干/PR/联锁双挡架原样，0新轨无APK。共享渲染锁忙未开启实际浏览器，Windows真实启动/可信导出/GPU/Android设备FPS NOT RUN，70/100不增加。实查34%。下一步唯一高价值是实际设备原64/高画质同条件测量；新版独立工具可用、先查设备与RAM保护不关用户应用。

## 2026-12-31 · 21:39 最新876实际星光非空进度 + 跨层传送 + 两次重启 / 限定PASS

- [e6532ac](https://github.com/rrfdth2-sys/WindStars/commit/e6532acb8d51e31734679932a408dfe74219b841)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/e6532acb8d51e31734679932a408dfe74219b841/checks/k-876-stars-20261231/README.zh-CN.md) blob9851a56326f65e1d14b03548186c0dda29c8ff04。原876交付120文件/101 Web/70静态一致，实际高档Chromium 800×400、固定同origin/profile，草原新档普通触控走10.651m，第282步收到星光+1、1/30，主档507B、兼容键24B；首段软件渲染等待超时未记录松杆，保留HOLD，不拼连续无中断。重开星光1、原位误差1.84mm、真实自由传送地下L-2菌檐岔口稳定落地，步行2.167m保存；第二次重启落点同、星光仍1、续走0.518m。后二局55可信事件46地下接地采样；主档最后两次仅position/clock变、其他9字段及星光摘要同；兼容档24B保持SHA同，首开前原字节未获取，任务/道具仍空、非旧档迁移，本局观鹿未重跑。99观察采样双挡架保留，无解算旁路/回退，锁释放，真实全图/客车坐席/Android/Windows硬件NOT RUN，无新包。原源码/正式地图/冻结基线/存档/轨道/联锁不改，0新轨无APK。20门进度70/100不增加（交付组合门仍部分），实查34%，下一阶段聚焦最新同版客车真实乘降和存档恢复。

## 2026-12-31 · 21:19 最新876 CloudBrook真触控刷新/完整浏览器重启 / 限定PASS；首版进度70/100

- [a44824a](https://github.com/rrfdth2-sys/WindStars/commit/a44824af5922b7b737269cb9758d0ba8bda5cef6)，[验收及原始证据](https://github.com/rrfdth2-sys/WindStars/blob/a44824af5922b7b737269cb9758d0ba8bda5cef6/checks/k-876-save-20261231/README.zh-CN.md) blob 904eb07eb505ac8f7c57181b1125a12a21fb8c70。交付876私有包120项逐项相符，101 Web及70原静态资源；Chromium SwiftShader 800×400高档自适应关，正常新档地图到潮汐廊站。19次真触控95可信事件全部释放，117观察样本接地且求解恢复一致。253上车、289落座，刷新回同站台与上车前0m差，复登成功；停稳下车、步行3.692m、完整关闭浏览器后原隔离档重启位置差0.000462m，续走0.389m。两次恢复仅position字段摘要变、另10字段一致；下次启动前原始字节未捕获，不声称键全字节一致。23B兼容键摘要同，非空旧玩家档/强杀/整机重启/客车重启/行驶中/全联运Android及硬件FPS NOT RUN。下车后36样本rider真为旧诊断快照，原联锁每次重新检查座位和承载，步行/保存正常，不修改联锁。锁已释放。原画质/正式地图/车辆/用户存档/冻结基线/双挡架不改、主干/PR不动、0新轨无APK。
- 固定20门依据18:39 2df2631与18:51 9593100：**首个完整可玩预览70/100（10 PASS、8 PARTIAL、2未达标）**，新增部分分2.5仅计交付第2门：同一最新876可独立复建/已私发，现已有真实新档短程乘降及两次恢复，原交付联合/存档/安装组合门由0→2.5；完整同版长联运、非空进度迁移、安卓实机和独立安装包仍缺，不能计5也不是正式发布。其他门保持：地图12.5/15，铁路15/20，角色12.5/15，生态15/20，性能7.5/20，交付7.5/10。实际额度36%，继续真实设备诊断与同版非空档/乘降功能补齐。

## 2026-12-31 · 21:13 P0 原道岔占用重复查询试件 / HOLD、OFF，结束本方向

- [2ef063b](https://github.com/rrfdth2-sys/WindStars/commit/2ef063bea7a70be6ff2a944e59cf020706c8b20e)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/2ef063bea7a70be6ff2a944e59cf020706c8b20e/checks/p0-fixed-cost-870-20261231/README.zh-CN.md) blob 570e12a1365176c477dbdb824da560877196c429，40项回读及8复用依赖核验。精确454818c固定步V8采样求解36.09%、铁路28.53%、守卫规划14.23%、扫掠9.19%；8次道岔宽盒请求对象查找1562→450（−71.19%，不等于帧率），原79次障碍检查保持。A/B/A各168常规步整步CPU 3406.058/4011.838/4083.854ms，B比双A均值+7.13%、墙钟P95+17.36%，地面−1.12%地下+20.62%，A两次相差19.90%故不归因单一变化，GC/调度有噪声。1221步银岭乘降一致，17故障观察一致，迟到真实车体同次刷新拒绝扳岔。无稳定净益，保持OFF，结束不调整阈值。私有10,010,247B恢复档回读；Web试件编译PASS但共享锁忙未实绘，硬件帧率/Android/Windows NOT RUN。正式地图、冻结基线、画质、存档、主干、联锁及挡架不动，新增轨0m、无APK；评分67.5/100不变，实查37%。下一步优先同一设备和同一帧的求解/固定步累积/GC/绘制耗时诊断，避免继续盲猜局部计数。

## 2026-12-31 · 20:58 同版高站矿车接客→载人升降往返→下车菌檐收录 / 原生单局PASS

- [af5407d](https://github.com/rrfdth2-sys/WindStars/commit/af5407d74d9f61631e3d517fc844960ff5a73c02)，[验收报告](https://github.com/rrfdth2-sys/WindStars/blob/af5407d74d9f61631e3d517fc844960ff5a73c02/checks/k-454-ride-journal-20261231/README.zh-CN.md) blob 98814a8c412516b059d2f09e0c56fbdfcf0dc8d3。精确454818c原生CPU同局28,942物理步，唯一地图移动为新档起点，L0短坡走13.829m高站召车；空车129.300m轨道、58.435m升井接客，10592停车/10604上车/10637坐稳，载人沿轨129.300m、三次升降累计175.306m，总304.606m；三次9057运动步制动/闸闭/销退出保持，低站停稳下车步行74.865m，其中菌檐17.938m、28734步收录、28922重开导航确认。原Web1546样本41字段逐项对齐，前局仅到距高站17.504m，不能拼接单局。2个孤立离地步下一步恢复、HP100、求解旁路及回退0；井台rider诊断位上车晚一步，下车70可观测步仍真，但实际角色步行碰撞与传送守卫已恢复，需确定标记语义。两次存盘回调为空宿主不构成持久化。NATIVE PASS非Web真实触屏，未重跑客车、东坡，完整统一同局联运、旧档/真机/硬件FPS NOT RUN。正式图/画质/车型/冻基/存档/主干/签发/双挡架未改，0新轨无APK。固定20门原载人矿车升降已PASS，本轮全图联运仍PARTIAL，67.5%不虚增。20:58实查39%，后续聚焦最新876合成候选真实交互与可重启存档验证，不重复原生长线。

## 2026-12-31 · 20:46 M04 五处生态联合候选 / 溪风涧真实Web往返收录PASS

- [550da8e](https://github.com/rrfdth2-sys/WindStars/commit/550da8eead73fc0ace95384998b4fa855514892f)，[验收报告](https://github.com/rrfdth2-sys/WindStars/blob/550da8eead73fc0ace95384998b4fa855514892f/checks/m04-cloud-brook-20261231/README.zh-CN.md) blob 4221b1d697dc75a5399f53d292c7965c2b3dc72d；51058d8/550da8e 两阶段38文件回读。873云环基准→876项联合源码9040000a…、Web df1be56e…、现有70固定资源及120试玩文件独立回读重编一致；私有档100,073,354B，SHA256 f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3。完整高档800×450 Chromium实际地图选点、步行导航、26可信事件，62帧接地采样15.098m，第422步收录「芦汀见鹿」，原ae73cb9独立旧版超时保留、不是拼接；截图超时保留，离线同机位投影非游戏截图，饮水鼻心草叶遮挡待验。联合原生同会话观鹿15.551m/云环11.012m分别收录、三旧导览接取退出互斥、回港印记仍见，跨会话NOT RUN。114组鹿姿态、4组几何核验，近3批1460面/远1批379面，原地图/画质/碰撞/存档键/轨道/实时点光源无新增、双挡架与冻结基线不变。Android、Windows及硬件帧时NOT RUN，无APK；共享锁释放。20门评分67.5/100不增，生态区域覆盖及完整奖励回路仍部分，实查40%，继续以性能和联合功能为主。

## 2026-12-31 · 20:25 P0 三通道Web实绘与净耗时 / HOLD、OFF，终止本试件方向

- [036b756](https://github.com/rrfdth2-sys/WindStars/commit/036b756e5ff9051366b4d9fcd1efc2321555b245)，[实绘报告](https://github.com/rrfdth2-sys/WindStars/blob/036b756e5ff9051366b4d9fcd1efc2321555b245/checks/p0-near-tree-web-870-20261231/README.zh-CN.md) blob 96c6fddd7347005c6a0c927b071ad6cf06726c75，24文件回读。精确454818c高档SwiftShader真实触控，草原4841→4831绘/−2.54%面，辉晶洞窟1302→1291/−15.92%，夜镜地湖361→355/−11.96%；阴影图三机位完全一致，草原倒影7像素、晶洞最终2像素差1/255，原版复绘各1像素差，不能宣称严格像素等效（草原最终复绘同A2倒影）。四帧A/B/A墙钟草原1351.2/857.0/914.0ms、晶洞715.7/421.2/619.0ms（B少1物理步），地湖500.9/899.7/1032.2ms同24步但B较双A+17.37%、P95更差。6真实触控两层落地，原排队27.44秒非硬件FPS。未证明净收益，方向收口保持原版。共享锁已释放；Android/Windows硬件NOT RUN，原地图画质/冻基/档案/联锁双挡架不改、0新轨无APK，评分67.5/100不增。20:25实际额度42%，P0此线结束待新真实硬件/其他显著热点。

## 2026-12-31 · 20:17 M04 云环逐隼接入454818c完整候选 / 原生收录PASS，Web待验

- [f381069](https://github.com/rrfdth2-sys/WindStars/commit/f3810696345b089fae8b098219846636186fe2bd)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/f3810696345b089fae8b098219846636186fe2bd/checks/m04-seat-aerie-20261231/README.zh-CN.md) blob 6e412b9d781dfe70cdb3ef1a4c15796f945f6b09、223d801等30项回读。基于精确454818c用原3e3a3cb可撤差分及已核Kestrel Forge套件叠加，5文件触及、873项源902e587e…、Web42ace156…、101入口/120试玩文件、70固定素材，完整私有ZIP99,339,970B SHA256 ee4aea618742f42572804c9ecd9c81429d9f6739620e119b23b12661be49d5ad 异目录独立回读及离线重编逐项一致。L+2浮光港原菜单落稳开始，W/S往返11.01434m，509采样全接地，回港误差0.28857m，答错重看/答对第575步收录，三原导览风栖坡/菌檐/鸮巢接取退出互斥通过、返回仍见本局印记。森林移动有36未接地采样抵达恢复，非全程接地。两次144姿态矩阵最大差1.28e−12、128中心入画，末16离视口，9抽样射线无遮挡；局部近2批1325面远1批364面，原19,629碰撞627刚体10灯一致，0新增碰撞/实时灯/轨道/存档键。原构造同机位CPU离线近似图非Web实绘；共享锁占用，实际Web/Windows/Android/GPU帧率及跨会话收录未测。新候选未正式入图不发APK，主干冻基/用户档/联锁双挡架不动，新轨0m。固定20门中生态覆盖仍PARTIAL，67.5%不增。20:17实查43%，继续原M04合成候选兼容另一已验溪风涧鹿，P0真实Web像素待结果。

## 2026-12-31 · 20:11 454818c 同构建客车—东坡步行/高站空召升井实测 / 联程 PARTIAL

- [9007142](https://github.com/rrfdth2-sys/WindStars/commit/90071424df2d4b8f0044b2ea294adf63141171a8)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/90071424df2d4b8f0044b2ea294adf63141171a8/checks/k-454-trip-20261231/README.zh-CN.md) blob 8f018b8cbcb392034acff257bcab22ce51ee9c96，八检查点异目录复核。精确同Web029368e6，高画质云Chromium真实横屏触控；草原正常出生仅起始图传送，客车空驶18.739m、载客37.479m双向往返、门锁与五句柄同，下车收板后东坡步行127.162m至高站，508采样接地。首局误把客车复合许可作为全程刚性断言，矿车召车后脚本退出，双挡架实际保护未失；独立重启同试档落差1.203m、六进度/设置摘要一致（空档，旧真实档兼容未测），不得拼成同局通过。重启原站召矿车，低段34.283m、空载升井58.435m，503样本车轮制动/夹持/双闸/退销，3019运动步带销0；高端上销后放行，累计矿车111.796m，9396步时速度1.15m/s，距高站17.504m。按限时截断退出130，实际未卡死，不从截断车位继续；共享渲染锁已释放。
- 高站最终停车接客、载人返程/升降、低站下车与探索收录、旧档/Android/Windows硬件FPS NOT RUN；无APK、不改代码图/存档/正式主干/联锁/双挡架、0新轨。全图同构建长程回归门仍 PARTIAL，综合验收67.5/100不增。当前44%，P0取得已释放锁后继续精准近树分通道实际Web像素与净耗时补测，M04最新联合生态原生接续仍运行，后续再续合法高站入口不重跑已验证客车东坡段。

## 2026-12-31 · 19:50 P0 近树三通道实际原生提交 / HOLD，转入既有M04接续

- [120d323](https://github.com/rrfdth2-sys/WindStars/commit/120d32346a60126ab86adcf502ad9dc6edba3a59)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/120d32346a60126ab86adcf502ad9dc6edba3a59/checks/p0-near-tree-870-20261231/README.zh-CN.md) blob fc7cb030ff48e5e1548237ce5f8df28dec12cc3c，21文件回读。实际CPU渲染分派隔离试件，9个机位28500→28416绘(−0.295%) / −2177180面(−4.97%)，草原4837→4827绘/−2.54%面；辉晶洞窟1302→1291/−15.92%面；夜镜地湖362→355/−13.97%面。保持128次部分相交、19次主镜头外但阴影需要的场景提交，48边界/异常测试通过，角色位置、接地、查询、场景节点一致。九点/36回调计数真实原生，不代替光栅化；实际Web同像素、影贴图、倒影、AB净耗时/手机/PC帧率NOT RUN（共享实绘锁占用），HOLD/OFF。草原1624铁路主+倒影绘最大重复组旧132及烘焙试件已覆盖，未找到新安全大组，不重复旧合批。私有快照6,613,835B，配套454818c完整离线包独立回读870源与122入口文件，0新轨、无新APK/生产图/画质/联锁双挡架/冻基/档变更，进度67.5%不增。
- 19:50额度46%；高画质长联程接近一小时，已要求保存当前原始段并有限收尾或说明卡点、避免渲染锁无限占用。P0实绘候选保持等待独占渲染时间，不重复小优化；第二线接续M04现有溪风涧鹿/云环隼之一在精确454818c新构建上的实际兼容/探索原生闭环，待有条件再Web验。仅用有证据的隔离源、不改正式地图及冻结基线。

## 2026-12-31 · 19:29 P0 454818c真实绘制记录与近树分通道视锥 / HOLD

- [f3bc215](https://github.com/rrfdth2-sys/WindStars/commit/f3bc215a0d8bfcad926f110547d5454e7d84defa)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/README.zh-CN.md) blob f0342f89a2e48b36dc9937a3a7f34474b482f0ea，18文件回读。旧保存真实云Web659帧，草原4837–4843绘、6711908–6713896面，银岭352–474绘、菌檐475–493绘；草原54/60/66步原生复算绘/面逐项等于实绘，未覆盖用户旧11298绘峰值。原生第60步 m02.ridge-tide 主+倒影共1624绘。近树整批保守视锥机会：草原10绘170770面(2.54%)、辉晶洞窟11绘437135面(15.92%)、洞窟行走11绘437135面(15.98%)、夜镜地湖7绘212100面(13.97%)。九机位总体84/28500绘(0.29%)、2177180/43789742面(4.97%)，4239160顶点端点/风摆包络验证；洞窟主镜外8件仍需阴影，不能直接关整棵树，逐通道判定。共享渲染锁忙未启动新实绘，运行时裁剪/像素/A/B/A/设备FPS NOT RUN，潜在统计非实际收益；私有870源/101测量入口及七项统计独立恢复。保持原画质与地图物理/联锁/双挡架，0新轨、无APK、验收条67.5不增加。实际额度47%，下一阶段聚焦可逆三通道运行时剔除与同机位等效验证，避免争抢联程实绘锁或重复诊断。

## 2026-12-31 · 19:10 最新870铁路主模拟归因 / HOLD，迟到障碍反例

- [a2c94c5](https://github.com/rrfdth2-sys/WindStars/commit/a2c94c5971fbd9ac44299f8b1573a7dd2116bfb1)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/a2c94c5971fbd9ac44299f8b1573a7dd2116bfb1/checks/p0-rail-870-20261231/README.zh-CN.md) blob 0fe52348413682dc0f6827a3066e0388702e7a7d，35文件回读。同长222步旧R8-69形状查询70152→454818c 19314（-72.47%，已包含P0-127，非本轮新试件收益）；常规168步P铁路27.75%、求解36.73%。deckRead试件只在非近站验证条件下显式排除角色，去17次隐含索引刷新（常规18/2/18）；铁路CPU−9.61%，整步CPU+5.82%、地下+26.08%、整段回调墙P95+22.74%，无稳定收益。两版1,221步乘降一致；20对小世界绑定反例中一例raw-foreign底层旧位移引用绕过观察器，迟到障碍漏检，强制同步恢复，私有归档新目录重现。HOLD/OFF、不产品化、不调距离重跑。注册19,630/19,636/19,662、627刚体，保护双挡架在，5,984输入核对；真实浏览器实绘/真机/全联程NOT RUN，未改原图、冻基、主干、档、联锁/双挡架、新轨0m，无APK。验收条仍67.5/100。
- 19:10额度49%，继续新阶段转向最新候选地表/地下渲染提交与静态重复物体空间分块/实例化，优先实际统计，原画质完全保留，不重复已败细格、deckRead、小地图/旧合批；共享渲染锁不争抢。

## 2026-12-31 · 18:51 精确联合候选454818c恢复、独立离线复建与触控实玩 / 进度67.5/100

- [a8e33b5](https://github.com/rrfdth2-sys/WindStars/commit/a8e33b548c0e17fe4647e50547483bfcbf6177a9)，[完整报告](https://github.com/rrfdth2-sys/WindStars/blob/a8e33b548c0e17fe4647e50547483bfcbf6177a9/checks/k-870-seat-20261231/README.zh-CN.md) blob be6818b3fae966e7082fea23d3a4349b78f595ee，11阶段提交37证据/工具回读。3771d1c首次恢复已核，02-front→e9b6591 source dae9a1a4217d626758676f0fdbaa089a42fc6f24338bc62cd63bdfc9b588742e、Web534901f6…，03-seat→454818c source 3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024、Web029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917 精确匹配。D852原配方prism 857源、Four Web及固定输入核实，70静态/96锁/40输入开关57配置、30存档检查6拒绝；归档独立下载5,984文件及清单校验、两级生产离线复建一致。试玩归档122件一致，独立Profile，Windows Node22/24与Edge/Chrome、Play-High.cmd；实际Windows未运行，不承诺桌面文件导出桥。私有试玩ZIP17,925,050B SHA256 1d6fde17a1ba0fdc0a0bb7ec488e6a45bec30a99295a799feef1d3eef8443334，完整离线源码包94,851,558B SHA256 49791cb44e4caf10076cda719913d0028e0a5cfb2ac4c8882a568aec813f823f，均已私发用户。
- 同一高画质候选真实云Chromium触控: 银岭空召18.739m，制动/放板/过道/落座/观景/起身/下车2.721m收板，353采样，九控件隐藏/恢复、四旧触点无误操作、三相设置齿轮可用。首局在地下幼菌方向修正中断HOLD；独立空档同候选259采样、80触摸16点击、落地后240采样接地，步行17.938m，双檐收录重开导航明确已收录；两局不拼为连续联程，均89实际请求摘要、101预检。Windows/Android硬件FPS、完整载客联运、真实旧档迁移、重启游记持久保存NOT RUN；原图、画质、档案/联锁/双挡架和主干保持，新轨0m，无APK。桌面诊断、存档导出、照片导出无原桥，暂不可依赖。
- 固定20门进度 v1：交付首门由PARTIAL 2.5改为PASS 5（最新联合候选精确恢复、真实生产构建与启动器/独立回读），交付分从2.5/10升5/10，总分65→67.5，10 PASS、7 PARTIAL、3未达标。其他门不因单段或旧实测重复加分；全联程、真实手机/Windows性能、最终安装安全仍待验。18:51实查52%，继续实际同构建长联程与P0铁路重复模拟，不停线。

## 2026-12-31 · 18:45 P0 固定步模拟拆分与静态2m细格 / HOLD、OFF

- [5023c32](https://github.com/rrfdth2-sys/WindStars/commit/5023c3270d167a9d7b20d7a1ede341c56b20a376)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/5023c3270d167a9d7b20d7a1ede341c56b20a376/checks/p0-sim-cost-20261231/README.zh-CN.md) blob 6ad67238b8ef61e3e85d70b9fad69a7ea2d092f3，28文件回读。旧 R8-69 原生168常规步拆分：Rapier求解37.16%、铁路更新31.52%、扫掠11.23%、覆盖计划11.83%、余8.26%；222计时步铁路intersectionWithShape 70,152、castRay 2,664、castRayAndGetNormal 1,080 次，非最新870证据。16m目录增加2m保守覆盖，地表排除827、地下终点825件远静态，A/B/A各223步3.716667模拟秒。求解CPU−16.80%、整步CPU−3.69%、P95+3.96%，按住前进+2.85%，地表+9.70%、地下−17.83%，墙12.497/12.400/12.330s；局部收益不证明整体，OFF。查询次数、角色/相机/草地数据与注册一致、实际Rapier边界测试通过；独立私有849源备份（原配套Web、332 TS零错误、70资源一致）已回读，未发包，实绘/手机/870/铁路联程NOT RUN。双挡架与冻基不改、新轨0m；65/100验收条不增加。18:45实查52%，用户要求继续。下一轮重点最新可运行版铁路的重复查询与停车/远区非必要重算，不重复已知旧优化。

## 2026-12-31 · 18:39 首个完整可玩预览版验收进度条 v1 / 65%工程估算

用户要求准确可追踪进度。非代码量、非全部未来内容、非正式发布通过率。固定20门，每门5分：证据支持该门限定范围 PASS=5；已实现且部分验收、未闭环=2.5；未达标/未验=0。当前9 PASS、8 PARTIAL、3 未达标，65/100。只有新证据使该门验收状态变化才更新，不因提交数增加分数。限定原生/Web/离线证据不等于最新联合版或真机验证。

| 领域 | 20道门（按当前证据逐项评分） | 分数/权重 |
|---|---|---:|
| 地图/传送 | 全大世界正常入口5；五层44地标及安全自由传送5（既有原生/Web，8f747dd等）；全区域连续探索与跨层落点回归2.5 | 12.5/15 |
| 铁路/换乘 | 原客车实际Web往返及观景5（18fbb8c）；原矿车/满载升井原生联程5（1135789）；同站乘降、步行换乘及触控联锁2.5（6107759、454818c）；全图同一构建长程串接与回归2.5（非全部通过） | 15/20 |
| 角色 | 角色模型骨骼/动作基线5（65骨28动作）；普攻、闪避与Q方向等真实Web定向用例5（5ecdb49/e9b6591）；完整动作、实战/手机操控手感2.5 | 12.5/15 |
| 景观/生态/探索 | 地表R4地下V2已验美术样板5（并非全图精修）；三处生态实际Web闭环5；各主要区域美术生态覆盖2.5；完整探索内容/游记回程与奖励回归2.5 | 15/20 |
| 性能 | 已有分区物理机制及静态碰撞减少实证5（仅已通过的指定范围，不能作帧率）；局部视野/地被/加载性能候选与真实区域收益2.5（多项HOLD未入产品）；建议首版高画质手机稳定30帧实测门0；Windows基准建议60帧真实硬件门0 | 7.5/20 |
| 交付 | D852已独立可复编、870完整私有源归档通过（精确联合候选恢复进行中）2.5（2be89f1/b47e93f）；同一新版完整联合验收/存档兼容/安卓实测与独立可交付安装包0 | 2.5/10 |

首版节点：优先可编译/正常大世界同构建入口→长程铁路+探索及存档联试→手机性能同画质实际测量，达标才打包/放行（另需用户批准发APK）。20门建议口径随明确需求调整须说明，不能静默降标准。争取1–2天内完整功能候选供验证，非承诺日期；最终稳定性能日期待实机测得瓶颈后估算。18:19用户已明确取消旧50%停止线，18:39实查53%，两条6.3持续线运行，不按旧50%停止或为消耗额度空转。保持画质/正式地图/冰冻基线/存档/双挡架，原5.8m NO-GO、新轨0m。

## 2026-12-31 · 15:16 P0 地被 切格整数查表对照 / HOLD，阶段收尾

- [c743380](https://github.com/rrfdth2-sys/WindStars/commit/c7433804eb32cb86bb6d46b4648d9f017bbe07db)，[原始报告](https://github.com/rrfdth2-sys/WindStars/blob/c7433804eb32cb86bb6d46b4648d9f017bbe07db/checks/p0-meadow-source-20261231/README.zh-CN.md) blob 836c6bb8f06b4be4563b8dbdda07c3f411ac444b，11文件回读；另有独立R8-69恢复7e35f16（849项源码、100 Web文件一致），勿混同整合线 D852/870。试件仅测试进程内替换两处有限非整数必空查表，249,600次必空查询减至0；三次切格地被CPU A1/B/A2 424.442/305.597/355.736ms，较双A均值降21.66%，整段40回调CPU 10105.953/9303.723/8313.947ms，反高1.02%，墙钟高0.35%；整段净收益未证，不入产品。每组402步/6.7模拟秒，约17.095m，1,822真实节点复核一致，2,388,213顶点颜色/摆动/绘制范围及角色状态一致；三组皆高档，内存DOM无实绘的CPU夹具，Web实绘/Android/PC硬件/联程 NOT RUN。原版保存不改，冻基、地图、档案、联锁双挡架均保留，新轨0m，无APK。
- 15:16两现有线已完成收口，实查共享额度55%，为避免跌破50%停止线不再派发。此次恢复了可离线复建的D852及完整870源码，下一步需验证870构建及真实用户入口，再推进移动端主模拟瓶颈（本次 A 两轮模拟CPU均占回调88%以上）；无稳定新手机FPS结果，不为耗额度重复试验，现有私有备份可供后续重启。

## 2026-12-31 · 15:12 完整私有输入恢复 / D852 可复编 PASS，Mirror K 870 源码归档 PASS

- [D852 复建回执 2be89f1](https://github.com/rrfdth2-sys/WindStars/commit/2be89f120c376eecb2398864f905ffc05ae714ba)（先行 c1a04a3）：从849项私有备份还原852项源码，TypeScript、离线 Vite 生产编译及启动器校验通过，31项入口及分块和70项原静态资源共101项与原D清单一致。私有归档85,587,547B，SHA256 dea7e3002921e0daef1b5ff27fda87357e4331bd5f3fba7882750fd87306c686，含3,234离线模块文件、锁定配方/依赖；独立下载、全新目录复建4,189项校验及5份输出逐字节一致；浏览器实玩/Android NOT RUN。
- [Mirror K 870 回读 b47e93f](https://github.com/rrfdth2-sys/WindStars/commit/b47e93f1ca6fcff0cbde8daf6bf25f72a685dabc)（先行267fdca）：恢复 3771d1c 共870项源码，逐段27个历史摘要、末两段逆撤/重放、96项构建锁、40开关、70项原资源一致。私有归档85,725,271B SHA256 69fe680176b17da747951c5c1ed54273384cc5cddac0015df4f40c69a6ffaafe，独立回读4,210成员及清单通过，source digest b781b2a6ecd3a2f1db5b09544203d6b61aa6696642e02d270b4b4b7bb7c545d7；含铁路、安全传送修正、三处探索。870源码仅归档校验，需适配保存的历史Four构建器输入路径，870编译、站场上下车、探索与Android均 NOT RUN。未冒称精确 e9b6591/454818c 恢复，不发新试玩包/APK；两完整私有包留存在个人Library，未向GitHub提交完整私人源或签名/档案。主线/冻基正式地图/用户档/联锁双挡架保持不变，新轨0m。15:12共享额度55%，已按上一轮50%停止线收口，P0现有阶段待回执。

## 2026-12-30 · 22:56 C03 高空旋身坠剑实证 / 限定通过；本轮收口

- [2951433](https://github.com/rrfdth2-sys/WindStars/commit/29514330716d5a4484dea5adaa4de4e999231a3e)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/29514330716d5a4484dea5adaa4de4e999231a3e/checks/c03-plunge-pose-20261230/README.zh-CN.md) blob da2a32ba9dd6591a0cf2b0f5f5c2015eb98d31b0，11文件回读。原交付437291b liora GLB65骨28动作169202面，25关键帧/121插值实测原片段头高脚1.177–1.186m，剑与下竖直45.23–47.31°；原裸片段不倒置，游戏运行条件净空≥12m、预计下落≥0.6s另翻转。真实软件Web正常出生龙翼直升最大水平偏移0.213m，180步高18.666m轻击触发旋身坠剑，186/192翻转、198至228六连续swordSpiral、234/240/246下刺，252首次接地288恢复idle，306后可信第二攻击但298s采样超时，第二剑未核。48画面12可信事件、0资源缺失/报错，非手机FPS/逐骨实景；离线三帧图非游戏。无明确待改动作缺陷，HOLD封存；未改原版/冻基/主干/画质/地图/物理/用户档/联锁、双挡架在位，0新轨无APK。
- 22:56 实查共享Work/Codex额度57%，本轮阶段任务均封存；实际云完整私有构建输入缺失、Windows有限查找未匹配且RAM3.1655GiB，不反复重建或盲耗。本晚提交已核、工坊金隼/鹿与精确恢复增量已私有交付；实际手机帧率、最新完整版Web/APK恢复仍待输入。50%为剩余额度下限，本轮因有效施工受阻先收工，保留余额，不虚报达标。

## 2026-12-30 · 22:54 Windows 联合候选备份有限只读复核 / HOLD

- 22:53:43 原ASUS实际连接、交流电、最近输入16分15秒、可用RAM3.1655GiB，低内存受限检查。只查既有WindStars本地项目已知candidates/inputs及下载目录WindStars名称，原Four成品web.manifest.json共15597B SHA256 c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06 与旧Four资料一致，不是454818c目标或完整源码。有限范围内未见4个受支持源码、目标Web或Four编译输入；不能断言其他位置无备份。原始本机任务回执已核，未扩大扫描、不启动游戏软件、不下载重建、不改系统/用户档或操作用户AI应用、无新包、硬件FPS NOT RUN。恢复增量587f3c4仍有效，云完整编译输入缺失，HOLD待精确备份。

## 2026-12-30 · 22:50 454818c 联合候选恢复增量封存 / 完整可玩包 HOLD

- [587f3c4](https://github.com/rrfdth2-sys/WindStars/commit/587f3c4ca896aa012b403160c7f3939d42f577bc)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/587f3c4ca896aa012b403160c7f3939d42f577bc/checks/k-mirror-coach-recovery-20261230/README.zh-CN.md) blob 3a235c46f08f4cbd2fd0347cedf1c45aec4c25b4，9文件回读。断线后缺454818c原启动/完整coach及Four输入，现存旧APK不能代替目标。原APK16317323B、101内置网页、70静态资源22782773B逐字提取回读；3原补丁摘要/目标路径同，独立9增文件实应用、重复拒绝、逆撤恢复空目录。私有恢复ZIP41186B SHA256 d31bc797e7a27c3400b99688c434b01d98f08c2baa578142b0f8281015b8f8a4，仅差分恢复工具和说明，非游戏不能运行；完整源码合入/编译/入口/Android及FPS未测。可检验4个精确源基线437291b/3771d1c/e9b6591/454818c，目标源3a2fafd3…/Web029368e6…；未拼不同版，不混P0 HOLD/新动物。不改正式地图/冻结/主干/联锁双挡架/用户档，0新轨无APK。

## 2026-12-30 · 22:46 C03 交付版实际 Web 原地跳接下落攻击 / 限定通过，发布 HOLD

- [3cb8ea5](https://github.com/rrfdth2-sys/WindStars/commit/3cb8ea5c2bb3cbad42126a9c14cc224785af3cd8)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/3cb8ea5c2bb3cbad42126a9c14cc224785af3cd8/checks/c03-plunge-20261230/README.zh-CN.md) blob 6a79dc34b883f60790e66e0d9463cdef55909f64，11文件回读。原私有源缺失，已交付437291b APK核101资源、真实软件Chromium844×390高档新档6可信事件28画面，60步跳、102最高样本+2.313m，126轻击下降+1.477m，132准备/138下刺/144首次落地/180和186接地待机，末高度差0.35mm。原65骨28动作，plunge19通道，低空仅1帧下刺采样，推算可能只一固定步；角色和模型阶段同，动作感知/倒置角度未逐骨验证。软件触点排队高达26299.2ms不代表真机；高空、落地新输入、取消重复、敌人命中、联合候选、Android未测。未见可定位需改缺陷，不改游戏/冻基/主线/画质地图物理联锁档/双挡架，0新轨无APK。

## 2026-12-30 · 22:40 P0 小地图绘制归因与像素复核 / HOLD 原版

- [b8b7b29](https://github.com/rrfdth2-sys/WindStars/commit/b8b7b2924386d14c66b4933d1260438c0a91466c)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/b8b7b2924386d14c66b4933d1260438c0a91466c/checks/p0-mobile-map-20261230/README.zh-CN.md) blob dc43e5926feb80e0c317132bad2e787fce89cd59，14文件回读。原APK101项校验，三组各176步、16地表窗口，A1/B计数/A2小地图CPU P50 2.768/1.928/2.324ms、P95 3.701/3.654/5.811ms，占整回调2.020/1.988/2.004%。106段1006点投影出界但整段仅0.174/0.215%，87同帧服务读数相同但即时车辆/路由无安全代次，占0.5%，不制作产品补丁。29帧280×280 RGBA及状态/查询碰撞计数逐帧同，站立步行转向拖图回中L0/L+2往返均接地；额外B只有计数不算产品A/B。旧Web引用非本轮新测试，手机/动态列车路由/地下/触控/旧档未测。原画质地图联锁冻结双挡架主干档不改，0新轨，无APK。停止该微优化方向。

## 2026-12-30 · 22:36 Forge 溪风涧鹿参数化可编辑套件 / 离线 PASS，正式入库 HOLD

- [0b9b486](https://github.com/rrfdth2-sys/WindStars/commit/0b9b4865551b6b4bb0b3e42e33e62db7957d78d2)、[8588dfa](https://github.com/rrfdth2-sys/WindStars/commit/8588dfabe811ea871dfebf58a1ef71e6fb65ce3e)，[交付回执](https://github.com/rrfdth2-sys/WindStars/blob/8588dfabe811ea871dfebf58a1ef71e6fb65ce3e/Blender-Workspace-20261224/k127-forge-catalog/checks/catalog-stag-delivery.json) blob b05c71c060c8c936ff344f815e0c7bd1771ea973。复用ae73cb9的dressBrook/pose，16原属性摘要/4原生姿态一致、四蹄最大误差0.014mm；分离近626面、原远250面静态饮水，114颈首姿态矩阵误差<3.58e−7，两BLEND独立重开、6GLB读回、默认回退10拒绝，25摘要/单配方无原宿主重建，两档输出逐字一致。GLB静态帧、离线着色非原动态光照。私有635148B ZIP SHA256 8b88b8b3e4eade292a8439c649e9a03b928aad966ebb1853b8d0610bd9a5b44e 已发用户。美术/正式入库HOLD，游戏/Web/手机NOT RUN，0碰撞灯轨，无APK，不改正式地图、主干、冻结/双挡架。

## 2026-12-30 · 22:29 P0 静止表现更新逐段归因 / HOLD 保留原版

- [aac67d8](https://github.com/rrfdth2-sys/WindStars/commit/aac67d80b9b4e3bb91247b0b53e72f7543282415)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/README.zh-CN.md) blob e98c41443edffe44c9ddf6db24503fc6697ca9f2，26文件回读。断线后从已发原APK437291b提取内置101项资源校验一致，原生三轮144步、真实高档软件Web 21回调。第54步原七表现段线程CPU T1/T2 2.439/3.831ms、Web墙3.200ms，旧102.839ms尖峰未复现；七项P95 8.705/9.406/4.300ms。Web 140/152同值属性记录，但两面板同步总仅0.173%不做补丁。步行后第四窗口地被更新108.517/84.136ms CPU、Web85.400ms墙钟（非旧七项，未细分生成器）；另T2小地图18窗口71.085ms CPU，第54步Web6.900ms。常规13176模拟查询1171表现查询12全量更新，五车两井双挡架0回退，状态同。真实键盘走1.652m、2秒模拟18.4493秒软件墙钟非手机；未触控乘降/长联运/安卓/硬件/像素，未改运行时、地图画质联锁冻结主干档，0新轨无APK。

## 2026-12-30 · 22:21 Forge 云环逐隼原创金隼离线参数化套件 / PASS，正式入库 HOLD

- [36bc653](https://github.com/rrfdth2-sys/WindStars/commit/36bc6531811af1e70918d9677c2c8313f27fac96)、[68ed20e](https://github.com/rrfdth2-sys/WindStars/commit/68ed20e1fc77ba4d7a06f709977a024b699b2b48)，[交付回执](https://github.com/rrfdth2-sys/WindStars/blob/68ed20e1fc77ba4d7a06f709977a024b699b2b48/Blender-Workspace-20261224/k127-forge-catalog/checks/catalog-kestrel-delivery.json) blob 5a065c4986a665ebe45e4f2c157bce1732b52306。3e3a3cb原创几何与原绘制函数，四组float32逐字节同、144姿态矩阵最大差5.69e−14，近194面/可选远154面（原游戏远处仍隐藏），翼展2.708m，原色发光权重保留，通用GLB不能直接显示动态发光。默认/双姿态2可编辑BLEND、6GLB读回、默认逐字回退与10拒绝，独立解压25成员摘要、无原宿主重开/近远输出逐字同。私有ZIP499415B SHA256 659f63c1121a8a3efbdea8d74ff9c509e86caee0a7d3cba65f19274fa4181997，已交付用户。美术/正式工坊注册HOLD，游戏/手机/Web未测，0碰撞灯轨，不改正式地图/冻结/主线/双挡架、无APK。

## 2026-12-30 · 22:06 M04 浮光观星岛云环逐隼 / 原生 PASS，Web NOT RUN

- [3e3a3cb](https://github.com/rrfdth2-sys/WindStars/commit/3e3a3cbfe775e255db6a07cf15bcccc152d05ec1)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/3e3a3cbfe775e255db6a07cf15bcccc152d05ec1/checks/m04-aerie-20261230/README.zh-CN.md) blob 310ef8e8b7e11b820ac671afd9e1d5bd77ef5a75，29文件回读。原437291b L+2浮光港实际原菜单，W/S往返11.01481m/571收录、答错重看/答对回港、重访退出；63步后接地，93支撑点，9射线通视、144姿态128中心入画（尾16出画12遇原物），新增静物离散翼身最小间隔下界0.078m非连续。原创风蚀岩环白花穗金隼近飞2批1325面远1批364面，202680B属性，13距离/分区检验；原刚体碰撞灯不增、0存档键/轨，101 Web资源静态校验，真实Web锁忙NOT RUN。云环境断开后重连成功但原工作目录缺失；14项先上传Git对象，其他记录按断线前实际输出转录，缺完整逐姿态间隔表和私有网格，未重建重测；离线图非游戏，Android/硬件帧率/旧档/联合未测。原地图画质/冻结联锁双挡架/主干存档不改，新轨0m，无APK。

## 2026-12-30 · 21:59 C03/M02 联合客车窗座步行控件隐藏 / 真实 Web PASS

- [454818c](https://github.com/rrfdth2-sys/WindStars/commit/454818caa96824c0c59aec3b028368fb83e77920)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/454818caa96824c0c59aec3b028368fb83e77920/checks/k-mirror-coach-ui-20261230/README.zh-CN.md) blob f5ebcd4cd94498df6e3e31ec0b14c5614672fda8，15文件回读。原e9b6591在座9步行控件可见且九点可命中，四真触点命中stick/attack/Q/dodge但原联锁拒误动作；候选仅客车present两行及校验摘要，按rider.busy隐藏步行和技能，起身完成恢复，站台踏板过道保持。两局软件Chromium各353采样/189与192可信事件，候选落座4/坐稳36/起身4共44样本控件隐藏，四真触点world；踏板约60.5%、过道、窗座实际设置齿轮各可点，关闭漂移0m，观景切回、下车实际4.37m回站台收板；空召18.739m，116组16项车辆联锁值相同。870源868原字节、101入口70原资源96校验57配置30存储6拒绝、撤回通过。源码3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024，Web029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917。载客长程、急停、矿车回归、竖屏、Android及硬件FPS未测；隔离候选不发布，正式地图物理联锁存档冻结双挡架不改，0新轨无APK。

## 2026-12-30 · 21:40 M04 溪风涧芦汀见鹿 / 原生 PASS，Web HOLD

- [ae73cb9](https://github.com/rrfdth2-sys/WindStars/commit/ae73cb925b5cd0c2e5e703b0fea268302253aac9)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/ae73cb925b5cd0c2e5e703b0fea268302253aac9/checks/m04-brook-20261230/README.zh-CN.md) blob 101b33f4b1bfcbc9d7a82a727979985b6ca8c266，34文件逐字回读。原437291b独立溪风村上溪渡口小道(341.464,18.617,84.848)，原生往返15.549m第420步收录，暂停、失焦、重访退出；岸坡鼻尖遮挡仅调整新景，最终9视线测点通过，原草花不删。近3批1460面、远1批379面、区外0，220680B顶点属性，原627刚体19511碰撞保持，0新增碰撞灯键轨。真实Web 24可信事件选图落稳、接游记、W6.47m至154步，94秒超时，距观察范围差0.115m，退出1，观察/返回未测，HOLD不合。原场图337–387绘1203690–1288774面不是真机帧时；同机位Blender离线非游戏原图，Android未测。独立补丁可回退，正式图/冻基/主线/联锁双挡架/用户档不动，0新轨无APK。

## 2026-12-30 · 21:28 联合版银岭客车窗座、返站、六境步行换乘真实 Web / PASS（接地边界保留）

- [18fbb8c](https://github.com/rrfdth2-sys/WindStars/commit/18fbb8cedfbe30d462d735537dd9e5ff25ee9db7)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/18fbb8cedfbe30d462d735537dd9e5ff25ee9db7/checks/k-mirror-window-return-20261230/README.zh-CN.md) blob 98603638cd1c8d834eb414944247c2a89a9c93b9。e9b6591同清单534901f6…真实单页高画质软件Chromium新档，380可信触摸1366新帧至8189步，唯一站外地图传送后，实际进站9.835m、空召18.739m、过板落座。窗座内与车外观景左右82px均±23.491°，视距1.1/14.186m，返回原座修订号1；仅停稳时测试。原客车载人37.479m往返，东端锁门仅返程，回银岭制动0速、起身下车、收板。原六境游记东坡步行124.898m至松岭南站，8159首次恢复召车许可，未召矿车；7559一采样离地7565恢复，连续接地严验FAIL，无跳跃/卡住。89实际资源0页面错误，5保护句柄同，双挡架/关闭端/0旁路回退，正式/冻结/用户档/联锁不改、0新轨，无APK； Android、硬件FPS、行驶中换镜、完整地下联运和旧档未测。

## 2026-12-30 · 21:11 P0 固定步 Forge 覆盖逐格读取 / HOLD OFF

- [59831f7](https://github.com/rrfdth2-sys/WindStars/commit/59831f7944a8a783b7619aa41b6ac28dca9c46e9)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/59831f7944a8a783b7619aa41b6ac28dca9c46e9/checks/p0-mobile-cpu-step-20261230/README.zh-CN.md) blob de436d2a0f79a00740cef983eb2ade839d795dee，32文件回读。原437291b高档真实原生流程独立A1/B/A2各229求解，常规192步，去除两批重复网格键数组构造，不跳格、不缓存；56次规划CPU251.496/103.938/325.873ms（省58.67–68.10%），整段3396.664/3233.896/3559.939ms，整步P95 31.716/29.640/31.762ms。但六步加表现CPU P95 148.119/163.567/161.283ms，墙钟177.908/237.443/197.639ms，主机负载变化不能定因，HOLD关闭。120384扫掠、23409模拟查询、1505表现查询、73规划输出同，55守卫、65旧规划回放、15控制器、补丁回退通过；未Web/Android、GPU、全联程、乘降、旧档，停止扩大网格优化，等待真实慢帧数据。原画质地图物理联锁存档冻结双挡架未改，新轨0m无APK。

## 2026-12-30 · 16:01 联合版真实 Web 潮汐廊站乘降操控交接 / 短验 PASS

- [6107759](https://github.com/rrfdth2-sys/WindStars/commit/610775967a2c90f0b938eb4156360bf131accf83)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/610775967a2c90f0b938eb4156360bf131accf83/checks/k-mirror-front-handoff-20261230/README.zh-CN.md) blob 26cca85c926433040a184444dcf9444c6665c2ad，7文件回读。e9b6591同Web清单534901f6afc0e6538972a02b05fb947496c3819838c35da4fef7bb969942d10c，不重编译，1局正常出生、14触点71可信事件、111新求解采样到第686步。L−2空白点落地(−90.176,−25.574,−198.328)，摇杆西推0.356m；206–230上车过渡无前后，236坐稳才前后50×44px、摇杆攻击隐藏；实际原m02.ridge-tide.loaded轨程1.800→2.255625→1.800总0.911m，速度+0.627/−0.455m/s，332速度零、338倒挡仍零、344倒行；482/488/500制动低站有效，500下车、536恢复摇杆/剑，506–530过渡无，旧触点13跨下车不接管不误触、新指14走0.253m、650–668唯一slash1，674–686接地待机。无旁路，5车2梯双挡架；诊断rider滞后但实际恢复业务正常。软件渲染输入延迟15–12993ms不代表手机，双指跨完整乘降仅此前CPU、矿车无一三人称、全长跨井/三处收录/动态净空/持久档/Android/硬件帧率未测。无新缺陷，不改游戏源码/画质/正式图/主线/PR/冻结/档/联锁、不发APK，0新轨，阶段收口。

## 2026-12-30 · 15:47 M02/M04/C03 联合候选短验通过 / 隔离

- [e9b6591](https://github.com/rrfdth2-sys/WindStars/commit/e9b65919f037bf467573583370b9298df2e876c4)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/e9b65919f037bf467573583370b9298df2e876c4/checks/k-mirror-three-front-20261230/README.zh-CN.md) blob b10ceab147745e229f6cdb87b524644818abb93d，19/19文件回读。3771d1c+5655991+15316b7，3文件12786B可撤增量，原861保855/改6/增9无删，两种叠加次序与分项撤回一致，101入口、70素材、57开关、96源、30存储6拒核对；联合源树SHA256 dae9a1a4217d626758676f0fdbaa089a42fc6f24338bc62cd63bdfc9b588742e，Web清单534901f6afc0e6538972a02b05fb947496c3819838c35da4fef7bb969942d10c。CPU完整世界同局422步Q右5.44m、前闪4.43m、单剑、菌檐导览、低站上车清Q队列、在座传送拒而正常下车；独立265步仅坐稳93–115开放前后、147步恢复步行摇杆、旧指无位移/攻击，新指短推0.056m并单次slash1，低站原车停稳1.8m未驾驶。出生/成功传送3步短未接地后恢复如实。真软件Web高档15点击45可信事件，正常L−2空白点落地(−106.037,−25.988,−159.986)，182步结束导览184步提示清空，202重开地图214关闭稳定，关闭上轮提示脚本HOLD。联合Web车站/角色手指交接、长程联运、三地完整收录、视角切换与Android/硬件等未测。未叠P0或蝶等HOLD，无APK、不改正式地图/主线/PR/冻结/档/联锁双挡架、0新轨。

## 2026-12-30 · 15:43 P0 紧凑草地同源读取边界 / HOLD，停止该方向

- [adf138a](https://github.com/rrfdth2-sys/WindStars/commit/adf138a08d3e914e2ecd0f670f4b2ba57700bddf)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/adf138a08d3e914e2ecd0f670f4b2ba57700bddf/checks/p0-mirror-root-web-20261230/README.zh-CN.md) blob 864b52d0c42d1c518ec8391ebeff66c8d0f974ab，17文件双回读。原桌面与APK各101资源，试验数据和脚本不在清单；唯一浏览器尝试安全检查不可用0样本，未放宽安全、不重试。有限Node首读直接/每次新线程128KiB读6.449/8.269ms，最长回调15.201/4.357，准备41.637/168.159，进程CPU53.608/191.506，RSS高水位增8.625/26.875MiB（次读准备11.268/119.919），新线程至online124.870/90.148ms。四份698880B完整摘要、56格84272簇112视图共享单缓冲、取消及缺失通过，非游戏建格或真实Web冷读；原93.736ms发生在全量校验前，仍未归因。关闭，停止该方向，不做新线程/原试验重复，待实机数据。正式源码/画质/地图/物理/联锁/冻结/用户档/双挡架保持，新轨0m，无APK。

## 2026-12-30 · 15:31 P0 紧凑草簇真实 WorldCore 接入 / HOLD OFF

- [fe74794](https://github.com/rrfdth2-sys/WindStars/commit/fe7479456a8e97e961947caf752cf60c0a7a95b7)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/fe7479456a8e97e961947caf752cf60c0a7a95b7/checks/p0-mirror-root-window-20261230/README.zh-CN.md) blob 788f88f1c7c0cf00425f959798e397f7db53f3da，35项双回读。原高档WorldCore Node适配单次A1/B/A2草原→洞窟→转/回：异步读698880B，180.490ms 56格全就绪，63建格全命中。切层至落稳2269.969/1560.796/1689.709ms，确认至接地2028.271/1196.723/1496.003，首回调1866.249/976.261/1367.088，转向最长327.329/174.253/249.732，整段至回摆3160.087/2082.403/2330.207。候选准备期最慢93.736ms（主CPU78.771，在摘要校验前，原因未细分），落稳总CPU较A2+6.59%、回摆+0.67%；RSS高水位增38.750/45.316/35.102MiB。18窗口几何林下/材质/可见范围一致，落稳105步13667查询同；回摆A2少1步。快确认轻量替身17.748ms命中49/49（非完整世界冷读），取消0.404ms无传送，未就绪原同步生成。真实Web/Android/硬件/冷读/APK未测，HOLD、停止重复全WorldCore旧方案；原画质、地图物理/联锁/冻结/用户档/双挡架不变，新轨0m，不发包。

## 2026-12-30 · 15:25 C03 前闪显示修正真实 Web 定向通过 / 隔离候选

- [5ecdb49](https://github.com/rrfdth2-sys/WindStars/commit/5ecdb495ead8f05a410b4289308fb7399bc5c2fc)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/5ecdb495ead8f05a410b4289308fb7399bc5c2fc/checks/c03-front-web-20261230/README.zh-CN.md) blob 9d2df26cb23919ce75b6cd881090ec385fa07aca，9文件回读。原437291b+5655991+15316b7高档真实软件Chromium正常出生，17个可信触摸、30只读帧，右Q5.43954m、松杆前闪−Z 4.42462m、X+0.00069m；模型第6/12步−44.37351°、18步−61.53625°、24步−89.10226°、第30步待机−90°，五实采样与原生完全一致，控制保持−90°；单次后续slash1方向未继承显示偏转。首动作第6步被采到不等于真人延迟，实际软件排队严重。101 Web清单/70原资源/65骨28动作不变，候选较联合Web+64B，原front.patch未改，类型核验通过。反抬指、及时短推、实战命中、Android/真人手感未测；隔离定向PASS，发布HOLD；无APK、不动正式地图/技能/物理/联锁/挡架/冻结/用户档，新轨0m。C03收口等待实际设备。

## 2026-12-30 · 15:15 P0 紧凑草簇落点 / 离线可行、默认 OFF

- [924589d](https://github.com/rrfdth2-sys/WindStars/commit/924589d5b774f0e162aea8299c273e5f4d756d90)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/924589d5b774f0e162aea8299c273e5f4d756d90/checks/p0-mirror-root-bits-20261230/README.zh-CN.md) blob ef53266b8a775b8db5ed8f9cfb84abc29d31e415，26文件双回读。原437291b记录拒绝分支+接受簇双精度高度，洞窟49格原展开30,391,784B→608,472B（−97.998%），原草地入口四独立进程ABBA，49格首窗线程CPU1110.981/608.578/525.572/1085.591ms（两对−45.22/51.59%）；转/回两次跨格267.567/157.616/147.367/244.282（−41.09/39.67%），总1380.075/766.698/673.434/1330.463（−44.45/49.38%）。首窗仍526–624ms，单格尾部一对+0.105ms、峰RSS+7.375/+2.246MiB。60格93600候选/89533簇/1269022随机及137几何对64075620属性字节、22468前缀、34923遮罩、16失效回退一致。未真实Web/全WorldCore/Android/画面/GPU/冷读，继续独立接入验证；不掉画质、不正式改图/物理/联锁/冻结/用户档、双挡架保留0新轨、不发包。

## 2026-12-30 · 15:15 C03 联合候选真实 Web 触控及前闪朝向修正 / HOLD

- [15316b7](https://github.com/rrfdth2-sys/WindStars/commit/15316b79f072533ed663a62394598ef5378ff5a0)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/15316b79f072533ed663a62394598ef5378ff5a0/checks/c03-mirror-joint-web-20261230/README.zh-CN.md) blob ea23ef92abdcabc2034817dde72956538c12e698，17文件回读。437291b+5655991高档真实软件Chromium新档正常出生32可信事件，右闪4.42145m/左4.39259m/右Q5.44625m/前闪4.42451m；67.2ms短推事件监听延迟1048.8ms拒绝过期补走。四技能第6步首采样、依据年龄推算下1步起动非真实延迟；前闪沿−Z但模型持续−90°，附独立front.patch，三组原生各156步14事件，松杆组53非模型字段完全一致、前13步姿态与持杆组最大误差3.33e−16rad，前闪4.42458m、收招回−90°原控制朝向。类型及861文件撤回通过。修正后Web/及时短推/反抬指/Web实战/Android/真实手感未测，无模型/技能数值/正式地图/物理/冻结/存档/联锁改动，0新轨、双挡架保留、不出APK，HOLD。

## 2026-12-30 · 14:46 P0 洞窟单窗口真实 WorldCore 烘焙接入 / HOLD OFF

- [a17dfab](https://github.com/rrfdth2-sys/WindStars/commit/a17dfab91507febafdbf615f32cf394512260e5d)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/a17dfab91507febafdbf615f32cf394512260e5d/checks/p0-mirror-baked-window-20261230/README.zh-CN.md) blob a4563735694a858e2f5a24f02924dce3bffa503f，31文件双回读。原437291b高档独立进程正常草原→辉晶洞窟一次A1/B/A2，Node界面/磁盘/帧适配非实际Web：切层至落稳含准备2052.054/1322.910/1508.075ms（候选较快A−12.28%），确认至接地可控1759.940/1124.419/1308.063ms，首回调草地1134.121/584.725/844.056ms；快速转向最长461.278/258.484/232.337ms（较快A+11.25%），总进程CPU2302.149/1796.118/1744.595ms（+2.95%），峰RSS977.164/1002.730/981.598MiB。正常命中17/49、快速确认4/49（16.906ms；轻量原处理器+落脚/传送计数替身），取消0.493ms无传送/残留；18世界窗口几何/材质/前缀一致，动态遮罩另测778移除/782保留/异常回退通过。49格30,391,784B未上传；原861源及101资源校验保持。首回调仍1001.743ms，异步收尾较取消晚737.024ms含事件循环不让出，候选确认前RSS+25.75MiB，真实手机/Web/AMD显示/冷盘和APK压缩NOT RUN。不把局部收益作为帧率，保持OFF，停止此方向重跑，待实际Android两地数据或原机可安全实测再集中定位；不降画质、不改正式地图/物理/冻结/用户档/联锁双挡架，0新轨，无新APK。

## 2026-12-30 · 14:22 P0 草地离线二进制五格原型 / 局部可行、全图 HOLD

- [f32ad3e](https://github.com/rrfdth2-sys/WindStars/commit/f32ad3ea79a7dcc3ffa40642583618339610cb0c)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/f32ad3ea79a7dcc3ffa40642583618339610cb0c/checks/p0-mirror-baked-20261230/README.zh-CN.md) blob 2e20a2c5f1eba955a8ca6420afcf834edc8ee31d，30文件回读。原437291b五代表格，总6821簇/93276顶点，原始2,830,800B / gzip1,267,703B / Brotli1,122,161B；212几何对82,705,308属性字节、34,768前缀、104,769遮罩回调、16故障回退通过。16组热态线程CPU原58.011/75.894ms P50/P95，原始二进制9.464/26.364（16/16更快），gzip34.094/86.235，Brotli24.560/61.936（各14/16）；原始峰RSS479.30/484.21MiB vs 原518.35/501.40，压缩增量更高。原洞窟49格30,391,784B，2704世界格Brotli五格范围条件外推438.659–709.078MB（非全图实测），故全图HOLD，仅局部验证，未做Web真实接入、硬件或Android测试；不改游戏源码/地图/画质/物理/联锁/档/双挡架、不发包、0新轨。

## 2026-12-30 · 14:03 P0 林下颜色复用完整 WorldCore 单次复核 / HOLD

- [76a6421](https://github.com/rrfdth2-sys/WindStars/commit/76a6421f6b08921a2dd0f00c17fbd934d15074f7)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/76a6421f6b08921a2dd0f00c17fbd934d15074f7/checks/p0-eco-worldcore-20261230/README.zh-CN.md) blob b474ffc610d49bd03f3a97aaf4e62ecdbb809050，17文件回读。原437291b仅c479194 eco补丁，正常高档新档地图草原→洞窟一次A/B/A，18世界回调每轮104步13603查询+确认1步32查询，位置注册活动及格键同、0回退。eco墙钟草原25格240.654/89.111/136.783ms、5格15.704/9.758/15.386、洞窟25格153.285/89.204/118.342；洞窟CPU152.344/89.002/118.145（较快A-24.67%）。55格220缓冲8634272B逐字节同，9真实遮罩注册且本路线无交集。完整洞窟回调1422.516/1187.878/1064.851ms，候选未胜快A；无新格最大0.145/1.744/0.045ms，局部eco RSS增量22.61/29.01/22.40MiB虽进程高水位988.84/976.32/990.12MiB，不能排除历史热态尾部/峰值风险，单次样本不作帧率改善结论。自然GC保留、未强制；完整Web/GPU/Android未测。仍HOLD、无新游戏改动无APK，原画质/地图/物理/联锁双挡架/用户档保持、0新轨；本线收口待真实设备对照。

## 2026-12-30 · 14:00 P0 草格按视野初建只读可行性 / HOLD 不实施

- [8b3549b](https://github.com/rrfdth2-sys/WindStars/commit/8b3549b7b41740b055a44d6d9c7e999d3731e1ff)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/8b3549b7b41740b055a44d6d9c7e999d3731e1ff/checks/p0-mirror-visibility-20261230/README.zh-CN.md) blob a428dd795204e2ecd8b6e62cbe7938db814781e9，22文件回读。原高档洞窟49格28036680B主视锥7格13253面、镜面关闭，保守首批14，其他35可暂缓；但构造大幅抬头补35格，实际缺12原入镜格会差47929草层像素；地表反转补22格，漏格主17894/镜774像素。真实182帧高档累计126→62、跨格P95 7→7，极致9→10；四档912视角61离屏结果，构造与真实路线区分。反射专属格确实改写镜面像素。独立遮罩探针：离屏驻留格1551谓词/1回执、原4782→48顶点后释放恢复，空场0调用/回执、错误谓词未触发，证明跳过初建会改变接口生命周期。不得把少建格数当帧耗时或降画质；转移尖峰和遮罩义务未解故不实施。未改游戏/正式地图/资源/用户档/物理/联锁双挡架，新轨0m，无APK/浏览器/真机测时。

## 2026-12-30 · 13:49 P0 林下植被单格颜色复用 / HOLD

- [c479194](https://github.com/rrfdth2-sys/WindStars/commit/c4791946a10eaebb098d7aa89183cf081d9ccff2)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/c4791946a10eaebb098d7aa89183cf081d9ccff2/checks/p0-eco-cells-20261230/README.zh-CN.md) blob b4fd7cdf65d76821fbe6aac7cd2e0e1fc0c782c8，24文件回读。单eco.ts隔离实地形宿主，25洞窟格2150根候选/2086通过39899叶；每格局部颜色复用39900量级→100转换（实39899→100）、79798克隆及199495临时toArray调用去除，原Float32舍入和随机同。三25格A1/B/A2各30热态循环，墙钟P50 66.278/45.501/81.023ms、CPU64.754/42.984/79.292、P95墙117.799/66.347/255.629；首次127.043/84.612/80.233（候选未胜快A），5格P95 6.416/9.854/8.604ms退化，计时RSS峰476.89/492.52/469.86MiB上升；独立GC诊断分配估155.26→93.96MiB非实际RSS。516缓冲23031012B逐字节同/45274随机、129新网格、6边界掩码释放及原861源回退通过。当前仅隔离场景非完整地图或真机，不宣称FPS，首次/尾部/峰值风险HOLD；不动nature.ts/画质地图物理存档联锁双挡架/冻结，0新轨无APK。

## 2026-12-30 · 13:41 Windows RX7700S 原机预检 / HOLD

- [7c30a6a](https://github.com/rrfdth2-sys/WindStars/commit/7c30a6a9d02d45e7eb005e76b7648a7963f0bdc8)，[预检](https://github.com/rrfdth2-sys/WindStars/blob/7c30a6a9d02d45e7eb005e76b7648a7963f0bdc8/checks/mirror-k-rx7700s-preflight-20261230-02/preflight.json) blob f003a0a4fd13efdca098505bf0b080d3cc34a558。原目标电脑已确认连接、交流电、空闲约3h58m，本次唯一测量可用RAM4736462848B=4.411GiB<安全门槛6442450944B=6GiB，较10:28更少，立即停止。未继续检查其他任务/GPU负载/项目空间/本机源码身份；未启动/下载/关闭应用，草原及L−1均NOT RUN、0帧、FPS为空。待明确内存或设备条件变化才复核，不关闭用户AI/DeepSeek或修改系统/用户档。

## 2026-12-30 · 13:38 M02/M04 联合 Web 触屏入口 PASS / 结束提示待验

- [6ee8f25](https://github.com/rrfdth2-sys/WindStars/commit/6ee8f25c9a061b41ef7041d14ee451209ad7d524)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/6ee8f25c9a061b41ef7041d14ee451209ad7d524/checks/k-mirror-three-web-20261230/README.zh-CN.md) blob 70f7bb0417363f1c6c8fdb54a7824ed75c4d291e，13文件回读。仅3771d1c两项联合，实际构建101清单 SHA256 6f503293547fe43bd1b439de5099b6e87ea327bef9f55bd8579c61c6c1c9677f，96源码57配置29分块、30存储6读前拒绝、70原资源同。真实软件Web新档13触摸39可信事件，从草原正常L-2空白点，145/163步落稳(-106.037,-25.988,-159.986)，11地下显示样本接地，176/182/188步「沿干路找幼菌·6m」并重开地图，结束后同188步脚本过早读旧提示，complete=false/退出1，保留原始失败及仅测试驱动未来修正，未重跑。89实际资源、0页面/缺失错误。结束下一帧、三处完整收录、持久档、车辆/Android/硬件帧率未测。地图/画质/联锁/冻结/物理/用户档/双挡架不变，新轨0m，无APK，集成暂收口。

## 2026-12-30 · 13:38 P0 井架重复托臂接片已覆盖历史试验 / HOLD

- [ba144bf6](https://github.com/rrfdth2-sys/WindStars/commit/ba144bf605e3e63cde7fa57629c8e4c31e6ee55e)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/ba144bf605e3e63cde7fa57629c8e4c31e6ee55e/checks/p0-mobile-tide-overlap-20261230/README.zh-CN.md) blob 63ab675ba7b0eab9576db7bbc7b391eac7374850，5文件回读。144件井架固定结构在P0-132通用实例覆盖，同对象又由90e08fad与28接套专门烘焙，旧RX7700S高档1912×948 A/B/A每帧少340绘且36静止比较0差，但RAF 12.10/11.91/11.73 FPS，复访渲染P95 61.2/64.7/62.2ms，无稳定收益，非本轮新帧率。实际载人全程及仅144件净收益/安卓未单测。原结构与联锁/模型不变，本轮不重复候选、无浏览器/实机/发包。

## 2026-12-30 · 13:36 P0 草地高程路径拒绝顺序试验 / OFF HOLD

- [63eadc3](https://github.com/rrfdth2-sys/WindStars/commit/63eadc3fb9169efa7d822174d474b95ac0bbec77)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/63eadc3fb9169efa7d822174d474b95ac0bbec77/checks/p0-mirror-reject-20261230/README.zh-CN.md) blob 6f6c733e1fb86058695a843932b63327d7488dd4，28文件回读。139不同格+10边界，延后原高程/路径省洞窟首各3.01/4.04%，十次跨格10.50/10.89%，5,758,408随机值/114,245,544属性字节同，12草地图层软件离屏像素0差，动态遮罩/异常回退同。真实A1/B/A2首回调草地538.753/507.164/714.771ms、自然固定步5/6/5导致整帧不可比；热态十次墙钟706.360/717.780/827.171、P95 197.379/149.193/162.444，最慢三次均同七格0查询节省，候选四次双指标快于两侧；RSS峰1013.125/1013.930/1011.426MiB，净收益未证实，OFF不重复。实测草地初建49格/林下25格，但两视锥分别仅相交7格，不能直接当遮挡/删除证明。原861/101资源、画质地图物理联锁双挡架保持，未Web/设备/签发，0新轨。

## 2026-12-30 · 13:31 C03 三项操控联合候选原生收口 / HOLD

- [5655991](https://github.com/rrfdth2-sys/WindStars/commit/565599186a1b75037be3faf873f7b1851856444c)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/565599186a1b75037be3faf873f7b1851856444c/checks/c03-mirror-joint-20261230/README.zh-CN.md) blob a8cb5cdf3afc511179d9c7902e11b4d43cc5752f，11文件回读。仅独立组合 e417e2e、ba728a6、62e1ebd；直接叠三序冲突拒绝，统一带动作类型单次暂存、队首匹配、实时轴优先及原清理。实际一次近敌546步与Q单项同，499锁0号520同32伤害0.002m；左右闪4.4217/4.3927m各一次、模型±45.62649°控制0°，与旧246步同；119ms短推14.44cm一次、134ms无移动；Q/闪避互斥和原前闪边界保持，0/1/5步去重；停站带Q上车立即清空，446次求解/398更新/208事件对应状态同。整组及4条分项撤回路径通过，861源实退，87指纹通过；只撤显示转身的中间树仅类型未单测。无Web/Android/人工/设备帧率，原交付/冻结4f11028/地图/物理/存档联锁双挡架未动，0新轨、无APK，C03暂收口待实机。

## 2026-12-30 · 13:31 P0 铁路绘制逐面及遍历归因 / HOLD 保留原版

- [bb8a2b78](https://github.com/rrfdth2-sys/WindStars/commit/bb8a2b78e3d31fe11d8badd59020ed6e8c16fc7f)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/bb8a2b78e3d31fe11d8badd59020ed6e8c16fc7f/checks/p0-mobile-visible-rail-20261230/README.zh-CN.md) blob 7c3e28325b70bc852abf66e2fd321632e75c1c6f，16文件回读。四地同源6机位11736铁路直接记录除新增逐面数外完全同，主/镜各978绘302174面、阴影0绘；单视图升降363（含托臂/接片各72共144）、桥构218、固定轨143/241748面、车辆113、站台78、地基23、道岔22等。可安全整件裁出的对象/实例0；10件长联络线两路82654出界面1.33%全帧但各有入镜面，不能整件关闭。回程44组6495网格中主6475镜6474球拒绝，原重复遍历替代已有风险，不重复；铁路节点9405，两路矩阵更新18810，计数非时耗。未制作试件，保留原版、无真实Web/像素/Android帧率，画质地图物理存档联锁双挡架保持，0新轨无APK。

## 2026-12-30 · 13:26 M02/M04 地下落点与三游记隔离联合 / 原生兼容 PASS

- [3771d1c](https://github.com/rrfdth2-sys/WindStars/commit/3771d1c9562b010e76c44aed9769e1072a7faaa5)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/3771d1c9562b010e76c44aed9769e1072a7faaa5/checks/k-mirror-three-landing-20261230/README.zh-CN.md) blob 4696c4a4d5f40d9e1fececcd72a2d4e325b446b7、16文件回读。[联合补丁](https://github.com/rrfdth2-sys/WindStars/blob/3771d1c9562b010e76c44aed9769e1072a7faaa5/checks/k-mirror-three-landing-20261230/joint.patch) 49112B SHA256 c65cc1ea494de239843e120786968a0e6a8fd3f6a764ecea0d0d3447129f1494。干净437291b仅8f747dd落点+ c064f338三游记，无共享指纹冲突，857/861原文件同，4改9增合870。原资源101/70只读、438 TS/JSON输入无输出检查，15次实际应用单项整组撤回/重加及1次重复拒绝。一次新档CPU第441步，8成功地图及2拒不推进，三处入口正常、原8导览及44地标检查，错层拒绝，L-1(-144,-98)Y−9.688、低站(-90.02,-198.24)Y−25.574，低站在座菌檐传送拒绝、正常下车后首次/再次菌檐(-106,-160)Y−25.988同。三次传送各3连续短离地恢复，末16步接地；原627刚体19511碰撞、223分区/28菜单同三地版，0旁路、旧键不变。未组Web/完整往返/持久档/Android/HW，联合实景HOLD。其余C03/诊断/性能/蓝蝶均未混入；原APK/冻结/地图/物理/联锁双挡架不动、0新轨，无签发。

## 2026-12-30 · 13:20 C03 地面Q长帧方向丢失复现及独立修复 / HOLD

- [62e1ebd](https://github.com/rrfdth2-sys/WindStars/commit/62e1ebdea6c5658a0cf27707de6947680fc47e37)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/62e1ebdea6c5658a0cf27707de6947680fc47e37/checks/c03-mirror-q-20261230/README.zh-CN.md) blob 9a5cb9d83ce58ea6455acb69128db4e8f794bf6c，13文件按提交/分支回读。原437291b新局实际近敌，76ms推杆+一次Q，正常50+50ms锁0号、第520步敌HP55→23、水平0.0020m；350ms延迟原无锁、55→55、向旧方向2.8313m；独立候选延迟恢复同目标、同32伤害及0.0020m。皆第499步发动、第540待机，其他五敌及玩家HP89不变。仅保存原已准首段地面Q方向一次，不回填摇杆或续期，原锁敌/技能/伤害/动作/固定步不变；原正常两版546步完全同，十组取消/接管/无杆/切模式543步逐字段同，原树861文件实退。仅原生CPU，真实Web/安卓/人工手感/乘车/空中/多人或其他候选叠加NOT RUN，未出APK、未动正式地图/联锁双挡架/冻结基线，0新轨。

## 2026-12-30 · 13:14 P0 传送首回调植被同步建窗归因 PASS / 优化未实施

- [98efdce](https://github.com/rrfdth2-sys/WindStars/commit/98efdce2f919efcc510d4defdb2b4760e87705eb)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/98efdce2f919efcc510d4defdb2b4760e87705eb/checks/p0-mirror-arrival-cpu-20261230/README.zh-CN.md) blob 3ac61738ace5741c76ba01979fa235ecb294e343，14文件回读，846相邻区间/514计时校准复算。原437291b同高档完整WorldCore两次各18回调，确认正常草原→辉晶洞窟，首回调提交前模拟外1141.988/1018.120ms，grass1008.886/848.780、eco124.284/162.202ms，合99.228/99.299%，线程占99.220/99.283%；下一回调合0.137/0.169ms。实测相机/原源码推导49草格25林下格同步建窗、76440/2150候选迭代，未拦截构造器。确认另153.777/161.514ms、首回调1,353.762/1,344.391。两轮状态/步数/查询/碰撞和格键一致，首末各6步770/785查询，0回退，空计时校准保留。不能反推旧首行精确子项，CPU无绘制，不等于实机。建议仅安全提前无随机消耗的植被排除条件，尚未实施，未出APK、不改地图/画质/联锁、0新轨。

## 2026-12-30 · 13:14 P0 草原渲染通道归因及远树试件 / HOLD OFF

- [3294b9b](https://github.com/rrfdth2-sys/WindStars/commit/3294b9b1238d8348370dc3e1120f4cb2acec6ed6)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/3294b9b1238d8348370dc3e1120f4cb2acec6ed6/checks/p0-mobile-passes-20261230/README.zh-CN.md) blob d1b59654d507bed91b158187194317bafada8b6b，29文件回读。历史真实四地花坡4460绘6192380面；离线四地主2125绘2844499面、倒影2146绘2687040面、阴影191绘660827面、调色1绘2面，总4463/6192368，差+3/-12；原手机版该离线位置4460/6186804，新增花坡3绘5564面。两树25位置相等。scenery2162287面、铁路1956绘/604348面（包括活动设施，非均可删）。独立远景非投影普通树按逐视锥保守风摆筛选，六机位12趟1322排除最小0.913m，16回退及排序/边界同，末点少10绘337564面(5.45%)、六机位总减5.53%，额外上传12040B/帧、筛选CPU P50/P95 0.125/0.167ms（不含GPU/驱动）。真实软件Web走到点181步启动同帧比较但95s超时退出124，任何完整像素及净收益未验；HOLD默认关闭。两原源、地图/画质/物理/联锁/用户档/双挡架/交付包不改，0m新轨，无APK。

## 2026-12-30 · 13:12 M04 三地可逆候选收口 / 组合入口 PASS

- [c064f338](https://github.com/rrfdth2-sys/WindStars/commit/c064f338fa7ba96cd6de078b6e772d16e3fac2c5)，[交接](https://github.com/rrfdth2-sys/WindStars/blob/c064f338fa7ba96cd6de078b6e772d16e3fac2c5/checks/m04-three-journals-20261230/README.zh-CN.md) blob 1aa96c3cf651811869e96e4b8a103edc673b1782，[单补丁](https://github.com/rrfdth2-sys/WindStars/blob/c064f338fa7ba96cd6de078b6e772d16e3fac2c5/checks/m04-three-journals-20261230/journals.patch) 48386B SHA256 4afb206555ff192539e406b44df3dee19e3807a0c8db4194d4d1deec2ab14cce。干净437291b仅纳入鸮、菌檐、风栖三个已在四地版真实收录的样板，逐蜜候选不叠，原世界景物全部留存。858/861原文件字节同、新9文件，870树实际还原861；重复应用和错误树拒绝。5正常地图、28菜单样本/23检查点/223分区、32LOD，原8导览独立启停及3隐藏、三处入口结束再接/跨区清除通过；实际坐标/朝向/提示及627刚体19511碰撞体与父同，无回退/联锁异常。局部参数/美术与四地已测部分同，三处属性数组1955200B少495260B，未压缩JS估算+27844B比四地少9077B。19文件回读；本组合未生成Web或实际重复往返，实景/跨会话/真机/最终整合HOLD。0新增碰撞、灯、存档键、轨，无APK，原地图/冻结/联锁双挡架不动。

## 2026-12-30 · 13:02 M02 镜月北岸短程乘降同局 CPU PASS

- [e1b5b924](https://github.com/rrfdth2-sys/WindStars/commit/e1b5b924bb022a98bcb695d1f0e7140e3835a8e0)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/e1b5b924bb022a98bcb695d1f0e7140e3835a8e0/checks/k-mirror-exit-20261230/README.zh-CN.md) blob 1ef71598a6b22433960c68124d33440693b5336c。8f747dd副本，L0铁路同437291b，自然新档正常地图一次到北岸，初始3步离地29步接地。原车空驶82.764m、第1890制动放行，载人倒行6.317m，1.139m/s误按下车明确拒绝/保持座位/原车制动，原车恢复驾驶后1.234m/s主动制动0.394m至80.047376m安全非站位置。62步下车动作、走出2.946返2.889=5.835m，距出发0.055m，原车再次登乘及下车，通过2745真实求解、2720逐步同还原、0旁路、407载人运动步全在座、1824空驶运动步召车占权、原车体身份保持、另4车状态不变。20文件回读，861输入仅地下落点差异、101入口70原资源一致。真Web锁忙73，Android/视效穿模/全线动态净空/HW未测；无需修改游戏，无APK，地图/画质/正式分支/联锁与双挡架保留，新轨0m。

## 2026-12-30 · 12:59 P0 传送诊断真实触控及长帧复算 / HOLD

- [1d671b2](https://github.com/rrfdth2-sys/WindStars/commit/1d671b22af26d9e1b3743495c59e43903c82b40c)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/1d671b22af26d9e1b3743495c59e43903c82b40c/checks/p0-mirror-arrival-entry-20261230/README.zh-CN.md) blob affcfff82a1bd0a886dae43d3d328f470eba11f2，11文件回读。原154行无绘制宿主首行1359.177ms = 模拟249.247 + 模拟外提交前1109.910 + 空提交0.016 + 尾0.004，未细分1109.914ms(81.661%)；首行覆盖下一行间隔1360.495ms的99.903%，第1行工作99.332ms，不可把同一行相减当GPU。实测World.step41.765(含物理29.832)，770查询0刷新，具体原因仍未知。唯一真实固定高画质软件Web触屏普通地图「记录此趟」到L-1，4行/18步，原回退导出选区7646B逐字节一致、两解析过；旧普通按钮成功记录5行30步3262B无新字段，但两次点击间隔11156.5ms超过10s，手动停止断言FAIL/退出1，未重试，不认定新按钮破坏旧逻辑。Android系统选择器/硬件/真机未测，未改候选或发包；正式地图/冻结/存档/画质/联锁双挡架保留，0新轨。

## 2026-12-30 · 12:57 M04 风栖坡 Web 往返 PASS / 四地覆盖汇总

- [c72fcb2](https://github.com/rrfdth2-sys/WindStars/commit/c72fcb2b51ddd3ec7cbb3a11f10572823bf6ab79)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/c72fcb2b51ddd3ec7cbb3a11f10572823bf6ab79/checks/m04-four-windward-20261230/README.zh-CN.md) blob d73a76ccd15652c78dce57d8d9e077d869117a6a。e37e882同一高画质Web构建的独立新配置，实际正常地图至星落山峰，20可信键鼠事件，错选金穗→重看→正确冰蓝花→S返回，5.343+5.340=10.683m，第335步收录，距圆心0.003m，48路径采样、62安全读数无旁路回退/放行、传送50短离地56恢复。收录后截图24s超时、退出0，肉眼颜色/真机未验。整场1766–1843绘制3145539–3194657面，局部原生近1批3544、远1批187、118m/地下0。四地独立实际记录：鸮巢9.237m收录PASS、菌檐17.414m收录PASS、风栖坡10.683m收录PASS、逐蜜8.119m只到点HOLD；不能称四地全通过或同一局互通。14文件回读，873源99摘要101入口一致，无游戏差异；原画质地图/冻结/联锁双挡架不动，0新碰撞灯轨键，无APK，Android/硬件/旧档NOT RUN。

## 2026-12-30 · 12:48 P0 主动传送全程诊断候选 / HOLD

- [ac1ba9a](https://github.com/rrfdth2-sys/WindStars/commit/ac1ba9a4a4dde76fe621b6e6202b7032c91151b3)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/ac1ba9a4a4dde76fe621b6e6202b7032c91151b3/checks/p0-mirror-arrival-20261230/README.zh-CN.md) blob 7eb162b708c4bf52c818e3939b55863040ce5312；20文件分支/提交逐项回读。仅主动准备记录，原始地图确认一次、基准历史/暂停时间、确认同步及首RAF至10秒。完整高画质WorldCore CPU宿主实际草原→辉晶洞窟，确认外包围123.267ms含1求解32查询增量，确认后首计量器0.795ms，首行工作1359.177ms/线程CPU1270.868ms，下一行间隔1360.495ms（非手机或GPU）；154行518步后续求解与外部一致，站立判据1756.348ms。528普通回调计数及四普通报告/历史逐字节一致，无新常驻逐帧采样，52合成+5原生新旧解析通过、16坏样本拒绝、上限2400行927410B<2MiB。关图/迟到事件/后台/在座/取消/重选守门；真实Web锁忙73，未重试，Android/触控/系统选择器/HW未测。现APK仍不能跨传送记录，未应用候选或发包；画质/正式地图/存档/联锁不变，双挡架保留，新轨0m。

## 2026-12-30 · 12:44 M04 悬瀑望台菌檐垂露 Web 往返 PASS

- [8bb2114](https://github.com/rrfdth2-sys/WindStars/commit/8bb211419f245a60a81589462c29102e3232ac9f)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/8bb211419f245a60a81589462c29102e3232ac9f/checks/m04-four-cascade-20261230/README.zh-CN.md) blob 14a9b1ed31420c4bfeac515705a02a8d867cb51b、[归来收录原图](https://github.com/rrfdth2-sys/WindStars/blob/8bb211419f245a60a81589462c29102e3232ac9f/checks/m04-four-cascade-20261230/return.jpg)。e37e882原四地同高画质真实软件Web，自然出生经正常自由地图至(-106,-160)，18可信事件，观察两菌檐、东8.839m西返8.575m/合17.414m、第446步HUD已收录；66沿路全接地，传送第50步短离地56恢复，86采样0旁路/回退/放行，结束距起点0.265m。整场步行454–477绘制、1227778–1352107面；原出生点4685绘制6610655面；局部已有原生近2批3996、远1批304、区外0，516000B属性数组不代表显存。收录先完成再截图，露滴近景/跨会话/Android/真机帧率未测。15文件回读，873源码及99摘要101入口相同，蓝蝶方案仍HOLD，无游戏差异，不发APK，0新轨、挡架/画质/地图/冻结基线不动。

## 2026-12-30 · 12:43 Forge 双庭院批量审阅 / 离线 PASS

- [工具 c9342f8](https://github.com/rrfdth2-sys/WindStars/commit/c9342f8fe80570e054144c7c2b658abfd0df14cd)，[交付 d00f0f9](https://github.com/rrfdth2-sys/WindStars/commit/d00f0f98910135dbc65d35cd76758cda556d0385)，[回执](https://github.com/rrfdth2-sys/WindStars/blob/d00f0f98910135dbc65d35cd76758cda556d0385/Blender-Workspace-20261224/k127-forge-catalog/checks/catalog-court-delivery.json) blob f3f186de91667d08369abd3636ce8e77c3ac6d7e。原152ebe9双庭院及208宿主/16原ZIP成员核对。花篱3.00m、驿车3.15m步道，原生生成/审核/独立Blender重开，3.35m CROSS_SLOPE失败保留不交付；34铺装网格真实改宽、原模型材质地形/摆放不变；5原生JSON默认恢复逐字节相同、14预检、7内嵌贴图0外链。近远档65957→23926、68772→29824面。13工具文件回读。私有ZIP 6631696B SHA256 e5bcffd4b618890be999e10766584460f4adc5307a2930481822da854ea11c02，27成员26摘要及CRC/重开源一致；不上传私有素材。艺术/正式准入HOLD、图形Studio/游戏/手机NOT RUN；0新增碰撞/灯/轨、无APK，不修改正式地图/注册表/冻结基线/双挡架。四组既有配方不重复重建。

## 2026-12-30 · 12:41 C03 长帧侧闪显示朝向 / HOLD

- [ba728a6](https://github.com/rrfdth2-sys/WindStars/commit/ba728a654a172a0c2c15115c61b28642613644b4)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/ba728a654a172a0c2c15115c61b28642613644b4/checks/c03-mirror-facing-20261230/README.zh-CN.md) blob f94cca9ed99441d1922df7686fe059c8829b103a，21文件逐项回读。原模型仅0.4s前倾闪避，正常分帧身体转至45.63°，迟到松杆原保持0°。独立显示候选左右转±45.63°并在最后0.2s平滑归控制方向；原生A/B各603步44非身体字段完全同、左右位移+4.42170/-4.39267m，换指、取消、技能、乘降445固定步+1次落点一致。高画质软件Web7可信事件，松手迟到804.4ms，右闪4.42163m、模型转身控制器0°，原始闪避/待机图；取图相邻84.60/15.51s，非流畅度证据。正常分帧收招后方向可能保留，长帧显示回原方向为取舍，真实人手感/新命中/Android/Windows/行驶乘车NOT RUN。本候选只显示修正，动作/伤害/技能/物理/镜头/角色资源/冻结基线不改，实退861源码至e417e2e。原APK不变，无新轨，双挡架保留。

## 2026-12-30 · 12:34 M04 四地草原蓝蝶真实步行 / HOLD

- [81642c5](https://github.com/rrfdth2-sys/WindStars/commit/81642c5766a745a6dbb7f625ded18d2b7402d369)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/81642c5766a745a6dbb7f625ded18d2b7402d369/checks/m04-four-bower-20261230/README.zh-CN.md) blob 9036f76fe68545c30e7806670efac6d78b3e2b31。真实高画质软件Web自然出生/正常步行导航10可信事件，W路线8.119m，末点(0.0005,14.1050,106.8804)，距观察中心0.120m，27采样全接地，无回退/旁路。第184步后等起飞67s退出1；停栖、回程、收录、截图NOT RUN，不能确认遮挡是超时原因。末帧全场4460绘制/6192380面非实体GPU或真机。独立飞行弧线最高降低1.137m，两原生镜头整蝶出画31/112→0/112，仍有翼尖裁切；旧低镜头蝶心避草1299/1344→1220/1344，未应用，HOLD。原三批5564面、0碰撞/灯/存档键/新轨，99摘要校验及独立回退通过，20文件回读，原四地构建与正式地图、冻结基线、双挡架不变、不发APK。

## 2026-12-30 · 12:24 C03 短推侧闪联合候选 / HOLD

- [e417e2e](https://github.com/rrfdth2-sys/WindStars/commit/e417e2e298539c78d870186a54143f01e964be64)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/e417e2e298539c78d870186a54143f01e964be64/checks/c03-mirror-pair-20261230/README.zh-CN.md) blob 2c6e6e974f080c33f9ff343d3aed9b14de3473ec。76ms右推在200ms更新恢复0.14392m；同手势短推+侧闪仅右闪一次4.42170m，过期134ms维持待机，常态及取消/换指/自然受击回归。1851步行固定步+445真实停站乘降步及一次菜单求解，初次适配器时间戳越步失败保留；修适配器后27车内/过渡输入全部拦截，下车24步无补走，左推恢复。实际高画质软件Web 7可信触点、松手事件迟到877.7ms、右闪4.42173m后停，及时短推未测、长帧人物朝向及取消后原队列前闪仍HOLD。22文件回读，861源码仅2差异，双单项及完整还原通过。原角色资源/画质/物理/联锁/地图/冻结基线不动；Android/Windows真机/行驶乘车NOT RUN，不发APK，新轨0m。

## 2026-12-30 · 12:22 Forge 铜矿壁统一工坊批量 / 离线技术 PASS

- [f2a4f4b](https://github.com/rrfdth2-sys/WindStars/commit/f2a4f4b51ebd9cfd0829ae4f895f5388e0129983)，[交付回执](https://github.com/rrfdth2-sys/WindStars/blob/f2a4f4b51ebd9cfd0829ae4f895f5388e0129983/Blender-Workspace-20261224/k127-forge-catalog/checks/catalog-copper-delivery.json) blob 3c7d13760c61be0d608042a1bee31c72fdc17a35。四种子 20693/20717/20694/20718 对应近景 1556/1642/1596/1508 面、远景均256面，原6份原生数据与4份默认GLB逐字节恢复；12次独立导出及导回、33项拒绝、174实例重开、4处共享网格编辑及材质编辑恢复。最小通行余量0.1033m为离线模型检查，不代表游戏通行；离线CPU轮廓IoU最低0.9999984。私有可编辑包874390B SHA256 13cb20d7112792bae98a23793e039794f662a707acfb924e1697c9b3104f4a72，35成员哈希复核，未提交私有素材。正式Studio与人工美术HOLD、游戏/真机NOT RUN。0新增碰撞/实时灯/轨，不发APK，不改地图/冻结主干/双挡架。

## 2026-12-30 · 12:19 P0 按需诊断采样真实原生对照 / HOLD

- [6e4ed43](https://github.com/rrfdth2-sys/WindStars/commit/6e4ed43c04053c27e7fd8759f5c5b1878f5ee835)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/6e4ed43c04053c27e7fd8759f5c5b1878f5ee835/checks/p0-mirror-meter-20261230/README.zh-CN.md) blob 6b4437e91a21912f5523e53013279379e717f523。同版高档两地各576步、128测量回调，实际状态完整摘要一致，未录制历史323/0/323，计时外层AB回切：草原转镜CPU P95 96.123/195.989/99.376ms，洞窟93.513/79.860/85.714ms，整段CPU虽-4.16%/-8.14%但草原转镜回退，额外反向复核B最长599.387ms不定因，仍HOLD不晋级。12份录制/取消/地图后台中断/再次开始及模拟复制通过，B完整177行580求解；QA独立显式67行，不混计时。24文件回读，10反例拒绝，锁忙73未真实Web/Android/GPU，保持原APK/画质/物理/联锁/双挡架/冻结；地图会中断现版诊断，跨传送需独立测量入口。新轨0m、无APK。

## 2026-12-30 · 12:12 M04 四地游记联合候选，真实Web鸮巢回程 PASS

- [e37e882](https://github.com/rrfdth2-sys/WindStars/commit/e37e8827227d66160aa8c371456c0f81b2f62a51)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/e37e8827227d66160aa8c371456c0f81b2f62a51/checks/m04-four-atlas-20261230/README.zh-CN.md) blob db5aa439e23d121fd02f694d7332ec2fa3831d6b。三地基础+菌檐最小公共入口/摘要，地表9模块原字节；联合真实高画质Web鸮槽正常地图→W停观→S返，第281步实际收录、采样折线9.237m，46样本无绕过/回退，截图仅收录后18s超时HOLD、正常退出0。地下原生同进程18.263924m闭环、误差0.184609m、第825复访收录，433行路径与87行露滴对照一致，8组新旧入口、41LOD及809步无跨层重叠。网格合计2450460B，0碰撞/实时灯/存档键/轨道，19文件回读，增量2脚本+36921B、99资源原字节、可逆。其他三地联合Web全程/蓝蝶低机位/真机FPS/旧档NOT RUN，未入已发APK，正式地图冻结/主干PR/联锁双挡架不动、新轨0m。

## 2026-12-30 · 12:04 C03 Mirror K 短摇杆漏采候选 / 原生有效，Web及时触控HOLD

- [171350f](https://github.com/rrfdth2-sys/WindStars/commit/171350ff95565aea9689d24f15426d5d536fb430)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/171350ff95565aea9689d24f15426d5d536fb430/checks/c03-mirror-nudge-20261230/README.zh-CN.md) blob e15a990102dcbe3862a5b69d78480e22975fbd3d。76ms触控右推原分帧50+50ms 14.39cm/近60Hz 19.97cm不变，200ms后首次更新原0、候14.39cm。有效方向/未过期133ms、只消费本更新已有最多3步，无新增固定步或后续帧待消费方向；取消/换指/失焦/模式/受击等清除。每版2722真实求解/511外更新/462事件、1709步正常等完全一致、动态乘降未测。唯一真实高画质Web76.8ms拖动松手事件迟到786.8ms，正确丢弃0幽灵位移；及时真实Web短推未运行，真人手感/手机/HW NOT RUN。18文件回读、补丁撤回861源摘要、70静态资源原字节；与cdbf718共同清理/摘要冲突，未直接叠。独立HOLD不进交付，原模型/画质/速度/地图/物理/冻结/联锁双挡架保持，新轨0m、无APK。

## 2026-12-30 · 11:59 Forge 风梢草统一批量配方技术 PASS

- [28b0799](https://github.com/rrfdth2-sys/WindStars/commit/28b0799cb836d5d9ba436aa4b02a7f548b407480)，[交付核验](https://github.com/rrfdth2-sys/WindStars/blob/28b0799cb836d5d9ba436aa4b02a7f548b407480/Blender-Workspace-20261224/k127-forge-catalog/checks/catalog-grass-delivery.json) blob beb1148524b659e5d629e55fa88cbd72777a2c3b。原Quaternius CC0资产、原工坊合法依赖；默认4101/4307四/六株，变化4102/4119二/三株，4新双档.blend独立重开/8内存编辑还原、8 GLB，近155→远80面（-48.4%），根部/材质/嵌入贴图、8方向轮廓IoU平均0.92134/最低0.87022，默认4 GLB回退与原生逐字节一致；原授权环境27拒绝检查/独立26。私有ZIP 1553825B、33成员32摘要，SHA256 7a59eeb8983fd937a803517d1003197ea89b84862362e8b64dc4d8f8acfb8de5；不上传私有模型地图，正式Studio/美术批准HOLD，游戏/真机NOT RUN，未注册运行态，不动正式图冻结联锁双挡架，0碰撞0实时灯0新轨无APK。

## 2026-12-30 · 11:57 M04 L-2 悬瀑望台菌檐垂露独立原生 PASS

- [d5b99ca](https://github.com/rrfdth2-sys/WindStars/commit/d5b99cace724539bbe1f9451c22c676541c0974f)，[报告及同机位离线图](https://github.com/rrfdth2-sys/WindStars/blob/d5b99cace724539bbe1f9451c22c676541c0974f/checks/m04-cascade-shelf-20261230/README.zh-CN.md) blob 9c85e19a300d69b9e34a52b433358dced81d9ea3。原L-2干路北壁苔/层菌/蕨/观察时露滴，正常地图(-106,-160)落稳，18.263924m步行往返、误差0.184609m、第475收录/631重开可读，失焦开图需重看，逐步双挡架无回退。近真实视点水滴中心26/26通视、外缘188/192，近2批3996面、远1批304面、区外0，网格属性约516000B，0新增碰撞/实时灯/存档键/轨道；14门控、同版本可逆入口核对通过。26文件回读，锁忙73未启Web、真机帧时与实际画面/旧档NOT RUN，前后图仅Blender近似，未叠前3候选或原APK。不改正式图/冻结主干PR/旧档/联锁双挡架，新轨0m。

## 2026-12-30 · 11:53 P0 已发Android容器与诊断常驻开销审计 / 隔离一行候选HOLD

- [a082852](https://github.com/rrfdth2-sys/WindStars/commit/a082852088247c18d9cf7d9d7055d4b1348b5c4e)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/a082852088247c18d9cf7d9d7055d4b1348b5c4e/checks/p0-mirror-webview-20261230/README.zh-CN.md) blob 6d3bc6cccbeaa014630d89fd5c5824a258c0409c。已发APK签名/101资源/861源/57开关同版本回读，声明硬件加速、请求WebGL2，未见显式前台限帧；实际设备GPU后端/温控/刷新未测。原RAF 0–100ms累计/1/60s固定步，120/250/500ms均6步、不改时序。未录制时因trace存在仍常驻采样，隔离改begin条件520合成回调额外读钟30102→0、封存/停车状态各519→0、原物理3120/查询3640/渲染520不变；录制中3版150行JSON逐字节一致，代价是外部自动化未录制历史不再增长。仅逻辑试验非实际性能，保持OFF；图形/Android/Windows NOT RUN。两相邻行工具确认raf间隔截止开始、sim/render随后计时，不用同一行直接归因/GPU。实际地图会中断录制，现版无法在确认前持续捕获到达长帧；站定10s只能测稳定状态。16文件逐项回读，旧APK、正式图/冻结/联锁双挡架不动，新轨0m，无APK。

## 2026-12-30 · 11:47 M02 地下自由传送真实Web触控 PASS / 独立待真机候选

- [8f747dd](https://github.com/rrfdth2-sys/WindStars/commit/8f747ddfe7af4159ceeac52366982175184fffa7)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/8f747ddfe7af4159ceeac52366982175184fffa7/checks/k-mirror-rider-audit-20261230/TOUCH.zh-CN.md) blob 83b4b6667bf1a8dd697bbaa6c206d9ebb29f7ac9。复用已核Web构建与五行补丁，真实800×400高画质单页新局755求解/还原、78可信触控/47观测；L-2空白原错点距0.18m落Y−25.574、站稳后摇杆0.354m，原车上车/在座传送拒绝/普通下车复位成功；错误层拒绝；L-1空白点Y−9.688、接地步行0.821m。8详细采样0旁路、双挡架与联锁有效，未宣称逐步接地/全程载客。89资源加载无异常、70静态资源原字节、8文件回读、浏览器锁释放。晋级独立待真机候选，原APK摘要不变，未签发或发包，Android/HW/完整联运动态净空NOT RUN；正式图冻结主干PR/旧档不变、0新轨。

## 2026-12-30 · 11:37 C03 Mirror K 长帧触控侧闪方向修复独立候选 HOLD

- [cdbf718](https://github.com/rrfdth2-sys/WindStars/commit/cdbf71862b871d317a930a8564447bc178daccb5)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/cdbf71862b871d317a930a8564447bc178daccb5/checks/c03-mirror-touch-20261230/README.zh-CN.md) blob ce1901e272487f796417bbba4ea861c14a8a6a98。确认437291b实际原D模型/65骨28动作169202面，未合待验四组合。原触控点闪避后松杆、长350ms后固定步读取零向量错误前冲4.42551m；最小独立记录本次有效触控闪避方向、取消/换指/反向/失焦清除，候选右移4.42170m，分帧4.42172m无变化，不改步率时窗动作/技能/物理。每版1779步/305外更新/212事件，1420非方向样本一致，自然受击取消通过。独立真实高画质Web15可信触事件、0错误，同步松手右移4.42143m；该次RAF差183.3ms，真自然200–600ms长帧未测，不宣称设备手指延迟或FPS。普通76ms短推200ms后更新漏采、侧闪身体朝向/坡起跳/Q风险仍HOLD。18文件回读，可逆861源码原摘要，70静态资源原字节、候选+683B，Web独占锁已释放；Android/HW/完整联程/真人手感 NOT RUN，不改已发包/正式图/冻结/旧档/联锁双挡架，新增轨0，无APK。

## 2026-12-30 · 11:34 P0 草地直接写尖峰短窗复核 / HOLD

- [4385125](https://github.com/rrfdth2-sys/WindStars/commit/4385125c25222288927e8aa61233edb9028bf016)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/4385125c25222288927e8aa61233edb9028bf016/checks/p0-mirror-tail-20261230/README.zh-CN.md) blob 9b8b8eac0319bcf93e629fd90568dc21cfa89c6a。20短窗420单格，普通热态序54 P95 12.876→8.603ms、七格98.339→55.532ms（各4热态样本），旧320.913ms未复现且旧自然GC不重叠，冷态work.data反优化在49格非54，不能定因；4独立对照完整释放1,441,440B工作区/几何不变，旧55回调无新格但RSS+60MiB非单一草地分配解释。两条62格分段数据标记混入后续对照，修复脚本但保留总计时。22文件回读、不再改算法或复跑完整世界，仍HOLD/OFF，待真实设备证据，完整Web/GPU/真机NOT RUN。旧包/正式图/画质/碰撞/冻结/联锁双挡架不动，0新轨、无APK。

## 2026-12-30 · 11:34 M02 地下自由选点13点边界复核 / CPU通过，Web HOLD

- [b68cb9c](https://github.com/rrfdth2-sys/WindStars/commit/b68cb9c17f5ca062873faccd51811989c66a3c4a)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/b68cb9c17f5ca062873faccd51811989c66a3c4a/checks/k-mirror-rider-audit-20261230/LANDING-WEB.zh-CN.md) blob 21658b45fa16547e25bd4810b2f515f262f77acd。同原五行补丁未再改，原/候各612真实步，13空白点4原稳定保持坐标、8异常恢复稳定（最后16步16/16，原0/16）、1错层拒绝保持；低站Y−16.545→−25.574可上车，样本窄廊/坡边/跨层/高站无新增误拒。Web构建101入口、70原资源字节相同、30存储/6读前拒绝等通过，只有文件验证；共享锁非阻塞退出73 started=false，真实触控/短走/乘降未运行，不晋级。13文件回读；APK原摘要保持、未签发或发包，冻结/正式图/联锁/双挡架不动，新轨0m。

## 2026-12-30 · 11:24 M04 三地游记合流隔离原生 PASS，联合Web待验

- [0d26d83](https://github.com/rrfdth2-sys/WindStars/commit/0d26d83de70310542ef9a4c152cb5dd303017bb2)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/0d26d83de70310542ef9a4c152cb5dd303017bb2/checks/m04-joined-atlas-20261230/README.zh-CN.md) blob f4c9efe0d55b99a5521ab149c06081eb9d583cc0。独立共同入口解决tea.ts/tools摘要冲突，原生新档同一进程正常传送分别鸮巢8.245m、风栖坡10.455m、逐蜜15.742m，总34.442m至1702步，观察/收录/复访、39边界、27LOD、原茶棚/六境/双鲤/矿厅入口切换、失焦/取消通过，旧游记完整路线未重测。三样板合计1,934,460B(1.845MiB)，不重复几何、不新增循环、0碰撞/实时灯/存档键/轨道，35检查点未同时挂出两组新景，地表多9距离判断；非GPU测值。20文件回读、101资源核对、独立重链1脚本+27438B/100项原字节、可逆。图形锁忙退出73未启浏览器；鸮巢Web回程/蓝蝶低机位HOLD、联合Web/Android/HW NOT RUN，不入已发APK，不动正式图/冻结/旧档/联锁双挡架、主干PR，新轨0m。

## 2026-12-30 · 11:22 M02 下车快照复核 / 原版通行通过，地下空白选点BUG候选

- [6dc30a0](https://github.com/rrfdth2-sys/WindStars/commit/6dc30a02e737ae45415414ec050b288a805c1da4)、[45c1663](https://github.com/rrfdth2-sys/WindStars/commit/45c1663b7d0f4c51f37aa988a1643d9d4139b4cc)、[11e6b59](https://github.com/rrfdth2-sys/WindStars/commit/11e6b593b174e4e95df228f6388fe721494b7a3c)，[原版报告](https://github.com/rrfdth2-sys/WindStars/blob/11e6b593b174e4e95df228f6388fe721494b7a3c/checks/k-mirror-rider-audit-20261230/README.zh-CN.md) blob bf3c77ecac963b3b78294f583f9bacf6d000e45f。rider快照仅上次井步观察，现乘降、存档、自由传送及联锁不消费此位；CPU原版6269步同局原车两次乘降、离车往返、经矿梯步行返高站414.237m、换向再召下一步rider刷新无人、0.119m急停，0旁路，步行期间无诊断写。独立真实Web原版触控上下车、实际落脚存档与离车后地标自由传送通过；原第81步短离地次步恢复、无通行障碍。未重跑全井。
- 新发现原版L-2空白点(-90.02,-198.24)落于Y−16.543、比站台高约9.03m，257步未接地；[五行独立落点修复候选](https://github.com/rrfdth2-sys/WindStars/blob/11e6b593b174e4e95df228f6388fe721494b7a3c/checks/k-mirror-rider-audit-20261230/LANDING.zh-CN.md) blob c630b3f3443aafcf22e4071a9387b519e18dd558，L-1/L-2无高度空白点用原1.72m胶囊头/脚同层守卫继续向下探测，保留其他检查；候选第57/177步Y−25.574站稳，418步乘降与在座拒绝、363步三处行走3.160/3.187/3.189m通过，44地标坐标无变、错误层/越界仍拒。51文件回读，补丁版真实Web/Android/整井/硬件NOT RUN，未进入已交付APK。原包临时可选L-2潮汐祭场、向东步行到台边普通跳上平台。不改正式图/冻结/存档/联锁双挡架，0新轨，无APK。

## 2026-12-30 · 11:16 P0 固定步扫掠/封闭格纯算术候选 HOLD

- [70bc4de](https://github.com/rrfdth2-sys/WindStars/commit/70bc4de6fc68a69f3a2016163b234786fcdf311b)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/70bc4de6fc68a69f3a2016163b234786fcdf311b/checks/p0-mobile-sweeps-20261230/README.zh-CN.md) blob 82fe30c470356b65b01550e88964f82e19bf4b26。每步627区域检测含233封闭格常规、1093 Rapier向量转换。临时向量复用小试虽少分配CPU+19.70%/+10.09%；分轴实包络172步1534617未启用格判断，折算算术仅省0.04–0.05ms。完整ABBA各203步/总812步、关键状态与覆盖一致，172常规步CPU 2888.330/3016.090/2438.591/2192.792ms（候选两对+4.42%/+11.21%），P95 27.930/33.149/23.825/20.045；迟到障碍6.75m/反向接近/重入/异常回退通过，两候选均OFF/HOLD，31文件回读。没有真机/手机JSON/真实Web/载人全程，停止重复物理微调至实际新证据；旧包、画质、碰撞、正式图、冻结/旧档/联锁双挡架不动，新轨0m。

## 2026-12-30 · 11:15 P0 Mirror K 草地顶点直接写入 / 原生收益，尖峰HOLD

- [e7999c8](https://github.com/rrfdth2-sys/WindStars/commit/e7999c886a87a3f28a755b05dec79f1fb83e5a70)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/e7999c886a87a3f28a755b05dec79f1fb83e5a70/checks/p0-mirror-write-20261230/README.zh-CN.md) blob bd6f627ceb0c86bd8f576cacc1c4b36093e9f4fa。原生3组A/B/A共1638回调/5400步，70格各有/无动态遮罩140对几何精确、随机/地形/可见窗一致，55,709,136B对照、12离屏RGBA零差；单窗口临时Float32缓冲最多1,441,440B，遮罩原路径回退。首次草地CPU P50/P95 795.014/1247.244→401.270/579.957ms，热态跨格100.538/172.260→51.159/86.288ms，宿主整体58.934/179.949→57.711/134.113ms。独立七格97.020/127.219→57.634/153.135ms，第三轮B序54单格320.913ms（前两B约9.29/11.06ms），GC记录14.1ms不足解释，候选内存第三轮回升。累计分配−72.5%，RSS峰中位1133.1→1081.4MiB、堆517.3→449.9MiB（不代表手机），仍HOLD/OFF。29文件回读，Web/全画面/GPU上传/真机FPS NOT RUN，不改旧包、地图、画质、碰撞、联锁双挡架和冻结、新轨0m。

## 2026-12-30 · 11:02 M04 鸮巢真实观察与风栖坡新样板 / 隔离验收

- [6903cd0](https://github.com/rrfdth2-sys/WindStars/commit/6903cd0fdaef742473b39b3b8855ed3688954d46)，[实际游戏图及证据](https://github.com/rrfdth2-sys/WindStars/blob/6903cd0fdaef742473b39b3b8855ed3688954d46/checks/m04-silver-step-20261230/README.zh-CN.md) blob 5eca2dce464b4caaababd952560ec08c8caebe4d。真实高画质Web自然出生→正常地图到林口→真实W走4.365m，第194步双鸮回头/近景截图；截图读取后S按下松开均194步，No qualifying telemetry:s退出1，回程收录HOLD。31状态无旁路/回退，末帧3265绘制5918749面（整场非增量/软件）。独立原生鸮巢8.249m往返收录，金盏蓝蝶15.748m收录；低机位遮挡旧HOLD保留，3候选共用tea.ts/tools/m04-69.mjs冲突，未合并。
- [afcb6c2](https://github.com/rrfdth2-sys/WindStars/commit/afcb6c253f4a732b90945cb4c970393e92ce93de)，[风栖坡报告与离线图](https://github.com/rrfdth2-sys/WindStars/blob/afcb6c253f4a732b90945cb4c970393e92ce93de/checks/m04-windward-20261230/README.zh-CN.md) blob 2a33c9d7323bd15febbce8be719db6754fa3706b。星落山峰L+1原生正常地图落地，往返10.455m，观察辨色答错重看/答对返回收录，141移动步同干净树坐标、接地一致。CC0松/岩及原创花草1批3544面、远1批187面，LOD118m或地下0，0新增碰撞灯存档键轨道；Blender离线同机位画面非真实Web。两阶段31文件回读，各隔离可逆不合入旧APK；风栖坡真实Web/触控/Android/HW NOT RUN，正式地图冻结主干PR及联锁双挡架不动，无新轨/新APK。

## 2026-12-30 · 11:00 P0 传送落地长帧 ABBA / 固定步地址候选继续 HOLD

- [e4e75d7](https://github.com/rrfdth2-sys/WindStars/commit/e4e75d722a9203a3d07abb503f90ad6204273c46)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/e4e75d722a9203a3d07abb503f90ad6204273c46/checks/p0-mobile-landing-20261230/README.zh-CN.md) blob 5ba3bdb13e6a373f0e99a812d783804aadea75de。4组ABBA、852真实步、12菜单传送，72覆盖顺序/位置/关键调用量一致；地表CPU -13.10/-18.35%，首次落地CPU+14.26/+12.07%，墙钟P95 A1/B1/B2/A2 31.058/56.256/41.735/22.160ms，再次16.397/19.784/15.654/17.416ms。索引3次/碰撞74增48删均在点击，落地无重复建树；B1第117步73.879ms，规划0，GC重叠25.780ms、排队24.821ms（可能重叠，非唯一因果）。未发现可安全删除/延后铁路调度或预热，23文件回读，候选OFF/HOLD，不追加运行补丁。真实手机/Web/载客全程/硬件NOT RUN，正式图/冻结/旧档/画质/联锁双挡架不动、新轨0m。

## 2026-12-30 · 10:54 M02 Mirror K 高站接客跨井返程分段 PASS

- [1135789](https://github.com/rrfdth2-sys/WindStars/commit/113578980028c24b0a10e1214f1dd4f575d213e0)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/113578980028c24b0a10e1214f1dd4f575d213e0/checks/k-mirror-high-return-20261230/README.zh-CN.md) blob eb277402f0e591982dd93c72bf9e040755396a72。同版独立CPU新局实际正常地图一次传送东坡、步行15.039m（第81步短离地82恢复，严格逐步贴地FAIL），原车空驶129.300m并升58.435m，高站登车33步，载人沿轨129.300m+下降58.435m，潮汐廊站两次下车、中间原车重登通过；21328真实求解/还原、0旁路、血100。两次下车角色步行及胶囊恢复、自由传送许可重新开放，但m02LiftRide.rider诊断位仍真，需分类是否影响实际游戏。独立真实Web触屏导入合成站台档、召车急停，移动0.197m停24步；仅短触控，非完整Web联运。861源码/101 APK资源及原APK摘要一致，4验收提交44文件回读。完整同局Web、Android/HW/动态净空NOT RUN，不拼接原80375fc6为全程。原制动进路销闸及双挡架保留，正式地图/冻结/主干/旧档不动，新轨0m，无APK。

## 2026-12-30 · 10:53 P0 Mirror K 草地非阻塞预读试验 / HOLD

- [90ccaa8](https://github.com/rrfdth2-sys/WindStars/commit/90ccaa86d1f27ed7077ed4dc2593fc093ed9dd92)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/90ccaa86d1f27ed7077ed4dc2593fc093ed9dd92/checks/p0-mirror-tiles-20261230/README.zh-CN.md) blob 6e156cfa62ccad5000e65713d35651c32a4363fc。原六次转镜跨格生成循环占草地CPU91.97%、挂接0.071%，采样高程40.30%、顶点展开36.09%。异步预读走动四次命中21/28，快回摆0/42；每组600真实物理步27.530m，182回调一致，140对几何与12对草地离屏RGBA零差、26守门通过。热态宿主CPU P95 157.255→131.844ms、最长232.250→259.567ms，RSS峰值961.90→1188.17MiB，单次AB非因果，仍HOLD/OFF。22/22文件回读，浏览器占锁不等待，完整Web/手机/GPU/实机FPS NOT RUN，不改现有交付/画质/正式图/存档/碰撞/联锁双挡架，新轨0m，无APK。

## 2026-12-30 · 10:49 P0 手机诊断版固定步覆盖地址复用 / 原生有收益，传送尾部 HOLD

- [850c597](https://github.com/rrfdth2-sys/WindStars/commit/850c5978c57c86572fcd4d6283799b20c3d670d5)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/850c5978c57c86572fcd4d6283799b20c3d670d5/checks/p0-mobile-fixed-20261230/README.zh-CN.md) blob edafdd01240d411e415afe368f2c665957b9f01e。同版手机诊断源，独立开关22增5删，复用六边界完全相同的网格地址而非命中/实体/索引，保留每次成员读取、范围校验及实时变化回退。A1/B/A2各203步、65覆盖计划实际一致、52边界及15控制器测试通过；172步常规新建地址1181810→93318（-92.10%），线程CPU 3599.048/2682.529/3179.359ms，对更快A2下降15.63%，墙钟P95 48.321/34.373/38.522ms。落地32步P95 35.818/68.018/27.153ms，第116/117步68.018/80.608ms（规划仅3.330/0ms），保留传送尾部风险，生产HOLD不打开。23文件回读，Web/硬件/手机/实车联程/像素NOT RUN。未改正式地图、画质、存档、双挡架/主干/PR，新增轨0m、无APK。

## 2026-12-30 · 10:28 P0 Mirror K RX7700S 实机一次预检 / HOLD

- [66d0be3](https://github.com/rrfdth2-sys/WindStars/commit/66d0be37f77900540b08fd5757531047910893cb)，[原证据](https://github.com/rrfdth2-sys/WindStars/blob/66d0be37f77900540b08fd5757531047910893cb/checks/mirror-k-rx7700s-preflight-20261230-01/README.zh-CN.md) blob a29ce0c5bca053f77ea545ba3efe8857bec6a127。实际Windows已连接、交流电、闲置>20min，可用RAM 5.426GiB<6GiB，立即停止；未启动/下载/访问旧档、关应用、改设置，实际两区域FPS及硬件/分辨率均NOT RUN。2文件逐项回读。用户10:27定性反馈手机版较前流畅但仍明显卡，实际FPS/JSON未收到，勿将旧Four测值当作此版手机数据。

## 2026-12-30 · 03:19 P0 静止井索引复用必要条件 HOLD

- [4abf335](https://github.com/rrfdth2-sys/WindStars/commit/4abf335e8a99e5198bf21b05656b0efdb174abf0)，[原证据](https://github.com/rrfdth2-sys/WindStars/blob/4abf335e8a99e5198bf21b05656b0efdb174abf0/checks/p0-mirror-k-refresh-20261230/GUARD.zh-CN.md) blob 13fbd36c1ded011d28305eb3199e77327b79823b。Rapier0.17.3五个隔离小世界，各14成员：空变化通过、普通改位与同数量替换正确回退，但站立建树前/后早期引用改位两例见证序号0而漏检，完整传播并重建射线恢复1.75m。前例在站立建树后无外部写，仍有待传播父刚体变更，故不能凭12次井机构同坐标写认定可复用。未改游戏或开启旧见证，保持全部同步，6文件回读；候选A/B/CPU/整井动井/近车/长程/Web/真机 NOT RUN。停止本工法，待实际新证据；正式地图/冻结/存档/联锁/双挡架及手机包不变，新轨0m。

## 2026-12-30 · 03:14 P0 Mirror K 步外查询完整更新归因 / 只读完成，优化 HOLD

- [fe8c3ec](https://github.com/rrfdth2-sys/WindStars/commit/fe8c3ecd7d78e1139288d79b70079a8129e195f5)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/fe8c3ecd7d78e1139288d79b70079a8129e195f5/checks/p0-mirror-k-refresh-20261230/README.zh-CN.md) blob 1dc0a158c8e3cdf4920e493008b2c4ce9c543a0d。原80375fc6 Web 低层1866步/3740步外刷新（主循环42.27%），升井3018步/6036次（43.76%），待召120步0。原Web无逐步栈，不能由累计时间推算FPS。相同Mirror K原生合成站台短测，12步36请求/24实际全建树（站立11、井同步12、流送1），12次求解后请求全部延后，3882实际读取；第52步首棵树后40空间读，再12机构同坐标写、第2棵树后165读；144平移同坐标非全部写入可见性证明。建议只验证静止井且证明完整无查询可见写入时复用先前树，升井动件不能简单跳过同步。旧P0-121/122反例保留，12文件回读，未改游戏代码、未测提速/新Web/长联程/硬件/Android，正式地图/旧档/联锁/双挡架不动，新轨0m、无APK。

## 2026-12-30 · 02:59 M04 自由传送至林口实测 / 到达 PASS，观鸮 HOLD

- [c647825](https://github.com/rrfdth2-sys/WindStars/commit/c64782599642c0c74239bc82e5c0f03cdf430934)，[原始证据](https://github.com/rrfdth2-sys/WindStars/blob/c64782599642c0c74239bc82e5c0f03cdf430934/checks/m04-roost-map-20261230/README.zh-CN.md) blob c75544bdb65e4a0ce61d105ca0cb105e886338bb。已交付诊断版源树+可逆鸮巢补丁，独立增量重链1脚本+10292B，100/101资源原字节，两入口101清单通过，12文件回读。高画质Web自然出生48步、7可信键鼠输入、L0点图确认第54步，第62步落地XYZ(-112.541878,6.173910,-15.907759)，距预定林口水平0.101m。地图截图9s及地图关闭等待55s超时退出1，不能断言地图仍开或传送拒绝；未重试，观鸮/往返/收录/森林实景/帧时/Android/Win NOT RUN。候选HOLD，不入原APK、不改正式地图/主干/存档/轨道/联锁/双挡架，无新APK。

## 2026-12-30 · 02:45 M04 银月森林月耳鸮巢独立候选 / 原生局部通过，完整实景 HOLD

- [36b3435](https://github.com/rrfdth2-sys/WindStars/commit/36b3435c700ca5bfb7595806be9aba0161608f9f)，[原证据及Blender同机位对照](https://github.com/rrfdth2-sys/WindStars/blob/36b3435c700ca5bfb7595806be9aba0161608f9f/checks/m04-silver-roost-20261230/README.zh-CN.md) blob 32c6ed6d7915df677ead6a2ac328adbd49f234a0。干净 Mirror K 基底，原林径双鸮/断木层菌/榛丛/金铃草，原有CC0蕨石。合成林口原生往返9.131m、219步、零触壁，29项交互检查通过；近景4批10720面，远景1批632面，0碰撞/实时灯/存档键/轨道，近远LOD，101入口/70原资源/可逆性通过，25文件回读。离线图非实际游戏；真实Web自然出生第42步，确认合成档预览后180秒未得到重载事件、780秒退出124，森林实景/键鼠/帧时/Win/Android NOT RUN，不纳入已交付APK；正式基线、双挡架、联锁不动，新轨0m。

## 2026-12-30 · 02:17 M04 蓝蝶停栖近景改善候选 / 实景验收 HOLD

- [19246ae](https://github.com/rrfdth2-sys/WindStars/commit/19246ae9456f5526b9d54c1533d615f4394c260d)，[原证据](https://github.com/rrfdth2-sys/WindStars/blob/19246ae9456f5526b9d54c1533d615f4394c260d/checks/m04-perch-20261230/README.zh-CN.md) blob 0f8c1055c5939361a1d5380adb64b1878fd0a650。只调整金盏位置、花茎高度与蝶停栖偏移，原花草/蕨/路线/镜头/画质保留。原脚点48相位离线最少轮廓4.8%→98.0%，新实走脚点平均70.4%→84.5%、最低63.0%→68.2%、仍有遮挡。真实高画质Web一次9.20m下坡，自然到站稳观察点第204步因690秒上限退出124，未拍到起飞或停栖，回程收录、同机位停栖对照、配对整帧时/硬件/Android均NOT RUN。原3批/5564面/动态缓冲27792B、42/72步实测整场绘制一致，27隔离检查、101入口、70静态资源、可逆性通过，16文件回读。候选HOLD未入原包，正式地图冻结/铁路/双挡架/画质不动，新轨0m。
- 不重复微调同一花坡，转向不同自然生态区域的场景特色与可实际游览的探索点，沿用低成本工坊模板。

## 2026-12-30 · 01:54 M04 风语草原「逐蜜」探索收录实测 PASS / 近景可见性 HOLD

- [c29dc7d](https://github.com/rrfdth2-sys/WindStars/commit/c29dc7d1d8ef84c679fb2dc1af0d307aa476d8b3)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/c29dc7d1d8ef84c679fb2dc1af0d307aa476d8b3/checks/m04-ecology-mirror-20261230/README.zh-CN.md) blob e3b86dcb06ee24ede566d001c2175eb478a84d5b。Mirror K候选风语草原北坡，原创8丛花、1蓝蝶、复用5株CC0蕨，40m视距/低档25m，三批5564面；同出生脚点原生4595→4598绘制、6227982→6233546面、19636碰撞/627刚体不增，无新碰撞、灯、纹理、存档键、轨道，非硬件FPS。真实高画质992×600键鼠自然出生选择「沿花坡寻蓝蝶」，下坡9.76m、第294步起飞、第402步停花、返坡10.14m、第636步收录《花粉渡风》，合计19.90m，无观测到的求解回退/旁路。低角度原草遮挡金盏落蝶，近景HOLD；原版同机位两次超时、成对整帧性能、重开游记、实际设备均NOT RUN。29文件回读、独立可回退，未入已发Android包，原地图/冻结/铁路/挡架不动、新轨0m，无APK。
- 下一阶段只针对停栖蓝蝶与原花草遮挡做轻量视觉修正，优先验证玩家普通视角清晰可见、原花草保留、实际观察和回程；避免反复跑同一已通过路线或大规模新内容。

## 2026-12-30 · 01:27 Android Mirror K 全图自由传送性能私测 APK 已交付，真机 NOT RUN

- 用户00:57明确授权独立手机版诊断包，取消探索度和未发现锚点限制；[437291b补丁及b1a71eb证据](https://github.com/rrfdth2-sys/WindStars/commit/b1a71eb3829d8d108a887ed167ce4623c5388de8)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/b1a71eb3829d8d108a887ed167ce4623c5388de8/checks/k-mirror-perf-android-20261230/README.zh-CN.md) blob a46e633924eca7db35fd768c211678e2abe34ac7。应用 art.windstars.mirror127k.perf1，127K.Mirror.Perf.1 (1)，minAPI26/target35，一次性独立私测签名，不覆盖正式旧包/档。私有APK 16317323 bytes SHA256 6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723，已上传回读一致、v2/v3签名/CRC/对齐/101 assets及70旧资源逐字节通过；01:27原生附件交用户。保留全图五层、原角色/铁路/探索、原画质档位及默认高画质自适应OFF。
- 自由传送：44地标真实CPU/Rapier干地探针（20/6/6/4/8），38原位6附近、3自选坐标通过、错层/越界拒绝；原菜单回调CPU宿主同会话6次到达，辉晶洞窟实走2.109m/264物理步，双挡架均有效。未开启真实浏览器触屏（锁73），Android安装/冷启动/触屏/选点/系统文件导出/真机FPS NOT RUN；诊断统计与隔离合成旧档测试通过，UI可用性尚未真机验证。10秒采样JSON含帧时、FPS、模拟/Rapier、JS估值/渲染提交、绘制及碰撞数和坐标。无正式签发、无主干合并、不动原图冻结/旧包/双挡架、新轨0m。M04生态样板继续。

## 2026-12-30 · 00:48 Mirror K 同会话客车往返、步行换乘、空矿车升井通过 / 完整联程 HOLD

- [80375fc](https://github.com/rrfdth2-sys/WindStars/commit/80375fc61d79d1e8de9d26142a532c203299f8f0)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/80375fc61d79d1e8de9d26142a532c203299f8f0/checks/k-mirror-coach-20261229/README.zh-CN.md) blob 50c0cdc963a0a264dbabe48ebb1db1c434e98aa6。原发包128文件/101Web入口前后核验，同一真实生产Web会话从一次菜单导入合成银岭站台档开始，后续无注入/传送/重读档/拼接；原客车空召18.739m、乘车往返37.479m、下车收板、步行124.410m、站稳才召原矿车、低站至台面34.283m、空载升井58.435m、上层闸/销/制动放行通过，玩家始终留高站。采样204.817模拟秒，2050帧/545事件/12295实际求解，无求解回退；第6337步离地采样后恢复，严格接地FAIL。主动收口后记录器EACCES/退出码1保留，末样距高站92.363m，矿车仍在行驶。高站接客、载人返回、低站下车、正常退出、动态净空、从自然出生、真机均NOT RUN，整体HOLD，不改原包或游戏。
- 云端软件图形主循环中位315ms、模拟262.5ms、World.step75.8ms、渲染提交29.7ms；上升503帧/3018求解/6036步进外完整查询刷新，占测量主循环43.76%，优先区分调用栈和写入时序，不擅删必要刷新。非实机FPS。6次提交66文件回读；原冻结、地图、画质、双挡架保留，新轨0m，无APK。
- 用户23:55关注环境生态及探索，联程安全阶段结束后接续既有M03/M04，以低成本分区生态和可探索实景为首选，保留性能及地图边界。

## 2026-12-29 · 23:10 P0 北段主隧道静态碰撞源头烘焙试点 / 性能 HOLD

- [dffcdbf1](https://github.com/rrfdth2-sys/WindStars/commit/dffcdbf1d46ac157630727016e589e55a9ec4a4a)，[原始报告](https://github.com/rrfdth2-sys/WindStars/blob/dffcdbf1d46ac157630727016e589e55a9ec4a4a/checks/p0-128-four-bore-bake-20261229/README.zh-CN.md) blob 0b31e54bb8ee427e16ca9c75a39eb71ef4320ff8。真实20.531368m北段55侧墙/拱顶→8静态烘焙件，460→413（−10.22%），全回程6439→6392（−0.73%）；外观网格及材质摘要相同，保护独立轨头/端挡/检修口。174实体接缝扫掠两版均通过，原版6细射线漏点→0；64步约3.196m接地、碰墙/检修口/双向净空、112步行车1.675m、迟到障碍后3.565m制动轨迹一致；7拒绝回退。
- 原生ABBA各352步、5.867模拟秒，P50/P95 1.544/9.103→5.908/21.004ms、线程CPU581.766→1394.833ms、总墙钟1178.366→2811.886ms。合并件AABB体积和96.305→153.568m³（约+59%，非已证因果），无性能净收益。33文件回读，候选HOLD默认关闭，停止扩展；完整大世界、连续乘降/跨井、Web与硬件FPS/Android NOT RUN。冻结、画质、原图、双挡架不动，新轨0m，无APK。
- 暂停反复局部物理微调，优先当前Mirror K存档版真实同一会话连续联程验收，测量实际游戏热点以指导后续性能重点。

## 2026-12-29 · 22:52 P0 原生共享边与局部碰撞候选，安全试点通过 / 性能 HOLD

- [b13b735](https://github.com/rrfdth2-sys/WindStars/commit/b13b735798db5470b5ad85e0adbc63aec969df33)，[原始报告](https://github.com/rrfdth2-sys/WindStars/blob/b13b735798db5470b5ad85e0adbc63aec969df33/checks/p0-128-four-neighbour-contacts-20261229/README.zh-CN.md) blob d7678175ef066ba10d2590775eb647a91ecbf3cd。蕨桥554原件、7624面、882共享边；1728次支撑判定无等距反转（0/64），200件三轮600探针、旧令牌失效、11异常保守回退；86步步行、181步制动1.334368m一致，原外观指纹不变。
- 短程原生ABBA各352步：全局查询较上轮398降至200，与原版相同；实际索引561→361→561；P50/P95 0.314/1.470→0.395/3.163ms，线程CPU159.708→288.397ms、墙钟179.264→334.607ms；两轮编译63.584/111.693ms。两种顺序均无净收益，候选HOLD默认OFF，34项回读，停止索引微调。完整世界、真实连续乘降跨井、Web/硬件/Android/FPS均NOT RUN。
- 下阶段转向源生成器按碰撞用途烘焙少量连续静态网格；保留轨头、挡架、独立交互及必要游戏功能，先代表性短段对照。正式地图、画质、冻结基线、主干、PR保持不动，新轨0m，不发APK。

## 2026-12-29 · 22:32 P0 原生稳定支撑与引用代次，功能隔离通过 / 性能HOLD

- [e903b2f](https://github.com/rrfdth2-sys/WindStars/commit/e903b2f5995ceca866e996f3b0e794e809411ca4)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/e903b2f5995ceca866e996f3b0e794e809411ca4/checks/p0-128-four-stable-hits-20261229/README.zh-CN.md) blob d62136e4ad7cfc4f00ad82d7edae5820c05d768d。真实隔离原生蕨桥554件/移200件：等距支撑反转17/64→0/64；三注册顺序、三驻留相位1728剑技判定稳定，31点选择真实承载平面；200旧代次失效、200构件探针一致、9异常完整驻留，86步受控行走接地与两拍分段轨迹一致，181步车辆制动一致（1.334m）。站台、道岔及井锁原函数受控输入，不冒充实际连续联程。
- 短原生ABBA各版352步，P50/P95 0.304/1.105→0.351/4.459ms，线程CPU141.657→219.655ms，查询200→398；含重入的墙钟162.660→356.501ms，调度噪声明显，不宣称FPS。额外全局同距候选查询无净收益，HOLD默认OFF；未修改生产游戏，33文件回读一致。完整原生世界/Web、连续真实乘降跨井、画面及硬件/Android NOT RUN，冻结、地图、挡架不动、新轨0m、无APK。
- 下次只评估编译时预存共享边与邻接固定支撑面，限制二次检查为有证明的少量局部候选；动态、未归类依然原判断/回退。当前额度29%。

## 2026-12-29 · 21:14 Mirror K 完整大世界存档版私人交付

- [组包33bedf2](https://github.com/rrfdth2-sys/WindStars/commit/33bedf29d8cfa573cf6913bc1a2f454f3f504dff) / [验收bcba724](https://github.com/rrfdth2-sys/WindStars/commit/bcba724f03f2086ca8ba4e57c21dbc6bdd364c98)，[原始报告](https://github.com/rrfdth2-sys/WindStars/blob/bcba724f03f2086ca8ba4e57c21dbc6bdd364c98/checks/k-mirror-save-preview-20261229/README.zh-CN.md) blob 0c823c4016c47979a865f6a610a12e8546d1fc1e。新包 17,961,856B，SHA256 ed2b86095ea021384b1e75c39026a236bfa10046b04ba3f6b9865bde0ef1455b；私有文件已交付，不上传完整源码/程序包/用户档。原发布入口与独立Profile、128文件、101 Web、70原资源、87源码约束、17依赖完整性验证。
- 云端Linux Chromium158软件渲染872×520高画质，生产Play-High Node入口，草原自然出生真实键鼠W步行10.891m/186步，真实菜单导入隔离站台档恢复3星光/2观景点/1任务/设置，退出后2份不同文件名备份均664B且字节相同，九空旧键未写；召车空行3.006m、第234步急停、第240步归零并至264步保持，车门关闭/联锁无冲突。两段有菜单导入，不是同场连续联程。Windows可用RAM5.193GiB低于门槛，未启动硬件测试；完整同局联程、动态净空、Windows硬件FPS、实际旧档原地迁移、Android NOT RUN。
- 保留完整地图、画质、角色D、旧包、双挡架、0–5.8m NO-GO、新轨0m；未改冻结、PR、主线，未发APK，性能HOLD实验均OFF。

## 2026-12-29 · 22:14 持续重点开发重启

- 用户指令工程不停，实查共享Work/Codex 30%（22:19 为29%）；周窗口重置时间与用户活动预期不一致，按实际余额控制。继续P0真实物理分区的逻辑ID/代次与稳定同距支撑判定，上一轮17/64反例未通过，不提前称修复。只续现有重点线，遵守≤15%冻结新增、≤8%验收打包、≤5%停止开发。

## 2026-12-29 · 20:12 Mirror K 桌面网页真实存档往返 PASS

- [e6d14ae](https://github.com/rrfdth2-sys/WindStars/commit/e6d14ae996077e52f823250ecfaa22d924ce08e5) [报告](https://github.com/rrfdth2-sys/WindStars/blob/e6d14ae996077e52f823250ecfaa22d924ce08e5/checks/k-mirror-desktop-20261229/README.zh-CN.md) blob0e124e7e1e498f453a42a04bf95df8da963d2351；[summary](https://github.com/rrfdth2-sys/WindStars/blob/e6d14ae996077e52f823250ecfaa22d924ce08e5/checks/k-mirror-desktop-20261229/summary.json) blob85c0f5597d65fb2927aa5912da8b31cdc47dc0ab。精确Mirror K底稿、桌面启动器与备份按钮二文件源码差分，首轮真实备份按钮不可见FAIL保留，经5842151重新测试。修后Linux Chromium158软件高画质872×520原CMD Node入口、两个隔离合成档、3进程、7页面、34真实鼠标点击、10份输出退出后完整读取、独占文件名/无关兄弟文件不变。A原导出807B→B真实文件选取/确认恢复，3星光/2观景点/1任务/时钟/音量0.37/关震动/高画质/位置保持；损坏校验、取消、刷新和再启动通过，当前位置差≤0.000203m，B原749B备份字节一致，A重复导出与B重启当前文件同SHA。9浏览器空旧键不写、8Node独立预置键不写。网页清单41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16，87/57/101/70/17资源验证和31程序检查，正确配对通过、交叉拒绝。2源码文件+独立启动器，原主线/地图/角色D/画质/任务/车辆/双挡架不改，新轨0m、无APK。当前为独立补丁，已交Mirror K包原样，Windows CMD/Edge、真实用户档原地迁移、Android、断电持久、长程联运/动态净空/HW FPS NOT RUN；原K坡沿接地FAIL保留。
- 当前共享实际35%，当日性能候选已独立归档HOLD；综合预览已交，存档迁移的实测补丁保留待下一次综合交付。不把隔离档导入当作旧玩家真实原地迁移；监控阶段收口，等待实际体验/后续工程指令。

## 2026-12-29 · 19:20 P0 真正移出 Rapier 实时索引试点归档 HOLD

- [4adaf04](https://github.com/rrfdth2-sys/WindStars/commit/4adaf049359b84b98faaab2964c1a0a31e7d3df2) [报告](https://github.com/rrfdth2-sys/WindStars/blob/4adaf049359b84b98faaab2964c1a0a31e7d3df2/checks/p0-128-four-native-stream-20261229/README.zh-CN.md) blob b83ed8f42306d72c157c4e970a7a731f6c301957。独立原生蕨桥554件真实挂载，200远弦杆/斜撑件移出后实际注册与索引554→354，重入554。四窗口各64次更新索引P50/P95 161.840/4256.216→74.983/225.711μs，CPU/次224.078→112.594μs，调度噪声大，不代表整世界；移出仅占Four旧总数约1.02%，11轮校验+卸载/重建P50 7.889/14.863ms，逻辑ID/迟到障碍/占用与未知回退通过。
- 真实原生等距受控接缝64点，移出远件会改变原剑技支撑判定17/64（11失6获），完整重建仍翻转；恢复原成员后0/64。旧JS句柄可返回复用槽位的新障碍，逻辑代次拒绝。需独立定义与遍历无关的有效同距支撑/选择规则、引用代次与分区成员同步后方可评估真正全图流送。未修改生产代码或默认开关，21文件回读，857源/101网页摘要原样；完整世界ABBA、连续乘降/联锁/存档/Web/硬件/Android NOT RUN。正式冻结/双挡架不动，新轨0m，无APK。

## 2026-12-29 · 19:01 P0 蕨桥双向碰撞分区试点收口

- [dc6c7c6](https://github.com/rrfdth2-sys/WindStars/commit/dc6c7c65acf81ec8bc32f272fe2b7ca1a7eb04a8) [报告](https://github.com/rrfdth2-sys/WindStars/blob/dc6c7c65acf81ec8bc32f272fe2b7ca1a7eb04a8/checks/p0-128-four-static-cycle-20261229/README.zh-CN.md) blob 0e692d3e11760026d70eee800ac7f74e97e3a796。独立550蕨桥固定网格双向休眠（2轨头2挡件保留），停驻94步保持占用、离开第90步回收550，重入/远端射线/直接缓存读取当步唤醒、迟到障碍防站立、未知全量恢复，回收不额外重建索引。两版各682主程序固定步、另4次受控位置恢复、桥面实际移动4.177m再返回W步行、12字段同、87522查询/43次完整更新。完整场景分区开关写入5517924→5475854（仅−0.762%），P50/P95 18.255/41.361→21.113/48.574ms，CPU均20.302→23.178ms，模拟/墙钟0.700→0.619；全景单B→A非稳定因果，不能证明收益。小场景微秒ABBA收益不足以外推。碰撞体和模型仍驻留，未是真卸载，停止扩大，生产HOLD/OFF，不安排硬件验证。21文件回读，可逆补丁及TS零诊断；连续远行/Web/Windows/Android/FPS/真实档未测，正式图/冻结/双挡架不动，新轨0m，无APK。

## 2026-12-29 · 18:41 P0 回程分区 Web 与多区持续性复核

- [cc84576](https://github.com/rrfdth2-sys/WindStars/commit/cc845760c79f14e3e06c7061cc067272ba51e6e8) [报告](https://github.com/rrfdth2-sys/WindStars/blob/cc845760c79f14e3e06c7061cc067272ba51e6e8/checks/p0-128-four-static-route-20261229/README.zh-CN.md) blob db6c86b1a5e63d90def65ed3f6cbdef2f756646d。真实完整Four高画质844×390 SwiftShader离线合成档，桥头冲刺14.242m，三组26帧51字段相同，同站触控乘降/落地再走0.743m及返回、设置通过，旧8键不变。10取景点13对WebGL逐字节一致，整页12对一致、1对旧档提示时机不同，静态资源70不变。自然短窗A1/B/A2各60步、10帧、推进1秒，墙钟1.987/1.835/2.105s，P50 184.65/170.45/197.35ms、P95 327.4/264.4/292.4ms；主机负载0.56→8.90，单B不证明稳定收益，非实机FPS。原生两版478步13字段同、29.939m分段实际移动（4次定位不计连续旅程），开关写入−41.39%、CPU均−1.86%、整步P50+0.87%，桥头和回出生区CPU+3.88%/+2.74%。休眠3910→1248，定位/站稳唤醒2032、正常移动630；已醒不再休眠，未证明持久收益，生产HOLD/OFF。未增加回睡补丁。Web与原生均保留双挡架、新轨0m、18文件回读，Windows/Android、连续长途驾驶跨井、真实旧档和硬件FPS NOT RUN。

## 2026-12-29 · 18:20 P0 回程铁路静态分区原型

- [e2f99e5](https://github.com/rrfdth2-sys/WindStars/commit/e2f99e56c9ccfcd9e266cdb7e019a7527586be32) [报告](https://github.com/rrfdth2-sys/WindStars/blob/e2f99e56c9ccfcd9e266cdb7e019a7527586be32/checks/p0-128-four-static-20261229/README.zh-CN.md) blob c915681bfff1075d67a37f325e9fbfb918179a03。全部19636原生来源分类，最大非Forge组焊接回程6439个，实际求解临时关闭6143总件中选3910远构件持久休眠，保留所有模型/原形状/轮轨支承挡件；步间原成员启用11935→8025（−32.76%），72步本分区写入884592→438852（−50.39%），注册总数不变。短原生ABBA整步P50/P95 22.500/46.875→22.012/42.921ms，CPU均22.721→21.512ms，CPU P95 36.532→39.372ms（+7.77%），含站稳总循环仅省1.03%，实际推进每局1.6s。224步玩法对照一致，跨区步行、查询前唤醒、29处接缝、迟到障碍、站台UI乘降、未知全量恢复通过，含合成定位/独立反例非完整旅程。已唤醒不再休眠，长期收益需核验。生产HOLD/OFF，Web、硬件FPS、画面对照、连续跨井/真实旧档/Android NOT RUN。21文件回读；不动正式地图/冻结/挡架、新轨0m、无APK。

## 2026-12-29 · 17:25 P0 覆盖重算收口，综合预览待真机反馈

- [e0d2bbd](https://github.com/rrfdth2-sys/WindStars/commit/e0d2bbdd2064d678465d24a1b2b6788b280d256f) [报告](https://github.com/rrfdth2-sys/WindStars/blob/e0d2bbdd2064d678465d24a1b2b6788b280d256f/checks/p0-128-four-cover-20261229/README.zh-CN.md) blob e4198142931f82ba8e573c2240c2be26f951516f。自然出生72步22次覆盖重算仅四件活动道具触发（17扩张、5收缩），每次47碰撞成员完全一致，未发现车辆、井台或角色微漂移触发；两轮键枚举608894次。候选只减少空键枚举；原生短ABBA覆盖P95 8.753→4.661ms，整步P50/P95 18.386/31.261→19.255/34.668ms，线程CPU均17.876→18.750ms，整步尾部双对回归，HOLD/OFF。跨格步行、合成站位后真实UI召车及失锁、迟到障碍回退、独立井台故障停机通过；连续乘降/跨井、Web画面/旧档/真机FPS NOT RUN。未将候选投入生产，16文件回读、两文件可撤回补丁。
- 本轮实际共享额度41%，现有并行专项均阶段收口。完整世界Mirror K综合Web预览 e21d77a 已交付；真实Four Windows地面9.26 FPS、地下单静态位置36.77 FPS，Tide A/B/A无稳定提升；不是Mirror K或Android帧率。后续优先按实际硬件主线程瓶颈重新评估架构级分区/静态代理和渲染提交，避免重复HOLD微优化。正式冻结基线、main/develop、PR、双挡架不变，新轨0m，无APK；保留画质与玩家功能。

## 2026-12-29 · 17:09 P0 偏远闲置车场查询HOLD

- [249fab6f](https://github.com/rrfdth2-sys/WindStars/commit/249fab6f610b40566beb57f3845f8d5bdc1acf6f) [报告](https://github.com/rrfdth2-sys/WindStars/blob/249fab6f610b40566beb57f3845f8d5bdc1acf6f/checks/p0-128-four-idle-20261229/README.zh-CN.md) blob1df76c7f6e7491d33d9a2e3b151f82b6a464a1ad。原自然出生五车两井静止/无请求已不行驶，远车场每步104查询，其中79无路权用途。72步诊断未查区段保守阻塞，8784→3096查询(-64.75%)、车场P50 3.562→2.266ms，整步P50/P95 20.595/35.764→20.122/33.284，线程CPU19.562→19.459仅−0.52%，ABBA正反一慢一快，HOLD无生产改动。缺销/接近立即恢复真查询、实际障碍首次拒调度；故障另含原warp不计正常游戏。339TS零诊断/11文件回读，正常靠近、载人跨井、真实Web/设备FPS未测。19,636碰撞与画质不动，新轨0，无APK。另确见每72步guardOwner53.close计划22次重算、50复用、Forge启用集合0变化，原该函数P95 13.373ms，待查真正触发原因，不直接跳必要检查。

## 2026-12-29 · 16:53 P0 水面实际UV裁剪核查HOLD

- [e9f2a118](https://github.com/rrfdth2-sys/WindStars/commit/e9f2a1184ebc5a609a4c3153d4b083a44faf4685) [报告](https://github.com/rrfdth2-sys/WindStars/blob/e9f2a1184ebc5a609a4c3153d4b083a44faf4685/checks/p0-four-reflection-uv-20261229/README.zh-CN.md) blob2749f502acff38ccb6969a2d273aefe2c4181350。四原机位8527反射实绘，按真实波纹、边缘抗锯齿、uv钳制及过滤保守扩张后，包围球初筛分离144/104/1/3共252笔，普通盒79/67/0/0。忽略波纹会错误多算391笔；反射目标保护约60–62%，事后包围球不证明镜面实际绘制时点，故确认安全少0笔，不改运行时，无补丁。6文件回读，运行推进0、新Web/像素/硬件FPS NOT RUN，未占用Windows；正式地图/物理/冻结/双挡架保留，新轨0m，无APK。水面微调两方向均收口，优先真实主线程架构/无必要远处闲置模拟，而非反复裁剪。

## 2026-12-29 · 16:43 P0 整趟反射屏外剔除核查HOLD

- [9beebbe](https://github.com/rrfdth2-sys/WindStars/commit/9beebbe4aeb4f6dc67a50c3f322ec41e8e6dadc9) [报告](https://github.com/rrfdth2-sys/WindStars/blob/9beebbe4aeb4f6dc67a50c3f322ec41e8e6dadc9/checks/p0-four-reflection-coverage-20261229/README.zh-CN.md) blob6649bdc54cc5acd523001f954fdda6b111446701。四原视角18152实绘、镜面8527(46.98%)，四视锥均切真实水面，528/572湖面命中采样不被地形遮挡；0/−75/+115/+288各159/186/173/10。+288湖原点在视锥外但左缘仍有水，不能按中心点或朝向停整反射，安全证明整趟可跳0。原调度仅画质/高度/半径条件且回调涉及镜面预热、天空、阴影复位，本轮不改。新Web/像素/硬件均未测，冻结/联锁双挡架、原画质地图不动，新轨0m，无APK。整趟跳过不推；可进一步有界核查可见水实际反射采样范围裁剪是否能够安全减少大批绘制，非缩减分辨率。

## 2026-12-29 · 16:40 127K Four Mirror K 完整世界私人预览交付

- [e21d77a](https://github.com/rrfdth2-sys/WindStars/commit/e21d77a0cf5d27b505a34e89dc82e006e68f7d94) [原报告](https://github.com/rrfdth2-sys/WindStars/blob/e21d77a0cf5d27b505a34e89dc82e006e68f7d94/checks/k-four-mirror-stage-20261229/README.zh-CN.md) blob113baef7ef1daa568815fc898c03e979112bdfea。Four D + 27f8镜月/3f218提示/8b673fd最终HUD（39f0a0d）+K坡沿及对应摘要，87源码/57开关/101Web/70静态资源/17运行库；12种合法装撤、96变化核全树、12回退857项原字节。排除CrestLand、C03真实FAIL候选、桌面导出/渲染物理HOLD及普通公告试样。21文件远端回读，原Four D不动，完整大世界高画质无试验场强限制。
- 最终同一构建两个独立真实Web短测：740×360草原自然起步2.321m、设置/地图、实际菜单导入合成银岭站档、召客车后实点急停，第181–277步零速，130采样，三个hidden按钮不占布局；844×390独立合成东灯档216采样，朱鲤往返22.718m/收录，四提示框不重叠但瞬时不透明度0，未证明淡入可读时长。共346采样，六旧键未写、双挡架有效、页面错误/旁路0。非完整同局联程，本组合坡沿复跑/动态净空/Windows/Android/硬件FPS NOT RUN；以前8b673fd/K短测是历史，不拼接。底层接地FAIL及跳回重落地风险保留；Web导出无安卓桥未修。新增轨道0，无APK，不覆盖冻结。
- 私有 WindStars-R8-63-127K-Four-Mirror-K-Preview.zip 17,960,832B SHA256 39697d2d3624c8f0bbdd238d9260e4890ea58979e1729708b1086bc9bafdd65f，Library保存后回读逐字节一致，127成员/126内部摘要/101入口。Web清单a2026983a823e9bb30962fb1ce716eff692b690c5c15e23a44146146e3d5ac73；新独立Profile，Windows需Node24、Edge或Chrome，解压新文件夹双击Play-High.cmd，原包原档不覆盖。独立高画质开发预览，非Android安装或正式发布；未承诺新的性能增幅。

## 2026-12-29 · 16:32 P0-90 RX7700S实机A/B/A HOLD/OFF

- [9f4390b报告](https://github.com/rrfdth2-sys/WindStars/blob/9f4390baf7c79b69855297b7b817ca4cf27b6b35/checks/p0-four-tide90-rx-actual-20261229/README.zh-CN.md) blob4002a83f621e3a7505fe46af355c9b2d40187ff1。RX7700S D3D11/1912×948固定高档，A1/B/A2 871帧、RAF12.10/11.91/11.73，P50均83.4ms，P95 117.0/133.4/150.1ms，推进96.1/95.6/94.9%。B对A1−1.63%、对A2+1.46%、原A漂移3.04%；左转长尾退、不证明稳定提速。主线程CPU99.44/99.47/99.45%单线程，3D引擎22.05/21.51/20.94%。独立Bpixel三个静止机位36次像素比较差异0，前两各少340实际绘制，三角面不变，屏外不变；不证明运动画质。8文件回读、全退出、旧档及系统不改，无APK；纯GPU帧时、Android、全地下驾驶NOT RUN。保持候选OFF，下一阶段优先更大重复渲染和串行主线程负担。

## 2026-12-29 · 16:16 P0-128 真实调用用途分区收口，整局HOLD

- [e7c28f9](https://github.com/rrfdth2-sys/WindStars/commit/e7c28f9ee6fa8847cad8a4ec2c70e1eabbe1a622) [报告](https://github.com/rrfdth2-sys/WindStars/blob/e7c28f9ee6fa8847cad8a4ec2c70e1eabbe1a622/checks/p0-128-four-index-20261229/OWNED.zh-CN.md) blob3b851146347a04ff38c117f5fb6cb8101bbb60e0；a3aa5120核实原Rapier0.17.3无公开增量叶维护接口。按真实调用者/对象身份一次性许可占用/距离，法线/多命中/未知/重入/变化完整同步。每版ABBA四局120步/2s，取72召车步：完整144→73+72分区，查询23874不变，整步P50/P95 56.804/90.508→50.318/88.622ms，但反序79.411→131.734ms且共享负载变动，净尾时不稳，HOLD无生产补丁。
- 两版171步独立故障，迟到障碍/同距法线/未登记同参射线/多命中/冷区唤醒/失锁制停通过，不能证明任意重入写入；普通步行、载人乘降、完整跨井/真实Web/硬件/旧档/Android NOT RUN。保留必要完整同步，下一阶段需要架构性变更和设备真实验证，本轮物理索引停止重复实验，所有候选不默认合入。未改正式地图/冻基线/联锁双挡架，新轨0m，无APK。

## 2026-12-29 · 16:15 P0-90 潮汐井真实硬件A/B/A材料已备，候选HOLD

- [f2c5081](https://github.com/rrfdth2-sys/WindStars/commit/f2c5081d162beb5124a5bd75fd8e4c9f6a478184) [报告](https://github.com/rrfdth2-sys/WindStars/blob/f2c5081d162beb5124a5bd75fd8e4c9f6a478184/checks/p0-four-tide-rx-aba-20261229/README.zh-CN.md) blob ea1d77cd4d8ad8d5e5e6ba13aa82b4d576a43a6c。原Four ZIP17,924,106B SHA256 57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4；私有最小delta1,015,106B SHA256 c93ce0ce466840600b77040b07060bbf59a70e945b75d481b45c0f1e928cd196，Library回读逐字节相同。两侧127路径/101Web/70静态原资源/17运行组件，8错包反例拒绝，OFF及撤回原字节。候选B清单7ab18b2b1f35b8a7f7f74cdb9fe34479c3458a085ce3b7b4d81ef07e3f56919f，3目标机位+像素诊断，独立A1/B/A2/Bpixel配置；采集模块仅语法验。未启动Windows/GPU/Web，FPS/实绘像素/推进/长尾均NOT RUN。待原真实硬件线资源条件满足才短测；未正式开启、冻结联锁双挡架不动，新轨0m，无APK。

## 2026-12-29 · 16:04 P0-128 引擎分区索引ABBA试验，局部收益整局尾时未稳

- [f17e7ae](https://github.com/rrfdth2-sys/WindStars/commit/f17e7aefcfbbbf968c328309fdc94b54c3a3425e) [报告](https://github.com/rrfdth2-sys/WindStars/blob/f17e7aefcfbbbf968c328309fdc94b54c3a3425e/checks/p0-128-four-index-20261229/README.zh-CN.md) blob8e700a4241c73cd59cc3244dffcbe781381b22b7。从干净Four独立诊断，每局312步5.2模拟秒，264召车步骤81900查询/533真实更新不变，完整533→271、262次当前启用集合树；原生ABBA索引P50/P95 15.99/26.73→12.62/23.15ms，整步52.64/89.94→48.08/84.94(−8.66/5.56%)，两轮墙钟17.338/18.227→15.868/17.161s；反序P95 94.72→99.29退步，整体HOLD未产生产品补丁。前536次调用栈实采，原长程22569其他历史数未重跑。
- 两版169步故障诊断、45062查询：迟到井障碍旧树漏报、实际查询及时建树撤许可；同距法线恢复完整树；冷区106→532唤醒命中，真人站立阻挡与失锁制停无漂移。样本边界不证明任意多命中/重入/同参调用，早期冷区样本选错保留失败。Web真实游戏/正常步行乘降/完整升降/硬件/Android NOT RUN，未重复长程。3提交17文件回读，正式图/冻结/联锁双挡架不动、新轨0m，无APK。优先真实查询入口按用途区分、若原引擎支持安全增量再原生验证，不推老树。

## 2026-12-29 · 16:00 M04 镜月湖+提示+M02最终HUD三项受控构建

- [39f0a0d](https://github.com/rrfdth2-sys/WindStars/commit/39f0a0dfe20dc15397b52277fa28e2cfcd41496b) [报告](https://github.com/rrfdth2-sys/WindStars/blob/39f0a0dfe20dc15397b52277fa28e2cfcd41496b/checks/m04-four-triad-20261229/README.zh-CN.md) blobe7efc6e4ebbf96defd7be79ad78eac5db6996662。干净Four D精确A=27f8b16镜月湖、B=3f21849湖岸提示、C=8b673fd最终coach-toast（Git blob94f8ea6ca9081e9fad0ea55741bf773026f648e9），H仅合成CSS摘要；三合法顺序同树、三次完整回退857文件相同、24文件远端回读。原83路径保留共87，57开关、101入口、70原资源/17运行库、45组件检查合格；历史真实矩形静态核对4湖屏24/11.812/14.5/9px间隔、站前三屏hidden 0×0、普通公告仍相交。普通公告9px预计避让另独立试样未装入。组合Web游戏操作、实际行车、双鲤重跑、真实硬件/Android NOT RUN，不能当同版本联程。未叠K/CrestLand、C03或渲染/导出HOLD，原图物理存档冻结联锁双挡架保留，新增碰撞/灯/轨0，无APK。

## 2026-12-29 · 16:00 C03 四项组合真实Web实测，短坡FAIL，保持默认D

- [58ac76f](https://github.com/rrfdth2-sys/WindStars/commit/58ac76f1af78845d95bfad288e6b6f74ca3bb3a7) [报告](https://github.com/rrfdth2-sys/WindStars/blob/58ac76f1af78845d95bfad288e6b6f74ca3bb3a7/checks/c03-quad-web-20261229/README.zh-CN.md) blob526f7ef91733b7a8d539b3b4cf35a17ee539ea09。独立dcc47be真实新档844×390高画质Chromium软渲染，原自适应降内部531×245，不用于同画质FPS。141显示采样/46可信触点，页面错误0，实际地面两次攻击后受击中断，未发三四击/伤害未知；蓄力取消及Q转闪避观察通过，普攻提前取消因触发到达待机未证明。短坡从推杆+36步已离地、+78下落，跳后滑翔 **FAIL**，与原D网页14个动作/接地相同、坐标差最大8.1cm；此前原生短坡PASS不代表实际Web通过，未定位Corner2失效条件。自然长帧四触点同852步送达，右闪4.4245m、前0.0043m，生成→接收约13.15s及rAF1383.3ms记录保留，非用户真实反应/硬件延迟；左Q/朝向/短推漏采仍待验。106伤害仅历史原生证据。8文件回读，未改代码、地图/物理/联锁/冻结/双挡架，新轨0m，无APK。四项组合HOLD不默认合入；真人/Windows/Android/真机FPS NOT RUN，锁已释放，阶段暂停，不重复重测。

## 2026-12-29 · 15:58 P0-139 RX7700S 真实Windows高画质性能基准

- [bbaaae68](https://github.com/rrfdth2-sys/WindStars/commit/bbaaae68a61a790ff5d524bef886a988b2d19000) [原报告](https://github.com/rrfdth2-sys/WindStars/blob/bbaaae68a61a790ff5d524bef886a988b2d19000/checks/p0-139-four-rx7700s-20261229/README.zh-CN.md) bloba601ea58d47de36bb27f4c67eeca7cd57fb71d35，原成品63de75b的Play-High.cmd，RX7700S ANGLE D3D11、1912×948固定高档/日照9.1/晴/自适应关。地面首轮7.66FPS(首次转镜P95 300.3ms)、第二10.90，合206帧9.26FPS，RAF P50/P95 100.1/150.2ms，模拟推进86%、1147步，渲染调用中位53.8ms、模拟38.6ms（求解15.1ms包含在内）、4827draw/6709601三角面；地下一处静止机位284帧36.77FPS、33.3/33.5ms、实时推进100.1%/464步，渲染13.4ms、模拟11.3ms、1050draw/2718656面。非整片地下/行车。原P0-127 7.06FPS为另一版本/时间，非同期A/B，不证明增幅。默认自适应23帧6.29下调分辨率，不计固定档。
- 地面Chrome渲染主线程CPU约占其单线程墙钟96.5%，测试进程组系统CPU中位9.35%、整机13.46%，3D引擎地面18.41%、地下32.36%，说明主线程与并行利用值得优先，非显卡满载。独立追踪未见持续显式WaitForCmd，纯GPU帧时/设备实际呈现及驱动全部阻塞未测。冷重开日照12不一致HOLD保留，校正9.1后测。启动内存6.233/6.270/6.244GiB，最低4.547GiB；所有测试退出，未改设置/用户应用/存档，6文件回读。下一步针对地面真实高提交与首次转镜尖峰，优先90e08fad独立A/B短测，未测不得启用；Android NOT RUN，冻结原图/联锁双挡架保留，新轨0m，无APK。

## 2026-12-29 · 15:52 M02 桌面Web存档导出候选，真实菜单HOLD

- [0c50f86](https://github.com/rrfdth2-sys/WindStars/commit/0c50f864054fcfc4b23830b74525ce38b7697905) [报告](https://github.com/rrfdth2-sys/WindStars/blob/0c50f864054fcfc4b23830b74525ce38b7697905/checks/k-four-export-20261229/README.zh-CN.md) blob13fd5e7ee46ec75e90dcfc2fed96219d53267d95。原本桌面/Android共用appassets域导致无原生端口时报错；候选原Android端口优先、正常用户按钮+顶层安全上下文+单次启动器授权/文件名才走原SaveBook Blob，独立写Downloads/WindStars排他新建并核对原封套/摘要，实际落盘确认后才显示已保存；无可用通道给明确提示。31 Node夹具覆盖原格式/备份/六旧键/校验/权限/错误来源/重名，83校验/57原开关/101入口/70资源保持，15/15回读与撤销恢复。仅两源码文件和独立启动器差分；未选用K/样式、K/CrestLand冲突再次确认不可叠加。
- 共享Chromium非阻塞返回73，未重试。真实菜单文件下载、关窗保留、再次导入、真实玩家旧档、Windows/Android 均NOT RUN，独立HOLD，不能默认接入。原正式图/物理/联锁/双挡架/冻结不动，新轨0m，无APK。先结束本阶段待真实浏览器短测，准备联合版本而非再重复长程。

## 2026-12-29 · 15:44 P0-128 四项物理独立候选均HOLD，锁定索引瓶颈

- [ce6086ec](https://github.com/rrfdth2-sys/WindStars/commit/ce6086ec6d53c1ebe3cc816f04604ca18d37642a) [完整报告](https://github.com/rrfdth2-sys/WindStars/blob/ce6086ec6d53c1ebe3cc816f04604ca18d37642a/checks/p0-128-four-20261229/README.zh-CN.md) blob8ce16d8862f0046c70574c4e57a88f8496abfb47，基于Four 63de75b 15隔离提交、92文件全回读。不叠加数字：128A安装建树35→1，安装CPU410→330ms但P95/RSS升；128B静态段6439→4577碰撞少1862、三角面79908/原视觉保留，步行与停靠尾时升；128C分只读运动/权威查询，步行/乘降/跨区急停查询−21.30/21.14/27.26%，整步P50/P95 20.19/35.92→16.92/38.33、24.22/49.88→22.57/47.84、49.39/81.08→44.89/69.00ms；长程双方11063步/184.383模拟秒少906000查询(-25.97%)，建树22569次不变，P50/P95 48.48/75.98→50.05/80.74、经过596.518→609.896s、峰值RSS1374→1168MiB。128D局部循环2.59→1.32ms，三路线经过均延长。四候选均HOLD/OFF。
- 128C实际私有Web步行5.346m、触控乘降/西岔/急停后84步无漂移、137测点17世界画面一致（完整14一致3提示透明差）；原生空召上井/上站登乘/下站选停下车通过，两版上站未选滑过2.973m、上站下车/载人降井未测。软件自然时钟同2.3模拟秒实耗122.404→149.513s，报告0.2124→0.1739FPS含截图菜单，不是硬件FPS。真实用户档、Win硬件、Android NOT RUN。
- [分段计时](https://github.com/rrfdth2-sys/WindStars/blob/ce6086ec6d53c1ebe3cc816f04604ca18d37642a/checks/p0-128-four-20261229/LOOP-TIME.zh-CN.md) blob9713a0601be2158bd66402a44658405ea8ce87a8：264步短程每步索引更新墙钟均值19.45ms、线程18.44ms，求解6.38、Forge启停3.55、其他区域0.40，整步55.87ms；直接复用旧索引曾漏障碍。下一优先安全分离静态/动态索引，正确冷区唤醒、同距离命中、迟到障碍，不重复不合格候选。原图/联锁/双挡架/冻结/主线PR不动，新轨0m，无APK。

## 2026-12-29 · 15:40 P0 otherMesh 实绘归因收口，未制作补丁

- [73393aeb](https://github.com/rrfdth2-sys/WindStars/commit/73393aeb7954aceb3ec569658a73493f0a4af32a) [报告](https://github.com/rrfdth2-sys/WindStars/blob/73393aeb7954aceb3ec569658a73493f0a4af32a/checks/p0-four-other-mesh-20261229/README.zh-CN.md) blob3dc500c4a625a1be3022106ddf43313969b2be5c。去掉60拾取星标/7旋转浮标，四原机位单组乐观上限182/182/146/105笔；洞窟76青件至多150，加14暖灯至多176，1080原生视锥与原实绘一致，候选尚无实际收益且不达数百门槛，不写运行补丁，7文件回读。HOLD，Web A/B、硬件及Android NOT RUN。优先在真实硬件测CPU提交/驱动等待/GPU时间，再决定90e08fad潮汐井列表候选；不以云端原生估计推算整帧。冻结原图/联锁/双挡架不动，新轨0m，无APK。

## 2026-12-29 · 15:40 M04 镜月湖朱鲤往返及提示候选真实Web通过

- [3f21849](https://github.com/rrfdth2-sys/WindStars/commit/3f21849854d31a52ba3066e50abc96fc8e99fbe2) [原报告](https://github.com/rrfdth2-sys/WindStars/blob/3f21849854d31a52ba3066e50abc96fc8e99fbe2/checks/m04-mirror-red-20261229/README.zh-CN.md) blob8cf90e08825e391d1ec5998245537c30659bd253。原风语草原小径至东灯14.86m独立进湖，云端断开后另起两局：合成东灯档高画质键鼠992×600往返17.66m/699步，844×390真实触控往返21.20m/1100步，均完成朱鲤小记，求解回退/旁路/页面错误0；原19623碰撞、627刚体、合成旧键保持。两次往返与最初进湖非同局拼接、不称铁路站长途连接。双鲤支线本局留念。
- 双鲤提示移至小地图下方，四条消息与性能键最小间隔24/11.81px；另静态排版667×375/568×320间隔14.5/9px。普通公告仍可能遮挡，保持原机制；铁路CSS单独已过，整合时核对共同样式。32文件回读，Web增967B、70原资源保持、101清单双向校验；同起始一帧4055绘制/5427548面一致，不是FPS。0新增碰撞、实时灯和铁路，正式基线/联锁/存档不动；青鲤复跑、铁路站长途、真实玩家档、Android/硬件均NOT RUN。 

## 2026-12-29 · 15:34 M02 原版同页真实Web步行换乘、再召/急停/刷新通过；修补版短程

- [8b673fd](https://github.com/rrfdth2-sys/WindStars/commit/8b673fd4662f97d06b3eaa0137c47b3ca45a8e85) [原始联程及候选报告](https://github.com/rrfdth2-sys/WindStars/blob/8b673fd4662f97d06b3eaa0137c47b3ca45a8e85/checks/k-four-transfer-20261229/README.zh-CN.md) blob5d00a1f50d3110ef0eea3987db9d87f2675c8b48。原Four 63de75b经真实菜单唯一银岭站合成档，导入后同一第2页229–39333步、6521采样、360可信触点、1544事件摘要、89实际文件、崩溃/加载错误0。从客车召车空18.739290m、载人往返37.478580m，步行125.182454m换乘，原矿车空车上井及载人下井纵向各129.300346m、升降各58.435195m；原坡顶卡住退2.5m恢复，步行返站405.446m另矿梯18.900m。旧指跨换向解锁39,009抬指合成click被拒，新的指召车0.387082m后紧急停车，许可撤回、轨速0；刷新13帧落脚与原备份一致，六旧档键未写入，启动泊位复位不计实车里程。第2页实际车辆求解/恢复匹配、双挡架保留。原版同页段 notSameBuildEndToEnd=false；非自然草原出生全两趟，第二次完整接车/载人NOT RUN；Web文件导出因无安卓桥HOLD、离线标志HOLD、真实旧玩家档未导入，实际Android/Windows/FPS未测。
- 候选两项互相独立可回退。共同车场HUD初版漏项保留；修订样式在740×360、844×390、640×360隐藏诊断按钮0×0不可触，正常性能/地图/设置/真实召车可用；三个客车提示无遮挡、原单样式37.479m往返。坡顶K实际原生两套4472/4450步，4次停步重启及重落地改善但底层217→538未接地严格FAIL；两修补合并候选（样式+K）独立Web步行203.187m/矿梯18.900m、878帧110触点，坡沿等待132步，然后下一样本越顶、位移4.766m，无退步重落地，底层接地仍FAIL。K不能与CrestLand叠加，后者另独立跳回落地改善但未Web。合并候选**完整联程NOT RUN**，不可与原版拼接。83源码、57开关、101入口、70资源、71/71回读及857项撤回。原图、物理、冻结、主线/PR、双挡架不动，新增轨0m，无APK。

## 2026-12-29 · 15:27 P0 潮汐井固定托臂源头视觉组，HOLD/OFF

- [90e08fad](https://github.com/rrfdth2-sys/WindStars/commit/90e08fad8b34be4b3da399498d8382498b758b1d) [报告](https://github.com/rrfdth2-sys/WindStars/blob/90e08fad8b34be4b3da399498d8382498b758b1d/checks/p0-four-tide-brackets-20261229/README.zh-CN.md) blob75d32b19dd71afaf79c6df52568506cc1e533262：172固定件创建点合成两静态几何，两个重点姿态主镜和倒影各172→2列表、共少340项；4原机位+144视锥匹配、14反例、325碰撞创建参数/213位置通知/356接触读数一致（隔离工厂非世界步进）。4128顶点6192索引法线UV保留，最大坐标差0.001897mm、投影0.00000314px；原对象保留并加5节点、数组144480B。局部CPU中位0.500→0.400ms(16/16)，屏外0.225→0.250ms风险，近景/半入锥走原件。换乘场208梁脚及53原轨批仅核对，未改M02。
- 主/镜候选实际Web实绘、像素、整帧P95、真实FPS及设备均NOT RUN，锁忙立即停。17文件回读、OFF/撤回101文件逐字节原版；原地图/物理/交互/联锁双挡架/冻结不动，新轨0m，无APK。只在后续真正验收后考虑开启，不称硬件FPS提升。

## 2026-12-29 · 15:10 P0 回程结构源头合批核查，原有池已覆盖，HOLD

- [52c93e45](https://github.com/rrfdth2-sys/WindStars/commit/52c93e45a0295ff04379e257d45812c6e15eea19) [报告](https://github.com/rrfdth2-sys/WindStars/blob/52c93e45a0295ff04379e257d45812c6e15eea19/checks/p0-four-return-pools-20261229/README.zh-CN.md) blobe864c2c23d3d0b942b455c8b1c77b6a9a987e286：24组4026件均有效独立碰撞；与S43对象/几何/材质交集0。扣1268轨头，其余2758件已在P0-59材质池，98笔生产原实绘逐笔匹配；8m拆组理论最多少214节点，却使目标可见机位非轨头27→估算163提交。48额外诊断视锥亦无可省的同材质实绘，新增实际节省0，不制作补丁，7文件回读。真实新Web/GPU/Android NOT RUN。正式地图/冻结/碰撞/联锁/双挡架不动，新轨0m，无APK。后续只转查独立潮汐升降、换乘场真实高提交类别，避免重复回程或S43。

## 2026-12-29 · 15:01 Forge 统一候选目录 / P0 矩阵重复计算试验收口

- Forge [cb61095](https://github.com/rrfdth2-sys/WindStars/commit/cb61095e99ad9b611e614d86cebd01b687cfdc19) [原报告](https://github.com/rrfdth2-sys/WindStars/blob/cb61095e99ad9b611e614d86cebd01b687cfdc19/Blender-Workspace-20261224/k127-forge-catalog/DEVELOPMENT_PROGRESS.md) blob153d2b1bcadb4a5f5feeede2cc29f696c1626bd8：五组样板7Blend+Studio预检六原包GitHub摘要核对、153成员/147摘要校验、无独立数字签名；松岭和东坡统一入口原Forge编译15文件、6GLB与纯Blender离线重建逐字节一致；17拒绝测试，其他三类仅索引、原包不改。私有工具ZIP20601B SHA256 a42e6061947fb88b191bce3911f13eeda3d1bc7f67d63ce992f6d3512f97b6df；[交付](https://github.com/rrfdth2-sys/WindStars/blob/cb61095e99ad9b611e614d86cebd01b687cfdc19/Blender-Workspace-20261224/k127-forge-catalog/checks/catalog-delivery.json) blob1ab7bb9fced09a44f8e98ab566bd6980f244036d，8成员，不含原资产、游戏、旧包；正式Studio图形/美术HOLD，游戏和真机NOT RUN。工坊本轮收口，不重复制作，待真实图形验收。
- P0 [4011ed64](https://github.com/rrfdth2-sys/WindStars/commit/4011ed64ea47eb107a9e47dc2ad5764ca6e09586) [报告](https://github.com/rrfdth2-sys/WindStars/blob/4011ed64ea47eb107a9e47dc2ad5764ca6e09586/checks/p0-four-matrix-20261229/README.zh-CN.md) blob024930b7ed54550781d9781c8bd2f0a0a271725f；24组4026叶两遍世界合成/乘法各8052→0，直接位移/父变换/手写/退出等55步+10反例、265716矩阵与48312视锥对照一致，但逐叶42数值检查成本导致局部线程CPU中位2.000→2.540ms(+27.02%)、P95 2.667→4.833，仅4/20快，HOLD/OFF，不推广。构建集成/真实Web/像素/硬件FPS均NOT RUN，11文件回读/补丁撤销复原。两线未动正式地图/物理/冻结/联锁双挡架，新增碰撞/灯/轨0，无APK。

## 2026-12-29 · 14:59 C03 四项输入组合收口，HOLD待真触控

- [dcc47be](https://github.com/rrfdth2-sys/WindStars/commit/dcc47be9d6c7a30ff1467c9febf69632a9633967) [报告](https://github.com/rrfdth2-sys/WindStars/blob/dcc47be9d6c7a30ff1467c9febf69632a9633967/checks/c03-quad-20261229/README.zh-CN.md) blob7137b42ac474f3f9cb9d6c23c2a6564686906839。Cue/Corner2/WallJump/TapAim受控四项：五局923步52事件，350ms右闪、600ms左Q与独立TapAim一致，取消/侧坡与三项版一致。四击106与墙面为旧日志复核，非四项重新实战。16种源码选择64增删方向、83清单、101入口、70资源不变、857项完全恢复。未混CrestLand/K，普通短推漏采/侧闪朝前保留；共享锁忙立即收口，真实Web/Windows/Android/手感/FPS NOT RUN，默认D。角色线停止加新候选，待浏览器/真机验收资源可用，五条其他线继续。正式图、冻结、联锁双挡架不动，新轨0m，无APK。

## 2026-12-29 · 14:50 P0 主相机静态索引，局部收益，HOLD/OFF

- [53b074e8](https://github.com/rrfdth2-sys/WindStars/commit/53b074e852d405962ee2fb03b63cfb5ca5178082) [报告](https://github.com/rrfdth2-sys/WindStars/blob/53b074e852d405962ee2fb03b63cfb5ca5178082/checks/p0-four-main-20261229/README.zh-CN.md) blob73e72f76e8f9a4fbeba9093df9436ca71bc176aa。排除22封口、井口/道岔/补面后24组4026固定件建一次索引；96对区块79快，Linux原生局部CPU中位7.2→4.8ms，P95 20.000→19.997ms、约多2.1MiB，595848静态判定未漏可见对象，新实绘节省0。绕过所有者直接改变叶节点反例漏显，未启用。仍有每帧主镜8052世界矩阵更新、两次重放值不变，尚未改变传播。
- 21个文件回读，关闭撤销101/101逐字节恢复。共享锁立即忙不排队，候选Web A/B/像素/FPS/Android NOT RUN，不称整帧增益。原正式图/联锁/物理/地图/冻结/双挡架保持，新轨0m，无APK。

## 2026-12-29 · 14:48 C03 长帧方向 TapAim 与 Forge 东坡双路标

- C03 [160b371](https://github.com/rrfdth2-sys/WindStars/commit/160b371fb39fd68b9ea26e70589b71e1071c192d) [报告](https://github.com/rrfdth2-sys/WindStars/blob/160b371fb39fd68b9ea26e70589b71e1071c192d/checks/c03-longframe-20261229/README.zh-CN.md) blobac41ff6da7891c0118ecffd2b4a67ff0347c0b47。原真实控制器+调度短测11组2648步373事件，350ms右闪从误前4.43m→右4.42m；600ms左Q从误前2.83m→左0.69m，与分帧轨迹一致；375ms转镜右闪恢复右向。分帧306+边界423步逐项一致。普通76ms短推仍漏、右闪人物朝向仍前、无实际地面错向Web事件复现；真实触控/人工/Win/Android/FPS未测，TapAim独立HOLD且未与f913855组合叠加。101入口、83摘要、70资源、857回退合格，24文件读回。
- Forge [a60aa85](https://github.com/rrfdth2-sys/WindStars/commit/a60aa850b9a6180521b3ebcf6d6a93550a35275a) [路线和使用说明](https://github.com/rrfdth2-sys/WindStars/blob/a60aa850b9a6180521b3ebcf6d6a93550a35275a/Blender-Workspace-20261224/k127-east-waymarks/EAST.md) blob8b900e36b925f78bd02fad06d83f8f79446759a2。银岭站外青牌/木凳指北、东坡北弯朱牌指西；1219实际路线段静态扣半径余量1.133/1.072m、车包络9.909/2.807m。原配方两批、109部件，近远1288/444面，22/17实例批仅离线；Blender4.3.2重开重建、两GLB字节一致。私有 WindStars-East-Walk-Editable.zip 1,869,219B SHA256 5092d781d7bb99175fd1f037475788f9e3eb6389e3e23f5981042407d3befb59，31文件/两配方/两GLB/三CPU预览；[交付](https://github.com/rrfdth2-sys/WindStars/blob/a60aa850b9a6180521b3ebcf6d6a93550a35275a/Blender-Workspace-20261224/k127-east-waymarks/checks/east-delivery.json) blobf836826a36e718b6690d89a9e5157c67d90de12d；正式接入、美术HOLD，新构件游戏/Studio/Web/设备 NOT RUN。正式地图/冻结/物理/联锁及双挡架保留，0新增轨道碰撞点灯，无APK。

## 2026-12-29 · 14:28 C03 Cue + Corner2 + WallJump 可逆组合 HOLD

- [f913855](https://github.com/rrfdth2-sys/WindStars/commit/f9138553e66b0377665e6845b98558c29cbee239) [报告](https://github.com/rrfdth2-sys/WindStars/blob/f9138553e66b0377665e6845b98558c29cbee239/checks/c03-combo-20261229/README.zh-CN.md) blob3aa269b4f6a043bcf791399753895cf717c2fc57；原game.ts攀爬重叠逻辑受控合并，五条原生2394步/156输入与对应独立候选逐步一致；四击106、提示20/25/29/29步，击散敌后普攻及踏风取消、侧坡301起跳、正面攀爬、406仍贴墙起跳/443离墙开翼保留。未测有存活敌追击取消、贴墙跳撞檐之后、乘车长程。
- 八种源码状态、24个单项增删方向、83校验、101入口检查、70静态资源不变；17文件回读，撤销857源码全还原。未叠加CrestLand或铁路K，默认D保持，组合真实Web/人工触控/Win/Android/FPS NOT RUN，锁忙立即跳过。正式图/物理/联锁/双挡架/冻结未动，新轨0m，无APK。

## 2026-12-29 · 14:25 P0 区域渲染试验，性能退步 HOLD/OFF

- [00e3a2f9](https://github.com/rrfdth2-sys/WindStars/commit/00e3a2f9ed78a10f387011e0556c06cbc0a4ea07) [报告](https://github.com/rrfdth2-sys/WindStars/blob/00e3a2f9ed78a10f387011e0556c06cbc0a4ea07/checks/p0-four-regions-20261229/README.zh-CN.md) blob71fbc19fb889ee746082d55f98cfd496d3979378。原有14,764节点中44组6,495静态网格。三姿态访问41,507→3,642，减少25,243球检查，但实绘13,900不变、16,407,406三角面不变；8帧实际投影/判断/恢复CPU 181.822→212.785ms，渲染P95 124.185→193.234ms、仅3/8快，性能退步，严禁启用。主/阴影/调色像素一致，倒影3个像素差1级、其中2个超重复波动范围。
- SwiftShader独占478×237高档，146.6441s推进2.4模拟秒，不是硬件FPS。默认OFF及反向撤销均复建101/101原网页文件，70资源/17运行组件不变，33证据回读。全图跨层、实机/GPU/Android未测。正式图、物理、联锁、双挡架和冻结不动，新轨0m，无APK。下一步只查静态组生成端的一次性索引与真实变化事件失效，避免逐帧全叶复核，不能证明不变性则HOLD，不复跑同一低收益候选。

## 2026-12-29 · 14:18 Forge 松岭南站木檐矿灯近远模板，候选美术 HOLD

- [f2852f3](https://github.com/rrfdth2-sys/WindStars/commit/f2852f3dfcb4bf22a74ca3cf24a92916fb83ffda) [PINE](https://github.com/rrfdth2-sys/WindStars/blob/f2852f3dfcb4bf22a74ca3cf24a92916fb83ffda/Blender-Workspace-20261224/k127-pine-sign/PINE.md) blob1b6828c621651ffb4c46b72af9cddca0de57ddf0。[包证据](https://github.com/rrfdth2-sys/WindStars/blob/f2852f3dfcb4bf22a74ca3cf24a92916fb83ffda/Blender-Workspace-20261224/k127-pine-sign/checks/pine-delivery.json) blob3f1a995eb6d370f8072ba82e8abe74b9c442a1f0。原生Forge两配方原坐标及原站牌、站台承托、乘降/车/岔静态净空；V2矿灯与R4卷脊复用双暖/单青灯，近远2228/460、2084/352面；最低横件高2.247m，原牌柱14mm遮字仅展示副本修正，GLB只含上装。原站台和碰撞均保持。
- 私有 WindStars-Pine-South-Editable.zip 1,106,183B SHA256 a323886b07430527ede2fdeca5ff6b467c9a55b91806c2cc7eb17fba2821c060，32文件校验，两份CPU预览；Blender4.3.2独立重开与离线重建4个GLB逐字节一致，改灯色/尺寸/檐宽另生成PASS。包含可编辑Blend、GLB、原生配方、工具、预览，无完整游戏。图形锁忙立即跳过GUI-04，真实游戏/Android/Win未测，人工美术与正式接入HOLD。新增碰撞/实时点灯/轨道均0，正式冻结和双挡架不动，无APK。

## 2026-12-29 · 14:16 C03 沉星阶道卡步 CrestLand，HOLD

- [e235855](https://github.com/rrfdth2-sys/WindStars/commit/e2358554173e7790b4d6baff8698436c92552336) [报告](https://github.com/rrfdth2-sys/WindStars/blob/e2358554173e7790b4d6baff8698436c92552336/checks/c03-stairs-20261229/README.zh-CN.md) blob8e3ebda945d9667c8d74bb2be14a196693be85a2；真实触屏原记录112/112动作与接地样本原生短程重现，位置最大差1.88cm。坡顶连续378步真实底部接触但未接地、垂速−32m/s、前推120步卡住。已有铁路K（661d01e）与CrestLand均第3步越顶；K跳回坡沿后45步误重落地，CrestLand普通落地。三种版本九局3708步、59指针，转身跑跳保持，一处底层仍140步未接地严格FAIL，依赖底层接地的安全落脚/引导未证，不放宽。下一处边界正常阻挡未穿过。
- 实际原生独立合成初始档，角色源码/校验摘要2项变化，101项目录校验合格，70资源不变、857项撤销还原。共享锁忙未等待，候选Web、Windows、Android、乘车胶囊动态切换和硬件FPS NOT RUN。CrestLand以K步行处理为基础，不能与K直接叠加，默认D与其余候选不变。未改正式地图、物理、铁路联锁/双挡架、存档或冻结，新轨0m，无APK。

## 2026-12-29 · 13:52 C03 贴墙跳跃输入 WallJump，HOLD

- [7c238e3](https://github.com/rrfdth2-sys/WindStars/commit/7c238e3078324dcdcfe99adc5b7fb45cc0154c1e) [报告](https://github.com/rrfdth2-sys/WindStars/blob/7c238e3078324dcdcfe99adc5b7fb45cc0154c1e/checks/c03-metal-20261229/README.zh-CN.md) blobc0b1c26aef50480d05fbea5bedb56b59a1ed5578。金属灵体路线真实民居连续攀爬3.257m为正常功能；原405步按跳正确、406步仍贴墙却开翼、443步脱墙后开翼。WallJump 405/406均正常起跳，离墙443开翼，间隔100ms再按开翼无二次起跳；状态与动画切换仍相差13固定步。未按跳541步逐字节一致，4条独立正常动作短对照保留。用户想主动贴墙开翼时优先起跳为取舍待验；三份姿态实验加重遮入风险均弃用，D手部抖动仍在。
- 独立输入补丁，857项撤销后逐字节复原，角色GLB、70静态资源、17运行库不变。未合Cue/Corner2，默认D保留；共享渲染锁非阻塞检查忙，未等待，真网页实战/触控/人工手感/Win/Android/FPS NOT RUN。冻结、物理地图、联锁及双挡架不动，新轨0m，无APK。

## 2026-12-29 · 13:43 Forge Studio 待审资产绑定和私有预检包，图形 HOLD

- [daf00b8](https://github.com/rrfdth2-sys/WindStars/commit/daf00b8a240e33162f7a1328d13205d8a9cc2537) [操作说明](https://github.com/rrfdth2-sys/WindStars/blob/daf00b8a240e33162f7a1328d13205d8a9cc2537/Blender-Workspace-20261224/k127-copper-wall/CANDIDATE.md) blob86b14e593ce8191abefabe14cc0a9f2958a73d58；[原生合约](https://github.com/rrfdth2-sys/WindStars/blob/daf00b8a240e33162f7a1328d13205d8a9cc2537/Blender-Workspace-20261224/k127-copper-wall/checks/candidate-contract.json) blobc01e02ce6d4122df564a1a3e17750462c76d6e83。Two hosts原编译器种子4101/4307对应4/6株、620/930三角面；同真实候选ID/几何及GLB/纹理版本指纹、各14项无效输入拒绝、正式CLI拒绝、runtimeApproved:false。46固定输入和原注册表不变。
- 独立预检包 WindStars-Studio-Review-Preflight.zip，20文件、只含两个未摆放起始工程、授权CC0候选和工具，需原私有Studio与Four Web宿主/依赖；非独立试玩或真实浏览器已存项目。共享锁三轮累计等待140分钟，未执行Studio真实导入/放置/下载/冷重开，NOT RUN；图形和人工美术/游戏准入HOLD，Android/Windows未测。避免重排队空转，待资源可用再一次续测。冻结原图、联锁、双挡架未动，新轨0m，无APK。

## 2026-12-29 · 13:28 C03 坡面误攀爬 Corner2，独立候选 HOLD

- [6e00a19](https://github.com/rrfdth2-sys/WindStars/commit/6e00a19d5a5dadd475cd70bdd94aca6d38647a99) [原始报告](https://github.com/rrfdth2-sys/WindStars/blob/6e00a19d5a5dadd475cd70bdd94aca6d38647a99/checks/c03-slope-20261229/README.zh-CN.md) blob 2e95a3e4058c1fa401e89832d2780405e1ea3df5。原 D 擦坡旁方盒误攀爬、不按跳也离地86步（1.43s），300步时脚底离地2.418m后按跳触发滑翔；Corner2 接触局部短边守卫，86步误离地消除，83/85/87像素镜头对照301步均起跳，正面/斜向攀爬、正常主动收放翼不变。9组3168对原生真实控制器求解，未改物理或角色资源。前一版斜向判据误伤/Corner相邻角度失败均保留原始记录。
- 松岭南站13515步，至入座13417步原D逐字节一致，后98步仅Corner2单独同站下车恢复胶囊、横移0.325m，非同输入A/B。101 Web清单核验/70静态资源与17运行库不变/857源码回退核验。保持原Four D，Corner2和Cue均HOLD；共享浏览器锁忙未运行，真Web手感、实战、Windows、Android、硬件FPS NOT RUN；蓄意贴短边上墙需复查。正式地图、冻结、联锁、双挡架不动，新轨0m，无APK。

## 2026-12-29 · 12:45 C03 实战输入与命中反馈 Cue，保持 HOLD

- [8f91d51](https://github.com/rrfdth2-sys/WindStars/commit/8f91d51b994ae0a86f4ccfc62b3ffdfed9b3d012) [报告](https://github.com/rrfdth2-sys/WindStars/blob/8f91d51b994ae0a86f4ccfc62b3ffdfed9b3d012/checks/c03-input-20261229/README.zh-CN.md) blob8eb83ef5c2d774ccf459dd17a032ca7845efa295。[原生实战](https://github.com/rrfdth2-sys/WindStars/blob/8f91d51b994ae0a86f4ccfc62b3ffdfed9b3d012/checks/c03-input-20261229/NATIVE.zh-CN.md) blob851089b105d7969300b58862a12166e10798c7c1。准确Four默认D实际灵体主动攻击、四击19/24/29/34=106含末击溢出；连按清命中提示只留2步（约33ms游戏时），隔离Cue恢复20/25/29步，5组3392对真实原生求解输入边沿、位移、动作、血量、队列、取消时机逐步一致；早按窗口拒绝、下一步衔接，蓄力被击中断不误发重剑、敌人死亡/挥空清旧提示。另368步原生镜头、摇杆及取消通过，宿主模拟DOM非真实浏览器捕获。生产Web坡面187帧/31触控发生离地滑翔越过敌人未交战，地面加载时云机断连，渲染锁两次等待1050秒未取得，网页四连/取消/真实手感/Win/Android/FPS NOT RUN；Cue默认HOLD、不合入D。发现坡面多次短攀爬/离地切换，现原行为未改。5提交28文件回读，撤回857文件相同，原模型/资源/正式图/物理/铁路/双挡架/冻结主线不动、新轨0m、无APK。当前额度72%。

## 2026-12-29 · 11:26 M02 Four 原生同局两趟完整跨井接送闭环

- [18fb2ae](https://github.com/rrfdth2-sys/WindStars/commit/18fb2ae629ff6ad5d2290439dd1d649812dd09e1) [原报告](https://github.com/rrfdth2-sys/WindStars/blob/18fb2ae629ff6ad5d2290439dd1d649812dd09e1/checks/k-four-roundtrip-20261229/README.zh-CN.md) blob c9f97e96f4e47f396f04c7d7f036d2711a5fb899。仅63de75b Four一版，空白资料从正常出生、龙翼巡游加171.840m步行至站。原生真实玩法/Rapier配合模拟DOM同一进程49612求解/176摘要事件，旁路0；第一次原车空召、乘坐跨井到下站，下车经旧路/矿梯/东坡414.089598m返站，重新换向及召回同一原车，第二次高站停稳39031步、落座39076、载人下降44230–47248、低站泊车49520、步行49564、结束49612步。4段实际纵向行车各129.300346m合计517.201383m，另计4段垂直升降合计233.740779m，非新增铁路里程；四次占西岔1612步锁定，24个车辆及联锁字段对齐20852步重复一致，车体及父刚体不变、双挡架防误触保留，无读档/传送/状态注入，生命100恢复步行。
- 严格接地与固定106活跃数 FAIL（活跃106–2630），返站少数离地自行恢复；第二趟候车0水平位移，最大相对高差0.124mm，但逐步累加0.728754m超限仍false；旧rider诊断字段下车后滞留，mounted/busy为false且胶囊启用，不以旧字段证明仍乘车。原生存档仅4次计数，非持续存读档。真实生产横屏Web另一独立空白资料局267采样/21可信输入、第1680步云机断连未到首站，未拼接，真实Web同局两趟HOLD、Web乘坐段NOT RUN。真实用户档、Windows/Android/硬件FPS、全域动态净空未测。35/35证据回读、仅证据独立提交，无生产代码更改；原保护、正式图、冻结、主线PR不动，新轨0m，无APK。共享额度78%。

## 2026-12-29 · 11:19 P0-132 Four S43 固定盒合批，保持 HOLD

- [1a693923](https://github.com/rrfdth2-sys/WindStars/commit/1a693923c3a9eaf3bf92f9d77fd80b3e23baa952) [报告](https://github.com/rrfdth2-sys/WindStars/blob/1a693923c3a9eaf3bf92f9d77fd80b3e23baa952/checks/p0-132-four-s43-20261229/README.zh-CN.md) blob c7301bb46315ed60e9206a229f850b3c538fe38f。63de75b Four隔离S43 786固定盒预组18批，192活动轨及15支承锁销仍逐件，三道岔机位绘制16377→11850（−27.64%），五组24232→19705；31帧中固定缓冲仅上传50304B一次。道岔6对渲染线程CPU P95 127.662→106.550ms、回调256.736→213.779ms，排序1.217→1.378ms，两对屏外退步。五组玩家主画面、阴影、调色逐像素相同，独立近景每组3像素最大差37/69级；倒影8像素最大2级（含未合批步行5）。中间帧仍命令等待4.142s、未证实稳定提速；默认OFF/HOLD。云端SwiftShader高档478×237计时窗口134.6613s/138求解/2.3s模拟，不是硬件帧率。7个提交、30检查文件回读，原101 Web/70资源/17运行组件关闭及撤回不变；原物理/画质策略/地图/冻结/双挡架/main/develop/PR不动，新轨0m，无APK，Windows/Android/硬件FPS NOT RUN。共享额度80%。

## 2026-12-29 · 11:06 M04 镜月湖双鲤与 Forge 矿壁/网格回传

- M04 [27f8b16](https://github.com/rrfdth2-sys/WindStars/commit/27f8b162a3f680c775b34cb618b6b55fc5cbbb8a) [原报告](https://github.com/rrfdth2-sys/WindStars/blob/27f8b162a3f680c775b34cb618b6b55fc5cbbb8a/checks/m04-mirror-four-20261229/README.zh-CN.md) blob 808335ecab14d2f3c932b60e605d940cd2155c3b。63de75b Four独立增量 a5bb727，原创「双鲤衔月」纸鲤/浮莲/观景环，992×600高画质生产Web从合成湖畔起点实际键鼠行走、看双鲤、青鲤逐浪选项、回东灯收录，23点采样折线17.14m、首尾0.69m、692步零回退/旁路/页面错误、89本地文件、旧合成键不变。西灯避开风车11m提示圈，实测12.30m。0新碰撞、灯、纹理、存档字段，3706面、原材质，单次同位置绘制+8、Web+9649B。新版朱鲤完整路线、真实用户档、完整世界自然到湖路线、移动端/Windows/Android/硬件FPS NOT RUN；原性能按钮遮挡992×600居中短提示，记录未改性能模块。28个变更回读；不等同整合新版已发布。
- Forge [085bc6c](https://github.com/rrfdth2-sys/WindStars/commit/085bc6cb4c8a71526371f3129c0fbcb1f5ad9a47) [铜矿东壁原工坊/Blender验收](https://github.com/rrfdth2-sys/WindStars/blob/085bc6cb4c8a71526371f3129c0fbcb1f5ad9a47/Blender-Workspace-20261224/k127-copper-wall/README.md) blob 7a7ecd6449073a216293af3f4c0f90fcb46c32e4；两种种子、四近远层、原生Studio导入/下载/重编译2次、Blender独立重开及壁面承托PASS，悬空0；无新灯、碰撞。私有矿壁ZIP 1,758,386B/15成员、SHA256 139fe6c2bd623793006f45902b1b8ec74507a46ed77834ca39729aeab0b0f9cd，交付记录blob f1231cb98010b372784aa713014fea7d7e38dc1e。可选Studio三维视口锁占用HOLD，离线Three组件验收非浏览器/帧率证据。
- [风梢草真实网格回传](https://github.com/rrfdth2-sys/WindStars/blob/085bc6cb4c8a71526371f3129c0fbcb1f5ad9a47/Blender-Workspace-20261224/k127-copper-wall/checks/grass.json) blob 318a389c394df651a063360390260d09944fd0c4。CC0 Quaternius草153顶点实际脚本编辑89个、155面及原材质/UV/根部保留；从另存Blend重新读取并导出，GLB字节一致；原版E10-B技术入库登记新ID ws-review:wind-grass:Grass_Windswept_01、指纹5f580405207d26ac1eb83ce5784c721f59d4f9f628d298a20f32f473615f56d5；原G04/预制组四种种子分别4、6、2、3株共享同ID，独立重开135片根部接地、悬空0。实际完成隔离技术入库/复用，不称人工编辑或正式准入；Studio图形入库按钮NOT RUN，正式工程仍拒绝待审ID，需独立候选版本解析/绑定或正式审核。草包1,381,321B/39成员、SHA256 cc5867728a9c6e69a396021acf87a3455d9cad6348317283db93293984280f89。美术签核HOLD、正式游戏/Win5.3/Android/真机NOT RUN，30文件独立回读。两线未动正式冻结范围、双挡架、主线、PR1–6，新轨0m、无APK。11:07额度82%。

## 2026-12-29 · 10:49 C03 Four 发束与动作候选 J，保持 D

- [9adbce5](https://github.com/rrfdth2-sys/WindStars/commit/9adbce582d36e129d33025afb9a532b6608da0c8) [证据](https://github.com/rrfdth2-sys/WindStars/blob/9adbce582d36e129d33025afb9a532b6608da0c8/checks/c03-four-20261229/README.zh-CN.md) blob b1b3f1acb36be784d3b99658e0a66355ceac9e4e。63de75b 已含 D，857 项源码基线及101 Web复现；J只改 src/animation/actions.ts，65骨、28动作、169202面、70资源及角色3绘制保持。真实高画质完整世界D/J各8次触控进入目标动作，错误0，首Q前46同步显示姿态袖臂接触15→4、累计发面825→34；首次Q后输入时机不一致，不作同帧因果。454、1804步独立对照接触137→47、644→232；2865对独立姿态非发63骨及位置/动作时序相同。四击106及控制时序仅静态。局部起跳664步108→109面，发束角度/落地有残留，需动态美术复核；不把单纯面数当手感或穿模深度，J保持HOLD，已发布D不替换。
- [实际入口](https://github.com/rrfdth2-sys/WindStars/blob/9adbce582d36e129d33025afb9a532b6608da0c8/checks/c03-four-20261229/ENTRY.zh-CN.md) blob 2d8c10d190dea5079a23fbc5208dbf8b88c839f7；8次触摸各有响应，独立生产入口原生自动分辨率；真机FPS、Windows、Android、人工手感、四连实战及手柄 NOT RUN。补丁逆向恢复857项摘要。原保护不动，独立GitHub分支，新轨0m、无APK。共享额度85%。

## 2026-12-29 · 10:15 Forge/Blender G04 双庭院参数化交付

- [152ebe9](https://github.com/rrfdth2-sys/WindStars/commit/152ebe9ac41155535a87afd4f4ca31b68664ecb2) [批量工法及验收](https://github.com/rrfdth2-sys/WindStars/blob/152ebe9ac41155535a87afd4f4ca31b68664ecb2/Blender-Workspace-20261224/k127-courtyard/README.md)，README blob eade2f994c78500f7501f61dd2d148dd37d44c3e。基于 63de75b Four 原始资产、已有原工坊宿主 7af70d5，隔离生成花篱庭院10登记实例、驿车庭院14实例；近/远三角面分别65957/23926及68772/29824。第三份密度0.75变体生成12实例。原生CLI、Studio V2实际导入/保存/下载/重编译、Blender 4.3.2独立进程重开及7内嵌贴图验证通过；8共享模型、23可编辑材质、无外链图片缺失。原工坊批处理 tools/batch.py，保存参数与近/远层，手工网格反向回写未验。
- [交付核验](https://github.com/rrfdth2-sys/WindStars/blob/152ebe9ac41155535a87afd4f4ca31b68664ecb2/Blender-Workspace-20261224/k127-courtyard/checks/delivery.json) blob 592f988e54dc92623cd7507070a71bec468da543；私有 ZIP 8,181,534B，SHA256 e6e0389c2819cf751809bfc531f1b9e429e9bcb01776202ae507d8c8f607ccf9，16成员CRC/逐字节通过。两变体均保留 ART_REVIEW/NEEDS_GAME，完整游戏试走、Windows Blender5.3、真机FPS及Android NOT RUN；未改正式地图、原资源、主线或冻结G/B25、PR1–6、NO-GO双挡架，新轨0m，无APK。独立成果不得当成游戏已合入。10:15 共享额度90%，其余五条开发线继续。
- 09:40 Windows测试预检：接交流电，距用户输入5秒，可用内存2.29GiB<6GiB，立即停止。A/K Four/A帧率、GPU与DrawCall均NOT RUN；未启动、未关程序、未更改设置或读取用户真实存档。

## 2026-12-28 · 20:00 综合 127K Four 独立完整世界 Web 待验包

- [63de75b](https://github.com/rrfdth2-sys/WindStars/commit/63de75b59f15aaf1cebbc80daa60313360e010ab) [原始验收报告](https://github.com/rrfdth2-sys/WindStars/blob/63de75b59f15aaf1cebbc80daa60313360e010ab/checks/k-127-four-20261228/README.zh-CN.md)（blob fbf643dfe0e732c9b7b25aa88d10abb8c470c2cd）。自 f95b5e8 依次整合 397ac4d、b91cbdd、089b3fc、f91586a，34 次应用与重复拒绝、20 次选择性回退、83 构建器校验通过。101 Web 清单、70 原资源保持字节一致（原资源；镇北默认摆位改变，不称与旧 K 默认构建全部字节一致）；120 个重建文件一致。
- 三个独立生产 Web 移动触屏短验分别验证站台旧按住抬指不误发车、新点击发车及急停，茶棚和折光矿厅导航互斥与进退；各加载 89 项、8/8 合成旧键无变化、页面错误 0。倒挡与 56 组车辆联锁为隔离复测；镇北物件仅复核默认/旧档避让；完整同局 Web、第二次高站到达及后续载人回程、动态净空、Windows 真机与硬件 FPS、Android 均 NOT RUN；保留旧严格接地/活跃数失败边界。
- 独立私测包 WindStars-R8-63-127K-Four-World-Web-Private.zip，17,924,106 B，SHA256 57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4，个人存储回读逐字节一致；独立 Profile，旧 K 包不改；Play-High.cmd 启动。源码补丁/证据入独立 GitHub 分支，完整包、私人资料及存档不上传 GitHub。未改正式地图、碰撞引擎、画质策略、G/B25、main/develop；双挡架及 NO-GO 保留，新轨 0m，无 APK。20:00 共享额度实查 43%，本轮交付收口，暂停新增工作，待用户试玩反馈及可用真机测试。

## 2026-12-28 · 19:40 联合 K 站稳联锁及 M04 茶棚/折光矿厅收口

- M02 [f91586a](https://github.com/rrfdth2-sys/WindStars/commit/f91586af527a90b1028204625917492769a54073)联锁补丁（报告blob de84babcb8415189bb52735e7bf5d3028e109beb），[f48d1be](https://github.com/rrfdth2-sys/WindStars/blob/f48d1be6aec6ed7c4dcc84283d63269b670fc4a6/checks/k-127-boarding-return-20261228/JOURNEY.zh-CN.md)连续行程证据blob c4ec571a1d8c50d150e78958db62f7cd3330df3e。19原位置隔离回归，真Web双指/旧按住抬指不误发、重新点按才叫车、急停有效，56组两车/线路异常夹具通过。原生26624步：首趟召车上站、载人跨井回低站、下车、414.09m步行/矿梯返站，48步导航+5步移动正确禁用，旧抬指不触发，新点换向/再召西岔通过，采集终止时下侧14.271m/1.145m/s，第二次到站/载人返程NOT RUN，未将断点当通车。另一Web局7364步至出矿梯西侧石路，未拼接；逐步接地与固定106严格FAIL，动态净空/Android/Windows/FPS NOT RUN。
- M04 [089b3fc](https://github.com/rrfdth2-sys/WindStars/blob/089b3fc5b98fedbd7c1140785c65266cd6f7ddd9/checks/m04-prop11-127k-20261228/README.zh-CN.md)报告blob c2a424a1f998b069d94cf72ace46a924d4ed2c6c。查实北屋与可推木箱/桶/石出生重叠，私测调整出生点及旧落脚避让，保留质量、形状、物理/保护和外观；相同失败输入前1089步一致，第1090步石Y−11.411→3.618861m、0.01154m/s，1852步145.528m解谜拾星往返0回退，F推石90步0.959m、隔离8键不变，未验本版完整Web/真实旧档及实机。
- M04 [b91cbdd](https://github.com/rrfdth2-sys/WindStars/blob/b91cbdd22ddd2ec762b08216f72befaafeeb05ac/checks/m04-prism-127k-20261228/README.zh-CN.md)报告blob 0bf6f6d3d1f40483fea2346d485cf9ef9fcdfc5f，折光矿厅「守灯人的星砂」复用V2晶簇与旧瓶、1网格204面，24m内可见，增0灯、碰撞、纹理、阴影、动画；13.853m/386步观察辨色往返，预留人物盒最小2.704m，无碰壁/重叠/入水/求解回退。Web入口加载通过但截图215秒超时HOLD；全程Web/实际画质回读、联合运行、真机NOT RUN；两美术补丁可逆和两顺序同树，101入口清单通过。所有提交独立、未修改正式冻结基线、双挡架、新轨0m，无APK，当前实际共享44%、额外0。

## 2026-12-28 · 19:02 M04 流灯茶棚「紫藤寻星」实景候选与探索闭环

- [397ac4d](https://github.com/rrfdth2-sys/WindStars/commit/397ac4d66299073f3e222dac8a7994a90fd7cccb)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/397ac4d66299073f3e222dac8a7994a90fd7cccb/checks/m04-quay-127k-20261228/README.zh-CN.md) blob 259ccd9324a054af03a7afe322359ccd60e3b846，独立于联合K f95b5e8。原创垂藤、星穗、茶幡与花草，复用CC0 E09植被，1合批+3实例批、近距离31441面，新增实时灯/投影/碰撞/独立计时/网络均0；无原神资源。70静态资源、101发布清单、旧档键及回退验证通过。
- 原生正常输入实走145.923m/2026步，观察茶罐、答错重试、解谜、拾原有星（2/30→3/30）及返草原收录，站稳后触壁/重叠/离地0；开始三步落地，严格首步接地FAIL，生命100。原生对照146.576m/1930步。生产Web高画质同机位图、实际答题按钮/清导航/旧键不变通过，题面单独截图超时保留页面读数。另一路冲刺节奏原/候均第1090步完整求解回退，原有第11动态石头下落至Y−11.411、速度14.897m/s，估算8400格>8192上限，HOLD，不削弱保护；完整Web连走/真机/FPS/Android NOT RUN。未改正式地图/轨道/联锁/旧档/冻结基线，双挡架留存、新轨0m，不发APK。现有原神BLB封装只读检查无成功提取，不将其素材加入WindStars。
- 18:22实际共享52%，恢复两条原开发线；19:02实查48%、额外0；Windows可用5.775GiB低于测试安全门，重型硬件实测仍待条件；铁路闭环另线进行。

## 2026-12-28 · 16:35 K+73+M03 同候选联合验收完成、待真机

- [f95b5e8](https://github.com/rrfdth2-sys/WindStars/commit/f95b5e8213cb6e7d11deb76fd60ea887710434a8)，[完整报告](https://github.com/rrfdth2-sys/WindStars/blob/f95b5e8213cb6e7d11deb76fd60ea887710434a8/checks/k-127-recall-return-20261228/README.zh-CN.md) blob c41156f884ea64304bed85ea8bef54c0d3271e94。仅叠73及048d112两份原补丁，两个顺序同854源码整树572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85，可独立撤回，101 Web清单8b9dba583514dd49f275ea385bf23f66282f9263ebbcdb74fa9223146bee26f4，两构建逐字节一致，70固定资源不变，普通Vite关闭与纯K 5文件一致。生产高画质Linux Web实际星图/东坡导航选择及两种退出、独立合成旧键检查通过。
- 同候选原生4849实际求解/恢复、零旁路，从潮汐廊倒挡制动下车，经矿梯18.900m上升及22段东坡走回松岭南，共425.716m（徒步406.816m），生命100、零触壁/水体/实体重叠；指引自动结束、站稳后实点原车换向23步+12步制动，到再次点击召唤8步后起动，急停1.891919m；16字段50步与73独立冷启一致。末段提示与换向按钮同屏19步、未提前点击；19步短离地均恢复，持续接地严格FAIL；固定106活跃数严格FAIL（峰1498、末106，唤醒/回收各2835）。静态轨线中心投影零相交非行车动态净空。二次空车跨井到站/完整载人返程、全程Web、真机、FPS/Android NOT RUN；原有HOLD保留，正式地图或冻结基线、双挡架不变、新轨0m。GitHub 16材料回读，未改已发K私包、不另发包、不出APK。
- 当前共享Work/Codex实际58%，额外0；阶段可玩性成果已收口。云软件渲染不再重复试微优化，真实硬件测量需本机满足资源条件/用户试玩反馈。暂停自动派发，保留全部可回退候选。

## 2026-12-28 · 16:07 M03 东坡返站自然引导候选独立实测通过

- [048d112](https://github.com/rrfdth2-sys/WindStars/commit/048d112db56ea74cab9ba11acc849b240f8c7c91)，[路线与坐标](https://github.com/rrfdth2-sys/WindStars/blob/048d112db56ea74cab9ba11acc849b240f8c7c91/checks/m03-return-127k-20261228/README.zh-CN.md) blob 4e726e05f62adb452baeee750f1e5c81ec2b392a。利用现有地形绕车场北端至松岭南，纯K实走247.304m/2608步，导航候选247.550m/2499步（22段箭头全部完成），均零触壁/浸水/实体重叠/所查轨线XZ相交；近距下界1.930/1.653m非车体净空。比旧路线多105.88m；原地形接缝1步离地恢复，半幅摇杆另测3步恢复，保留严格接地问题；行车中交会及真机NOT RUN。独立合成恢复点，不是75原同局倒挡状态，终点出现可用召车未点。
- M→步行导航→六境游记→松岭南站东坡绕行、清除/重新出现原生产Linux高画质Web通过，未新增物理/碰撞/场景/实时寻路或存档键，仅复用引导与构建校验。70资源同，854源码正反应用、78固定校验，31文件回读。已交付K包不动，无新增轨道、无APK、正式图及冻结项不动。仍待与73共存及动态车辆验收。

## 2026-12-28 · 15:37 M02-75 同局徒步回站并再次召动原车

- [519865b](https://github.com/rrfdth2-sys/WindStars/commit/519865bdad5e01b3206670b489bb5850a0c20ae0)，[实测路线](https://github.com/rrfdth2-sys/WindStars/blob/519865bdad5e01b3206670b489bb5850a0c20ae0/checks/m02-75-k-walk-20261228/README.zh-CN.md) blob a98647c8471552270359d8e098c8dd8cc5c270e6。K+73可逆补丁，4195原生实际求解/恢复零旁路，同局潮汐廊倒挡停车下车→祭场西廊→沉星阶道→巡矿环线→青铜矿梯升18.900m→银松林→松岭南站，319.839m（徒步300.939m）。实点原地换向23步，制动等待12步后另点召车，第8步原车起动、实点急停至1.891919m，16字段50步与73对齐零差，挡架/联锁保留。五处36短离地步均恢复，严格持续接地FAIL；固定106活跃数严格FAIL（峰1164、唤醒/回收各1536、末106，数量守恒）。林坡一处触壁绕行及空闲轨线横穿须单列，不能当作行车时可横穿许可。既有0–5.8m禁区水平距离下界约12.867m，26文件回读、26篡改负例拒绝。此次原生模拟DOM回调，不等于Web触控；二次空车到站/载人返程/真机NOT RUN，不改正式地图、冻结项、挡架，新增0m。

## 2026-12-28 · 15:22 P0-138 渲染命令缓冲等待归因HOLD

- [ad49c6c](https://github.com/rrfdth2-sys/WindStars/commit/ad49c6cb4455bab6d6fd7105279511e81b8d2a87)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/ad49c6cb4455bab6d6fd7105279511e81b8d2a87/checks/p0-138-render-20261228/README.zh-CN.md) blob 9025682c04a9c6b32c9979d4a47865b82d570894。两轮原版云SwiftShader真实跟踪等待图形命令缓冲占渲染墙钟97.59%/97.61%，图形进程等候时约5.47核；矩阵/遍历/排序/阴影CPU中位7.21/9.34/0.57/5.45ms。21帧3743笔阴影无同帧同组重复，镜面阴影实绘0；104件矩阵及骨骼光源持续变化。三轮63帧378固定步/实际求解，轻量对照最长间隔17.8826秒。软件后端结果不能代表实机GPU瓶颈或新增FPS，未改生产代码。25文件回读一致，真实RX最小复测方案已存，等待本机资源合适，不再重复云端无明确收益的微优化。冻结范围、旧档、画质、地图均保持，Android NOT RUN。

## 2026-12-28 · 15:07 P0-139 新K待验成品本机安全检查HOLD

- 新独立K成品已交付，Windows在线；07:06:54 UTC 只读检查AC已接、闲置5h25m24s、可用RAM仅5.163GiB，仍低于6GiB安全门槛。立即停止，GPU/开发竞争未进一步检查，未下载或启动、未访问用户档、未更改系统配置、不关闭任何AI应用，A/K/A新设备帧0，真实帧率NOT RUN。不重复相同预检，等资源确实改变或用户安排实测。

## 2026-12-28 · 15:05 M02-74 R8-63+127/127K 完整大世界独立待验Web包

- [66d5f1d](https://github.com/rrfdth2-sys/WindStars/commit/66d5f1d5db87307197d0deb7baf4591e5cd93da3)，[交付报告](https://github.com/rrfdth2-sys/WindStars/blob/66d5f1d5db87307197d0deb7baf4591e5cd93da3/checks/m02-74-k-private-web-20261228/README.zh-CN.md) blob 7e7b6652c0d3fdca354b3ccc05f3710f373f0b04。用户私人存储ZIP 17,915,865字节127项逐字读回一致，SHA256 28183860eaa97a407ce3a99107b8a0a19641535f1dc2ddba70a44deca30f3c5d；101Web ea9cdc2033594a1835f7bce6ebffd2a6a4114c74378d2f351baf99a04af9e209、17组件 a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99、70固定资源匹配。仅127/127K，角色D/全图/高档保留，未含73及全部渲染HOLD。仅改启动标识及独立资料路径，旧档键原样但独立浏览器Profile。
- 完整解压双击Play-High.cmd，Node24+Edge/Chrome。37脚本语法、模拟首访/再次启动、101资源映射与5损坏包拒绝、自检通过，未真实启动新包Windows图形窗口/冷重开、硬件FPS/Android NOT RUN。M02-71同页面召车/升井/上下车与M02-72局部已核，不等于完整返程/整趟严格PASS，保持待验，不宣称正式放行；冻结范围、双挡架、轨道新增0、未签发APK/未转存本机/未向GitHub上传私包。

## 2026-12-28 · 14:58 P0-137 草地10m窗口换格直接归因、缓存热态减量HOLD

- [e1592128](https://github.com/rrfdth2-sys/WindStars/commit/e1592128d9bd891ff47b8ad5bf6f0bf437b20e93)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/e1592128d9bd891ff47b8ad5bf6f0bf437b20e93/checks/p0-137-meadow-20261228/README.zh-CN.md) blob a73bf1b4ac99d5ade280cea2b8675e8bee088d1a。三轮转镜换格实测同步草格生成占计时空档84–91%；候选保留49活动格、最多14近邻缓存/每次提前1格，后5次跨线35/35命中（A0/35），取格CPU合计360.923→0.278ms、首传2,473,296→0B，转镜8输入回调CPU P95 496.087→358.900ms，热态5输入415.341→334.918ms；热态最长后续间隔11.6996→12.1495s、真实推进率0.015328→0.013897（−9.34%），步行CPU P95 405.492→412.402ms，长尾未解。三同帧主/阴影/调色零差，步行镜面1像素1级。保留默认OFF/HOLD，不宣称FPS。
- 主视图阶段等待仍未定位；可疑GPU/驱动/阴影路径缺精确成本数据，下一轮以实际队列归因而非反复缓存；云SwiftShader 478×237仅诊断，4浏览器正常退出，28文件回读，关/撤回复现101文件，真GPU/Android/长程NOT RUN；冻结保持。

## 2026-12-28 · 14:45 M02-73 低站倒挡实测、重复召车换向隔离候选

- [e720f8b](https://github.com/rrfdth2-sys/WindStars/commit/e720f8bda5a01df73d4ad34902be90d93ac64b8e)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/e720f8bda5a01df73d4ad34902be90d93ac64b8e/checks/m02-73-k-recall-20261228/README.zh-CN.md) blob f96a0a10134a14101b2a0dd467c2d8e8ddde14d8。六短测1658原生实求解/恢复、0旁路。低站倒挡停车1.8000000000000007m、下车后方向−1，二次登乘正常键盘可合法换+1；真实低站高站按钮隐藏，独立高站候车/召车/急停和进出1.36m候车区撤权验证。低站接祭场西廊实走10.594m，旧档不存车方向，重读不可算同局闭环。
- 高站倒挡车隔离生产判断复现禁用，候选先「原地换向」23步（14原制动积分+9停留），无动车或授权，继续制动，需玩家第二次点召车；启动与急停50步对照相同。60类换向/30发车前负例与既有67联锁通过，TypeScript检查、101清单70素材不改；24文件读回，未合入。仍需同局徒步回高站、真实二次召车、载人返程/Web/Android NOT RUN，HOLD保留。最短续测路段见报告，不得以读档、瞬移替代。冻结范围与画质不变。

## 2026-12-28 · 14:33 P0-136 48m分区静态顶点复用，首次分配减量但长帧HOLD

- [1a9c91f0](https://github.com/rrfdth2-sys/WindStars/commit/1a9c91f0b42591a2ab497eb5b8d845e7524d189b)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/1a9c91f0b42591a2ab497eb5b8d845e7524d189b/checks/p0-136-local-20261228/README.zh-CN.md) blob 53c66c96928de42f9ad803eab0aa5de9e80141b2。原已有48m分区及按视锥首传；候选格内逐位一致9数据字顶点复用、不减三角面、原材质/视距/地形/阴影保留。6格首传6,866,640→2,728,752B(-60.26%)，全场首转连续21,289,436→17,151,548B(-19.44%)；首见峰帧墙钟9.311→10.336s，8帧回调CPU P95/最大570.243→604.181ms，热回等0.6模拟秒墙钟43.515→44.815s，长帧未解。连续2.3/2.2模拟秒，143.5776/124.6950墙钟秒，软件仅诊断；3视点主/阴影/调色像素同，镜面2像素越过重复范围1/255。
- 两处慢帧与10m草地窗口换格推算时点吻合，尚无建格函数直接耗时证据，下一轮先归因；不重复顶点去重或全量预热。不合流，关闭/撤回复现101 Web/17组件，30文件回读。真GPU/Android/持续跨区/冲刺/飞行 NOT RUN，冻结全部保留。

## 2026-12-28 · 14:16 M02-72 跨井四碰撞体预测唤醒及低站乘降局部通过

- [25cc03c](https://github.com/rrfdth2-sys/WindStars/commit/25cc03c9316056c0005171ba4bce9f3b04d3c93f)，[逐句柄报告](https://github.com/rrfdth2-sys/WindStars/blob/25cc03c9316056c0005171ba4bce9f3b04d3c93f/checks/m02-72-k-wake-20261228/README.zh-CN.md) blob d642c8d71bbfe99a76980ba0a6f02f2ea041fe9c、[乘员核验](https://github.com/rrfdth2-sys/WindStars/blob/25cc03c9316056c0005171ba4bce9f3b04d3c93f/checks/m02-72-k-wake-20261228/RIDER.zh-CN.md) blob 6e9bc454ebef205c74479ae5c332a2fe34282c0e 回读。K真实召车4350原生求解/4350恢复、旁路0，第3534步Y预测上沿15.997707→16.017707m，屏蔽5918→5916（鞍部站台顶面及基础）；4334步31.997793→32.017621m，5916→5914（上层a8/a7轨头）。四独立静态TriMesh实际几何哈希匹配，每个按预期启用，已观察临时禁用候选逐一恢复；非删必要碰撞。与旧Web重叠724采样的4项数据相同，未冒充Web逐句柄证据，原严格HOLD保留。
- 正常低站原生232步两次登乘下车、66步步行、0.457985m横移，历史诊断rider=true不参与授权，实际座位/胶囊/出入联锁正常；不需改游戏。旧K67到低站dir=-1而高站召车parkedForCall要求+1，可能阻止重复召车，尚未实际触发，不能宣布Bug已复现。整趟载人Web返程和再召车、Android/真机NOT RUN。23文件读回、70离线负例均被拒绝；未改生产游戏、画质或冻结范围。

## 2026-12-28 · 14:02 P0-135 / P0-134 实测矩阵驻留上传减量，帧尾回退 HOLD

- [10dcc0a](https://github.com/rrfdth2-sys/WindStars/commit/10dcc0a609129347ca7de5a16fb964d330803624)，[短测报告](https://github.com/rrfdth2-sys/WindStars/blob/10dcc0a609129347ca7de5a16fb964d330803624/checks/p0-134-owners-20261228/TIMING.zh-CN.md) blob b7377908c654f3dc7192205fb9ccd5e5483f6560 回读。4×MSAA高档云 SwiftShader 478×237，8配对转镜帧工坊重排16,705,792→522,056字节(−96.875%)，各48实际求解步；总局部更新21,267,568→5,083,832，渲染CPU中位104.4065→100.815ms、P95 137.884→152.069ms，回调CPU中位311.177→279.175、P95 374.741→407.342ms。连续21/20间隔126/120步2.1/2.0模拟秒、100.4626/87.5632墙钟秒，推进率0.020903→0.022841，最长间隔5.916→9.433秒回退。连续初分配双方21,289,436字节；候选预留3,342,336矩阵表、预热实传2,606,016，新增预测区域0（非实际全图流送）。
- 三机位主/阴影/调色完全同，117286实例提交核对相符，镜面3像素超出原版重复范围1/255；严格HOLD。保护测试、反向构建与脱敏复算通过，三浏览器正常退出，锁释放。真GPU/移动端均NOT RUN；不合入默认版本，不再复跑相同矩阵方案。原质量、冻结区保留。

## 2026-12-28 · 13:45 M02-71 K 单一生产 Web 跨井召车、乘降实测，整趟 HOLD

- [69270cc](https://github.com/rrfdth2-sys/WindStars/commit/69270ccc738d8ea357e0941dc7d0a9c942337fb1)，[主报告](https://github.com/rrfdth2-sys/WindStars/blob/69270ccc738d8ea357e0941dc7d0a9c942337fb1/checks/m02-71-k-web-20261228/README.zh-CN.md) blob d646eb70e448640ca910f0e19dd76430216bb65a，[屏蔽诊断](https://github.com/rrfdth2-sys/WindStars/blob/69270ccc738d8ea357e0941dc7d0a9c942337fb1/checks/m02-71-k-web-20261228/MASK.zh-CN.md) blob c4051dd4be8496f656607b7d50323cdb857034ed。R8-63+127/127K，Chromium模拟真实触控，同一会话下站召车→上井→上层停车→第10566步落座→10740下车恢复步行，129.300346m实轨、升58.435195m、3019升降步带销运动0，停稳无漂移，预算内最后10878步连续24样本接地、可登乘，双挡架/5车2井/106活动保护体/8合成旧键保留，WebGL 15/15同像素，整屏14/15同。测试首帧取整修正后1813回调全部100ms/6实求解，跨131072/262144ms，末批10884超预设截止1.673s，原断言失败，routeCaptured=false，返程未启动，严格整趟HOLD。
- 同窗口索引新增31096→21492(-30.89%)，场景查询9261634→2608260(-71.84%)；模拟181.3s/含加载墙钟1752.666s，软件受控非设备FPS。1226批末求解屏蔽数不同（3534步5918→5916、4338步5916→5914），旧原生对应16/32m预测唤醒边界，原因待逐项确认，不放宽原判据；离车井设备rider保留历史读数，原版同样。新候选未改变游戏源码，返程/真机/Android NOT RUN，轨道新增0，冻结全部保留。

## 2026-12-28 · 13:34 P0-133 / P0-134 转镜大量缓冲更新源头确认，候选 HOLD

- [a8d9035](https://github.com/rrfdth2-sys/WindStars/commit/a8d903536cab55065e173ebae03593ecef4a99e4)， [归因](https://github.com/rrfdth2-sys/WindStars/blob/a8d903536cab55065e173ebae03593ecef4a99e4/checks/p0-134-owners-20261228/OWNERS.zh-CN.md) blob ce5626a3e6af3ce0273e374581cb337b85255b44、[候选报告](https://github.com/rrfdth2-sys/WindStars/blob/a8d903536cab55065e173ebae03593ecef4a99e4/checks/p0-134-owners-20261228/README.zh-CN.md) blob 78db01430487af28b52e05fdc8e893bf6513fbed 回读。原 R8-63 高档云 SwiftShader 956×474（4×MSAA）10个真实转镜帧共26,995,104字节局部更新：Forge固定盒体矩阵21,194,496（78.51%，镜面17,307,520/主视3,886,976），回程索引5,447,808（20.18%），特效352,800（1.31%）。中位2,652,160字节。首次分配峰8,779,396，其中静态分块6,511,104，单次成本非每帧。27间隔162固定步2.7模拟秒，111.1122墙钟秒，探针超时缺正常退出，不作帧率依据。
- 已实现工坊矩阵按需驻留与独立视图编号重排、有限预测预热；默认关闭的101项 Web 文件逐字相同，补丁反向应用预检完成。M02-71占用共享渲染锁，候选实际上传/CPU/P95/同机位画面/DrawCall及真GPU、Android NOT RUN，默认 OFF/HOLD，保持 R8-63；待锁空短测复验，不重复归因。未合并、未改冻结区域。

## 2026-12-28 · 13:04 M02-70 西岔原生短程联锁、拒绝提示修复通过

- [ca950b8](https://github.com/rrfdth2-sys/WindStars/commit/ca950b8acd3c2c965456f309b016d6f921be4cf4) 独立分支 feature/p0-127k-west-ui-20261228，[验收与坐标](https://github.com/rrfdth2-sys/WindStars/blob/ca950b8acd3c2c965456f309b016d6f921be4cf4/checks/p0-127k-west-20261228/README.zh-CN.md) blob ac739f8aa5c0474fd2e632f7536511ae02ef5d52，[观察器](https://github.com/rrfdth2-sys/WindStars/blob/ca950b8acd3c2c965456f309b016d6f921be4cf4/checks/p0-127k-west-20261228/observer.zh-CN.md) blob 78920e8fb5ca13440347d0e0b1b9d04aab0d3a27 回读。A/K/UI各2214真实步往返+316步双击补测，四边缘K均比A占用读数早1步、同绘制后轨迹、937占用步均锁定无待令；399/1373步制停4.122863/11.110463m并稳12步，重启；1164步14.25m回程验锁，1952步2.55m信号位、2010原线锁定，退1.8m低站正常下车重登。1915行驶步15816轨头检测、最大单步0.019167m、轨姿偏差<14μm，5车2井、106保护体、双挡架、8旧键不变。占用边缘无真实可用按钮，边缘并发NOT RUN；信号位真实两种顺序的双击保留首令。原A/K共六处拒绝无提示，独立UI补丁逐次提示，其他逐步字段同；TS诊断0、9路径补丁正反恢复854源码指纹，UI摘要22e71f5684a1541a74ea320991602c8a16da63b76126b9131c59c21f1e530adb。11核验器假记录负控通过，不是游戏注入。
- 上次三次完整Web的5步中止，浮点示例在131072ms二进制边界可复现；实际首帧时标缺失，根因未定。仅测试观察器整数起点复算三组各1000种起点、保留每回调6实际求解断言与4负例，未重跑浏览器。完整Web、真实FPS及Android仍HOLD/NOT RUN。原K树不改；不撤挡架，不改轨道/正式图、B25、G、发布、PR1–6。已向本人简报。
 
## 2026-12-28 · 13:02 P0-132 持久静态批次零重复矩阵上传，候选HOLD

- [c831ac0](https://github.com/rrfdth2-sys/WindStars/commit/c831ac0cfa147f57bfc2d316d2b5451156d64a7e) 独立分支 feature/p0-132-static-boxes-20261228，[报告](https://github.com/rrfdth2-sys/WindStars/blob/c831ac0cfa147f57bfc2d316d2b5451156d64a7e/checks/p0-132-static-20261228/README.zh-CN.md) blob f5cbc22687a20d73278e80ee38d7fc3a3f18b350，[上传实测](https://github.com/rrfdth2-sys/WindStars/blob/c831ac0cfa147f57bfc2d316d2b5451156d64a7e/checks/p0-132-static-20261228/UPLOADS.zh-CN.md) blob 040c861a99c907d6a38b1d6e77ed96be31e9b782 已回读。只将1311固定盒体预建79实例分段，活动轨/门/台/锁销/止挡与物理保原。956×474高档、4×MSAA、原阴影倒影四机位调用20104→17248(-14.21%)，两侧总23515510三角面相等，回程道岔1986→770(-61.23%)。43连续间隔固定矩阵重写及重复上传0字节，首次分区上传19840/31936B；全场其他缓冲更新仍存在，不能宣称总带宽下降。转镜矩阵uniform中位642978→507826B。
- 无钩子各侧6帧转镜CPU P95 168.911→127.048ms，回调CPU P95 380.525→369.152ms，但3/6对更快，邻近道岔角度两轮回退，计时37间隔195.7755秒推进3.7模拟秒；独立SwiftShader短测非真硬件。阴影像素同，倒影5像素及步行主画面/调色各1像素差1级，严格零差FAIL。150挂载调用回退检查通过（含69部分相交和2异常），默认关闭/完全撤回101Web、17运行组件、启动器同；真GPU、完整线路、Android、天气夜景NOT RUN，不合入原版。仅归档脱敏证据，冻结边界不动。P0-131本机源树/RAM不足，不重复预检。
 
## 2026-12-28 · 12:34 P0-131 真RX7700S候选短测预检HOLD，新增0帧

- [e640072 独立预检](https://github.com/rrfdth2-sys/WindStars/blob/e640072b396105187b91d9fd2453aed6f0c7b584/checks/p0-127k-rx7700s-preflight-20261228/README.zh-CN.md) blob a25b2258e027bfb50cc4cab5f94c0a27fa57ae22 回读。定向检查5542目录/18ZIP，未找到准确R8-63的854源码（本机旧69仅849项目，8补丁目标缺2），授权仓库该提交无完整TS源码。原包126校验/101Web/17运行组件和两个补丁SHA通过，但不等同K构建。AC两次接通、空闲>160分钟，可用RAM5.865、5.449GiB都低于6GiB，GPU竞争检查未进入；A/K/A均0帧NOT RUN，未关闭应用、转移私包或改系统设置。独立10负控通过。历史固定高158帧复核7.0566 FPS、946步/15.7667模拟秒，六窗口22.498s，推进率0.7008，非新候选实测。真机待准确授权输入与安全资源均满足再测，不重复预检空转。已通知本人，继续云端推进。
 
## 2026-12-28 · 12:32 P0-129 高画质四机位调用大幅减少，转镜长尾HOLD

- [ada39e6 独立报告](https://github.com/rrfdth2-sys/WindStars/blob/ada39e68bec4483f47605fc520a4ce9323850833/checks/p0-129-draw-20261228/README.zh-CN.md) blob a2caeeb456dbbc25a6414314c207b2fa26b62904、[画面](https://github.com/rrfdth2-sys/WindStars/blob/ada39e68bec4483f47605fc520a4ce9323850833/checks/p0-129-draw-20261228/VISUAL.zh-CN.md) blob e8878d2ce2849d5c06da215bb0897dfc835d7b7e、[计时](https://github.com/rrfdth2-sys/WindStars/blob/ada39e68bec4483f47605fc520a4ce9323850833/checks/p0-129-draw-20261228/TIMING.zh-CN.md) blob 8d092b0233814542a86411be4f516d4d648d2491 均已回读。高档1912×948，4倍MSAA，24位深度，DPR1；4机位真实WebGL总调用20100→9349(-53.49%)，总面23714994→22172992(-6.50%)，主画面、阴影、调色逐像素同；倒影中间7像素差1色阶，严格零差FAIL。井架/换乘1376→212、回程道岔1986→28调用，原几何与材质不拆；CC0 8m分区细剔除符合视锥/风摆，70静态资源保留。
- SwiftShader 6帧/组渲染线程CPU通常中位93.799→80.858ms，但转镜4对仅2对更快，P95 123.865→139.059ms、整个回调CPU P95 337.884→433.389；额外批整理/上传可能有长尾。连续混合28帧254.1231s推进168步2.8s，模拟/墙钟0.0110183，RAF 0.11018 FPS，P95 22115.7ms，不能外推真机或为A/B独立FPS。独立真硬件、连续行走、完整路线/地下/载人NOT RUN。默认关闭，关闭或撤回101Web+17运行组件+启动器逐字节恢复，撤回854源码指纹同。未改物理、正式地图、冻结基线及签发。保留原版、继续处理排序/缓冲长尾，P0-131真GPU物理对照独立。已向本人报告绘制降幅与HOLD，不宣称帧率提升。

## 2026-12-28 · 12:19 P0-128 主候选 127+127K 原生联程通过、完整Web与硬件HOLD

- 独立分支 feature/p0-127-motion-20261228，最终 [36e04b2](https://github.com/rrfdth2-sys/WindStars/commit/36e04b28b81e6cc9ec053160d3a457e3ad2e146c)，[联程证据](https://github.com/rrfdth2-sys/WindStars/blob/36e04b28b81e6cc9ec053160d3a457e3ad2e146c/checks/p0-128-forge-20261228/journey.zh-CN.md) blob 490732e3c95febb9d78135b941e50b8232cde857，[时间证据](https://github.com/rrfdth2-sys/WindStars/blob/36e04b28b81e6cc9ec053160d3a457e3ad2e146c/checks/p0-128-forge-20261228/pace.zh-CN.md) blob 7e975d1d48556d6f069d8ed1a42576afc69219d3 回读。保留模型、贴图、实轨头、锁销、支承，788运动轨腰/底及1374固定装饰碰撞体改纯显示，潮汐车壳进60Hz求解。短测碰撞21802→19640，启用14119→11957，查询814530→118475；两版27983真实求解、466.383模拟秒，完整两实体联程步行换乘、上下井、召车、制动、上下车、双挡架及8旧键通过本路线，10528绘制后记录逐字节一致；原版一步离地仍保留；两次西岔占用提前一步均锁定，无待发命令，转辙边界完整时序未测。
- 原生索引重建净增69291→49465(-28.61%)，模拟CPU每步P50/P95 51.628/89.735→23.862/36.004ms；扣原版核实暂停166.049秒后墙钟2459.627→983.478秒，模拟/墙钟0.189615→0.474218。跨日期、共享负载与探针不同，诊断而非严格硬件FPS。Web组合KF同558步/9.30秒模拟，8张WebGL缓冲像素同，持续回调墙钟P95 574.6→305.2ms但绘制提交P95 27.0→36.8；含截图实耗93.784→91.506秒，自然屏幕FPS未测，不能记单独K成绩。完整原版Web 10842步31100重建已复现，候选受控回调步数异常中止，完整Web、Android、GPU真实FPS HOLD/NOT RUN。P0-123/124/128/130和六附加候选维持独立HOLD，撤11排队长跑。下一步单独K短实际自然时钟对照及转辙边界验证，P0-129独立渲染仍在收尾。共享82%，原画质、main/develop、正式图、G/B25、PR1–6、NO-GO双挡架、签发冻结，新轨0m。

## 2026-12-28 · 09:36 P0-127 R8-63 真RX7700S高画质地表基线已测、整体HOLD

- [6ce476c 实测报告](https://github.com/rrfdth2-sys/WindStars/blob/6ce476cb0b40461c05024777d8dda78b591aaf29/checks/r8-63-rx7700s-surface-20261228/README.zh-CN.md) blob b6d84aabcb2e3b4444279e7e9c13f6afe15a826a 回读。原已交付63 ZIP SHA校验匹配，101 Web/17运行组件校验通过，真实 Windows RX7700S / Edge159 ANGLE D3D11，独立档。1912×948 固定高画质两轮158帧，地表静止7.55、转镜6.66、步行6.92 FPS；帧间隔P50/P95分别133.4/166.9、133.5/350.4、133.5/183.6ms。GPU 3D中位14.9/12.5/13.0%，固定高整体7.06FPS；另有默认自适应25帧，单列。156/158帧6固定步，累计946步359356查询，模拟占已计时工作50.19%；步行61额外索引刷新343.2ms；最慢转镜450.9ms中绘制336.2ms，程序数增加但尚不能单独归因编译。每帧约4844绘制、6.695M三角面，GPU无持续饱和证据。不降画质，继续源头简化和合批。
- 第二次返程偏起点2.535m超容差；独立复测前RAM 5.884GiB低于6GiB门槛，未再启动，最低4.773GiB。地下及载人0帧NOT RUN；无优化后硬件帧率或Android测试，未关闭用户应用、改包、原存档、冻结范围或NO-GO挡架。P0-128继续独立优化。实查共享98%，不为耗额度空转。

## 2026-12-27 · 20:17 R8-126/M02-69 独立完整大世界Web试玩包已交本人，今日收口

- [438e8392 验收报告](https://github.com/rrfdth2-sys/WindStars/blob/438e8392bd40431a1acde658f15ca2fd2d69e98d/checks/m02-69-private-web-20261227/README.zh-CN.md)，blob a5d155aa1082707eccfc0208c3ea6d9f77b240ec 回读、9项独立脱敏材料。准确63原101Web/17运行依赖/清单逐字节同，仅play.mjs四行版本和资料目录修改，新默认WindStars/R8-63-Unified-Rail-Private/Profile，原103 WindStars/R8-101-Stop55-Isolated/Profile不迁移、不合并。独立解压实际空档高档草原、短走2.486457m、设置保存正常关闭和冷重开通过，保存坐标误差0m、重开实脚位差0.023mm，模拟103的50文件9标记前后同、8条CRC32C通过。首访0键、重开2自己的键，原用户档未读写。127成员CRC、独立解压、15异常成员拒绝及双构造包字节同，包内中文PLAY、两张实际XYZ路线图与校验，Node22/24+桌面浏览器，Windows双击Play-High.cmd或node play.mjs --high，--verify验101。
- **本人已经收到** WindStars-R8-63-Unified-Rail-Web-Private.zip 17,913,521B，127文件，SHA256 73a58c08b0c8b0cf88152537b5ed9bbcf5dd7294bf4ea52f4962058846c4a65d；私有Library元数据已核实际名称/文件版本0/字节与本地回执，未重新下载作第二哈希。交付消息 Sentinel_81691c726e448191b6f928272325d641。保原103，不覆盖档。原生67同会话27983步两实体联运通过、64真实横屏空召升井乘降/紧停通过，本次仅启动冷重开，完整Web联运、真Windows/Android/GPU/Node22未测，严格逐步全接地FAIL、全网/封闭Forge未公共通车，矿车冷重开回地下可再召。123/124停车尾HOLD保持OFF，不把绘制/物理减量误称最终FPS。无APK/签发/公开发布/正式图修改，B25/G/main/develop/PR1–6及NO-GO双挡架不动，新轨0m。
- 实查共享额度14%，额外61未用。按今日收口指令冻结新增开发；独立可玩的Web包已经交付，不为消耗额度继续空转。后续待本人试玩反馈、实际真机与明确新任务再继续。

## 2026-12-27 · 19:58 R8-125/M02-68 正常大世界及高站冷读档预交付验收

- [315c02b 报告](https://github.com/rrfdth2-sys/WindStars/blob/315c02b473fe0dadf1e26c6f70c74cc73e7e3a7a/checks/m02-68-preflight-20261227/README.zh-CN.md)，blob d34d38d372ab709886f2e4d6c9e662507d13f5b7 回读、21文件。准确63生产Web3次真实独立Chromium 158/844×390/SwiftShader隔离档，131帧54可信事件，正常空档风语草原高画质实际水平走2.941403m/转−0.48rad/普攻slash1后idle、五层星图/六境游记可操作，所测地点无实验场锁。空档原自适应844×390→531×245，合成高站关自适应仍844×390，不手改质量。空档关闭星图7步取证缺口HOLD，非完整技能/全地图搜索。
- 合成高站慢走0.262153m、召车s1.8→1.929253309m、紧停站稳、保存退出；独立冷启动脚位(-94.669899,29.068900,-194.257401)与退出前误差0m，原矿车按现机制重置下站s1.8，再召实际0.231694m。八旧键字节同、11条日志CRC32C通过；仅高站安全地面冷读档，不持久化车、不冒称行驶井内重载。5车2井106/7784保护双挡架。高站诊断按钮文字六段/隐藏复制仍占位但不遮召车紧停，未修，用户指南已记录。
- 854源 c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513，101Web 84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb/28236718B、120运行056657a817c8d2ccd6a0942f0b09e3c93abc599b943dadbb40014b19e499a91c/36084279B。70资源17依赖、D65骨28动作、游记105CSS保持，123/124不混。**打包阻塞：现63启动器默认与已交103共用资料目录R8-101-Stop55-Isolated，必须在独立私有包只改启动器名称/专属资料目录、指纹、实际首次与冷重开复测，不能覆盖旧103档。** 推荐node play.mjs --high，--verify验101Web。无游戏源码更动、无ZIP/APK，正式冻结/双挡架、新轨0m。Android/真实GPU/完整联运Web、严格接地FAIL仍留证；原生67完整已证。实际额度15%，额外61未动，冻结新增功能，只修交付隔离并最终校验。

## 2026-12-27 · 19:44 M02-67 同一原生世界两实体完整地表—地下联运可玩PASS

- [9ab2438a 报告](https://github.com/rrfdth2-sys/WindStars/blob/9ab2438a04df0f0a573d1314d0c7e0d3771967e8/checks/m02-67-journey-20261227/README.zh-CN.md)，blob 7b86db28c7ce9e9aab9d0960592e69074900e47f 回读、211文件；[真实XYZ路线与高程](https://github.com/rrfdth2-sys/WindStars/blob/9ab2438a04df0f0a573d1314d0c7e0d3771967e8/checks/m02-67-journey-20261227/route.svg)。准确63同一原生世界/角色，15837步暂停后同进程同现场哈希续接、没有游戏停车或换档，终版27983步同求解，退出0。进站16.081618m，独立银岭客车空召18.739289849m、载人去返各18.739289849m（合37.478579699），入车/靠窗/观景/离车；既有步道行107.998240m，2948步中2947接地、6581一步离地后恢复下降0.4005mm，实际可玩PASS、**严格连续接地FAIL保留**。
- 7134高站原Tide召车，实空驶129.300345801m+升58.435194823m（3019步）；17405高站停车授权、17449上车，实际反向129.300345801m，原高口/制动/接管，22604–25622实降58.435194823m（3019步）并保持完整门销/轮挡/无牵引；25684低端交轨，27689岔前制动，27739主线实锁，27891潮汐廊s1.8/v0停车，27935下车恢复胶囊，48步接地零水平漂移、可再登。实际两独立车，无传送/车位写入，角色生命100、106/7784活动保护、5车2井、8旧键双挡架保持，无受管保护故障。98离线篡改反例拒绝，原日志SHA393672e73040e119f43fcbe4bc1ed9d7dfe4321ce1fbd436d7966f9407730d92。
- **这是同一实际原生会话的两实体步行换乘与跨层返地下联运，非全图所有线路/封闭Forge开放、公用轨接或Android验收。** 64真实横屏空召升井乘降已证，完整载人联运Web/HW未跑。原63游戏854源120运行、D/游记/原保护、冻结正式图B25/G/main/develop/PR1–6及NO-GO双挡架均不变，新轨0m，无APK和发包。实际共享16%，额外61不动，近15%冻结新增功能，等R8-125预交付短验后收口。

## 2026-12-27 · 19:28 P0-124 3018静态减量候选真实短程载人复验，整体仍HOLD

- [474b3261 报告](https://github.com/rrfdth2-sys/WindStars/blob/474b326187a6e94694d4c9f8698a85e9e430f22b/checks/p0-123-recheck-20261227/README.zh-CN.md)，blob 31bceec17be9367836d82af7788bb7f4893c32fb 回读，27文件。准确123 ON vs 63，真实生产高档844×390 DPR1 阴影开非自适应SwiftShader，以原栖月西岸合成V2站台档、可信触屏。123单边323帧1944步、车体实际越原接口510步、1596进入修订承托面、1638四轮投影均面内，接口内24.711m零速停车保持78步；累计13536轮轨样本、接口/钢轨支撑通过，未宣称正式地图全长连通/实际到站或角色站在修订面。63仅89同相机配对帧至接口内0.615m后时间限HOLD，修订内部和停车单边证据。
- 同帧最终RGBA四处3全同、站台1像素差1级，HUD另差28659（旧档提示墙钟淡出）及409像素1级，保原图与原始差。6439可见网格79908绘制三角及12灯摘要同，70资产保留，−3018碰撞，106保护。89共同窗六步回调P95 441.8→493.4ms（模拟356.0→350.6、solver90.5→98.7），非真实刷新率。
- 两版原生各433步777树814530查，动态障碍第313步原同步命中制停保持120步，单树CPU8.970→6.932(−22.73%)、整CPU/模拟秒4345.33→3831.25(−11.83%)、行车−15.18%，整步墙P95−14.64%；但停后整CPU P95 48.002→59.959(+24.91%)、墙P95+18.40%、求解+5.53%，共享CPU单对未证稳定收益，故123/124仍独立OFF/HOLD，不合综合。原854源101Web120运行精确逆撤63，正式地图冻结/双挡架/新轨0m/无APK或分发。本轮不重做123，下一阶段优先已证63的完整世界可玩版本收口。

## 2026-12-27 · 19:18 M02-67 同会话银岭客车—步行—Tide空召前缀实证，原进程续测

- [ee576625 报告](https://github.com/rrfdth2-sys/WindStars/blob/ee57662588ae41dde25fc3002077b9f92c831b07/checks/m02-67-journey-20261227/README.zh-CN.md)，blob 751ab335842cddaa7e9b711c3c77a55b4d107c2c 回读、109文件。准确63第二轮同一原生世界15837步同求解：原合成站外进站步行16.081618m，独立客车空召18.739290m、载人往返37.478580m，正常起身离车；沿66新真实路径107.998240m/2948步，2947接地、6581步离地/6582恢复下降0.4005mm，生命100、无水/重叠/救援；严格全接地FAIL保留，游戏可玩。松岭南停稳48步，7134点原Tide高站召车，原矿车已沿轨空驶100.832224m、实升58.435195m（3019移动步、原门销锁定后高侧交轨），到15837时s102.632223854/v1.145210m/s、角色高站静候，距站28.468122m，尚未乘坐/载人下降。
- 原进程在完整物理步间暂停（不是实际停车），原始与现场摘要、297分块已核；首轮因observer误要求另一服务运行中客车receiver应为真退出，未算入上述里程。5车2井/7784受管/106活动、8旧键、双挡架与封闭引线完好，离车步行距禁段中心至少13.016m扣采样余量。30min到限已续同原进程任务，需验证身份及摘要后仅恢复原窗口，不能重开补齐。冻结地图/B25/G/main/develop/PR1–6及0新轨，无APK/包。实际共享20%，额外61不动。

## 2026-12-27 · 18:57 P0-123 339.11m回程线碰撞体源头净减3018，候选HOLD

- [52fb643f 报告](https://github.com/rrfdth2-sys/WindStars/blob/52fb643fbd635bde843fa39deb433fa15c35ba8b/checks/p0-123-return-20261227/README.zh-CN.md)，blob dbeeaeb7ec03d0e61c9d9f45d1e1ce643cb85355 回读、41文件。准确63原482.180m/30段/96用途回程源6439碰撞；19段实际339.110m连续链，3337原件→319代理，净减3018；回程6439→3421(−46.87%)，碰撞面79908→50420(−36.90%)，全场21802→18784(−13.84%)。其余3102原碰撞包括1546轨头、22实挡、26横联数据同，回程可见6439网格/79908面及原材质/灯光/阴影/原资产同。初版沟槽两侧/95正中漏点，修订窄沟全截面与真实相接搭接约3mm后24100承托面点、1980接缝、660脚胶囊、14816轮检通过，801实车前6.825m倒6.618m障碍停，521步跨段全接地，最大高度差5.65mm、步位置差9.25mm。
- 四条337步原生ABBA各775树/414930查询/337求解，单树线程CPU正8.086→6.440、逆7.870→6.607，合7.978→6.524ms(−18.23%)，整步CPU每模拟秒4279.01→4095.89(−4.28%)，整步P95 109.687→101.715(−7.27%)，行车段CPU降6.37%。但solver P95 33.750→34.637(+2.63%，反序+23.94%)、停站P95 51.682→55.311，不能宣称完整稳定FPS。真实短空召动态障碍识别原位制停、站立保护不删；独立升降组件空升/模拟载降各3019移动步，非完整载人进出井。65历史实车点距修改区域≥275.89m非本次实驾。原854源/101Web逆撤同63，原新轨0m冻结不动，无APK/分发/长Web/真机。功能局地PASS，整体HOLD，候选值得受控再验。

## 2026-12-27 · 18:47 M02-66 原地形双向步行换乘可玩PASS，严格全接地FAIL留存

- [3c324550 报告](https://github.com/rrfdth2-sys/WindStars/blob/3c324550f2d7eea0e8542de2c7dc81fb419226a5/checks/m02-66-walk-20261227/README.zh-CN.md)，blob 3284cda73b05c3d5caa8c36be6a3535fae665213 回读、62文件，真实XYZ[路线图](https://github.com/rrfdth2-sys/WindStars/blob/3c324550f2d7eea0e8542de2c7dc81fb419226a5/checks/m02-66-walk-20261227/route.svg)、waypoints.csv。63原生独立第一轮反向107.987838m/2953接地0离地，随后正向107.936530m/2943接地1离地，离地最大下降1.02mm自然恢复；第三轮原脚位正向108.415333m/2955接地1离地、5.21mm，慢速14.802340m入站647接地2离地无下降。原正向145步2.4167s接地异常及反向1步FAIL原样留；新路线仅多0.576m。绕车场北端高地→步道东点(-84.2185,29.5580,-183.7374)→连续斜向西北，避免旧卡点(-85.718483,29.552785,-183.790161)停等。
- 10459步及18753实际地形测点，真实胶囊重叠/涉水/损血均0，距NO-GO中心线最小水平采样12.94m，四次站端连续48步接地、实际召车入口可用（未点）；未证明全坡容许偏移宽度。原生两会话，第二轮附加观察器第1步初始化失败留记录。原63/64/65和正式图/冻结/双挡架不动，0新轨、无APK/分发、无长途列车或Web/Android。游戏可玩路线通过，严格每步全接地FAIL不放宽；下一项将此真实路径与客车/高站召原矿车/载人下井合一连续会话。

## 2026-12-27 · 18:27 P0-122 引擎实时查询替代全树试验HOLD

- [开发线程回执](codex://threads/6b30e2a7-4a94-83e8-b906-fecd150e51ae?hostId=durable)，无独立GitHub推送；实际最终回执及云端证据（非远端回读）。Rapier 0.17.3场景更新仍同整树接口，只启用集漏冷区实体并改变多命中顺序。第80步跨层实证站立胶囊无障碍而旧树漏井内障碍，原站立刷新后井净空命中并撤许可，81步移开恢复。因此不能直接删除站立或原井同步。
- 215次站立建树后仍16175生产查询；若补算冷区额外1650770次真实几何求交，线程均12.25ms/次对原11.27ms，无可证收益。四组337步原生与121除计时外一致，9组井机构高速扫掠门销通过、31反例及文件校验；首次双命中次序断言失败原样排除并独立复现。未改变生产行为，保63及原冻结/NO-GO，新增轨0m、无APK。共享实查25%额外61不动；停止重复站立/井实时查询缓存方向，转生成源头高数量连续静态代理与可玩验证（不牺牲画质）。

## 2026-12-27 · 18:17 M02-65 同一原进程全程空召+载人返地下原生PASS

- [2412ce5 报告](https://github.com/rrfdth2-sys/WindStars/blob/2412ce5cc15a064be2ea2cd1ca270ff5950f2c5b/checks/m02-65-down-20261227/README.zh-CN.md)，blob 52ff2f50382ff809c4fbf5d6bfc75b6a00a65bd6 回读，134文件。准确63原生一会话；16744步暂停186.341秒，原始除事件名外完全相同，期间0固定步；接续4153步/求解无重建车位，旧前16744步公开记录逐字节同，全程20897步。空车上行129.300345801m + 原井升58.435194823m（3019竖移步），载人返程129.300345801m + 原井降58.435194823m（3019竖移步）。18536井停、18553低销、18582低门、18597夹紧退清、18598原轨许可、18791过低口，19869岔前制动验锁、20653复原线、20655选潮汐廊站、20805 s1.8/v0停车、20849正常下车胶囊复原并48步接地可再次上车。原车803158892473、8旧键、106/7784保护5车2井双挡架，0故障/越权/带销升降，原进程退出0。
- 井控rider末步快照仍真、真实phase=walk/mounted=false/busy=false/canBoard=true，模拟DOM静态按钮文字未解析但真实回调/原站回执与状态确认。末脚底间隙0.012099656m，只有合成出生1–3步沉降未接地。完整树1→62183、Tide形状查询122400（带探针，非硬件FPS），54内存篡改拒绝。原游戏854源120运行未改、正式图冻结、NO-GO 0新轨、无APK/分发。**原生同一会话跨层双向往返通过**，M02-64已证真实触控空召上井，载人反向Web、Android与107m外坡步行完整联运仍HOLD。下一步以真实既有步行路线收口外坡、不凭空造地形。

## 2026-12-27 · 18:03 P0-121 新跨井召车索引逐相定位HOLD（仅诊断）

- [67b081a6 报告](https://github.com/rrfdth2-sys/WindStars/blob/67b081a6ba5967b74184e6da1887b1ff14d3d614/checks/p0-121-tide-index-20261227/README.zh-CN.md)，blob 6ac6ceca273895f1ccfaca53969c1289a6681d1e 回读、43文件。准确63，历史64 Web增31096树、紧停6990、原生30866，12687相邻区间归因模型余差0（非历史调用栈）。实原生2×337步各775重建、低侧180树/模拟秒，来自站立canStand多命中、显式静止井12体同步、移动原车壳；井升51台体+4夹块实动；S43转辙超过256变化叶。
- 两处决定性反例：以早期原生移动方法移入障碍，几何相交但同步前漏报、静止井原同步后命中1516123477288；另移入角色站立胶囊处，旧单命中漏报、原canStand多命中776→777刷新识别。原车第313步原位制停、原身份/门销/旧键/106保护同，不能直接删静态井同步或复用旧站立判断。低侧同对CPU5972.5/5404.8ms/模拟秒、P95 136.007/140.598含探针共享负载，无提速证据。仅证据，无运行时改、不动地图画质、正式冻结/双挡架、新轨0m、无APK。

## 2026-12-27 · 18:02 M02-65 同一会话载人进入原高井并实际下降，暂停续测

- [75097cf 报告](https://github.com/rrfdth2-sys/WindStars/blob/75097cf8e3603505f9f618e5fd8abb0961318a68/checks/m02-65-down-20261227/README.zh-CN.md)，blob 865250fe8fce28de32dee26e6d30174da4dd16ef 回读、112文件。准确63生产原生同一会话16744步及同数求解，原车从地下实际空车129.300345801m + 上升58.435194823m至松岭南，10363入座后载人反向95.017038215m，15242过高口、15467对中制动、15469点原lift、15518开始实际下降，至16744下降23.432291667m、剩35.002903157m。原车中心(-95.871696472,9.696903229,-169.016204834)，水平0、竖速−1.2m/s、双门闭双销退四轮挡夹紧制动有人/无牵引；1227非零下降步，5车2井106保护8旧键原值、双挡架不变，树1→49985。原生/合成档，未跑Web/Android、无瞬移或写车位。
- 30min观察器固定步之间暂停，**不是实际停车**，完整低端到位/乘降HOLD。准确原进程仍内存暂停16744步，已续派同一任务新授权窗口，先核原进程/读数再继续，绝不重建车位。无游戏修改、新轨0m、APK或分发；原65复算31篡改及完整要求拒绝前缀。

## 2026-12-27 · 17:31 P0-120 无水反射通道真实修正版复验HOLD

- [开发线程回执](codex://threads/6b30d677-6e6c-83e8-a25c-0734f864019f?hostId=durable)，实际完成 P0-119 86132583 修正版独占浏览器验收；无新增独立GitHub提交，以下取真实任务最终回执，非远端分卷复核。仅一次准确96生产重建，首帧后50草地/25生态网格登记；连续无水跳4/4，自然转镜4/14（28.6%），三帧同帧少1841 GL绘制/4460524三角，转回首帧原2125draw。陌生材质和第二镜面引用当帧回退。主/后期/影45次全图零差，转回首次纹素查询未就绪，补查12差异点命中0/阳性1；跨会话序列摘要有差异，留原空值。
- 36帧耗时：固定无水render CPU P50 43.265→45.139ms，自然转镜69.164→70.205、整帧P95 4666.6→4369.5、完整CPU回调P95 340.847→433.056；9项原判据未改善，ABBA/BAAB互逆，无稳定收益。56摘要79反例本地复核，未合、无包，已关闭自开的浏览器并释放资源、清理自开临时构建与合成测试档（非用户存档）。保96与119原证据，冻结无变、新轨0m、无APK、无新硬件帧率。实际共享30%，额外61未动。转高站召车后载人原井返回与新跨井召回索引负担调查，不再重复无水裁剪。

## 2026-12-27 · 17:11 M02-64 高站真实横屏召车/升井/乘降及紧停PASS

- [b25f2767 报告](https://github.com/rrfdth2-sys/WindStars/blob/b25f2767f50e8663a9e01b09d70d26a47baa1f9c/checks/m02-63-web-20261227/README.zh-CN.md)，blob 4a4218c53ecb935b2c7b9c6301735704951bf320 回读，45文件；准确63的854源101Web120运行不变，仅观察器1e−9起点浮点比较修正。真实844×390低软件1807帧/10842固定步及同数求解，可信触点150高站请求、354步西岔锁闭、2220入低井s36.083307586，503非零升程采样、生产计3019移动步，真实升58.435194823m，原车实际空驶129.300345801m至10422停车/授权，10566座、10740步行，至10884再站稳144步。原车实际同非传感碰撞体，井台持车521样本xz不变、Y差≤0.000002353m；1711召车帧人物接地/无乘员，106/7784保护、5车2井双挡架及8旧键。全索引计数4→31100，未证性能。
- 独立真实紧停434帧：108触摸召车，2400触摸急停，井已升2.452291667m、纵速1.2m/s，撤回空载许可进入emergencyBrake，生产计69移动步续升0.68575m，2472故障锁止，144步车体坐标和累计升程不动，夹紧双门闭双销退、水平0、无人/无牵引、无重复召车及登车。34篡改拒，末井乘员距离快照滞后但实际mounted/busy=false、walk/capsule/grounded/canBoard=true，未改游戏。截图13组正向及紧停见报告，分卷原计数不混原生。外坡连续接地、实际载客下井、完整换乘、Android/硬件帧率HOLD，暂无分发；原冻结不动、新轨0m、无APK。下一重点原生真实载客返回下井，并等待独占浏览器短验119修正版。

## 2026-12-27 · 17:00 P0-119 无水镜面全通道短路原型完成，真实修正版待测HOLD

- [86132583 报告](https://github.com/rrfdth2-sys/WindStars/blob/86132583a2b62bdb21678990e5a97753ca390843/checks/p0-local-20261224/119-empty-20261227/README.zh-CN.md)，blob 5c8930b659931b3854196f086a5c1b393115e109 回读，33文件。准确96高档480×300原版连续无水采样3帧仍每帧651反射draw、1556163/1556199/1556199三角、25.9/23.9/20.4ms；1329材质只有湖/支流同材质读镜面。独立入口短路差分只在全出界且无其他消费者时跳整个render，未知同帧原路径。45反例、641 CPU相机（474可跳/167回退）、8天气/16组替代绘制终点检查转离A/B/A 1/0/1、回转1/1/1，非GL实测。
- 首版真实预检 B 均完整回退、省量0；原观察器登记生态材质过早，已改首帧完整绘制后登记。修正版因另浏览器占用资源守卫退出，自等630秒仍未空闲，不抢M02-64。实际修正版GL、转回像素、A/A漂移、覆盖和P95全NOT RUN，不把原逻辑检查或118计作本版收益。开关/逆撤853源101Web17运行原启动一致，原96/113/正式冻结、物理及双挡架不变、新轨0m、无APK/新包。先等待正在运行的M02-64浏览器验收收口，再在唯一浏览器条件下对修正版做短真实复验，不重复原普查。

## 2026-12-27 · 16:40 M02-63 松岭南站原Tide空车实召升井乘降PASS / Web与全闭环HOLD

- [5494666 报告](https://github.com/rrfdth2-sys/WindStars/blob/54946666744e73fb7a04f08e4ecc4f8946621537/checks/m02-63-tide-20261227/README.zh-CN.md)，blob 899bd6e30535d2b66eb87d9051bb3376979c4e2d 回读、65变更文件及179原始分卷哈希。准确113独立8控制文件+工具9文件差分，松岭南原1.36m干地、空座/同壳/完整上台/制动/端口/当前许可检查，新增仅原Tide低到高空载requestEmptyTide，原载人乘员条件与实际原门销、夹紧、移交流程保留，未知撤权或紧停锁止、不自动复发。
- 第二轮同一原生10449步/同数求解，从合法合成高站步行终点角色始终距中心≤0.0873m、原车下站s1.8，两次天气/实体障碍拒发（封阻约-92.190,-25.080,-196.220），第三次真实生产按钮回调后原矿车停s2.55、西岔201–251解锁转辙复锁；2113入井s36.083307586，2163–5181实际升58.435194823m（3019非零升程步均无人、夹紧、双门闭、双销退、水平0、井台持车、无牵引），5243交轨，10319到s131.100345801/v0、129.300345801m实体轨行驶，10363入座、10401恢复步行、10449站稳48步。原车同实体、5车2井、106/7784保护、8旧键、瞬移0、双挡架原位；下车后井控l.rider快照滞后，实际mounted=false/capsule=true/canBoard及下车回执确认，不冒称快照修复。
- 20拒发/5夹紧/13机械硬停和27撤权为独立控制器决策反例，非实车中途撤权；30存储6预读与12篡改，854源101Web120运行逆撤同113。第三轮同构建真Web844×390低软件第54步按钮已启用，但观察器严格比较1.8000000000000007与1.8误停、可信触摸0；修观察器容差1e−9补丁已语法验但未重新启动。Web/Android/性能与完整正向载客下井、外坡连续接地全HOLD。无新地图、轨0m、不动原113/115/冻结基线、无APK及分发包。

## 2026-12-27 · 16:31 P0-118 反射采样范围试验HOLD，保96

- [5cd542eb 报告](https://github.com/rrfdth2-sys/WindStars/blob/5cd542eb0d82f4da8e3f6fcfd1dc279877e278e4/checks/p0-local-20261224/118-footprint-20261227/README.zh-CN.md)，blob 5b4d6b60b6ac6a2d53eae20d30501202e5a26ee2 回读，34文件。96高档480×300同帧5视角，草原反射2125→2025、俯水2146→2044、转离水面651→0且1556163反射三角不再提交、向东支流风险2295→2295，主/后期/影全部零像素差。每侧1107456保守纹素三组差13/12/13，1/255，原A/A亦有差；同一反射目标补测仍差，严格一致未过。转离湖面齐次出界余量3.544、支流229.055，区内0点。实际651 GL draw已独立复算（额外1为零count）。
- 24自然帧每镜头4+4，合并render CPU P95 83.5→120.5ms、整帧295.9→332.0，转离时渲染段墙钟中位61.1→50.5但整帧尾295.9→332.0且最慢B模拟274.5。局部裁剪只省约0.05%反射三角，仍遍历、回调、清屏；无稳定FPS收益。不重做局部裁剪，若继续，仅剥离已证无反射消费者镜头的整个离屏提交、保可见帧原路径与即时恢复，再核真实自然帧。原853源/101Web/17运行+启动逆撤同96，物理/画质/正式冻结和双挡架不动，未试Windows、新轨0m、无APK。

## 2026-12-27 · 16:10 M02-62 同世界反向跨层换乘实证，正向高站召车HOLD

- [7137dd79 报告](https://github.com/rrfdth2-sys/WindStars/blob/7137dd797cf1818c2bdb02b0e7a22c3ffc806d60/checks/unified-113-tide-transfer-20261227/README.zh-CN.md)，blob db84f1a76c55b6dc0e931191f73e019a7a58c774 回读，46文件。准确113原生第三轮独立连续15600步：原 Tide 矿车 m02.ridge-tide.loaded 在潮汐廊站s1.8真实上车，西岔/制动后s36.083307586入井，上升58.435194823m（3019步、带销移动0），高侧销/门复位，载人沿轨129.300345801m到松岭南s131.100345801再下车。同一角色步行106.705662m（2956步中2955接地、1离地）至银岭原客车 m02.ridge-tide.exchange.car.passenger，并真实重登载客行驶20.578194m（返程初段截止）。真实反向路径到地表和另一独立车非传送；全程接地仍HOLD，不冒称完整客车返程。
- 第二轮独立7600步原银岭客车空驶18.739290m，载客去返37.478579699m，安全离车步行107.360933m至松岭南站(-94.5,29.068896,-194.057755)，距中心0.086364m，支撑法线1、足底间隙0.012096m、无胶囊重叠、连续48步站稳；外坡145步判离地含停等，最终恢复，未穿挡架/飞行/瞬移。站台无原Tide远端召车，车全程在潮汐廊站 s1.8/v0，两站地板差54.6428m、线路坐标差129.300345801m非本轮行车。实际代码仅镜月北岸有召车，正向上车及下井HOLD。两线规距1.06m，未接轨。
- 第一轮657步制动指示时序导致西岔请求被拒，未假称通过；第三轮按确认制动再授权成功。三会话分列，5车2井、7784受管/106活动、8合成旧键、双挡架及0全量回退，恢复后0瞬移。原地图/画质/D/游记/末板等不改，Web/Android/真机未测，新轨0m、无APK/新包。下一轮优先独立验证原Tide高站合法实体空车召回与井联锁，绝不跨NO-GO。

## 2026-12-27 · 16:01 R8-117 原机已连接，启动前检查HOLD（0帧）

- [26c96885 预检报告](https://github.com/rrfdth2-sys/WindStars/blob/26c968859e021d498666415aed837b5bb1e91c3d/checks/p0-local-20261224/103-rx7700s-preflight-20261227-0759/README.zh-CN.md)，blob f1101bd931aa2cf65f173c8589678326be06e800 回读。实际Windows接入，AC、输入空闲超过6小时，系统识别RX7700S；可用6148→6102MiB，低于启动6GiB门42MiB，GPU引擎占用读不到，不能确认无竞争，故停在预检。未启动游戏浏览器/取包/核包/解压/操作桌面/关闭用户应用或改档，0帧，FPS/P50/P95 NOT RUN，不冒充当前设备帧率；不立即反复重试。实际共享37%，额外61不动。

## 2026-12-27 · 15:57 P0-116 静止车场查障复用否决，保原96

- [10b79f1b 报告](https://github.com/rrfdth2-sys/WindStars/blob/10b79f1bb2b286d9a69a9523d19bfcf33727cec7/checks/p0-local-20261224/116-idle-negative-20261227/README.zh-CN.md)，blob 3419a07ce247a58c64ba0d769c6e7cdb21c6e3bf 回读，28文件。准确96七区304盒查障，仅全空静止、隐藏面板、无人申请、原5车2井/挡架及动态保护等条件复用；每步核3406归属及304点位。三组串行各216步（合10.8模拟秒）196992→912，查障均2.852→1.670ms、联锁6.115→4.923ms，主线程31.121→31.310ms、整步P95 46.129→50.453；静置另196992→0但CPU23.791→25.548/P9532.032→39.870，无稳定收益。
- 决定性兼容反例：建世界前保存原生移动方法，将已注册远处球移进站台并刷新查询树，碰撞数量/方法身份/归属不变，世代41未更新；113–115步原版281次查询且命中、候选0且连续漏报，关闭/反向重建恢复。普通变更事件/远端道具临近、781步近站与0.66479m/s实际行车新障当步双车制动、72步动态球自由下落通过；未声称用户正常路径触发旧引用。高画质软件20帧120步四截图零像素差，但整步P95 52.1→57.0，未证真机。失败差分独立归档禁止启用；逆撤853源101Web17运行与原96同，原冻结/NO-GO双挡架不动，新轨0m、无APK。

## 2026-12-27 · 15:39 R8-115 同版横屏辅助停车、探索、召车重登PASS，真机与分发HOLD

- [268940d3 实测](https://github.com/rrfdth2-sys/WindStars/blob/268940d36e4f32c287dd635d1aa32b51b5f29529/checks/unified-113-web-20261227/README.zh-CN.md)，blob 7a03605efec79a3382965e4488faa9d115bcbb80 回读；29文件及8依赖对象对照。准确113 101Web/120运行不改，844×390低软件真实738帧4428步、19手势65可信事件，无动作回调/位置写入。原车3.60m→实停80.022434m误差−7.748mm，实际下车后C路线142样本/846步弦长11.954922m、164步行帧全接地；原车真实召回6.341444m至86.363878m，制动确认后重登/再下车，累计82.763878m，4次乘降。两控件同时显示或可用0，13670/13670触点，3.1→1.6→3.1调速，106–314活动、0全量回退、6旧键7092读零覆盖删除。
- 补测113 204帧1224步、108 197帧1182步：2.468m/s不准下车、实倒−1.069886m/s、手停/选站返3.623720m。银月南麓下原台阶高5.9805→5.4405m，实降0.540000439m，两版同一触摸输入均3帧离地、随后接地生命100；27共同样点原高、相对位移、接地、投影面全同，符合原台阶，非113独有退化，**全程接地条件两版FAIL均留**，与C路径通过分开。软件主帧中位221.5/P95351.8ms、rAF中位516.6/P951366.7仅诊断，非真实GPU/Android帧率。未改游戏、未打包、原版本冻结、双挡架留、新轨0m、无APK、分发HOLD。

## 2026-12-27 · 15:26 P0-114 普通探索真实30Hz试验HOLD/撤回

- [84425be 报告](https://github.com/rrfdth2-sys/WindStars/blob/84425be7564ff06bd61c72b470eb941ee3d7e8cc/checks/p0-local-20261224/grass30-96-20261227/README.zh-CN.md)，blob af316e6196c718ce92c9075bcd037743ced571eb 回读，7文件。96同21模拟秒1260控制步，A/B物理1260/1205，候选55次真实1/30秒且时间守恒，慢走6.8秒408→353调用、60→51.91次/模拟秒，实际距离10.20632/10.20514m、408/408接地、人物最大差2.567mm。640/772步回退两次1/60真实求解，Q/跳跃/急停/跨块时序保持；慢走整步CPU均22.803→23.841ms，P95 35.995→39.816，无提速。
- 共享Rapier同域1395运动学、18动态道具，远25.62m外滚石最终偏0.619557m，另一桶峰0.170m，至少3动态非休眠；全休眠门将优化机会归零。角色控制器本体0.169ms仅0.72%，不重做。原实测每步304联锁障碍查询保留，5车2井与8旧键、双挡架，交通全程静止，未测实际运行/乘降及Web/GPU/Android。撤回失败候选，853源101Web17运行逆验原96，不叠112或113、不改画质；无APK、新轨0m。实查共享40%，额外61未动，正式转重点两线。

## 2026-12-27 · 15:07 R8-113 两种控制独立合流、同会话探索返乘原生PASS，分发HOLD

- [c839ce75 报告](https://github.com/rrfdth2-sys/WindStars/blob/c839ce7573c7f95a285bddc040c40ddb97ad263b/checks/unified-61-assist110-20261227/README.zh-CN.md)，blob 4dae1e2a359855f8031d13484199ed24612de976 回读，48文件。精确61+110相对108小差分，乘车脚本及1锁，唯一运动里程统计冲突；试停/空车请求互斥，真实点击与制动原守卫、D/游记105样式、854源101Web/120运行逆撤原61。
- 四入口停80.014460/80.048520/80.014147/80.016201m、误差≤18.34mm；12193步同求解、965原动力重算、下车/3.057m探索/返登、取消/湿地/动障/旧控/自动返站通过。真实同会话2836步原车3.60m出发、停80.014460m、62步下车，304步10.542533m C路径后另按召车，原车6.349418m沿轨到86.363878m、乘降；另冷档按C路径10.047700m，82.763878m召车1833步、2219总步，撤权/离站/障碍制动正常。地形9→18→9、活动106–350、无全量回退、6旧键。银岭1680步前缀804接地同原。
- 本版真实844×390低软件70帧420步，独立请求可信触点，原车加速3.10m/s、试停全隐藏，51位置样本差≤0.008mm；完整Web联合助停/步行/召车乘降NOT RUN。三版689步计数相同、站心索引4/240步，正序整步中位合流较61少1.335ms，反序多0.197ms；UI线程+0.045/+0.426ms，抢占8.02–16.12%，整体/HW/Android/分发HOLD。无新包、APK、新轨；正式冻结/双挡架/main/develop/PR1–6不动。

## 2026-12-27 · 15:01 P0-112 交通构件批绘减334次，整体HOLD

- [9a1a4f97 报告](https://github.com/rrfdth2-sys/WindStars/blob/9a1a4f97dadd09b92d0ac4e3292f7965d55a8590/checks/p0-local-20261224/112-draw-20261227/README.zh-CN.md)，blob c3b961dcbe2bb4af28ff7b1de8e8ad39e249fcb5 回读，26文件。96高画质480×300软件同帧，交通甲板/护栏/圆柱/索道齿块同材质同几何相邻批绘，主2270→2104、反射2125→1957、阴影178、调色1，4574→4240（−7.30%），6090641三角全部保留；完整独立反射合成画面、主画面及阴影均零像素差，原始反射A/B4、A/A5、B/A8点最大1/255，严格一致未闭合。
- ABBA各8自然帧48固定步，渲染提交P95 92.0→250.5ms，整帧P95 262.2→468.6，sim P50 153.5→174.4；共享软件短样不能区分驱动/CPU，不证明真实FPS收益。92批中53仅两件，矩阵上传参数占用28.94%。候选隔离OFF，逆撤853源101Web与96同；真实动态设备、RX7700S及Android未测。保持原96，未改正式地图/物理/B25/G/main/develop/PR1–6及双挡架，新轨0m、无APK。

## 2026-12-27 · 14:37 M02-61 召车待机重复索引修复PASS/总体性能HOLD

- [d4fa2609 报告](https://github.com/rrfdth2-sys/WindStars/blob/d4fa2609301e7803931a34c37a936473e06e4933/checks/m02-60-hint-20261227/README.zh-CN.md)，blob 6616c70532625771bbf9d73b5156b27ab1ca9635 回读，21文件。60独立小差分 ride +33/−18及一构建锁，854源101Web/120运行、73锁/38开关55值，105CSS、D游记、83/85、末板同，逆撤精确60。三处UI waiting→canStand改待请求提示不缓存通行许可；真实脚下承托/1.36m等条件，新提示说明点击须复查站位和线路。点击两次完整站立校验/72联锁射线336扫掠21远端，运行1833步每步原守卫保留。
- 同689步三版：站心240步索引108/60/61=4/240/4、走出7/49/7、站外2/2/2、回走7/62/7、回站2/120/2，720 canStand及相交→0、普通射线19440→10080、法线2640→480与108一致，无远端9块、轨迹同。2219步原生召车/原车82.76m乘降、621撤权障碍、871离开回站、233额外拒绝均通过，原生表与59/60同，地形9–18→9、106–339无全量、6旧键。真实低档844×390软件68帧408步，点击前共同区间索引17→2，可信触点及47帧车位偏差0.00795mm，短至加速；银岭1680步同，活动106。
- 两组站心UI中位60 14.89/15.51→61 2.13/2.43ms（降85.7%/84.3%），但原108 1.74/2.00；整步中位原20.87/21.99、候选25.33/28.92，+4.46/6.93，站外无请求/UI校验仍有27.46/31.16 vs 60 21.91/22.49，主机负载与剩余开销无法分离。具体索引退化已修复，整体性能与硬件仍HOLD，不发包。下一轮只在独立候选尝试合110可选助停，并集中核实际共同相位的剩余性能与互斥，未证仍保103/108。冻结图、双挡架、新轨0m，无APK。

## 2026-12-27 · 14:33 P0-111（归档110）固定轨段承托预认证HOLD

- [67b021cd 报告](https://github.com/rrfdth2-sys/WindStars/blob/67b021cd1a764ba65c7d53351b7faddb88190b30/checks/p0-local-20261224/110-support-20261227/README.zh-CN.md)，blob 869e5ab5d5a4e101b96f468e0457537f7ba560ee 回读，34文件。96原银岭东侧8m直轨，验证44原轨头、44mm接触带、2mm搭接、端缓冲80mm；六轴外距6.98m，车心有效仅0.86m，实用107步/全程2.11%，免1284纯静态轮检（79224→77940），仍实时校验原生44体及额外扫盒，调度432507不变。
- 5063步原生完整空召18.739m、载人37.479m、2194步封门、上下车/制动/末板同；全程受测查询904124→902948，整步P95 29.009→28.773ms、CPU P95 28.005→28.006、内求解10.143→9.662、查询7.524→7.669；107步段内整25.485→25.036，空召20步29.257→21.851，载客去43步22.841→24.769、回44步24.018→28.632，反序小样本不稳定。真实软件高档680空车位移步同，非GPU帧率。原空/载双向制动、站台障碍、整截缺钢当步止动。
- 单缺轨头两版都撤销候选认证并回原检查，但命中低21mm钢材且原允许24mm、首步前进0.04m；严格止动断言FAIL原样存档，不把原版容差当成功。整截缺钢另一试验拒行；保按游戏实际玩法判断，不能伪报。原96逆撤853源101Web同；不合110、保96与103，冻结图/G/B25/双挡架、新轨0m，无APK。由于小段认证收益有限，后续仅针对大规模真实主要绘制/仿真成本，不继续同类局部重复试验。

## 2026-12-27 · 14:07 M02-60 综合108+59功能PASS/站内查询退化HOLD

- [41cd483f 报告](https://github.com/rrfdth2-sys/WindStars/blob/41cd483f1dfd057b5a0c113bfb854352b62e1703/checks/unified-108-call59-20261227/README.zh-CN.md)，blob 0e3aff3af3050f7227460788250dd110f40bc788 回读，20文件16反例。准确108原样合59四源+三项构建锁，854源101Web/73锁38开关55值、70固定资源17运行与105样式保持；逆撤854源120运行项字节同108，未混110。
- 同候选原生57冷档C走法10.0477m/280步全接地，原车召回82.763878m/1833步，2219步同求解、原乘降复刻59，621步湿地/障碍实际制停拒乘，另2服务不动；7974地形调用3719远端，9–18块并集后释放为9、106–339受管活跃、零全量回退/83/85异常。跨块对照各871步/865着地走8.895958m，离等车区制动停12.032842m、返回不自启，隐藏按钮滞后旧状态仅修记录非游戏。银岭两版各1680步除计时同、804走步着地、末板命中、活动106；短实际Web63帧378步可信点召车、44可比帧、坐标误差0.00795mm，未重跑整程。
- **待修复性能退化**：等车站心240步原108/候选索引4→240，许可外120步2→2，回站120步2→120，远端请求始终0、车原地、地形9块；具体 `callPanel`→`readyToCall`→`waiting` 240步720次canStand及720次intersectionsWithShape。真实Web点击前2–20帧索引7→25。尚无设备帧率；不要将功能PASS当放行，先保108/103不打包，修提示重复验证但保点击时原完整验证、运行中动态守卫。仅59一站57 C走法，55和A/B接缝HOLD，冻结图/双挡架/新轨0无APK。

## 2026-12-27 · 14:06 R8-110 可选辅助试停实际触控与原生PASS（未合召车）

- [c786080e 报告](https://github.com/rrfdth2-sys/WindStars/blob/c786080e19f2d22ee5b87d7f16c8eb9f0772f677/checks/unified-108-assist-20261227/README.zh-CN.md)，blob 7baba0419b9d1a58631e262b8e09e88c99558471 回读、40文件。准确108，开关38/55生效，854源只2项变更，101Web/17启动组件、105 CSS、D/游记83/85/末板同；使用真实控制器限速1.5→0.5、原制动，目标80.030182m，9m内且余量0.75+v²/4，需玩家可信点击、可取消/方向接管，原实时下车另点，绝不写车位和速度。
- 原生四入口3.029391/-1.194345/1.664624/0.497001m/s，实际80.014460/80.048520/80.014147/80.016201m（13.98–18.34mm误差），11760真实固定步，70,560旧键逐步核对，取消、制动、失焦、湿地、动障、阻挡和换向原处理；过晚拒、自动返站3.623810m下车及268未启用样本同108。真实低档844×390软件实际506帧3036步，看到按钮1.10模拟秒后单击（点击速度2.722577m/s，距5.499585m），实停80.015134m差15.05mm，等162步另点下车后探索3.077858m、92步行帧，同车返登，双弧117/118mm，诊断5点命中，无全量回退或旧键覆盖。模型预测松手后0–140步点击可停80.010585–80.024723m，141步门槛失效，不冒称真人成功率。
- 取消/制动/方向/新障及天气留原实时联锁；逆撤854源101Web/17运行/启动器同108。未混59、未测真人/设备/Android、任意线下车、银岭全程本版未跑。保持103/108原包，B25/G/正式图/双挡架、0轨、无APK。先等待M02-60验证，后续如两者均适合才受控合流，节约重复派发。

## 2026-12-27 · 14:02 P0-109（归档107）非Forge固定轨代理减量PASS/性能HOLD

- [3f122194 报告](https://github.com/rrfdth2-sys/WindStars/blob/3f1221940dfed09720da8b44df53adc91e87a7b2/checks/p0-local-20261224/107-track-20261227/README.zh-CN.md)，blob 4deb54a9739f8a895fca5f7ffb96aa0cc1eafd37 回读，31文件。真实既有六段普通水平直轨41.8m，696钢/476枕及紧固/232路基共1404→30代理（每段两轨头带三层路基），净减1374，车场固定2549→1175、全世界总21793→20419、活动14110→12736；原2313视觉零件/53批/403可视记录与70固定资源同。首版矿车存车相交位707步制动，恢复该整段原碰撞、不放宽；另加载模块实测1086非旧1219，未计減量，原支撑/道岔/踏板/井/双挡架同。
- 5063步两原生乘降全程各37.48m载人，轨迹一致、每版79224轮轨/13204车体检查；两侧60个轨头抽查命中，跨中缝后A228/B216步全着地，外轨69步均着地，脚底起伏变小符合游戏近似。0.665m/s障碍当步双车制动，743近站、781制动、548远距、8旧键通过。高档关自适应软件Web480×300各23帧，前106步共同输入状态，静止144000像素同，后续不同帧固定步截图不相同，未同相对齐。OFF743步非计时同、反向恢复853源101Web/17运行组件。
- 完整乘降首对整步P95 25.905→26.656ms，反序25.170→30.967、内层求解8.150→8.139、查询6.645→9.219；受测查询904124次各相同，近/远状态尾部不稳，减量不等于提速，保原96不合。未测设备GPU/Android、正式HOLD、新轨0m无APK。下一步核游戏化轮轨认证与必要动态障碍检查，不再做不产生时间收益的减量数字。

## 2026-12-27 · 13:39 M02-59 镜月北岸原车召回及可走路径原生/真实Web通过

- [65a911a6 报告](https://github.com/rrfdth2-sys/WindStars/blob/65a911a616959c96a37511c562692bf3d43236ae/checks/m02-59-call/README.md)，blob 6122a74dbc7f27e94eeb3f7b3f6c61c7f40df4a3 回读，27文件38反例。57合法冷档恢复35.179,3.460,−67.612，独立原版及候选先向西北绕再沿原引道稍偏西南C走法，10.047700m/280步全着地、距台心0.05046m；186→187步(37.367157,3.738731,−64.174583)→(37.411697,3.745943,−64.136452) 由原引道到原平台，法线0.995329→1，无离地。A/B另两走法仍HOLD，55档原58四接缝失败不覆盖；约89m南麓西端原路线备选。
- 四文件运行时差分 +167/−32行，仅镜月北岸原有效干站台可请求。沿用原车服务与AUTO动力，3.60m起车实际到86.363878m，82.763877896m/1833步/30.55模拟秒，最高3.10m/s，停稳确认才许可上车，原生2219步同求解、乘降各32步；车体形状中心偏差0.00412mm，五车二井7784、双挡架、0回退。25重复请求与占用、路权、湿地、故障拒绝；621步撤权/障碍实际制动，危险时不开放上车。仅查询时玩家与原车地形并集9–18块，结束释放，原地形未动。
- 同构建844×390 SwiftShader真实触摸，使用原生合法站台档（Web步行路径未重复），首次计时器中止保留，修正从输入开始采样后392帧2352步/9可信事件完整召车→停稳→上车→下车，329可比帧含304移动，轨迹对照原生最大XYZ差约0.0081mm；6旧键、另2服务不动。100Web反向恢复57完全一致；仅一站+C走法，未推全站或55档近路，未混综合108、不持久停车、不改正式图/冻结线/双挡架，Android/实体GPU未测、HOLD无APK、新轨0m。

## 2026-12-27 · 13:37 R8-108 综合103+57扩大试停区域实触PASS（未发布）

- [7310308a 报告](https://github.com/rrfdth2-sys/WindStars/blob/7310308a10c8249d77dec1e48e71d0f444754ebd/checks/unified-103-stop57-20261227/README.zh-CN.md)，blob c95ac2b81f78be41de7cbc9d39eee27f049b7ade 回读，27文件一致。合53/55后原103+57两源及1构建锁，854源、101Web、38开关55生效；保已交付105的435B诊断样式、70资源/原D游记末板/83/85/冻结图。反向撤销后854源101Web，加原诊断样式120运行项与已交付逐字节同。
- 单次844×390默认低/自适应软件Web，12可信触按40事件，567连续帧3402固定步/同求解；71.305626m提示减速，76.864801m建议制动（约3.09m/s），24步后78.093262m点击一次、80.030182m停稳，低于旧预筛0.729818m。下车62步实际轮廓净空117.24/118.43mm，3.077m水平探索/91接地样本，返35.44mm同车重登再倒−0.49107m/s，77.784751m邻段拒绝。顶部诊断五点可命中/复制隐藏，6旧键、106–314活跃、双挡架、5车2井、0全回退。29反例拒绝，22运动样点复算残差<1e−8。
- 仅一处触控实停，非真人成功率/全段授权；78.32–81.04m仅预筛，仍同会话与实时干地、双向净空/动体/步道检查。实际松前进到按制动12步；同松手24/36步预测80.531169/81.019657m、37步81.059770m越界（预测非实车）。自动助停可改善普通用户操作余量，但不能直接改车心或绕守卫。银岭/旧巡航/动态障碍未在本版重跑；原103/96留存、不混59、不再打包，Android/设备FPS未测、正式发布HOLD、新轨0m无APK。

## 2026-12-27 · 13:31 P0-106（归档105）远距车场查障合并HOLD

- [25d91a56 报告](https://github.com/rrfdth2-sys/WindStars/blob/25d91a56e9bc294d9b98e7ebcf82a819fcb716a1/checks/p0-local-20261224/105-yard-20261227/README.zh-CN.md)，blob 86d7f8915f1bdad4e03d7df560eb29b9770cbb5d 回读，三轮39文件。304逐格查障占联锁53.16%。实际480×300高档关自适应SwiftShader 36帧216步查询65664→520、全管线81615→16471，但大盒过滤2611件（1720钢、609枕、6外部网格），跨原生回调/网格复核仍耗时。
- Web查障500.3→514.0ms、联锁925.5→1025.3、保护1392.8→1570.3、物理2619→2702.6；整步5606.5→6085.4，P95 42.1→50.4ms。原生反序整步5817→5797.2（−0.34%），P95 39.82→40.10；全静止4264.6→5050.3，均不足支持提升；不归因所有共享负载波动。四帧576000像素零差、144矩阵/8旧键/原步同。707障碍故障、743近站召车及热侵入、2335飞行靠近逐步同，1825步进入96.88056m守卫当步恢复304检查；三次近站高档Web因其他任务占用未启动，原生证据不假称实际Web。逆撤853源101Web/启动器同96，保原候选。冻结基线、双挡架、新轨0m，无APK、Android与硬件FPS未测。下一步转换物理生成代理精简，不再盲目合查询。

## 2026-12-27 · 13:14 R8-107 原机复验连接HOLD

- 最新已交付103私人包（aa0fac12 记录）与原69/83测试指纹仅只读核对。指定 ASUS RX7700S 在连接时返回 offline，设备列表随后也确实离线。未运行本地命令、转存或启动任何程序；安全预检未执行、0帧，无最新GPU/FPS数据，不重复碰同一离线设备。原69/83硬件和103云软件结果分列，不能冒充最新独显。本轮无独立源码提交，状态总账记录即止；保现有包及所有AI/用户程序。

## 2026-12-27 · 13:12 R8-105 综合 R8-103 首访验收与私有试玩包交付

- [aa0fac12 报告](https://github.com/rrfdth2-sys/WindStars/blob/aa0fac1272d2d7ae25f59953a2c1ef319914a803/checks/unified-103-entry-20261227/README.zh-CN.md)，blob 0b1746aea23f05447b977c3bfd50fde66494eec3 回读，16文件/14反例。原103包空资料高画质自适应，从出生打开星图游记、六引导点实走27.540m、右键视角327px、风梳双岩已访1/6、结束导航。100样本54–647步，42可信事件、7按钮，106活动体，双挡架、5车2井无全量回退、6旧键保持。软件SwiftShader，不报硬件FPS；576×336内部362×211/844×390内部531×245。
- 同实际步行界面844×390诊断原文字6行、复制按钮错误5命中、交集472.81平方CSS像素，经两条435B CSS改为一行、未录制复制0命中、交集0；记录后复制5/5，A/B/A/B一致。未实际访问剪贴板、未重跑北环同地点；最终ZIP改index.html及校验/说明，30脚本/资源/17启动组件原样，解压123项及启动器验证、个人文件回读一致，封包后不再浏览器启动。
- WindStars-R8-103-Unified-D-Web-Private.zip 已经交付本人（17,861,967B，123项，SHA256 8a7ea2d12f26b22020f24a2f8d650f67bee22293908389b6e2626aea0f47409d），保原96与D/游记/末板/83/85、52/53/55；不混57/58，不覆盖原档。限定同会话安全干地返登、冷重载原车3.60m。用户收到独立附件及启动说明。Windows/实体GPU/Android实测未完成、正式发布HOLD，未签APK、主干冻结地图/双挡架保留、新轨0m。

## 2026-12-27 · 13:09 M02-58 北环冷读档→步行返站原生PASS

- [a59ec1dc 报告](https://github.com/rrfdth2-sys/WindStars/blob/a59ec1dcb0eecff7eb9a709d6aa270501b7c2c21/checks/m02-58-return/README.md)，blob d8992c6ddee06df6e17f94da0d741b8659fb5ff2 回读，18文件/70反例。[实走路线图](https://github.com/rrfdth2-sys/WindStars/blob/a59ec1dcb0eecff7eb9a709d6aa270501b7c2c21/checks/m02-58-return/route.svg) 依据逐步XYZ绘制。旧55/57两份实际合成离车档冷启动第6步误差0.044305/0.029317mm，初始各2/3步沉降。原车按原规则在银月南麓3.60m，不挪车。
- 实际步行89.355220m/87.864050m，1737/1737与1711/1711承托，四地形块，西北方向绕北环望湖站引道，再向西至银月南麓站台外侧，方位距离5→3→5m折东南上西端引道，东北走至可上车。两份原按钮入座并F下车各32步，可重新乘车，1837/1811完整固定步同求解，6旧键、五车二井7784、双挡架、0回退，八次仅隔离档写入。
- 最近镜月北岸站距5.47/6.93m但无可上车/召车入口；近站一次直切102/202步离地，四种引道接缝首次离地，侧切南麓捷径8步离地排除。只确认上述安全原生线路，未实测触控/Android/真实FPS，保持正式HOLD、无代码变化、无持久化车、无APK、新轨0m。

## 2026-12-27 · 13:00 P0-104 地表固定步呈现开销复核（HOLD）

- [bccdebad 报告](https://github.com/rrfdth2-sys/WindStars/blob/bccdebad36ed314b561183d7af50cb5aa4c36788/checks/p0-local-20261224/104-grass-20261227/README.zh-CN.md)，blob 05ea9b5cd4f458eb28d168872ba516e9cfb12d62 回读，34文件一致。唯一96基线，三趟480×300高档/关自适应SwiftShader真实入口。原216步5063.9ms，其中物理2198.1、步前保护1306.9、车场联锁978.8（88.54%），纯草/天空/鱼等视觉已逐帧执行，固定步鱼1.7、世界6.9ms，隐藏诊断197.7ms。
- 仅减少远处完全空闲车场中间诊断发布，末步保持原；216→36发布，197.7→116.7ms（−40.97%），全部216求解同，固定步总5063.9→5157.8（+1.85%），中位21.10→21.05、P95 38.90→40.20ms；整帧中位222.45→216.10，18/36配对变快、18变慢，仿真尾193.10→238.00ms，不确认稳定提升。轨迹5.840988m、144矩阵、8旧键相同，4帧576000像素转镜1点红通道差1，原因未分离，严格像素HOLD。
- 额外48步走1.284331m、6分层定位样例，23记录反例、24条件/3003累积器边界；完整撤回853源101Web与原96逐字节同，原始冻结基线/挡架保持。未实测各层、乘降、重载与GPU/Android，不合候选。下一阶段针对真正大头远处空闲车场联锁/保护中的重复非必要物理，只在完整游戏条件下确证才简化。

## 2026-12-27 · 12:50 R8-103 综合随停探索私测候选（真实Web北环PASS，高画质全游记/设备HOLD）

- [d9e8fafc 原始报告](https://github.com/rrfdth2-sys/WindStars/blob/d9e8fafcee780922d578826b7545ccf32719f7b6/checks/unified-101-stop55-20261227/README.zh-CN.md)，blob c221be9c112f6ed004ac7c4d9da7e11275cd999b 回读。101+原55（不混57/102），854源/101Web、38开关55生效，70资源17运行组件，逆向精确恢复101；保留D、游记、末板、83/85、原96。
- 北环原生2861步实停81.003952m、全程286步行着地、探索2.988470m、返28.897mm、倒行−1.022586m/s。实际844×390软件Web557帧3342步、14可信触按，实停80.884523m，2.975066m探索、返7.154mm同车重登、倒车−0.499116m/s，80.163297m拒绝；双弧121.693/122.598mm、6旧合成键保持，顶部诊断按钮重叠记录。另一Web282帧1691步三档控速/101帧自动返站、误差2.389cm，安全下车。
- 同源银岭原生5063步，1919着地、载人37.47858m，活动106无全量回退，8旧键同，与96/101逐步除计时外相同。新进程离车原位恢复0.0443mm，车按原规则回3.60m，跨会话返回站点未证，只同会话返登，建议回正常站再退出。
- 私有ZIP 17,863,034B/123项，SHA256 5d643dccf445aac2a7181126842628d8bc9aaf6a6fc2a83eb2eb42a59c1f26ae，两次编译压缩一致，只在隔离私有目录封存，尚未交付。解压入口高画质空档出生PASS，首截图55秒超时，星图/游记操作NOT RUN；窗口576×336软件自适应437×255。禁止把云软件视作真实FPS；本轮Windows/Android/设备GPU、正式发布HOLD，不签APK，B25/G/主干/双挡架不动，新轨0m。

## 2026-12-27 · 12:42 M02-57 北环试停区扩展及手动制动提示原生PASS（Web/发布HOLD）

- [275d8b36 报告](https://github.com/rrfdth2-sys/WindStars/blob/275d8b363d0c0fbdac9fcae68dc559fcd7050e29/checks/m02-57-69/README.md) blob28f3dbd20962fd5e62c11a0393d052c6323a0269回读，28文件一致。21次真实停车、45位置、4478步；78.304625–81.016651m的10同块样点36段双向通过、最小边栏101.001mm、足迹中心偏差≤70.770mm、左前16步道段通过。其他区候选不合格。私测55仅2文件差分，原80.76–81.04m预筛扩为78.32–81.04m（2.72m vs0.28m），保真实九块地形、完整足迹、原1.36m接近/18cm返登/10mm连续扫掠、原动画0.40m、天气动态、停稳独占及额外实时16段往返步道检查。提示减速/建议制动都不改车速/车位/控制权。
- 原生三轮10748步。79.487710m实际一次制动（建议后约0.30s）停稳，跨栏→286步2.990445m探索→28.45mm返登→倒车−1.23374m/s，实际双向113.051/114.227mm，天气途中撤销48步退回。原81.003952m/80.884515m及新区78.413597m也实际乘降成功（旧56点差0.0078mm），77.840505/77.661089两实停拒绝跨块；旧6合成键、5车2井、双挡架保持无全量回退。60单独规划检查、34审计反例；制动时机余量复算旧56七次微调0→3可能进入预筛，不构成现场许可。
- 57 Web仅构建/清单，OFF100Web同53；未测新触控、真机、跨会话车辆驻留或第二独立地理区域，不冒称全段授权。原D/96/101/55保留，不提前混入103，未改正式图/轨道/冻结范围/主干/PR1–6，NO-GO新轨0m、无APK。另需验证冷启动干地能否真实步行回普通可乘车站，避免误解持久留车。

## 2026-12-27 · 12:31 P0-102（归档99）塔架同帧独立视觉门PASS（整帧独立反射/性能/合流HOLD）

- [084639f3 报告](https://github.com/rrfdth2-sys/WindStars/blob/084639f36beb5f6be07172633114156ae561ead6/checks/p0-local-20261224/99-sameframe-20261227/README.zh-CN.md) blob6fe585d0d51ee426cfb526b5c191334f89e922e3回读、30文件一致。真实原入口7视角20通道同一仿真帧内A1/B/A2，42原固定步，无改变源。全场22993→21794（−5.21%混合视角），26643951三角不变；展开对象/几何/材质/透明/矩阵和机构三对同。主/阴影/高画质调色合计18255872像素位置三对零差；4反射655360像素中A1/B19、A1/A2 23、B/A2 11差点，最大RGB 1/255，alpha0差，B/A2差点全在井塔投影外。原独立69 A/A反射10/0/7差点在塔架绘制前已发生。合理游戏质量逐通道独立PASS，不声称完整机位逐像素。
- 三主画面共用末次A反射，B独立反射再整帧合成未同帧验证；无塔件右转跨启动主图hash不同、差量未知，保留。诊断井口/井内非实走。ABBA BAAB每侧4帧软件render中位89.75→86.75ms，整帧234.75→245.15、仿真133.05→151.95，未证稳定性能/独显或Android。本轮正式综合接入仍HOLD，不将该局部视觉门视为交付条件全通过。
- 38反例、原69 849源/100Web/启动器复核，未改69/96/地图/碰撞/双挡架/B25/G/主干/PR1–6，新轨0m、无APK。后续可在已合流综合版候选真实反射合成及实际硬件测试前审查，不重复同一微合批。

## 2026-12-27 · 12:22 R8-101 综合96+52/53调速及巡航触控回归通过（独立候选，发布HOLD）

- [2b926ea8 报告](https://github.com/rrfdth2-sys/WindStars/blob/2b926ea81e83a303e643e41a4e817d76befdd7c5/checks/unified-96-speed53-20261227/README.zh-CN.md) blob4a6a41e4239fca848ca3ece43b78035aa33a6f91回读，29文件逐一一致。96 853源上独立改5项（速度辅助、乘车面板、私有构建入口、CSS、M04锁），36→37开关、53→54实际值，原83/85/D/游记单挂载/末板、70固定资源D保留，101Web85同、14仅引用变，17运行件同；TS/30存储+6拒读通过；逆撤853/101逐字节同96（关开关不能单独撤CSS，锁拒绝）。
- 同候选576×336及844×390真实低画质软件触摸共912帧5444步、345 AUTO、6旧键两次不变。0.50档0.48966；1.80档1.78332/1.79969；3.10档2.58077/2.59248，2.60限速，127动力帧未超限。真实站外拒下车、站名5/5、自动返站3.62172/3.62217m和落地；窄屏另通过暂停96步、恢复/取消而未赴北环全程；切屏后返站3.62298m、正常下车及2.90mm回算。性能浮层不误触，窄屏同时编辑地图仍1/5，有一次下车后六步缺口，非驾驶段。另两车/双挡架保留、无全域唤醒。未测硬件或跨井/全网高画质驾乘。
- 同853源银岭原生5063步、1919步行贴地、37.47858m载人/18.73929m空召、2194步封门、106活跃全程、8旧键保护、末板顶面支撑。95输入/13按钮，除计时外与96 B1逐步同，11反例拒绝。原96高画质Web往返与此候选原生不合称同版本Web银岭全程；保已交付96，未重新发包、未混55/56/90/99，正式图/B25/G/主干/PR1–6/双挡架/NO-GO新轨0m、无APK。

## 2026-12-27 · 12:14 M02-56 同一私测编译物横屏停靠探索与返登PASS（发布HOLD）

- [396a0e4 报告](https://github.com/rrfdth2-sys/WindStars/blob/396a0e4858dd53f431fe32ac31b8f23a57bc78cb/checks/m02-56-69/README.md) blob11b8a054a1f367c092807efc0670133ff7b09b90回读，18文件一致。准确55私测850源/36开关/100Web原样，原53关闭和69可回退。实际844×390 Chromium158 SwiftShader默认低、自适应和走时开启，14可信按下/46触摸事件。第一趟478帧七次微调未停进区间，81.065009m拒绝，第二趟按真实刹车滑行提前松手，2216步80.884523m停稳、2258/2264触下车、2324/2366接地，探索最远2.974869m（水平2.909），返登落点偏差49.57mm、2966/2972原车上车、3032坐稳/3188倒车−0.49959m/s。相邻80.032597m再停车拒下。车从2216–3116始终停稳同位。两方向实际采样及原弧复算121.693/121.728mm净空（非逐步导出全124姿态），原10mm守卫仍运行。
- 同一次563连续帧3374固定步/求解，95探索采样皆着地，108地面采样中67帧远处上车按钮隐藏，5车2井/7784归属检查/双挡架不动、无全量回退/阻断/上下文丢失、6合成旧键逐阶段同，落盘8块旧键零覆盖删除，14反例拒绝记录篡改。5截图私有，仅hash入库；顶部诊断按钮竖排拥挤未挡本次摇杆。高画质短测因为共享负载三个窗口不安全，未启动；实体手机/Android/真实FPS未测。
- 仅验证当前实际停车点和同一会话（另55原生81.003952m），不承诺整段任意位置或跨会话原车辆驻留。原地图/正式版本/主干/PR1–6/B25/G/双挡架冻结，新轨0m无APK，生产HOLD。下一阶段复用安全评估探索第二个真实可下车区域及可操作停车引导，不强开未扫描地形。

## 2026-12-27 · 12:03 P0-99（归档98）固定井塔连续短件实例化（绘制下降，发布HOLD）

- [891ca5f 验收](https://github.com/rrfdth2-sys/WindStars/blob/891ca5fe0847d16efd8147cabe43cb54978698c9/checks/p0-local-20261224/98-tower-20261227/README.zh-CN.md) blob7660e73386edb3a76f37e106b3f83a529b881270回读，48文件一致。原274固定箱体逐相机，262短件、12长件保原路，连续同材质/8m组、最多12件，原位置/模型视图/法线矩阵uniform精确、动平台门配重缆绳不混。CPU 36相机/6301件次，4391件次1094批；独立GLES顶点2,371,140值逐位同，29通道18,595,840像素零差（非完整世界），三角75612同。装配325碰撞参数/9模拟姿态20保护原路径，纯渲染。
- 真实原入口11对视角，34330→32266（−6.01%混合视角），三角44979045均同；Q1草原4519→4261，塔架主274→146/反274→144，主2258→2130、反2098→1968、影163同，转出0均同。高画质井口/井内诊断792→596、550→421、736→545，非玩家实际到达。主11/影11/反2摘要同，另6反射摘要不同，原独立A/A反射亦6/8漂移，全场19目标绘制顺序摘要不同（无塔架转出也差），完整像素量未知。软件render中位80.6→62.6ms，均237.636→265.327ms，不报独显FPS。A2限时未跑，无法证明全图等价。
- OFF与逆撤100Web逐字节还原，临时测试后原69重新核对。发布HOLD，正式图/碰撞/双挡架/B25/G/主干/PR1–6/new轨0m未改，无APK。下一阶段只针对候选同帧冻结场景的开关对照，核实反射漂移与全场绘制语义，避免重复盲试或降画质。

## 2026-12-27 · 11:56 R8-100 Radeon只读安全预检（未启动，硬件FPS NOT RUN）

- [2441b9f 预检](https://github.com/rrfdth2-sys/WindStars/blob/2441b9f3d21e656bc222416e70fecbe0d82baaa0/checks/p0-local-20261224/96-rx7700s-preflight-20261227-0353/README.zh-CN.md) blobaa5f8344dd31e62b6a9381fec789e296a2129376回读。接电、空闲7875.687–7877.687秒、内存6.310–6.374GiB、CPU5.42–10.77%，251有效GPU引擎计数每样；其他3D微量0.0069–0.0390%、部分来源未知0.0250–0.2343%，未达到此次GPU无其他活动的要求（不能据此判断RX7700S忙）。本机未找到准确96 ZIP，未下载/解压/启动或重测；0帧，FPS无数据。
- 原69/83压缩件和已有bench83/trip86/align83等摘要核验。实际96硬件、Windows实际启动、屏显/Android均未测；原69与96整包差异不限单一优化。用户原程序/AI/设置/资料未动，无APK或冻结范围更改。后续待安全且有新包才真测，不因已知微量3D判定繁忙或伪造性能。

## 2026-12-27 · 11:50 R8-98 综合性能Web全程核验与独立候选交付（发布HOLD）

- [dca78673 报告](https://github.com/rrfdth2-sys/WindStars/blob/dca786730f968879a06f839a26b68c697d42f74e/checks/unified-96-exit-20261227/README.zh-CN.md) blobcff9d4b77426f291a74c8ff9ebc099d2d0bb0e11回读，23文件回读，853源码/101Web/17启动件/36开关及53有效值核对，原合流和原生不改。实际独立自动V2步行回放：落差0.139072m触先前竖速−8.34434、预测半边42.66876m，人物覆盖盒触首挡架保护区。直接897 + 同格161静态体共1058新增，原106→1164；直接覆盖下一步恢复，6m余量+1.5秒保留/0.25s检查后331步完全回到原14组106，后299步不新增。932格/527组/44覆盖盒，独立成员与几何交叉，319网格按登记界、非重建每三角。局部真安全冗余，非失支或错误全量，不强钳106。
- 连续同高画质Web480×300 SwiftShader，11可信按钮，载人去回37.47858m、367封门帧全106；4104安全收板，4248保护唤醒、4266读1164、4337面板隐藏、4351原106完全恢复，4422站外14.321m、4578静置，4656仍106。552步地形射线支持，772采样仅18原固定106失败均为该轮局部扩张，4632固定步/求解、180步行帧无离地攀爬、全量0/页面错0/8旧合成键0变化。保存重载站立、面板隐藏、106、偏差3.338mm；原失败记录不删，30反例拒绝伪造回收或改失败。不是实机FPS。
- 私有候选 WindStars-R8-96-Unified-D-Web-Candidate.zip 17,854,820B、123成员，SHA256 9fc59fc08a39fe63417d9c412c45869ffe948cc1406ecb89de9f50862196d356；已从私人Library回取ZIP及SHA逐字节/CRC复核，用户附件已发。新目录用Node22/24+Chrome/Edge，双击Start-WindStars.cmd，--verify预期OK101 c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a；独立资料目录，无玩家档，原D不动。实际Windows/macOS/独显/Android未测，正式发布HOLD，不含M02-53/55或90/99试验。冻结主干/PR1–6/正式图/B25/G/双挡架、新轨0m、无APK。

## 2026-12-27 · 11:46 M02-55 北环 non-station 私测停车探索返登原生PASS，Web/发布HOLD

- [c1a00c28 报告](https://github.com/rrfdth2-sys/WindStars/blob/c1a00c286ccb5b17ad94a1e1732b1428e200009b/checks/m02-55-69/README.md) blob4b2f4c9c48c4632ae2957e42e2084249c4bd9493回读，三阶段回读。原53独立开关WS_M02_PRIVATE_DRY_GROUND=1，只北环原矿车feeder.4、80.76–81.04m预筛非全段许可、手动停稳独占、九分块/33支撑/整盘足迹/天气水/十毫米余量。实际停车81.003952m，直线抬升0.40m抛物线36步，横距3.15m、地面(36.34271,3.49549,-66.67441)，距原接近点1.154m；原半径0.30m圆盘相对中心最大偏差70.77mm（全幅141.539mm非同指标），10mm守卫和0.287m扫掠胶囊保留，实际下车/返登最小122.115/123.390mm。原3.365m 0.20m弧仍失败；0.34m弧几何可达90.721mm，未实际选用。
- 2861原生步/求解，正常停车→下车62步→286步步行最远2.99m→返回28.90mm→重登62步→继续车行−1.02259m/s；湿地拒绝、干燥撤销第25步后48步退回、近/远停点与运行中拒绝。172姿态采样91612蒙皮顶点在栏沿侧板内0（非所有插值时刻），双挡架/5车2井/7784归属无回退、6旧键不变；新进程地面恢复误差0.0443mm，原车按原规则回始发站，不能隔空重登，同会话停车回乘有效。障碍运动独立夹具，双侧长期封死仍等待安全退路，非强制移动。
- 原入口844×390默认自适应软件Web 344帧2064步，真实上车/驾驶/站外拒绝/停77.34454m，限时未至合格点、未完成跨栏往返，6键落盘零覆盖删除，未测手机/Android/真机FPS。OFF100Web同原53，70固定资源/17运行文件同。未改正式地图、原站台/物理/B25/G/主干/PR1–6/双挡架，新轨0m无APK。正式开放HOLD，下一步只补同候选真实横屏触控完整流程、不扩任意区间。

## 2026-12-27 · 11:32 P0-97（归档96）跨层遮挡真实测量HOLD（没有生产裁剪）

- [6718e58 报告](https://github.com/rrfdth2-sys/WindStars/blob/6718e587fc8151fc0d2213e876f1d6ae92705921/checks/p0-local-20261224/96-occlusion-20261227/README.zh-CN.md) blob5d6c066990c1a0b1beea60712e312312b1b71a13回读、52文件一致。原69草原实际4519绘制涵主2258、反2098、影163；固定塔架274+274及下层固定结构42+42共632次零样本，仅298次完整地形覆盖，334次未证；13,660诊断查询在当前回调内0就绪。主相机隐藏下层路基反射可见、井内立刻恢复，绝不可玩家层级/上帧盲裁。
- 排除井筒/阴影/动态/混合/透明等，9实际游戏视角294/36754离线量上限0.80%，实时省0次；22对58目标47,153,152像素是同69带/不带诊断，主5、反32差（单通道最大1），影0差；原版A/A反射自身漂移。35反例通过、实际原849源/100Web未改，三轮结束HOLD、不上线。未测实体FPS/Android、无APK，冻结红线不动。
- 下一阶段可复用实际塔架274固定箱体（每相机），与移动平台/门/配重/缆绳严格分离，检验是否原几何材质完全兼容空间同批；不因遮挡猜测弃掉可见组，不重做矿灯和旧支撑批绘。

## 2026-12-27 · 11:19 R8-96 综合D/游记/末板接83/85隔离实验原生PASS，Web部分HOLD

- [05e8473 验收](https://github.com/rrfdth2-sys/WindStars/blob/05e8473d12b4aa2847942757a2fe05217e09a085/checks/unified-69-8385-20261227/README.zh-CN.md) bloba2b0e3433287efb03d38b2850edb7c5f477a0530回读，27文件回读。原852源上按共享fixture互不覆盖的hunk顺序应用83/85，8改1增+1隔离构建工具，843源同，34→36开关、有效实际VITE51→53，M04/游记/D/83/85各一次挂载，70固定资源、101Web中82同、30存储+6拒读通过；实物逆撤852源/101Web逐字节原样。未混90/95/54。
- 原完整候选三趟10791步，各1919/1919着地，5063步同程A/B除active/fallback/fullIndexes及计时外逐行同；37.478580m载人、空召累计56.217870m、座随误差0；踏板0.166m拒收/0.875m安全收板，末板、8旧键、双挡架、5车2井、8,782目标写入检查保持。正常全量3475步→0，活跃106，索引4254→200；真实未知第17附件1685步保护7784，去除后8步仍保守。共享云单对固定步载人中位61.0977→20.6194ms（−66.25%），p95 104.0379→35.1274ms；空召36.9532→13.4457ms，全主趟37.3169→17.0618ms。非独显FPS，峰值仍144.2866ms。
- 同候选高画质480×300 SwiftShader实际入口707帧/4241求解/11可信点击，完成37.478580m往返、起身、踏板拒收、安全收板，4205步前692帧始终106/无异常。4283步下坡后1164活动/4异常，4295仍1164/6异常、面板未隐藏、严格106失败，限时退出2。无全量7784、页面错误，须复核区域扩张真实成员与回落，不将合法近区唤醒误判或强行固定106；Web尾段/实体FPS/Android未证。保留原交付包，正式发布HOLD，不签发APK、不改地图、主干、PR1–6/B25/G/双挡架，新轨0m。

## 2026-12-27 · 11:16 M02-54 原地表沿线安全下车勘测（HOLD，现有轨迹不足）

- [1a80d9a3 报告](https://github.com/rrfdth2-sys/WindStars/blob/1a80d9a3be9473ab73b6d6ccc2704fabdddf325a/checks/m02-54-69/README.md) blobec17a4ec97517c7b0b3f1c2f05a63d4fb856fc12回读，11文件逐一回读，原53 849源/100Web未改。三地表段筛163807位置、89.37635m连续区间复算，2030083细分节点无未决；原0.20m乘降曲线、完整足迹及接近包络同时成立时理论栏净空<6.320mm，距10mm要求缺3.680–3.695mm（只必要条件扩展诊断，非无限全图）。真实停车北环81.00395m，候选(36.47585,3.54596,−66.84323)原干地，足迹极差70.77mm、法线Y0.97319、5条3.2m双向通道几何通过；下车第2/返登第7连续扫掠净空5.713mm，差约4.29mm，且超原站台落脚中心范围，未放行。
- 3352原生步求解同数，运行/冲突与五次站外静止拒绝、同车正常再启动，另两车未动。原入口844×390软件Web 246帧/1476步/27可信触摸事件，两处站外停稳仍载人、随后重启，6合成键无删无覆盖，无全量回退。未在非站点实际下车探索/返登、未测井内输入/真机/Android。原有站点许可保持、无轨道/地图/实体修改。
- 下一步可按实际北环干地研究跨栏动画的合法小幅路径抬升/落点，保持真实双向全扫掠、足迹和净空门槛，不凭4mm差值降低判定。仅独立私测原既有路线，所有冻结红线、双挡架、主干、PR1–6/新轨0m/无APK保留。

## 2026-12-27 · 11:05 P0-95（归档91）独立矿灯静态合批（绘制减少，严格等价HOLD）

- [9a8f5c2 报告](https://github.com/rrfdth2-sys/WindStars/blob/9a8f5c241759f1c6398e76f536cbdc8de3444dc2/checks/p0-local-20261224/91-render-20261227/README.zh-CN.md) blobe7cca21016031cbc96f4393b8b1897eeb37a3482回读，38文件回读。原69 Q1草原固定地下矿灯主/反射各96 draw/1150实例，隔离同来源空间合批变38/32，整帧主2258→2200、反2098→2034、影163不变，4519→4397（−122/2.70%），13对合计47616→46640（−2.05%），三角60969333完全相同。24通道2688视锥独立复算、近景B82深度样本和A逻辑或吻合，214 CPU场景/19失效保守回退，关及逆撤100Web、849源全同。
- 37目标图/28,930,048像素，主2、反32有差，单通道最大1，阴影0差；全场矩阵/材质/顺序摘要不一致，原版重跑亦漂移，不能判候选像素等价。14正常间隔软件渲染均值282.13→202.37ms，物理也明显波动，单对无隔离不报独显收益。严格验收退出2，HOLD保原69，三次启动完成。无正式图/冻结/双挡架/主干/PR1–6改动，新轨0m、无APK。下一阶段重点研究更大范围地下组在地表相机/反射可证被遮挡时的保守提交裁剪，而非微合批或降低画质。

## 2026-12-27 · 10:48 R8-94 统一69原生完整银岭乘降和载人往返PASS，性能HOLD

- [d6a0a790 报告](https://github.com/rrfdth2-sys/WindStars/blob/d6a0a790fc059133b1f5b5c77279e8f315257f18/checks/unified-69-native-20261227/README.zh-CN.md) blobd06152eecc0589ba51c511522a238788958ce4d2回读，22文件及进度回读、原852源/123ZIP/101Web/34选项/原D核验、26反例拒绝。三趟2864+5063+2864=10791步，均1919/1919步行着地；末板上下行连续4步真实顶面支撑，旧21离地/1攀爬未复现，末板0.365m/0.125m/1.45m。停站两趟去测距后2864步逐行同，往返前1588步同。
- 实际车内/踏板占用拒收，站台侧0.166139m仍拒，安全0.874946m收板，重新放板上车再下、0.900937m收板；末坡站外着地、主动跳跃后复落地和8个合成旧键通过，同进程正常存读位置0误差，新进程车站重载未测。原车载人37.478580m往返、加召车56.217870m，座位随车误差0、东端锁止/返站解锁，原轨安全和双挡架保持。
- 封门第1589步new-attachment唤醒7784，自此3475步全量保护，即使guardFallbacks计数0仍HOLD。独立原生数据不拼接原Web1716步，未测浏览器离车收尾、硬件FPS/Android。原交付包原样，不合独立HOLD性能方案到交付；下一阶段另开综合+85隔离实验，不能混淆69/D已验与85性能。正式图/冻结/双挡架/主干/PR1–6不动，新轨0m，无APK。

## 2026-12-27 · 10:46 M02-53 调速到自动巡航、返站下车触控PASS（独立候选，发布HOLD）

- [a3667081 报告](https://github.com/rrfdth2-sys/WindStars/blob/a366708190e1d0d9b4f37f28bec43750bb842c18/checks/m02-53-69/README.md) blobf28bf7a12bc13c02237c6417e28c32fc1772e5db 回读，17文件逐一一致。原52 576×336真实站名中心被性能层19（乘车层7）截获，站名五点仅1可点，诊断触发、自动0帧。独立CSS +1771B，hidden速度标签不留50px、矮横屏诊断上移、保功能，29 JS归一引用全同，70资源17运行时不变，原69/52及各100Web重核。
- 修复后窄屏5/5站名命中，手动实速1.78330，制动站外拒下车；自动返站至3.62309m、暂停96步同4.91275m、恢复及取消。844×390同会话返站3.62313m，2028步落脚L0原站台、回算2.90mm；独立宽屏默认质量175帧含48自动、1049步无缺口，返站959步、1025步下车。返程最低−1.24533m/s，自动/暂停滑杆锁定；6合成键无删无覆盖，两其他车、双挡架、联锁全保无全量回退。三次共658采样，诊断齿轮、12步行/技能控件各5点可命中（非实际施放），窄屏选站与巡航编辑同时开时地图1/5仍局部挡；诊断旁有真实采样缺口保留。未测全网跨井/Android/硬件FPS/旧完整现场。
- [ccb6bd8 路肩审计](https://github.com/rrfdth2-sys/WindStars/commit/ccb6bd8f50a9a7dab2967d13f3f9ef1cd79c7d76)：原第一段41.08335m，155断面310侧、412顶面三角匹配，实际单侧0.46494–0.46506m<站立0.60m及乘降0.574m，中心310/310命中但外移0.30m承托0/310，故该路基独立不能下车。原相邻真实干地仍须全足迹/净空/8段扫掠和返登核实。未改物理、地图或路权，B25/G/正式图/PR1–6/NO-GO双挡架冻结，新轨0m、无APK。

## 2026-12-27 · 10:36 P0-93（归档90）起身禁用胶囊移出重复登记（原生改善，HOLD）

- [07acb14 报告](https://github.com/rrfdth2-sys/WindStars/blob/07acb14af4741b317124b89bd106374126cbfc90/checks/p0-local-20261224/90-r8-stand/README.zh-CN.md) blob928f3e3c6d5885be799c4c2e083bbb28d9a4f488回读，26项文件回读，85上仅两文件差分。经同一底层集合和全树完成确认禁用胶囊确实不在树中，仅正常返站起身期间免25次重复登记，保所有1675查询、26求解和必要实体。26步全树27→2、建树434.42→40.96ms、墙钟均50.45→22.07ms（非隔离负载单对）；诊断配对35.19→27.80且最大值115.66→180.04，收板后两组均变慢，整体HOLD。
- 3610步+9是32m地形网格换列（加25撤16），35树石圆柱唯一归属，未删；原车14盒+凸包必要承托保留。原生各3883步，除全树累计外52字段逐步一致，56.217870m/79,224头检查/13,204形状、8合成键、106/7784近区保持，恢复至收板后267步连续承托无负间隙，保存真实写盘NOT RUN。障碍负例两版拒绝穿透，但3618触发全域7784，原失败断言保留；不宣称异常回退已解决。
- 生产Web同入口Q1 720p SwiftShader到2232步去程，366帧/1752客车观察步、5可信点击、106活跃、门/乘坐/8合成键通过；末帧截图超时，返站/起身/安全收板Web未测，不能报严格配对画质、FPS或Android。逆补丁100Web/启动器全同85，69/83/85保留，正式图/冻结/主干/PR1–6/双挡架未改，新轨0m、无APK。

## 2026-12-27 · 10:19 R8-92 统一包同一高画质生产Web银岭乘降续验（PARTIAL）

- [bb314c7 实测](https://github.com/rrfdth2-sys/WindStars/blob/bb314c7284b1b66c797d8970d81a5370f4366ae3/checks/unified-69-20261227/README.zh-CN.md) blobed14224d13dfb4df98baac9f7c87b61f93239fda回读。原交付ZIP SHA相同、123逐字节原样，原849源再生合成站外V2，入场8键一致。高画质480×300 Chromium158 SwiftShader 1只低优先浏览器，17顺序节点：24步站外接地/面板隐藏，474步合法召车，1182停稳18.73929m，1200开门放板，1398过道，1416车内拒收，1512窗座，1626观景/空格仍坐且动作队列0，1674起身胶囊恢复接地，1716返回车门。尚缺踏板占用拒收、走上末板、安全收板/出站及结束8键，严格回执不足退出2。
- 02:09启动云可用内存9078MiB、盘4655MiB；后段另一浏览器共享负载，按限时02:17:30停止，未干预其他任务。小视口诊断遮挡部分提示，乘降按钮仍可见；常规视口未测。不改原ZIP或游戏/地图，未重发包，正式图/B25/G/双挡架/PR1–6冻结新轨0m、不发APK；草原连续至银岭、载人返程、Windows/Android硬件FPS仍NOT RUN。保留旧69与综合D候选，未把独立M02-50收口冒充同包。

## 2026-12-27 · 10:16 M02-52 地表自由调速真实触控通过（自动接管/正式发布HOLD）

- [7c08a54 实测](https://github.com/rrfdth2-sys/WindStars/blob/7c08a54bd8fb9531eeaf6c0e9adc1eb6b6c3d28a/checks/m02-52-69/README.md) blob87131f30cebb5f5d321b9750ec62e39587aa6f51回读，23文件确认，额外补充未确认不作提交。仅独立69银月南麓地表手动客车，复用原控制器/滑杆/限速：0.50–3.10m/s、0.10递增27档，可信4次滑动16指针/16 range输入，低中高实速0.49015、1.78708、2.59191m/s（高档限2.60），倒车−1.24239限1.25。0.50拖动本身不发车，滑行、制动、重启、反向等待、站外拒绝下车检查通过。304手动帧1824步，133动力指令、283滑杆可用；全段474采样454乘坐帧，6合成旧键不变，额外2候选键，65骨28动画，5车2升降机/7784受管、双挡架保留，未全量回退。
- 原生空档4128步296.72565m正常进站，合成候选正常读档误差0.03195mm。软件Web第三轮576×336低画质，未证实体FPS，非高画质全段。窄屏1854步选站时灰滑杆与性能浮层遮挡触点，自动帧0，至2880步未动，保留非零退出/观测缺口，自动接管、返站下车未证。三次尝试结束；下轮核实真实最上层触点/最小布局，短自动返站复验。
- 关闭100Web字节同，原846源未变、17运行部件同、86Web同、13仅引用变化，主体只增加m02-dual-entry 2697B；原物理、地图、井/升降、自动路径未改。边界离线12拒生成/14拒输入等，仅不替代真实验收。任意位置乘降仅审计，未放开；下一步单一实际路肩可站与净空条件保留8扫掠及末端检查，排除井/道岔/水域/无承托和NO-GO。旧完整现场未取回，Android/Windows/实体FPS、全网贯通未测，正式地图/冻结基线/PR1–6不动，双挡架保留，新轨0m、无APK。

## 2026-12-27 · 10:05 P0-91（归档编号89）已有85解决正常离车持续全域激活（原生PASS，发布HOLD）

- [304b64c 原始报告](https://github.com/rrfdth2-sys/WindStars/blob/304b64c88fd34e3a2af8d7ce94952da23e6025e4/checks/p0-local-20261224/89-r8-exit/README.zh-CN.md) blob678997f58f553c96f52af694cdd72690dbd4e9a8回读，15项逐一回读。无需新增产品补丁，两臂完整地图原生各5007步56.217870m，34状态/输入/联锁逐步精确一致，8旧键不变、13,204形状检查与79,224车头检查同。83封门new-attachment全量恢复7784，正常返站收板实际客车1件仍登记15；85合法封门/退场登记恢复1，始终106活跃、无全量回退。
- 收板84步全树85→2，240步241→5，离站314步15.764m全着地且建树314→5，站外120步120→2，再次放/收板84步85→2。两版收板至站外连续674步承托；旧上坡21步离地每次仍相同（并非M02-50）。85起身26步全树27，3610步新增9件；剩余起身支撑与登记真实审计，不猜具体调用、不弱化守卫。二次空召按钮不可用，仅实际再放/收板，不冒充召车。
- 两版原入口Q1 SwiftShader共同133帧、相同画面计数与物理状态，限时均只在空召，未完成Web载人/返站/离车，Radeon/Android未测；原急停六故障归档复核非本轮新测试。原69/83/85均保留，正式地图、双挡架、冻结范围、主干与PR1–6未动，新轨0m、无APK。审批拒绝的私有包转存不重试。

## 2026-12-27 · 09:48 R8-90 精确69合流角色D、游记、银岭末板（独立Web候选交付，完整乘降HOLD）

- [ff12fa22 回执](https://github.com/rrfdth2-sys/WindStars/blob/ff12fa2238238fc9f6d805095eda5c2d16fe1ac2/checks/unified-69-20261227/README.zh-CN.md) blob47ae3db41806d812510e48111ceafa24f37fd872回读。原69 849源/34设置，七项游记、两动作文本、D私有模型、银岭最后一斜板；开启852源/101 Web，关闭/逆撤100 Web及收据全同，69个非角色固定资源原样。14错误组合/双挂载拒绝/TS校验，30档隔离+6入口拒绝；人物65骨28动画169202三角面，原输入225/233/245/250ms。碰撞21792件中21791静态摘要同，唯一斜板外缘降0.125m、宽1.45m深0.365m，1414刚体摘要同，启用近区7784中106活跃。8合成键不变（模块）。
- 原生新候选9689步698.37m、三景、两次回营，79轨迹同07，1611站立通过、出生落稳后无离地误攀碰壁涉水，近区106–1181、1075唤醒及回收、0全量回退；独立V2回读0.357mm。交付ZIP精确取回高画质960×540软件Web空档468步/78采样，真实触控6次和键鼠，慢走/跑/冲刺/跳/落地/转镜，跳高采样2.3133m、游记0/6→1/6。银岭首轮第30渲染采样Target crashed，重连后同ZIP站外第54步接地、旧键及召车禁止守卫通过，完整乘降与丢失原生站台回执均未证（HOLD）；非端到端贯通或FPS证明。
- 私有交付 WindStars-R8-69-Unified-D-Web.zip 17,845,093B/123条目，取回SHA256 1c683e91ae54856b1be498bf55a78f8f81bdbdf0e41b8ae08d40abb94a042dfe。用户已收独立包：新目录解压，Node22/24 与 Edge/Chrome，Start-WindStars.cmd；数据另存，回退关闭启动原69。正式发布、Android、实机FPS、全套铁路贯通NOT RUN。不含83/85/88/F HOLD，不改主分支、PR1–6、G/B25/正式图、双挡架保留，新轨0m、未发APK。

## 2026-12-27 · 09:45 M02-51/M04-08 当前69原矿车升井与既有巡航（PARTIAL）

- [e7a08068 最终报告](https://github.com/rrfdth2-sys/WindStars/blob/e7a080684cae0140ce2303fbf8eca0f9c84b19df/checks/m04-08-69/README.md) blob5f84bf8e2990e0bc6515983c381daeef03b05bed回读。18项回读、未改游戏源，复用69/M04-07开启同构建。空档原生5868步439.76m至潮汐廊，生命100，含出生5离地；站台原车随玩家上升58.43519m/3019移动步，井台移动开门/带销/缺员均0，出井制动1.14545→0m/s，最后完整原收据第5677步、后控制台10500步车位133.94766m。云断线，岩台北站/晒染坡/回乘/下井/潮汐返站未证，严格返程校验退出2。重连核849原源、100 Web、852候选源，原私有现场与两项历史锁定对象不在本次恢复包内。未以旧06补齐。
- Web 高画质960×540 SwiftShader由本轮正常生成档副本恢复，真实触控+W/S/F、反向锁岔和原站返/下车1182步，非站下车拒绝，106受管活跃、保护0，6合成旧键不变。地面银月南麓—北环望湖独立原生自动往返7563步（上车至落地3435步），暂停/60步停稳/恢复/80步自动折返、回站偏差约2.34cm，前进最高3.10、后退1.25m/s；巡航原始日志断线未取回，仅当时控制台摘录，非完整原始逐步轨迹。未开启自由调速滑杆、跨井自动巡航、任意安全区间乘降，需独立补实测。高画质Web非整条跨井长程；Windows/Android帧率未测。三服务独立，双挡架/NO-GO保留，正式图/冻结基线/PR1–6不动，新轨0m、无APK。

## 2026-12-27 · 09:36 P0-86 最终收口（三组，首组有效；其余 HOLD / NOT RUN）

- [d45d50a 最终报告](https://github.com/rrfdth2-sys/WindStars/blob/d45d50a1dd3fe459b3bfb22dcbce9a7634096970/checks/p0-local-20261224/86-full83-rx7700s-20261227/README.zh-CN.md) blob0e82a5ae2d2b94bba06318c077306ced162ff3b8 与 [第二组原始未通过记录](https://github.com/rrfdth2-sys/WindStars/blob/d45d50a1dd3fe459b3bfb22dcbce9a7634096970/checks/p0-local-20261224/86-full83-rx7700s-20261227/REJECTED.zh-CN.md) bloba63b82308bbae39f55c98cc08a5b2666c125e3a1 回读。首组空召与载人见下条，83发车首帧403.4/345.2ms，急停四次下一步归零且各72步均保持，去首帧66步仍66次建树。
- 第二组四次正常返站及离车，3642帧15900步、36可信按钮，四轮各空召692步/载人去1097/返1098步、各18.739290m；426步起身至收板，踏板占用拒收、安全离车后可收。A2原69过道偏差331mm超135mm预设，整组排除，不报性能对照。两版离车收板后仍保7784活动碰撞，后续84步建树85次、14帧均>100ms。第三组可用内存3.99GiB触保护，停止且专用进程为零，B1/B2/A2未运行；未关用户应用。69回退，83 HOLD，下一线先处理正常收板后活动集合恢复而非反复占用本机。未测显示/Android/逐像素，不改正式地图、主干、B25/G、双挡架、PR1–6，新轨0m、无APK。

## 2026-12-27 · 09:32 P0-86 原机 69/83 串行 ABBA（空召与载人显著改善，整体 HOLD）

- [7e7a4c8 实测报告](https://github.com/rrfdth2-sys/WindStars/blob/7e7a4c8270167acc25b72ebd08b35a11f6798d48/checks/p0-local-20261224/86-full83-rx7700s-20261227/README.zh-CN.md) 已回读（blob 15ada78fddf6c99e67e9ae259b21475f09925c44）。原机 RX 7700S / Edge D3D11 无窗口硬件 Web，Q1 1280×720 DPR1，同配置 ABBA 四轮 1972 帧、5898 世界步、24 次可信点击，8 合成旧键不变。空召同路程18.632578m，6.61–6.79→28.87–32.07 FPS，P95 183.5→50.1–50.3ms；共同588步边界复算6.563–6.683→28.440–31.702 FPS。载人同路程3.349012m，4.70–5.03→9.05–9.22 FPS，P95 300.7–349.9→133.4–133.5ms，建树186–198→3。不同边界不报严格单一百分比。
- 83 两轮载人56/63内帧仍>100ms；发车新增登记使活动碰撞106→7784，Rapier占帧工作70.3–70.7%，优先85的局部激活方向，85尚无独显实测。步行及急停起点未匹配，不报配对帧率；四次急停下一步归零并保持72步，门/座/道岔联锁检查通过。实际接电空闲1815.7s、可用7.11GiB，测试最低5.592GiB，未触发输入保护。无实体屏幕显示、逐像素、高画质或Android实测；69保留作回退，83继续HOLD，不自动纳入R8-90本轮。正式地图、B25/G、双挡架、主干、PR1–6未改，新轨0m、无APK。原86仍在收口；本记录是已提交的实测阶段，不假称全任务结束。

## 2026-12-27 · 09:17 C03-AR3 角色 D 接入69、F跑跳发束精修（保D、F HOLD）

- [a19ea4ae D接入](https://github.com/rrfdth2-sys/WindStars/commit/a19ea4ae877b9905ca404e7cfecbafed2573d068) 核实原69=R20，D只接actions.ts、powerGrip.ts和已核验私有GLB，原847源不变、原69游戏/输入/技能时序不动，65骨28动作169202面。原构建器仅接受R20，独立review替换核验衍生件、69非角色静态资源与原地图来源/启动库不变；真实地表中画质3角色draw，D/F实际入口各39姿态/11帧。历史四连106非本轮复测。
- [777790d F候选](https://github.com/rrfdth2-sys/WindStars/commit/777790d000775312366733f84614427d29933073) [61ef4cdd报告与图](https://github.com/rrfdth2-sys/WindStars/blob/61ef4cddedbc843517e1d77a975d274d08208d40/checks/c03-ar3-20261227/README.md) 地表相交姿态7→1、累计发面118→4，平地53姿态24→9、累计1164→181，位置/动作/接地/绘制逐帧同，原地和三张下落PNG逐字节同；仅mane/tips变更、未加骨/面/材质/灯/碰撞，+112B Web及Forge可编辑配方。落地164步3→4、起跳100步43→45局部退步，F HOLD，保D。三轮停止、38变更和依赖文件回读；849源正反向哈希匹配，旧69 Web100原样。Windows/Android/实际手感/新四连伤害NOT RUN，地图、铁路、物理、存档、旧4f11028、B25、主干和挡架未动，新轨0m、无APK。

## 2026-12-27 · 09:14 P0-88 同画质渲染候选（CPU差分通过，配对0帧，HOLD）

- [e7c6bec6 报告](https://github.com/rrfdth2-sys/WindStars/blob/e7c6bec6b39d12232b072e40679e29e3bef29ae6/checks/p0-local-20261224/88-render-20261227/README.zh-CN.md)，21文件回读，原69 Q1 1280×720 SwiftShader采A地表16帧、47画面缓冲摘要、6 V8调用计数，反射与主画面之间实例版本91次变化，必须保留动态。候选单位变换合成/矩阵乘法优化仍遍历全节点，CPU 291组/125712数值无差异，关闭/逆撤100 Web与849源还原。旧实际调用统计独立存证，不能当收益。
- 时限收口时B没有启动、0帧配对，地下未测，运行时回退、逐像素、实际FPS均NOT RUN，净收益未证，原69不替换。未动Windows、物理/碰撞/地图/材质/阴影/反射、主分支/PR1–6/B25/G/挡架，NO-GO新轨0m、无APK。

## 2026-12-27 · 09:13 M04-07 六境游记移植当前69（隔离实测通过、正式合入HOLD）

- [d84e976a](https://github.com/rrfdth2-sys/WindStars/commit/d84e976a883db3803c6fd940616461e352e05e2f) [ba34c3c5 完整报告](https://github.com/rrfdth2-sys/WindStars/blob/ba34c3c5d2f49fc4c7e56c36e925fa7724d35d66/checks/m04-69/README.md)，原69精确849源、七文件44631B差分，34/38旧接口相同，真实Vite内存转换，原main/game/双入口/轨道保留，默认关100 Web与构建收据逐字节同69，开启101 Web、+118920B、70资产同。28文件回读，重新安装/逆撤通过。原生同全图空档出生698.37m/9689步/73路点、1611站立抽查、3/6两回营、健康100；出生落稳后无撞墙/误攀/离地；挂载前后21792碰撞/1414刚体，近区106–1181，无全量回退。六境游记不另开物理循环、不注册碰撞、不下调画质。
- 高画质960×540生产Web两独立会话：空档草原真实触控导航、花湾原生V2恢复后观察0/6→1/6，花湾单帧6批/20076三角面，不是同机位增量。早期标签崩溃，串行复测通过；整程Web未验。银岭原生同站乘降2444步/33.70m/8992受检接触通过，轨迹及状态与69参照同，原有21离地/1攀爬步保留（非新增，独立站台测试），危险收板原控件拒绝，8合成旧键不变，仅既有导航偏好键，无真实玩家档读取。其余三处、69矿厅Web、花湾关开同机位、载人发车、硬件及Android NOT RUN/HOLD；原69封门已知回退不在本轮修复范围。正式地图/训练基线/主分支/PR1–6/挡架保留，NO-GO新轨0m、无APK。

## 2026-12-27 · 08:48 P0-87 中断（无候选/NOT RUN）

- 85 后续急停重复观察专项运行约12分48秒后被平台风险检查中断，任务返回 failed，无可回读输出或检索到的P0-87关联提交。不能宣称已修改/验证，保留69与独立83/85 HOLD，暂不重试被阻断动作。其它独立线正常运行，后续无关角色资产精修继续。不改变冻结基线、不发APK。

## 2026-12-27 · 08:44 M04-06 花湾、折光大矿厅原生往返与矿厅触控实景（独立PASS/统一版HOLD）

- [40e2408 路线及Forge](https://github.com/rrfdth2-sys/WindStars/commit/40e24082b7530bbfc09cd9620c4dea5bd2e68cbc) 与 [97debe9 触控原图回执](https://github.com/rrfdth2-sys/WindStars/blob/97debe97a421b4aa2603a4465ca3a841a817f89f/checks/m04-ab/README.md)，15+6文件回读。基于旧afffba2独立宿主，新角色两次回营，双岩/霞荫花湾/折光大矿厅698.37m、9689步、73路点/1611站立抽检通过，生命100，出发后零碰壁/攀爬/离地/涉水，游记3/6，重启回营并游记重置。原03路线44步碰壁/5次攀爬改绕箱和岩石，中心拒绝88/1184→0/1255，两侧139/2368→0/2510，未改地形碰撞。配方/引导另备，70资源同，关闭原95 Web字节一致。
- 矿厅真实Chromium触屏摇杆步行5.01m，背向0/6、转身观察1/6、退出引导保留1/6，L−1，生命100。高画质1280×720同机位主相机M04绘制+3/三角面+3072，全帧1126draw不变，碰撞66258与刚体1414不变，点光0；软件rAF负载不等不能估真机FPS。实景册两原图和5触控截图私有保留，页面本身未渲染验证。花湾Web/HOLD，后续现代R8统一与Android/签发/完整六区最终一轮NOT RUN。临时浏览器一个非停车前缀外键未采集名值、未发现正式save/backup，保留读写边界。没有改铁路/末板/联锁/正式地图、双挡架及0新轨，主分支/PR1–6/B25不触，不发APK。

## 2026-12-27 · 08:37 P0-86 原机完整83与精确69源码移交（硬件NOT RUN/HOLD）

- [45df8efa 验收](https://github.com/rrfdth2-sys/WindStars/blob/45df8efa08196b43132af777f6afbf3c3bbf966d/checks/p0-local-20261224/86-full83-rx7700s-20261227/README.zh-CN.md) [源与回退](https://github.com/rrfdth2-sys/WindStars/blob/45df8efa08196b43132af777f6afbf3c3bbf966d/checks/p0-local-20261224/86-full83-rx7700s-20261227/SOURCE.zh-CN.md) 真机RX7700S、Node24、Edge159，完整69/83 100 Web、70固定资源、17运行组件通过；83独立改5增1，逆撤849源/34设置/100 Web逐字节回69。Windows新目录保存精确原69 849源，不覆盖旧工程，仍缺@napi-rs/canvas 0.1.100及未转移的历史未脱敏快照，原机完整构建和84改动均NOT RUN，严禁假称就绪。工具离线自检通过。
- 用户真实操作其他游戏（近期键鼠输入、GPU26–28%、可用内存一度0.97GiB），保护门拦下浏览器，采集0帧0步。空召、步行、载人、急停、返站、D3D11/画质和真机FPS均NOT RUN；不抢电脑。单独复算83原生急停后29步，两对均4582查询/29树，P95仍上升，不能单凭首次多一棵树归因。5份证据回读一致。保69，待用户空闲再跑同画质ABBA，勿把历史原生/软件计时当硬件。未动用户软件、地图、B25/G、主分支/PR1–6/双挡架，新轨0m、无APK。

## 2026-12-27 · 08:34 P0-85 银岭封门/返站碰撞局部登记（原生显著降载，HOLD）

- [89847256 原始报告](https://github.com/rrfdth2-sys/WindStars/blob/8984725613e823632f1f802c6925d710f826622e/checks/p0-local-20261224/85-r8/README.zh-CN.md) 独立83四文件差分，真实门槛注册、车体类型/站板/门/轮轨与授权同宿主验证，未知全量回退。原生A/B同完整4181步56.21787m、状态散列相同、8544受检接触无穿透失支；封门后7784→106活动Forge、首步415.19→26.81ms，载人192步求解18.95→7.44ms、整步30.66/50.54→24.08/29.93ms，查询33024→38784；返站335步树343→39、整步33.76→17.63ms，正常解锁起身收板。全程墙钟均27.52→22.14ms、P95 41.16→31.65ms，单对共享环境原生非硬件FPS。六项故障安全回退、8合成旧键不变，逆撤100/100 Web逐字节，29文件回读。
- 急停首步36.95→59.11ms，30步额外快照每步420次查询，起身/返站首步仍退化；全程增加76320查询，已定位需分离同帧核对和急停重复快照，不能跨失效沿用许可。Q1 Web同入口72步/0.836176m空召短窗查询/树相同；B继续真实开板入厢、拒收板通过，限时未完成落座后封门、急停与返回，软件渲染长帧仍存在。完整生产Web/Win独显/Android/真实档/货运升降异线 NOT RUN，保持69和83回退，85不发布。正式地图/冻结基线/主分支/PR1–6未动，双挡架保留、新轨0m、无APK。

## 2026-12-27 · 08:04 P0-83 银岭路径运动与移动碰撞分层（重大原生降载，HOLD）

- [4e1ccc2](https://github.com/rrfdth2-sys/WindStars/blob/4e1ccc2c80742bd9a582978e7049c14f903dfaa2/checks/p0-local-20261224/83-r8/README.zh-CN.md) 69独立5修改+1新增，默认关开关，真实里程轨迹保持，装载每趟1042轨面预检、保守分段制动包围+实际逐轮/逐车/乘客净空与授权复验、移动碰撞局部宽窄相，未知回旧。原生ABBA含并行算力不同：空召630步查询479945→122802（−74.4%）、树630→11、墙钟均值/P95 44.41/65.38→24.77/37.68ms；载人192步173678→33024（−81.0%）、树192→3、58.49/100.72→34.93/48.13ms；总1932步1041060→453815、树1054→135、36.49/69.85→27.00/41.24ms。急停30步P95 49.03→64.39ms，发车预计算耗时也涨，HOLD。世界查询统计不含额外单体/JS局部分层求交，不等同总调用百分比。
- 生产1280×720 Q1软件Web串行ABBA两臂各144空召步、同0.836176m，77454→23160查询、树144→2，模拟帧内均值46.65→21.71ms/P95 74.28→33.82，真实rAF均2323.5→2504.1ms/尾6049.8→6566.4，未证明全帧净收益；387draw、画质原样，8合成键不变。原生独立B全旅4181步56.21787m，8544受检接触零穿透失支、4故障注入锁止/31步不动；封门1645触发new-attachment仍恢复7784至结束，载人求解均22.94ms占65.7%，返站335步343树，下一优先局部封门碰撞注册和安全退场，不重做72/73叠加。849源/34设置逆撤100/100 Web逐字节相同，70固定素材保留，23文件回读。Win独显/Android/完整Web载人往返急停NOT RUN，原69继续稳定，不降画质、不动图/双挡架/NO-GO/B25/G/main/develop/PR1–6，不发APK。

## 2026-12-27 · 08:03 P0-84 非铁路主线程与渲染实机诊断（HOLD）

- [e8f9bc04 原机报告](https://github.com/rrfdth2-sys/WindStars/blob/e8f9bc04e36b806fb9e455f2721cc722826b6e4d/checks/p0-local-20261224/84-render-rx7700s-20261227/LIVE.zh-CN.md) 原69、RX7700S Q1 1280×720、三次空档草原独占实测204间隔9.5154FPS/P95 133.5ms，首轮模拟60.01ms/渲染40.69ms，GPU反射13.14/主画面11.55ms。100帧反射→主画面每帧14,663世界矩阵，1,466,300对中只有天空100差异；第二遍均值3.20ms，同帧父序无变化，转镜12帧实例版本170变更必须保留，不能复用可见集/相机/材质。普通非m02候选每帧约2013个原剔除可由约147区盒测试先覆盖（估算、0误排，非真实收益），渲染色彩空间/材质键须按原模式。不做假FPS。
- [源码建议](https://github.com/rrfdth2-sys/WindStars/blob/e8f9bc04e36b806fb9e455f2721cc722826b6e4d/checks/p0-local-20261224/84-render-rx7700s-20261227/SOURCE.zh-CN.md) 反射完成后只更新天空、临时关闭同一调用栈第二遍世界矩阵、finally恢复；须真实revision覆盖动态失效，否则走旧路径。云/本机版本不一致：Windows仅完整69 Web及P0-49旧源，缺849私有69匹配源；建议默认关闭，TypeScript内存差分、128组合1628矩阵20反例检验，未构建完整候选、优化独显A/B/像素/闪烁/AndroidNOT RUN。隔离4提交27文件回读一致，保留69，测试进程退出、不动用户AI/系统、画质/正式地图/B25/G/挡架/NO-GO新轨0m，未发包。08:03实查96%、额外61未动。

## 2026-12-27 · 08:01 M02-50 银岭坡道误攀修复（独立玩法通过，发布HOLD）

- [a21c0e3](https://github.com/rrfdth2-sys/WindStars/commit/a21c0e3d9c6038301e4d7f1462665cfea57a0c92) + [2856311](https://github.com/rrfdth2-sys/WindStars/blob/28563111c9b56eea45d78a9512693da98a22d301/checks/m02/local-m02-train-ux-20261224/50-step/README.zh-CN.md)：基于69保留49焦点，唯一源码补丁 m02-transfer-native-fixture.ts，将银岭原工坊七级踏步最外一块以现有0.125m落差顺坡倾斜，可见网格/实体共姿态，宽1.45m进深0.365m和上缝、原材质数量保留；无新增碰撞/逐步检测/控制器或正式图文件改动。前轮原49误攀1次/离地21步；首轮调整角色参数仍离地3步已撤回。原生原生日常草原出生→两段飞行落地→上台、召车、入座、载客往返、离车复乘、下坡回站外/存档/跳跃，7,380固定步、16段步行2,005步误攀离地0，载客37.47858m/含召车56.21787m。诊断遍历触发全量7784，非性能证据。
- 生产高画质Web隔离站外起点→步行上台、召车、双向乘降座位观景、收板守卫、下坡回站外，335帧2,010步，13段地面1,074步/179采样帧误攀离地回退0，原8合成旧键不变，0页面错误。849源码1差分，70固定不变，100 Web86原样，类型/回退/几何通过。原生全旅+Web局部不冒充同一完整Web旅程；主动攀岩/完整触控/实体手柄/独显/Android/人工观感NOT RUN。两份隔离提交回读，未合流未发包，B25/G/主分支/PR1–6/正式地图/挡架/NO-GO新轨0m保留。07:32额度恢复100%，08:01实查97%，其他P0-83/84运行中。

## 2026-12-27 · 02:04 R8-69 独立安卓私测包（用户授权，安卓真机待验）

- [脱敏交付记录 196c058e](https://github.com/rrfdth2-sys/WindStars/blob/196c058ec4b4d82c34531ea87bb0f27cfe1ec3e7/checks/p0-local-20261224/69-r8-android-private/README.zh-CN.md)：仅复用原69正式完整Web和既有完整世界Android Game.java壳（B25同Git对象），100 Web逐名逐字节一致，70固定资源和34编译设置保持；未混73。独立包名 art.windstars.realm.privatepreview.r869a20261226，0.4.0-R8.69-private.1 / 86901，临时独立RSA3072证书v2/v3验签与对齐通过，不用正式密钥或覆盖旧版。APK 16,198,482字节，SHA256 c2c209184e223375fd65b7e9b6a18d9e757f9c3d148ff314540e22040a4e0d6f，私有附件已交用户。
- 签名后APK内资产Chromium离线触屏模拟：850×470 DPR1 SwiftShader，正常草原出生、Q实际水平2.832m、地图六层、设置高画质重载回读正常、88资源读取0页面错误，100资源静态校验。未运行Java层/Android模拟器/真机/帧率/全程乘车，明确NOT RUN。无游戏源码变动、正式地图改动、合并、正式签发，挡架与B25/G/main/develop/PR1–6不动、新轨0m。仅私测打包，研发继续暂停等用户反馈。

## 2026-12-27 · 01:46 P0-82 完整73原机四轮复验（HOLD，用户要求暂停）

- [P0-82 0f2ea205](https://github.com/rrfdth2-sys/WindStars/blob/0f2ea205f5cb7757b32fb57db070d96b593920b3/checks/p0-local-20261224/82-full-rx7700s-20261227/README.zh-CN.md) 原机 RX7700S D3D11 Edge159，Q1 1280×720 DPR1，69与完整Vite73各100Web、70固定、17运行组件身份核验，串行ABBA 1395帧/5908客车步、24真实按钮，不混两次中断。载人同程192步3.349012m：69整帧选择4.016–4.143FPS，73 4.873–5.652FPS；两对rAF P95 341.3→306.5、325.8→220.0ms，CPU343→309、327→225.7ms，查询164512–179384→125000–133560，全树186–198次不变，124内帧及132边界帧均>100ms。无共同帧界，非严格提升率。空召同程18.632578m 69 5.964–6.163、73 6.045–6.115 FPS范围，尾延迟一降一升；步行与急停输入不等，HOLD。画质配置/渲染计数核对，未做逐像素、Android、全世界/真存档实测。
- 四轮双挡架、车体、车门/座位联锁、8合成旧键、急停后连续66步零速零位移、页面错误0。仅隔离检查文件3项，GitHub提交及分支6项回读一致，保持69默认、不增游戏改动/新轨/合并/APK/签发。01:44用户明确本轮结束先暂停，实查共享9%、额外61未动；不启动DeepSeek或其它任务，等新指令。

## 2026-12-27 · 00:50 P0-81 空车召回东道岔读取审计（HOLD）

- [P0-81 6d569446](https://github.com/rrfdth2-sys/WindStars/blob/6d569446896edd5525aad75fa5324c9e8adadc91/checks/p0-local-20261224/81-r8/README.zh-CN.md)：原69空召18.739289849m/691积分中积分内东道岔占用读取为0；中段630步479945查询、630全树、墙钟P95 61.565ms、CPU P95 60.354ms，三处积分外东岔查询各20465，存在世代/姿态变化，不可借读。载人192步正控有2311东岔反馈，计数有效。无可复用点，HOLD，无B组/ABBA/提速结论，不改源码。
- 原生动态障碍、授权撤回、锁销90mm移位均当步停止位移；8,544接触无穿透，乘降和收板守卫回归；生产Web六个真实按钮、214帧、8合成旧键不变，129个包文件逐字节一致。16文件GitHub回读。Windows仍离线、完整73真独显待验，Android NOT RUN，未改画质、冻结基线、正式地图、挡架，新轨0m，不合并/不签发。共享额度实查10%、额外61未动。后续先等真实硬件验证，不叠HOLD。

## 2026-12-26 · 23:35 P0-80 固定普通轨头前瞻（HOLD）

- [P0-80 957ff44](https://github.com/rrfdth2-sys/WindStars/blob/957ff44c04732b9d06dba8a4bef93221b5f809c1/checks/p0-local-20261224/80-r8/README.zh-CN.md) 单文件隔离，16m实装固定直轨中仅选8.10–10.90m车体中心及轮点安全内区；88原生顶面逐项核对、首次真实查询、身份/几何/世代变动撤销资格；真实位移、车体障碍与道岔/端部原查询保留。原生ABBA 5080步，载人192步中27,732轮轨判定、4,622车体检查，少8260射线，查询173678→165418（−4.76%），全树192不变，墙钟P95 96.60→105.39ms、CPU96.00→107.68ms。空召692步少6444射线，全树682不变、墙钟61.69→69.59ms。实际Web同段3.34901m 28.082→30.499秒、rAF P95 1466.6→1816.6ms（软件，非硬件FPS），没有证明净收益，HOLD、保持69。
- 14,704解析判断逐次实际复核命中同原轨头对象，缺轨/轨形改变/动态实障当步零速零前移；同数量替换登记后剩余30012实查。乘降、急停、道岔拒扳；8合成旧键保留，70固定、逆向100Web同，23项GitHub回读。未测Windows/独显/Android/真实档/逐像素/全程载客。B25/G/正式地图逻辑/签发/main/develop/PR1–6、挡架保留，新轨0m，无APK。23:35实查额度10%、额外61未动，73完整诊断包仍待本机复验。

## 2026-12-26 · 23:14 P0-79 / R8-73 完整 Web 复验准备（HOLD）

- [独立复验提交 cc34ab9f](https://github.com/rrfdth2-sys/WindStars/blob/cc34ab9f25ec4c0fc28e0dc5b6e8f6e15eaee35b/checks/p0-local-20261224/73-full-web-hold/README.zh-CN.md) 仅新增两文件。核验原完整 Vite 6.4.6 73：100Web清单80ab2cd8adcdf589d87e90eb47d1b5bea1ad46400072d5609b9a347330fd4922与归档一致，849源仅m02-transfer-travel.ts一处5000B补丁，70固定资源+17运行文件同，86同名同字节，归一化14个哈希文件名后仅车场模块+2003B；逆向849源100Web回到69。无混入其他HOLD。
- 私有完整73诊断ZIP WindStars-R8-73-Full-HOLD.zip，122项17,803,860B，SHA256 8479739472d48306b238c8e45251494f9cc6241d7ec54468eea02e3bcfbc189d，Library 已回读整包；另9299B 私有说明。原play.mjs/openWorld高画质入口短冒烟 Q1 1280×720/DPR1/软件Chromium 158，88项载入、可信召车、24连续世界步、0页错。完整73旧软件配对复算空召630步487085查询631树两版同，载人192步172878→129608查询、192树同。**Windows离线，完整73 Radeon ABBA NOT RUN**；旧局部B实机2.93→3.92FPS不能外推。新复验脚本按共同世界步和实际行程核对四阶段、5种跨帧偏移及8窗口负例、17审核负例；异步边界不同不输出严格FPS对照。69私有完整回退包保持原SHA，73仅用于诊断，不晋升。无APK，B25/G/正式地图/旧档/签发/Android/main/develop/PR1–6及挡架保持、新轨0m。23:14实际11%，61额外不动。

## 2026-12-26 · 22:55 P0-78 非 Forge 垫板紧固件重复碰撞（HOLD）

- [P0-78 2024d47](https://github.com/rrfdth2-sys/WindStars/blob/2024d4712655d2a499710cf4adf26894439d6208/checks/p0-local-20261224/78-r8/README.zh-CN.md) 单文件增量：214块垫板内部428紧固件完全包覆，去掉独立碰撞，原模型/批次/颜色/矩阵保留；换乘场固定盒减16.79%，实际银岭初始21793→21365，草原21792→21364。856组支承探测一致，乘降/联锁/急停通过（四趟1428步，轮轨148848、车体扫掠24808、接触9696/趟，零丢承托/穿透）；8旧合成键。
- 串行ABBA墙钟P95 草原复核步行65.581→48.965ms、Q83.078→105.969ms；银岭召车55.080→61.122ms、开门静止18.758→24.154ms，候选两对均慢；759全树和1428求解不变，第390/391步各新增36形状查询共72，上层具体来源未闭合。高画质真实入口Linux软件120步45386查询、绘制/三角/接地/相对位移一致；Q触发首回调5005→5696.9ms，W6635.9→5614.8ms，非硬件FPS。故HOLD，保持69，不以削减数量代替真实性能。36/36 GitHub回读，逆向100Web一致，70固定文件和CSS不变。未测真实显卡、Windows、Android、全程载客、个人档及逐像素。B25/正式地图逻辑/原档/签发/main/develop/PR1–6不变，双挡架保留，新轨0m，无APK。22:55实查额度12%，额外61不动。

## 2026-12-26 · 22:34 P0-77 空车路径动画代理（HOLD）

- [P0-77 28f5f389](https://github.com/rrfdth2-sys/WindStars/blob/28f5f389bc096ae81de36e553e5fe067613b6989/checks/p0-local-20261224/77-r8/README.zh-CN.md)：原69单一实际路线控制，银岭空车初始 0.4332m（总召车18.7393m的2.31%），两车运动体64步暂停写入，256→0次位姿写、全树64→3，64求解不变。串行ABBA含恢复65步全树65→4，CPU P95 52.221→56.609ms、墙钟43.071→47.057ms；长召车691步681→620树、墙钟P95 68.852→71.352ms，未有净收益，**HOLD，不合入69**。生产Web相同入口66步全树66→5、回调P95 359.8→608.3，rAF 3249.9→3116.5ms（软件，非硬件FPS）。
- 389步安全验证95层可见节点矩阵、调度及道岔占用同；101步恢复、135步首次占东岔，提前34步；70步后未知障碍71步零授权零位移，补测0.18m/s移动障碍同样及时恢复两体并拦停。进入/稳定/恢复墙钟均值67.158/31.900/33.439ms，索引27.542/0.759/10.067ms，guard未独立计时。4趟各1932步实际召车、乘降、载人4.148m、停车和3776接触零穿透；载人new-attachment仍恢复7784。70固定Web、逆向849源100Web同，8合成旧键；未测完整往返、Windows、真实GPU、Android。原装饰、贴图、画质、联锁、NO-GO、挡架、B25、正式地图、main/develop、PR1–6不改，无新轨、无APK。22:34实查共享13%，额外61不动，保持69。

## 2026-12-26 · 22:07 R8-73 RX7700S 实测（局部复建HOLD）

- 真实 Windows RX7700S / Edge159 ANGLE D3D11 / Q1 / 1280×720。ABBA A原69，B仅5KB精确73补丁局部esbuild编译，100Web中99逐字节同，70固定资源同；每轮32帧192步192树。合计 rAF FPS **2.93→3.92**（+33.8%），CPU帧均值330.91→246.65ms、P95 507.6→314.1ms，rAF P95 517.2→333.2ms，超过250ms帧64/64→36/64、超过500ms 5→0。对应A1/B1/B2/A2 FPS2.98/4.07/3.78/2.89。每个载人帧仍>100ms，未达可玩目标。
- 两个B发车首帧分别少1/3步，31–222共同步范围模拟耗时保守上界38.47/41.15ms仍低于A 53.36/51.55ms；但绘制/三角计数略不同，完整73 Vite产物本机未核验，故 **局部复验 HOlD**，不将其称完整构建通过。4次召车/乘降/封门及急停首步零速无前移，8合成旧键/双挡架保留。空召相同行程18.73929m且691许可步，未证明完全同窗。封门new-attachment仍恢复7784，真实车窗运行仍每步全树。
- 私有Library三件已核验：WindStars-R8-73-RX7700S-ABBA.zh-CN.md（9015B）、WindStars-R8-73-RX7700S-ABBA-raw.json（100173B，SHA256 a71d841eca9ecac69fbcf006f50a231aa4858ab9dee7876d7c123ab9ad87c724）、WindStars-R8-73-RX7700S-verify.mjs（49518B），复算6负例通过、局部B清单 ef91b05bb3417e500d80e2288ec76536ca1bbe12c4f2d59567112de2e9a8f6c3；完整73 Vite清单未用于此硬件测量。报告已给用户，尚无独立源代码合流或新发包；原69继续可用。安卓/实际屏幕呈现/完整环线NOT RUN，G/B25/正式地图/主干、签发/原档、挡架、新轨0m均不动。22:07实际共享14%，61额外不动，Windows检测离线，已确认测试退出。

## 2026-12-26 · 21:42 P0-76 空车局部占用清理（HOLD）

- [P0-76 9b8a11f](https://github.com/rrfdth2-sys/WindStars/blob/9b8a11f977fd9482c053d148a1fc678e7962b4ad/checks/p0-local-20261224/76-r8/README.zh-CN.md)，README blob `e3da4670b843e29854b94d887eceb0685c68fd44`。630步空车世界查询479945→458603（−4.45%），全树630→630。原prepareFixed仅接受3个vehicle实心盒、当前位置直接相交，混合多命中保原顺序及未知回原查询。第一建树从prepareFixed 501→130步，转移到S43轨面射线234、承托占用92、站台37、调度8；首个脏体仍机车/车厢。不得再以单个caller转移宣称全树优化。
- 691步对照506886逻辑查询、228972命中及接触摘要相同，世界调用降，另增8148粗盒与26864细盒测试。原生反序CPU P95 65.409→68.088ms，生产Web首对帧间隔P95 2933.2→3633.1ms，每轮144步144次实建；云负载、软件渲染，不称真机FPS。真实召车/乘降/车内行走/载人急停/双占用拒绝/外障联锁/承托/旧8键及双挡架通过；外障966步车体里程当步锁，967步速度清零，原行为保持。20文件双重回读，849源+100Web逆向逐字节；修改回站速度容差、远途回站、Windows/Android/独显未做。无新包不合，保69。
- 21:42实查共享15%、额外61未动，冻结新增功能。仅考虑已有强证据试验的真实GPU复验，优先73精确同积分读取减少的效果（不得混合72、74、75、76的HOLD）。原G/B25、正式地图、签发、Android、main/develop、PR1–6、NO-GO挡架及新轨0m均保持。

## 2026-12-26 · 21:39 P0-75 运动学道岔断面简化（HOLD）；共享额度15%冻结新增功能

- [P0-75 15c4e63 完整报告](https://github.com/rrfdth2-sys/WindStars/blob/15c4e636e09cfbd6f3fe3b61005b745a085ffabc/checks/p0-local-20261224/75-r8/README.zh-CN.md)，README blob `6427499735f02a649284ddfa115d66d5db208591`。1,378个原对象来自四座5m道岔；三组双臂将1182个钢轨物理盒→394个轨头连续断面代理，净减788个运动学刚体及同数碰撞体，总21792→21004；可视1182分件、材质和几何保持。轨头宽77mm顶面206mm保留，近似轨底每侧−14mm、轨腰每侧+19.5mm，不宣称所有侧接触等价。
- 原生串行ABBA四次：转辙每步CPU 50.044→32.619ms（−34.83%），墙钟P95 65.288→55.312ms；但Q墙钟P95 65.945→136.774，步行45.993→63.473，去预热峰值242.547→388.378ms，故 **HOLD，保留69**。实际完整索引两版各117次，不称重建下降。四次真实转辙、1910踏面扫掠、962中心射线、218轮检查与缺轨拒绝通过；高画质真实入口20帧120步的绘制调用/面数/轨迹与归档69同，逐像素未验。首次重叠Web运行崩溃，资源风险拒绝12次批量后改有限串行；不得绕开。16反例、35项GitHub回读，逆向849源/100Web一致。未重跑全程载客/升井、Windows/Android/个人档；无新包，不合流。
- 21:39实查共享15%，额外61未使用。冻结新增功能及非必要开发，P0-76已启动的既有空车查询优化继续收口，不重复派发其他。必要修复与最终可玩版本验证优先；原G/B25/正式地图/双挡架、签发/main/develop/PR1–6不变、新轨0m、无APK。

## 2026-12-26 · 21:16 P0-73 行驶东道岔查询复用（HOLD）

- [P0-73 6ee37c8](https://github.com/rrfdth2-sys/WindStars/blob/6ee37c862c3b9ce5fd7120e53e5124c78e69522c/checks/p0-local-20261224/73-r8/README.zh-CN.md)，README blob `26a2d3d8e4de643429f69f4e4e1becb3cb098261`。仅同一同步积分内且原几何/同代成立时复用东道岔观测。载人每192步查询173678→130408，整步均值75.47→60.43ms、合并P95 120.25→93.18ms；反序一对P95 111.73→174.80ms，空车630步仍479945查询/630全树且整步50.80→51.75ms，故 **HOLD/OFF，不进69**。实际载人仍192步192全树；逐次回补77662次省略查询及20262命中顺序相同，轨头27732/车体4622、座门、刹车、双挡架、8合成旧键保持。
- 云软件真实入口载人3.2模拟秒用时51.398→24.549现实秒，云负载差、A/B各一次，不称设备FPS；急停首步即零速无前移，但按钮到下次RAF仍580.9ms。72+73独立诊断同座往返4181步，3847步末机车速度模0.03286029m/s，推算0.02958159m/s，**向量差0.00369061m/s**，是实车第一拒绝谓词，原限0.00001未放宽，触发trip72-transition恢复7784；根因待查，不宣称已修。故障时同样安全回全量。35反例、19项GitHub回读、逆向849源/100Web一致。
- 新焦点：空车6采样步中5步由 m02-transfer-native-fixture.ts:244–251 prepareFixed 真实道岔占用触发首次强制建树；另一步站台射线。11采样步都只有一次真实建树且9次下一运动位姿写入。不可简单跳过该次建树或将占用跨世代缓存。P0-75正在查1378运动学物理代理，21:15启动实际回执GPT-6.3-Astra persistent。21:16剩17%，额外61未动。Android/独显/正式存档NOT RUN，G/B25/正式地图/main/develop/PR1–6/双挡架冻结，新轨0m，无APK。

## 2026-12-26 · 21:14 P0-74 非Forge源头共享静态碰撞（HOLD）

- [P0-74 8ad7113 报告与原始证据](https://github.com/rrfdth2-sys/WindStars/blob/8ad71135eb29cd02c9ce06d4703205493188f8ee/checks/p0-local-20261224/74-r8/README.zh-CN.md)；README blob `fbef123feb82db00972b896eb628cadef17dc796`。真实 69 回程线 6439 个独立静态网格中将 3434 件分为 594 共享网格，生成源头净减 2840 件；Web 银岭 21793→18953（非Forge 14009→11169），原 79908 有向碰撞三角面不删，70 固定 Web 文件和 CSS 保留，模型/材质/灯光未改，逐像素对照未测。
- 三轮原生 ABBA 平均每步 CPU：草原 34.134→31.207ms、地下 28.326→25.303ms；但 Q 单步墙钟 P95 97.670→105.108ms、草原步行六步 P95 245.634→323.881ms，软件 Web Q 尾部亦退化。因此 **HOLD/OFF，不合流、保留可玩 R8-69**。965 截面/3852 轮轨/464 接缝支承、桥面跳落、墙体、Q/飞行、乘降通过；墙边退离最大差约9.88cm。站停594步活动Forge106，危险收板2次正确拒绝，8合成旧键原值保留。逆向恢复849源输入与100 Web产物；Windows真机、个人档、全程载人行驶、Android NOT RUN。
- 非Forge实际来源清点：回程6439；铁路/基础设施5411；运动学载体等约1411（`m02-s43-carrier.ts` 1378）；景观/建筑614。后续优先真实高数量且无玩法作用的部件，保持原装饰、贴图、材质、完整世界；不为了合并数牺牲帧尾。P0-73 正在处理行驶查询/全树重建，21:14共享额度17%，额外61 credits不动。原G/B25/正式地图/签发/原档、双挡架/新轨0m、main/develop、PR#1–6均保持；无APK。

## 2026-12-26 · 20:46 P0-71/72 阶段封存与下一轮重点（HOLD）

- [P0-72 e3e120a](https://github.com/rrfdth2-sys/WindStars/commit/e3e120af902049332530a800626d1f67506d2763) [原始报告](https://github.com/rrfdth2-sys/WindStars/blob/e3e120af902049332530a800626d1f67506d2763/checks/p0-local-20261224/72-r8/README.zh-CN.md) blobb957c97961149cddcc775f26d1739366bd0f0b19，20项回读。已识别真实新增门槛0.93×1.76×0.07m、第二节车附着第16件；正式Web与原生同座去回各18.739m，封门时Forge106。云端ABBA点击至下一帧1579.5→863.7ms、首帧Rapier787→63ms，持续70.05→70.07ms/步，192步192索引重建；原生同窗Rapier21.14→8.80、查询28.17→45.04、整步68.03→73.12。紧停长帧和回银岭解锁恢复7784（下一帧Rapier912.4ms）未解；9故障回退、8合成旧键同、reverse100Web原69。未测Windows，不发包，不合流。独立静止末步速度向量差0.003691m/s并非整车唯一根因。
- [P0-71 a24e7d5](https://github.com/rrfdth2-sys/WindStars/commit/a24e7d57c228258f44d1055dc8f587e06acafe3e) [实际Worker证据](https://github.com/rrfdth2-sys/WindStars/blob/a24e7d57c228258f44d1055dc8f587e06acafe3e/checks/p0-local-20261224/71-r8/README.zh-CN.md) blob88e5eee411243e824e8d55772c33ca7f9fdf025f，69项回读。真实Worker构建、最多1在途批，主线程校验世代范围，迟到或失效同步回退保持原判定；草原规划P50 5.801→1.923ms、地下4.755→0.941，地面整步P95 48.864→44.662、飞41.510（原48.572），地下41.057→41.449且CPU三轮均升、地面步行六步P95 264.666→291.966；地下最大126.111→675.802ms尖峰无规划或消息投递，未归因。真实软件Web ABBA104帧624步，两次实际Worker命中80.757%/78.317%，主线程通信28.4/31.5ms、闭合状态 draw/tri同；全部6步封顶。35组受控、7314步安全、15231句柄顺序同；reverse848源/100Web同。HOLD/OFF，不合69、不测真机。
- 用户20:45再次确认以减少不必要碰撞和物理为重点。当前19%共享额度、61额外积分不动。原69是已验证私有参考；P0-73针对实际移动查询全索引重建（空车无门槛亦近每步重建），试图减少同世代重复更新而非重复停站。P0-74从非Forge源头挑无玩法碰撞/过细结构代理压缩，非每步反复屏蔽，保画质、真实交互、门与制动联锁。15%冻结新增功能、8%最终打包测试、5%停止开发，原G/B25/正式地图/原档/签发/Android/main/develop/PR1–6/NO-GO双挡架冻结、新轨0m、无APK。

## 2026-12-26 · 19:24 R8-69 银岭停站乘降 RX7700S 真机通过（发布 HOLD）

- [c9b4fbb5](https://github.com/rrfdth2-sys/WindStars/commit/c9b4fbb5a25ac7d1b27d5de3788cfd8b8c0bf9e1) [原始逐帧报告](https://github.com/rrfdth2-sys/WindStars/blob/c9b4fbb5a25ac7d1b27d5de3788cfd8b8c0bf9e1/checks/p0-local-20261224/69-r8-rx7700s-20261226/README.zh-CN.md) bloba35ea313ca449274583e690ceea63f7327c6e1f1，22文件回读、16负例拒绝。真RX7700S Edge159 D3D11、1280×720 DPR1，原合成站台输入，Q1 ABBA、Q2单对、6次完整乘降4070帧21799步且每步求解、8旧键同。Q1 65→69开门到下帧762.60→165.65ms（−78.3%），可收板766.50→168.25ms、按钮28.95→40.15ms，首帧Rapier675.10→29.30ms，首帧3–6步故非单步。
- Q1开门站5.46→13.67 FPS、P95 217.0→116.8；坐5.63→12.80，P95 216.9→116.8；走入落座5.24→9.92、下车收板5.29→11.55、收板后5.58→16.73；开门至收板全段5.38→11.86、P95 233.5→133.5，共4887→3927步、索引4915→200、每步模拟27.12→12.79、Rapier24.58→7.04ms。69开门835帧保持活动Forge106、65全量7784，总碰撞均21793→21808/过道21817→收板21793。站立两侧draw458–460及约170.4万tri、提交12.30→12.36ms，未做逐像素。开门与停座仍各30/192帧>100ms。
- Q2单对开门站5.46→16.78 FPS、落座6.03→17.02，P95 217→100.1/200.3→100.2ms、开门点击716.2→231.8ms；不能比较两档谁更快。召车24.71→24.97s、空车4.71→4.66fps，未改善。
- 独立69 Q1载人发车点击746.7ms、首帧695.0ms模拟/609.5ms Rapier，封门新增门槛 new-attachment，真实计数2089点击时立即7784全量，总碰撞21808→21809，座位/门锁正确；其后32帧192步192树、3.17FPS、P95 467.3ms、每步模拟49.93/Rapier24.21，整43帧2.93FPS；未测完整线路/对端/65发车。原65/69包及100Web/70固定资源、开关与原启动器验前后核验，无可见桌面真实呈现/独立GPU执行/严格反射、手机Android测试。Windows进程已释放。冻结范围不变、新轨0m无APK。

## 2026-12-26 · 19:06 P0-70 分级接触求解（HOLD/OFF）

- [b7c0106](https://github.com/rrfdth2-sys/WindStars/commit/b7c01064dfc260b1bc7c59248781ad2eac2c8c58) [源码与实测](https://github.com/rrfdth2-sys/WindStars/blob/b7c01064dfc260b1bc7c59248781ad2eac2c8c58/checks/p0-local-20261224/70-r8/README.zh-CN.md) blob0ef7d65e770afa821888a4a894da6e42f0df8849，三独立提交57文件回读。按Rapier实际DEFAULT接触类型筛选零事件/钩子/皮肤非传感静态件，求解期间额外停用2724–3372件，原finally归还；玩家、18动态件、Forge保护集合、车辆锁销/升降、完整查询保留。60Hz、原0.1s上限、输入/角色插值不变，不删实体不改动画或画质，reverse精确原65。
- 5904步24进程ABBA、统计5184：草原整步P50 33.964→30.073，求解13.742→10.425(−24.14%)，线程CPU32.521→30.291(−6.86%)；地下26.863→24.984，求解8.124→5.366(−33.95%)，CPU26.024→24.279(−6.71%)。六步P95草原418.991→431.501(＋2.99%)、地下319.072→334.903(＋4.96%)；Q P95 90.705→115.752三轮退化。风险集中在第120–124步106→2119扩围，Q每臂288步最慢15中13/12落窗口、线程CPU P50 69.981→78.347、窗口外31.330→27.056，不能归因于单一部件；保留HOLD不调参。
- 7658步十组边界：动态接触、传感器/配对更改立即撤销、故障7784全量、道岔、侵入制动、旧档8键与乘降原1380后全量（未叠加67）；独立原生升降6780步上层锁定，无正式线路放行。四次真实软件入口80帧480求解，动作/位移/接地及draw/tri同；全部帧触发原0.1s上限，真实墙钟/硬件FPS未证实。没有改变多核调度。
- 后续按用户要求转向P0-71真正Web Worker无等待区域准备试点，避免再做同类同步微优化；保实时求解与必要接触，迟到/缺失/过期结果使用原同步安全路径，测真实CPU传输成本及尾帧。69真机继续，70保持OFF。G/B25/正式地图/原档/签发/Android/main/develop/PR1–6/NO-GO双挡架冻结，新轨0m，无APK。

## 2026-12-26 · 18:54 R8-69 严格67银岭停站保护完整私有候选（发布 HOLD）

- [f9ce431](https://github.com/rrfdth2-sys/WindStars/commit/f9ce431b961a466cb44cfa655973a391966fcc55) [完整构建与实测](https://github.com/rrfdth2-sys/WindStars/blob/f9ce431b961a466cb44cfa655973a391966fcc55/checks/p0-local-20261224/69-r8/README.zh-CN.md) blobca89737d9bc49c088ab83f9d89dcde99057425f5，三提交27项回读。65仅严格67单件24545B，改3增1源、849源项，100 Web 28063063B，70资源同；反向撤销并关开关恢复100Web字节原65，仅关开关仍796B共享代码。62/63原产物同，view/66/64/60/旧warm/68 OFF。
- 原生67历史复算按钮+首步537.82→78.33ms，首步507.60→32.55，模拟27.57→15.39、Rapier16.67→6.68，非新硬件测。显示路径动画与17件必要原生碰撞不变。新实际软件Web从合成银岭落脚点、未预置车，可信按钮召车696步峰2.4m/s、正确制动；开门、走2.766m、侧移0.571m、落座/动作拒绝、起身接地、下车收板，危险收板拒绝2次。停站97帧582步均求解、活动Forge106，世界总碰撞21793→21808、走入21817、收板21793；1414刚体、8合成旧键不变，接收端封闭、无浏览器错误。未载人出发，旧例1645步仍全量保护。
- 实际软件低画质480×300点击到下帧2087.1ms、收板可用2103.4ms、处理84.1ms、再一帧3060.6ms，初次640×360诊断4639ms且计数夹具误读提前停，两次视口/负载不同，不能换算硬件或判断相对速度。真实草原高档54帧324步，Q2.831m、步行1.542、飞3.205/上升3.484，分段终值/接地同65，首次恢复少一帧、两处高度1mm差保留，无全量。软件强KHR三个角26个已首读前完成、全28准备确认；133链接、131程序/262shader日志无错，第四角/热圈未测。
- 私有ZIP 129项17,813,464B SHA256 0c039de41eeb90444675a22a5985cf91869a28508239317f54dae5fe69698671；100Web清单809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a、回执94acd225d06d23a871c99884d828db7fa91662f851e679a984e7465ad5c19404，包与文件库回读一致。已交用户私有版。新唯一Windows真实65/69同站乘降/响应/稳态，保留旧65回退，70继续分级物理。未动G/B25/正式地图/玩家原档/Android/签发/main/develop/PR1–6/NO-GO双挡架，新轨0m，无APK，Android NOT RUN。

## 2026-12-26 · 18:30 P0-68 同次规划网格键复用（HOLD/OFF）

- [0024035](https://github.com/rrfdth2-sys/WindStars/commit/0024035625864911d957d79ec567e05f07f0c7de) [最终报告](https://github.com/rrfdth2-sys/WindStars/blob/0024035625864911d957d79ec567e05f07f0c7de/checks/p0-local-20261224/68-r8/README.zh-CN.md) blob44a91e155abc1a666748c02fdc8308a32a1207f2，三阶段63项回读。单文件 cell-keys.patch 同一次规划复用已核验序列、六端点相同、32768键留存上限，失败/超额原逻辑，不跨时刻缓存。Reverse 848源/100Web逐字节原65。
- 三轮ABBA 5904步统计5184。草原整步P50 27.048→25.196ms三轮均降、P99 73.656→86.015；Q P95 64.978→72.773（2/3退化），步行六步P95 207.195→274.037（3/3退化），地下整步P50 20.292→20.509。故保持65、不合68。实际270步-1,503,645重复键，独立分项planFrame重算P50 4.694→2.815、摊每步2.019→1.269ms（−0.750），GC40→34、分配估算2532.03→2212.24MiB，非硬件FPS，尾延迟不闭合。
- 32边界、6真实场景配对、动态跨格及超额/未知形状/半径/道岔侵入原全量回退同；高档生产入口15帧90步对原65，活动/查询/动作/draw/tri同，8合成旧键同，未测真机。真实车辆和道岔已运动学路径、18真实动态物体27m外已有休眠，鱼群0.024ms不值得大改；原65求解11.835、交通6.340、外层5.880ms/步，固定60Hz欠步串行且单帧累计0.1s上限。
- 按18:08最新用户要求下一阶段P0-70尝试有可验证较大收益的分级游戏物理/可独立工作后台并行，真实世界时钟、操控、玩家接触、轨道联锁与画质不损，不能通过掉步或时间膨胀伪造提升。另69严格67合流继续。G/B25/正式地图/原档/签发/Android/main/develop/PR1–6/双挡架冻结，新轨0m，无APK，Android NOT RUN。

## 2026-12-26 · 18:28 P0-67 银岭客车开门局部物理保护（独立云端通过，发布 HOLD）

- [fd96766](https://github.com/rrfdth2-sys/WindStars/commit/fd96766c2486beccd369215e2cca68d988a8f69f) [原生ABBA、严格证明、复验](https://github.com/rrfdth2-sys/WindStars/blob/fd96766c2486beccd369215e2cca68d988a8f69f/checks/p0-local-20261224/67-r8/README.zh-CN.md) blob28f1b15c2d82729633ae4de52bc10d5fcc0c0e07，16/16文件回读。65原同站乘降4次各2444步，开门活动Forge7784→106；出站坡道2184–2280步1164、2281回106。开门首步507.60→32.55ms、其后模拟均27.57→15.39ms（−44.18%）、Rapier16.67→6.68ms、树重建1078→80；按钮回调增加15.57ms、开门前28.34→28.93ms。查询接口29552→61712，并非删必要查询。实际显示/硬件FPS未测。
- 乘降、落座干扰、起身40步漂移0.000008m、占板拒收、收板、离站和安全读回，原8旧键未变；开门步行562步零失地、8992接触无负距，最小约11.5mm；原坡道21步非接地、1步攀爬保留。原测负例未知身份/占区/错位/异常移动/封门新增门槛均原全量7784，矿车原1388步106不变。严格证明读取失败/道岔缺失两例重试全量，严格版独立2444步开门106、80重建、16.11ms/步与B1状态、事件、接触和查询同；非全部ABBA在严格层重跑。
- 推荐严格可逆单件24545B SHA256 bb78742aa9aa0ce8288de63d4ec8e1f19a8e977f411d57f71f2da787bc70cc8f，由proof.mjs --patch生成，四源项、原正反应用/TypeScript/30存档检查通过，默认OFF。原轮组与门板已有路径动画；开门保车厢地板八角、14内件+1踏板，17件各有独有内部点，新增刚体0，不能删除必要物理。另显示试验少691整树刷新及4665接口调用但17.93→18.83ms，HOLD/OFF。保持路径动画、接触代理与原联锁。
- 新R8-69只将严格67加入65独立私有候选，保62+63、66/64/60/旧warm/view OFF；生产入口短乘降验证和可逆构建后再真实Windows GPU/物理测试。68区域规划独立。不动G/B25/正式地图/原档/签发/Android/main/develop/PR1–6及0–5.8m NO-GO双挡架，新轨0m，无APK。

## 2026-12-26 · 18:06 P0-66 停靠冗余线路扫描（HOLD/OFF）

- [eb18252](https://github.com/rrfdth2-sys/WindStars/commit/eb18252fabf4cb65660e7e7a2318624511b30b24) [完整复验](https://github.com/rrfdth2-sys/WindStars/blob/eb18252fabf4cb65660e7e7a2318624511b30b24/checks/p0-local-20261224/66-r8/README.zh-CN.md) blob081905982a14b5ab7b6ee37fc10427aa4221e89c，三阶段56项回读。两文件隔离补丁 parked-desk.patch，双车停稳、无调度、无登乘且联锁完整时七区保守关授权，消除304/步净空查询（363→59）；实际请求/运动/复位/故障/公开读取走原全量判定，不缓存净空。OFF仍有39B包装差，reverse重建100Web逐字节原65、70固定资源同。
- 原生三轮ABBA24进程5904步，统计5184步。草原全段每步P50 23.854→23.289ms（仅1/3轮下降），交通5.305→3.504；地下20.084→18.384（3/3），P95 33.977→30.764，交通6.254→3.914；草原站定前两轮P95 27.101→34.619、34.028→37.157，飞行P99 94.084→149.675、六步P95 274.468→310.798，原生收益不稳，维持65。每侧2592步均少304查询，共787968，轨迹与关键状态同、无全量回退。真实软件高档入口15帧对65原记录每帧少1824查询、静2267→443，draw/tri、动作、活动量及计数一致。
- 道岔137步、侵入请求280次扫描并拒绝、公开读取304、故障改变半径立即7784全量且304查询、急停766步735步归零与8合成旧键、OFF300步回原均通过。未测Windows/Radeon/二次Q，未发包，保持HOLD/OFF。
- 后续明确实测定位：原65 270步164复用/106重算，外层保护P50 4.369，重算close 6.067，planFrame 4.242ms/P95 7.037；add验证/collect同范围重复键生成4558对序列逐项相同，两遍各1503645键，第二遍约173ms（摊0.64ms/步，未证实节省）。P0-68仅以65为基准优化同次规划重复生成，保原覆盖/顺序及故障守卫，不引66；P0-67继续客车开门全量保护。原G/B25/正式地图/原档/签发/Android/main/develop/PR1–6不变，双挡架保留，新轨0m，无APK。

## 2026-12-26 · 17:52 R8-65 组合候选 RX7700S 实证（发布 HOLD）

- [aa993e4](https://github.com/rrfdth2-sys/WindStars/commit/aa993e42a199af8f166b53e705e952569158e7f9) [原始验收报告](https://github.com/rrfdth2-sys/WindStars/blob/aa993e42a199af8f166b53e705e952569158e7f9/checks/p0-local-20261224/65-r8-rx7700s-20261226/README.zh-CN.md) blob10811c5479e6766d7de183d921f5c7bc6c092314，26项回读。实台RX7700S D3D11 Edge159 1280×720 DPR1，12会话串行；Q1稳态8会话16段1151帧6834步。62→65草原静6.240→6.225、走5.773→5.781、地下静9.148→8.973、走8.262→7.473 FPS。地下走P95 166.8→200.2ms、最大216.9→467.1ms；四场景反序后增减符号翻转，末轮主机忙碌率15.4→22.4%，长帧无对应同长提交，不能单独归因；不删异常。
- 65草原行走模拟95.12ms，其中Rapier38.08、读数25.46、提交66.25；地下行走模拟96.41，Rapier41.30、读数28.71、提交10.67，每步16.14ms。稳态Forge活动106、无全量，原受控数量未变（受控7784、刚体1414、扫描232/步、复用1182）。此为66针对剩余模拟定位的实际依据，64继续OFF。
- 实台真KHR首转四角28程序全部首读前完成，第三点提交3971→163.9ms、后续rAF4121→367ms；冷圈最大4121→517.4ms、若含首动前序767.4ms；游戏就绪38.346→34.444s，页面至冷完55.908→47.987s，就绪到冷完仍减4.019s，热圈9.615→7.773s、最大267.1→216.8ms，但12移动帧提交仅783.3→775.3ms，单对不外推。原133program及266shader日志保留，54轮询26次未完成、终态全28就绪。首次立即抢转、严格反射及可见桌面呈现未测。
- Q2首次第三帧提交677.6→104.4ms、随后间隔967.7→383.8ms、程序净增3→1；步行回位再Q净增0/0，随后300.3→367.0ms。两版70帧420步对齐状态、draw及tris相同，首三帧活动106/1181/2119，位移2.834m、回位偏差水平0.165m/高度−0.040m，单对不能判断因果。两包及展开Web前后校验完整；65清单d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406、回执7a82596750fbfcd1097ce47e5fc1360a995f8acae014651946865c554efd787e。保私有65与原62回退，发布不放行。
- 当前唯一云端P0-66已收到实际95–96ms模拟与读数数据，继续固定步剩余冗余计算；Windows已释放，待有效候选再单序测试。原G/B25/正式地图/原档/签发/Android/main/develop/PR1–6不变，NO-GO双挡架保留、新轨0m，无APK，Android NOT RUN。

## 2026-12-26 · 17:32 R8-64 RX7700S 真实硬件短测（HOLD/OFF）

- [056b5c14](https://github.com/rrfdth2-sys/WindStars/commit/056b5c14d322e31764092a3be83a5c6e33072fab) [实测原始报告](https://github.com/rrfdth2-sys/WindStars/blob/056b5c14d322e31764092a3be83a5c6e33072fab/checks/p0-local-20261224/64-r8-rx7700s-20261226/README.zh-CN.md) blob f106ba0558eb1bb879d7dbb542c67772b9a984b1。实际 ASUS Ryzen7 7735H、RX7700S/D3D11、Edge159、1280×720 Q1/Q2 同环境各ABBA，共8会话1352窗口帧。Q1站5.83→5.89 FPS、P95 216.9→200.3ms、最大700.7→867.5；轻转4.67→5.18、P95 450.5→367.1、最大751.1→834.2。Q2站5.71→5.69、P95 250.3→217.0、最大483.8→1034.4；首次转离2.30→2.12、P95 800.9→1084.4、最大5889.5→6022.9；回看站6.02→6.20、P95 200.3→200.3、最大200.4→267.0。
- Q2站draw 4663.4→3642.5，平均提交69.38→66.46ms，模拟91.58→88.98ms；两对FPS方向相反。后移一帧核算5.84→6.08，首帧边界可能含前序等待，结论仍不稳定。转离负对照draw/tri完全相同、帧率差+13.73%说明负载波动；输入对齐第3步起draw差≈0，两边同帧新增22程序且>5秒长提交，link API时间<1ms不能推出GPU完成。新增两个程序在启动已出现。Q1 36输入点两对平均-1022.00/-1022.08 draw，提交86.18→78.97/84.77→81.11ms；无法将全部收益归于合批。
- 两包和Web/回执/启动器准确核验：64 build/清单21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2，3f8180af1f4f59982200e805f96a50e0cd34f16744e336b864b5b8a9e2a473c6 为Web回执摘要。14项回读，无地下/Android/独立GPU时间/移动升降可视验证，不修改物理或冻结基线。64独立 HOLD/OFF、不混65。
- 下一任务单一Windows真实62/65组合稳态、冷暖、Q2首Q/重复Q；云端P0-66只定位实际65固定步剩余CPU并尝试一处高收益改动。原G/B25/正式地图/双挡架保持，新轨0m，无APK，真机Android NOT RUN。

## 2026-12-26 · 17:19 R8-65 完整世界受控合流私有 Web（发布 HOLD）

- [3196df1](https://github.com/rrfdth2-sys/WindStars/commit/3196df181c9a7b7fb4c4e5f3a46300c5d47aafe6) [真实组合报告](https://github.com/rrfdth2-sys/WindStars/blob/3196df181c9a7b7fb4c4e5f3a46300c5d47aafe6/checks/p0-local-20261224/65-r8/README.zh-CN.md) blob 4379fc0556e8e54e2033e387ec558dc682870204。62+63 仅 8941B 净增量，848源项，原 62 846项不变、1改1增；实际四组构建双开100 Web 28055334B，单62/单63/双OFF分别逐字节原62/61-R/61；70固定资源原样。原 WARM59 变量名只指新 KHR 模块，无旧预热，60/64未纳入。KHR缺失不启用。
- 云端软件强制支持扩展固定四角：第三点CPU提交3406.6→229.4ms，冷圈最大3566.5→516.6ms，28程序全在首次读前完成，原133程序/266shader日志，无失败；热圈最大22665.8→35415.3ms，单次共享机器有并行负载，未证实整体验收。主/阴影像素0差，反射36/1638400最大1级差，旧重复12/491520，严格HOLD。真实无KHR诊断守原路径0提前队列、131程序/262shader日志。
- 原控制器两版各3309步同轨迹，原紧停735步0速度；Q2.831909m，无全量，乘降8旧键未改，开门106→7784仍HOLD。实际高档短走/飞/Q330步，未全量。随包真实Q2首次及步行返回再Q各2.834m，前3帧活动106/1181/2119、首Q第3帧3新程序、重复0；软件无KHR、位置差0.165m/高度−0.040m，未能归因。Q2和首转复验工具待同机RX7700S。
- 私有 ZIP 129项/17,810,113B，SHA256 9ec1893e20b83854b99eeed93ae65566f47597948afc0b1b3c88558c74a3a637，100 Web SHA 7a82596750fbfcd1097ce47e5fc1360a995f8acae014651946865c554efd787e，独立重建/文件库回读/启动清单一致。已发本人，保留62可回退。待当前64真机短测完毕顺序单机62/65，真实FPS/热冷转/首Q与重复Q。未动原G、B25、正式地图、原档、Android/签发/main/develop/PR1–6，双挡架保留，新轨0m，无APK，Android NOT RUN。

## 2026-12-26 · 17:13 P0-64 支架逐视锥批绘独立候选（北京时间，晋升 HOLD）

- [9a4745e](https://github.com/rrfdth2-sys/WindStars/commit/9a4745ef343bd4079bf71cbd74f24725e3195b7f) [实际对照](https://github.com/rrfdth2-sys/WindStars/blob/9a4745ef343bd4079bf71cbd74f24725e3195b7f/checks/p0-local-20261224/64-r8/README.zh-CN.md)，报告 blob ad44114e3984b4890228e6c7fa1ed527114f4fe0。62 上仅 7459B 可逆渲染补丁，520 原构件、9 独占材质，主/镜分别视锥选择并读取真实世界矩阵，保留活动平台及原状态、材质和物理。开关 OFF 后原 62 全 99 Web 逐字节匹配。
- 同机位软件 Q1 draw 4495→3473（−22.74%），Q2 4687→3665（−21.80%）；转离目标差为 0，面数不变。17 机位最终画面及阴影完全一致；反射 30/2457600 像素最大 1 级差，全在目标投影外，原 A/A 38、B/B 25。连续真实软件入口 30 对帧全部 −1022 draw，19 状态字段一致，位置差 0，Q 2.832m、飞 6.122m/升 5.560m。Q1 12 对定帧 CPU 74.756→70.357ms（8 对更快），提交墙钟 80.30→79.55ms；Q2 站定单轮最近秩提交 P50 69.6→103.2ms、新增 2 程序，真实 GPU FPS 尚未测，晋升及合流 HOLD。
- 私有可逆 Web 候选 122 项/17,792,300B，SHA256 d1c225f2dc20351428c3b88edf98f157bbdd995eb7206a00de788db476841f8f；99 Web 清单 3f8180af1f4f59982200e805f96a50e0cd34f16744e336b864b5b8a9e2a473c6。包与数值已核。62+63 合流 R8-65 不含 64；先用 Windows RX7700S 单机短对照 62/64，确认 Q2 退化与实际 FPS 再决定合流。未改物理、正式地图、原档、G/B25/Android/签发、双挡架，新轨 0m，无 APK。Android NOT RUN。

## 2026-12-26 · 16:38 P0-63 RX7700S 首次转镜真实 GPU 验证（北京时间）

- [ba15c41](https://github.com/rrfdth2-sys/WindStars/commit/ba15c41a8d888064f1c64823c00de80797bb844a) [实测报告](https://github.com/rrfdth2-sys/WindStars/blob/ba15c41a8d888064f1c64823c00de80797bb844a/checks/p0-local-20261224/63-r8-61r-rx7700s-20261226/README.zh-CN.md) blob `c5a77f155ef22e5649ca3db7f72a1417bb63ec96` 实读，21文件回读。原生Edge159 D3D11 RX7700S KHR_parallel_shader_compile真实可用；无实验强开，Q1 1280×720，独立新会话61→61-R→回退61，均Check-First-Turn.cmd。候选未含62。
- 游戏就绪35.181→35.1665→34.6545s，第三点提交4150.1→169.1→4177.5ms，冷圈最大间隔4271.0→350.3→4337.9ms，页面至冷圈结束56.682→48.854→53.329s。首动至主画面响应1706.4→424.1→946.3ms；就绪到真实拖动时刻有差，不能保证任何时刻都更快。热圈最大267.0→400.2→283.7ms，热圈均值193.20→198.12→194.11ms，仍卡顿，不晋升。
- 4角+65/+130/+195/-65分别2/6/18/2程序全部提前就绪，移动帧新链接28→0→28，首次真实程序日志6222.3→45.0→6237.5ms，三版最终133程序/266shader日志/原状态和uniform查询皆保留，无错误。14材质、12批7帧，单批最长10.4ms、批CPU合68.8ms，54次查询总0.1ms。独立GPU反序第三点4027.3→129.6ms；Q2第三点提交4073.0→197.2ms（独立口径）。真机未复核三缓冲逐像素或可见屏幕/Android，云端反射严格HOLD保留。
- 两包测试前后校验通过，原61回退真实跑通；保护基线、存档、正式地图、main/develop/PR、原G/B25/签发、NO-GO双挡架均未改，新轨0m，无APK。用户已收到真机冷转实证。下一R8-65受控合流62物理+63异步，小候选中明确默认/设备不支持回退，64独立继续地表剩余绘制。

## 2026-12-26 · 16:17 R8-62 RX7700S 真机同轮 ABBA（北京时间）

- [055bcc0](https://github.com/rrfdth2-sys/WindStars/commit/055bcc0744ae6dc21d107e67befa7ea87001453c) [原始报告](https://github.com/rrfdth2-sys/WindStars/blob/055bcc0744ae6dc21d107e67befa7ea87001453c/checks/p0-local-20261224/62-r8-rx7700s-20261226/README.zh-CN.md) blob `8d9f754601867641310a93623bc5561027d533cf` 实读；2提交16文件回读。同台7735H/RX7700S、Edge159无头WebGL2 ANGLE D3D11，1280×720 DPR1 1×，Q1同天气和时钟、ABBA 16窗1076帧6435步，当轮旧61对照而非混历史数。
- Q1 FPS 61→62：草原静5.32→6.19(+16.5%)、走5.11→5.48(+7.3%)、地下静7.40→8.76(+18.5%)、走7.29→8.63(+18.5%)；P95分别233.6→200.1、250.2→250.3、183.5→150.1、183.4→150.2ms。草原走首对P95 250.2→283.7，最慢383.8→433.7ms，仍卡顿/HOLD。Q2单次静止草原4.85→5.57、地下6.69→8.26；原入口首次Q间隔901ms、提交648.6ms、程序110→113。
- 草原/地下静止模拟109.03→85.69 /112.49→92.30ms，Rapier43.03→38.03 /45.47→41.15，渲染提交68.34→65.93 /10.72→10.57ms；草原draw4469不变、三角约558.7万。相同六步帧地下模拟112.61→93.25及走111.81→91.69。每步完整位姿1414→232；16窗活动106、无全量，真实旧八合成键保持。外层独立时长未暴露 NOT RUN；非显示器呈现/Android/客车门/未知编辑。两版文件完整验真；冻结范围/NO-GO双挡架未动，新轨0m，无APK。下一阶段单机61-R首转对照及非地形剩余绘制，不复跑旧全套。

## 2026-12-26 · 16:14 P0-63 首次转镜异步程序准备（北京时间）

- [28d64a9](https://github.com/rrfdth2-sys/WindStars/commit/28d64a9ec9acc41109662c53c182246453dd0d27) [README](https://github.com/rrfdth2-sys/WindStars/blob/28d64a9ec9acc41109662c53c182246453dd0d27/checks/p0-local-20261224/61-r8-first-turn/README.zh-CN.md) blob `ca1aa9f2bee887e39413e47d4f0967aef812c103` 实读，39文件回读。基于原61独立 Readiness.patch，默认OFF、私有R8-61-R显式开启（未合62）。Q1 Chromium158 ANGLE SwiftShader实验并行路径，四个角度28个程序首次读取前均确认就绪，保留真实编译/链接错误检查。
- 61→61-R首次可交互28.31→29.21s，第三点提交2322.4→196.2ms，冷圈最大间隔2499.9→600.0ms，页面启动至冷圈结束37.88→34.87s；热圈仍有约10.1s软件渲染停顿。默认后端KHR缺失时提前提交/轮询0且原26程序/52着色器日志保留，未宣布所有设备支持。
- 十组固定机位/准备期间主RGBA 0/9216000 和阴影0/10485760 差异；反射34/1638400、最大1级（未启用重复对照10/491520、1级）。严格三缓冲字节检查HOLD，非降低画质，未测Q2/Android/GPU。未晋升。
- 私有同机复测ZIP WindStars-R8-61-R-Web.zip 126项17802781B SHA256 42fd76cc8e526bfb884e56abdaf7fa373b0d6cb810df9df8d2babcbbf0079f29，99 Web build e80cf126f4fd41af935e9f488ead40f6c829f030dd77b74e895079ce259c251c；[package-proof](https://github.com/rrfdth2-sys/WindStars/blob/28d64a9ec9acc41109662c53c182246453dd0d27/checks/p0-local-20261224/61-r8-first-turn/package-proof.json) blobcc96ffa0057fc383ee796784e031161ffb356795。个人Library文件已核；待62同机任务结束后同一机器顺序复测61-R，不与62混比。原G/B25/正式地图存档/Android/签发/保护分支/NO-GO双挡架均不变，新轨0m、无APK。

## 2026-12-26 · 15:56 R8-62 停靠轨道重复位姿读取优化（北京时间）

- [83700d9](https://github.com/rrfdth2-sys/WindStars/commit/83700d9f3a1af627b199c41f20d4fcd76aae22c1) [README](https://github.com/rrfdth2-sys/WindStars/blob/83700d9f3a1af627b199c41f20d4fcd76aae22c1/checks/p0-local-20261224/62-r8/README.zh-CN.md) blob `61087167fd2da5d58c9593407e597ab6fc516b7b` 实读，31文件已回读；独立 feature/p0-62-r8-s43-20261226，基于61，仅3文件6372B s43-62.patch，预热/60 OFF，新增 VITE_WS_PRIVATE_P0_S43_62=1。3组330/426/426件已证停靠运动学轨道复用，实时速度与3秒保护范围保留，运动首写撤销全部组缓存，未知编辑全量。
- 每步完整位姿读取1414→232。原6193远件同步屏蔽/恢复中位0.116/0.119ms单次筛查，不屏蔽 solver9.268→14.156ms，故不盲删旧休眠。原生ABBA4260步，草原及坡道每步模拟P50下降17.14%/21.52%，外层8.51→4.48及9.96→5.72ms；逐步轨迹/健康/动作/查询与全索引次数一致。首对P95草原35.07→40.60ms保留HOLD。
- 真实高档软件离线Web 4轮216帧1296步，模拟均值260.17→214.22ms、原生查询40.59→36.57ms，逐帧draw/tri/程序/碰撞/查询次数一致；Q2.834m、飞15.982m水平/12.073m升高且无全量；首对Q查询P95 49.4→61.8，不能代替设备FPS。东端双向各50步，426件同一步撤销复用，三次101m射线同；异常叶片编辑恢复7784、Q实墙前余0.723m不穿、制动第735步归零及8合成键同。客车开门、坡道两步离地仍HOLD。
- 847源SHA a65aaf3c1a03b7e15e2e14ac7092f2194235ae903b382141e3f19d849bbed931；99生产Web 28050861B SHA6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707；OFF原61 98文件逐个字节同。私有完整独立ZIP 122项17790863B SHA b837bc82998d3ac4a5c96cd6e734cd5f7e5908ec993e3af5926d6105c7a0de16，已检查文件登记并交付用户，同机RX7700S复测进行。原G/B25/正式地图/Android/签发/main/develop/PR、0–5.8m双挡架均不动，新轨0m、无APK、Android未测。未晋升为流畅版。

## 2026-12-26 · 15:10 R8-61 真机同画质 GPU 测试（北京时间）

- [e31aa010](https://github.com/rrfdth2-sys/WindStars/commit/e31aa010d58233e21ed461803ca4614e9080f89e) [原始实测](https://github.com/rrfdth2-sys/WindStars/blob/e31aa010d58233e21ed461803ca4614e9080f89e/checks/p0-local-20261224/61-r8-rx7700s-20261226/README.zh-CN.md) blob `3c465f3c0da71fa72775348f69634816df3604d8` 实读，三次提交10文件回读。Windows Ryzen7 7735H/RX7700S、Edge159无头WebGL2 ANGLE D3D11、1280×720 DPR1 1×同天气时钟、关闭自适应/晃动/模糊；14窗口684 rAF、4103固定步、264独立GPU区间，各一轮非屏幕呈现/Android/EXE。
- Q1 57.1→61 FPS：草原静止5.48→5.38、首转3.30→1.40（完整时间1.31）、预热转4.67→4.71、短走4.99→4.90；地下静止7.76→7.69、首转4.74→4.63、预热转6.31→6.00、短走6.75→7.45；Q突进3.38→4.66、飞行3.44→4.00，两者全量帧31/33及23/34→0/46及0/40，飞行水平距离不同25.08/30.28m，非严格动作轨迹等长。Q2地表静5.19、地下静7.37、首转1.91、预热3.71。地表静draw中位减640但平均提交仅约1ms改善；两处静止仍每帧6步、模拟109.0/106.6ms、Rapier43.3/43.1ms。
- 同12角独立探针第三角 57.1→61 首圈CPU提交4796.9→4253.6ms、下一rAF 5021.8→4854.8、draw12837→5009、首传buffer12316→983、仍18新程序，getProgramInfoLog4048.6ms；61二圈97.5ms。临时关闭检查仍4219.1ms，ACTIVE_UNIFORMS 18次累计4000.8ms，明确为首次同步程序就绪等待、不能分解为单独编译/链接/驱动。首圈28新程序，共6306ms日志等待；原检查恢复且生产包98文件原SHA不变。GPU计时含CPU供给等待不能相加。
- 真实客车开门停稳106→7784/总21793→21808，原dock55-owner回退保持、Rapier59.0→137.9ms，后续9快照全量；HOLD。旧八合成键同。未更改B25/G/正式地图、签发/Android、NO-GO双挡架、main/develop/PR，新轨0m，无APK。R8-61非流畅候选，高收益后续针对远区物理重复操作及真正异步程序准备。

## 2026-12-26 · 15:00 P0-60 非 Forge 静态区休眠（北京时间）

- [a056521](https://github.com/rrfdth2-sys/WindStars/commit/a056521da7190a31ea7d1eedea8d78b7b620e685) [验收](https://github.com/rrfdth2-sys/WindStars/blob/a056521da7190a31ea7d1eedea8d78b7b620e685/checks/p0-local-20261224/60-r8/README.zh-CN.md) blob `4aa1501cb07d0994557f9a48906921d2eaa10a73` 已实读。四提交19文件；独立分支 feature/p0-60-r8-static-20261226，8,346B四文件可逆补丁、开关 VITE_WS_PRIVATE_P0_STATIC_60=1，58.1叠加源码摘要 `261c1f459503b6d0f2c6de0b2bc728ffd596be69e01448fff96cbdc0b46b7f8d`。
- 出生世界21792：Forge7784、原求解区9580、区外独立2999、刚体附件1429。新增显式登记1133件395格，6m格、5cm外包、6m退出及1.5秒宽限；第24步求解启用7922→7110（-10.25%），Q40步11458→10855；远件同步求解后恢复原查询，未删除原几何。
- 原生6006步空档/Q/地下坡道/同车往返和重载最大位置差0m，407000次保护盒比较无相交；额外27步未知变形恢复全量，最终修正峰值并短程复验。原坡道599/600短离地、客车1379步dock55-owner全量不变。Q P95 37.677→42.309ms、坡道22.264→25.062ms，站定P50 20.585→19.503ms；整体性能 HOLD，非实际GPU，未默认推广至61。保留61为独立已交付候选，60仅对照可逆分支。B25、原G、正式地图/存档及0–5.8m NO-GO双挡架不改，新轨0m，无APK/Android实测。

## 2026-12-26 · 14:49 R8-61 区域渲染/物理联合完整试玩（北京时间）

- [0c3ab0e](https://github.com/rrfdth2-sys/WindStars/commit/0c3ab0e67c68deacfb36aff0034b7f17ab7cdd78) [README](https://github.com/rrfdth2-sys/WindStars/blob/0c3ab0e67c68deacfb36aff0034b7f17ab7cdd78/checks/p0-local-20261224/61-r8/README.zh-CN.md) blob `9ebbc7d8044ac1217a55f516b7ff11045a3bfa20` 实读，两提交20文件回读。完整 R8-57.1 + 58.1 + 59 主补丁，两个应用顺序、单独逆向同，847源SHA256 `7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21`，31开关含VITE_WS_PRIVATE_P0_FORGE_58和VITE_WS_PRIVATE_P0_TERRAIN59，暖预热OFF、不含60。生产Web 98项28,047,213B，70固定资源同，清单 `8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e`。
- 同包原生独立Q 99步位移2.831909m，36步7784→1181，40步4670非Forge求解休眠，12次索引更新；站外自然行走14.282928m后召车/紧停766步、活动106、八旧键不改；27步半径异常恢复全量7784，保原保护。软件Chromium真实高画质Web草原出生5324→4685draw，主相机Forge 328→14，实际Q 114步20次采样2.8334m、继而飞60步12.624m/升9.883m，零全量和求解绕过，飞后活动106。
- 61生产冻结1280×720Q1三机位，右转14647→4869、结构3372→2631、地下394→264draw；三主画面/阴影像素一致，水反射2像素差最大1级，496省略无样本/地下109有样本保留。真实Web非硬件FPS；客车开门全量保护、首次转镜慢仍HOLD。
- 独立私有 ZIP 121项17,788,888B SHA256 `8f8d080a34fe7556e3e644f89116e278ea5cd2f1bff10ceb8e8235e875a9e1f9` 回读一致，已向用户交付，独立R8-61资料目录。保持正式地图、原G/B25/main/develop/PR1–6、5.8m NO-GO双挡架，封闭Forge不新授权，新轨0m，无APK。RX7700S同机代表性新版本硬件实测已开始，额度39%，60非Forge继续，未混入此版。

## 2026-12-26 · 14:33 P0-59 区域绘制批次实现及40%重点模式（北京时间）

- [a696c134](https://github.com/rrfdth2-sys/WindStars/commit/a696c13482f9069cfb4bbad714652dc2635f2aa7)，[README](https://github.com/rrfdth2-sys/WindStars/blob/a696c13482f9069cfb4bbad714652dc2635f2aa7/checks/p0-local-20261224/59-r8-terrain/README.zh-CN.md) blob `2eff4e0dc9e2fa3d9e33a0a03957fed26c5c5a77`，[WARM](https://github.com/rrfdth2-sys/WindStars/blob/a696c13482f9069cfb4bbad714652dc2635f2aa7/checks/p0-local-20261224/59-r8-terrain/WARM.zh-CN.md) blob `0a4b0496f16d7468ce8c5e2b02b36942b809d505` 实读，三阶段19文件回读。原57.1同场景SwiftShader WebGL2 Q1同帧7机位：静止5160→4518(-12.44%)、右转14697→4892(-66.71%)、结构3385→2644(-21.89%)、左转1655→1360、岸边3833→3436、开口2126→1991、地下394→264(-32.99%) draw。右转固定回返结构主4857→111、反射4918→111；保原S43活动道岔和阴影163draw/519081三角面。
- 7主画面720p与7阴影1024²逐像素一致；5份水面反射15像素最大单通道1级差，不能说反射全字节一致。原1,108次省略批次均无深度通过样本，109次有样本全保留。沿用48m/438批次/52211实例；主/反射独立视锥，地表遮挡保64m最小视深、未知与洞口不裁、阴影不变。原56/57.1体积不变；额外内存数组9,841,504B，首次上传+1,743,904B，软件首次提交2144.4→2619.2ms未提速，复转99.4→74.5ms；硬件性能仍HOLD。
- 可逆主差分19306B SHA256 `ad10450d9d25bf86e4159594b98cff59d9b4ea4ac9729145eedfa306f4af1a83`，VITE_WS_PRIVATE_P0_TERRAIN59=1，独立选配warm 2739B SHA256 `f21a9bffe33ac21d274002768c4acc59f9e2a9e4508c7a065d76e7f0f106bcb0` 默认OFF。预热独立软件实验右转新增程序链接26→2，保全部日志读取/原报错路径，日志等待1876.1→469.7ms，但离线读回有数十秒额外等待、两进程哈希不同，不宣称真正冷转修复。
- 额度实查40%（61额外credits未动），用户规定转重点，已通知。当前仅P0-60非Forge静态休眠、P0-61综合58.1+59真实生产Web候选构建。暖预热选配不当默认；综合后使用用户 RX7700S同画质单机顺序复测。正式图、资源、存档、G/B25/main/develop/PR1–6/Android签发不改；5.8m NO-GO双挡架保留、新轨0m、未出APK。

## 2026-12-26 · 14:31 P0-58.1 正常动作区域碰撞预热修复（北京时间）

- [50eec44](https://github.com/rrfdth2-sys/WindStars/commit/50eec4443fdb20dc5e750f44ab891354a488a820) [README](https://github.com/rrfdth2-sys/WindStars/blob/50eec4443fdb20dc5e750f44ab891354a488a820/checks/p0-local-20261224/58-r8/README.zh-CN.md) blob `5f6a2cd78c822d15e9bea80d80e0fdb89699e507` 已实读。私有57.1叠加4文件、可逆8757B player58.1.patch，开关VITE_WS_PRIVATE_P0_FORGE_58=1，源码SHA256 `bc7a57f7d739273a75e8987e0f77e56352bf1e166947f25d6e364172efaad3c8`，无需重复套用两文件版。
- 正常飞行第45步Forge7784→106，Q第36步7784→1181，99步查询重建72→12，两次飞行及恢复2227→47，Q第40步非Forge solver选中328、4670远区继续休眠。完整预测盒不裁短，仅枚举登记非空格，8192与4096格上限保留。523盒/4096坐标、安全61负例、15正常回归；原生99步Q、7289步完整探索每步最大差0m，地表、地下、游泳、遇墙、矿车遇阻和紧停回放通过，原坡少量离地/误攀留档。
- 58.1 短Q串行P50步进32.27→25.14ms，求解24.11→13.86ms，完整模拟39.39→32.94ms但P95 55.24→67.21ms（尖峰HOLD）。客车开门第3667步仍独立全回退保护，未借矿车证书。仅原生，设备帧率与生产Web NOT RUN，不宣称真机改善。
- 用户14:21要求立即实装区域碰撞/渲染。P0-60接续非Forge静态重复细分和远区休眠，P0-59同期实现区域绘制优化；待两者可逆成果，受控合并同源生产包再真机对照。原G/B25/正式地图/Android/主干/PR1–6保持，双挡架保留、新轨0m、未出APK。

## 2026-12-26 · 14:26 RX 7700S 冷转镜和高画质实测收口（北京时间）

- [80c3859](https://github.com/rrfdth2-sys/WindStars/blob/80c3859943f4cb6718c011e088c966b19fa95d28/checks/p0-local-20261224/57.1-rx7700s-extra-20261226/README.zh-CN.md) blob `498f3aef681806e347e628e4210e61fa6f8f2286` 实读。三版首圈同角度18次 getProgramInfoLog 同步等待分别4575.8/4431.0/4369.5ms；二圈0次，57.1提交4796.9→147.1ms、绘制12837→12821/约463万面，GC9.55→0.79ms。独立GPU查询480有效区间（可能含CPU供给等待，不等于GPU纯工作时间，与CPU耗时不可相加），未强制finish。首次长帧另有12316次首传缓冲、29首传纹理、18新建/首用程序，不能只归因为shader编译。
- 高Q2 720p 1×单独8窗441间隔：地表静止5.49、首次转镜1.72、预热4.86、走5.39；地下静止8.46、首次转镜4.98、预热6.39、走7.42 FPS，单轮波动不证明高档优于中档。54有效窗3403帧间隔、480独立GPU区间（含额外首转跟踪）全部保留，报告及54图/原日志在本机，私有HTML已送用户。硬件整体HOLD，正式地图、资源、个人数据、AI应用、原G/B25/main/develop/PR1–6未改；Android未测。后续不重复本轮旧基线，优先实装区域渲染、物理分区和正常动作回退小补丁，再同源实测。

## 2026-12-26 · 14:20 RX 7700S 同源 P0-55/56/57.1 实测（北京时间）

- [55/56 35a9127](https://github.com/rrfdth2-sys/WindStars/blob/35a9127fc49d20e12a3ec0131fdf68fa113df111/checks/p0-local-20261224/56-r8-rx7700s-20261226/README.zh-CN.md) blob `2bcd0c5e2852028a4acfb4d073681fe328328ec1`， [57.1 8c25f74](https://github.com/rrfdth2-sys/WindStars/blob/8c25f749a6f036080ca6e9e70b6bd4a54c6aeebc/checks/p0-local-20261224/57.1-r8-rx7700s-20261226/README.zh-CN.md) blob `1c8e3cd08c5f2a3504e7fedbefb12e2dc2780b24`，实读。真实 Windows RX 7700S / Ryzen7 7735H / Edge159 ANGLE D3D11，1280×720固定1×Q1，同合成档规则/天气/时钟，各独立顺序无头上下文。测 rAF 及 CPU 提交，不是显示器呈现、GPU完成时间、EXE或Android。55/56 28窗1850间隔，57.1 18窗1112间隔。
- 55→56轨道同车召回576步（前96帧）：重建572→255，FPS4.80→5.84，模拟187.6→151.7ms；全程16.886921m，636步632→315重建、4.87→5.83FPS。地下静止56三轮7.39/7.58/8.35，55 7.60；走6.74→7.14。地表静止5.60→4.85、预热转4.29→4.45、走4.99→4.56。静止及召车等所有上述55/56窗口Forge活动106；常规场景未证明稳态提升。
- 57.1 地表静止5.48、冷转3.30（含尾帧全时长约2.34）、预热4.67、走4.99 FPS；地下静止7.76、冷转4.74、预热6.31、走6.75。地表静止5108 draw/5938841三角面，提交68.1ms、模拟103.3ms、Rapier41.1ms；地下164 draw/838880面，提交11.3ms、模拟107.3ms、Rapier43.3ms。活动106不代表非Forge物理已优化。
- 57.1 真机 Q 3.38FPS、飞行3.44FPS，正常动作触发 out-of-domain-or-motion 106→7784；客车停稳/开门9.77→5.31FPS，Rapier40.8→151.0ms、draw432相同、模拟82.2→166.8ms，空车收板仍全量；矿车开合活动106。硬件性能HOLD。
- 本机阶段预报的附加诊断：57.1同角度首次提交4796.9ms，18次 getProgramInfoLog 调用累计4369.5ms，主线程GC 9.55ms；再次同视角提交147.1ms。预报待独立诊断回执确认，不能断言全部是 shader 编译。P0-59同画质绘制提交/冷转镜诊断与P0-58正常动作物理回退并行，均独立小补丁。当前真机验证仍运行，合规源、原地图/存档、双挡架不变，新轨0m，无Android/APK。

## 2026-12-26 · 13:45 M03 双景步行往返（旧 R20 独立候选）

- [a96eea1](https://github.com/rrfdth2-sys/WindStars/commit/a96eea173bd7b4f1c1b8c0aa82c1ddb835e68b44)，[阶段报告](https://github.com/rrfdth2-sys/WindStars/blob/a96eea173bd7b4f1c1b8c0aa82c1ddb835e68b44/checks/m03-moon-walk/RESULT.md) blob `b1f2b29a2ee7c2f476429209d4efd6a38285639a`，[M02交接](https://github.com/rrfdth2-sys/WindStars/blob/a96eea173bd7b4f1c1b8c0aa82c1ddb835e68b44/checks/m03-moon-walk/M02.md) blob `86b2f55edea40372ffe0656fbb25ce2393a82cea` 实读，54文件回读一致。原银月南麓车站→银月林径牌→绕旧楼阁→镜月北岸月弦架→返回同车。三车原生219.081m / 4204步全程接地，景观ON/OFF轨迹字节同；R20统一网页真实触控累计283.172m（含触控反复修正，非路线长度），1580步行采样帧均接地，459触摸指针，回同车同座，原有星光013/014收集，七旧键同。
- 林径牌2draw/242面、月弦架2draw/568面，0物理/0点光新增。原211.132m遗漏旧楼阁撤回，北绕修正版保留。旧 R20 最低画质SwiftShader，非硬件帧率或R8-57.1整合验收。原严格跨宿主最大3.261mm、林径牌观察余量两帧0.927347/0.990681m、楼阁遮镜、车侧扫掠约0.45m与S12原坡接地五步异常继续HOLD，保留原生与Web中断证据；S12 Web 只到原坡头未完成。综合R8暂未合入。
- 云共享盘紧张，停止本阶段重复渲染、不新派M03，保留小型迁移补丁18,215字节（R20原图OFF 93文件逐字节一致）。正式图/原G/B25/Android/main/develop/PR1–6不改，挡架保留、新轨0m、不发APK。待P0性能、可玩综合版优先验证后再推进。

## 2026-12-26 · 13:41 R8-57.1 完整世界独立综合试玩（北京时间）

- [c7732ae](https://github.com/rrfdth2-sys/WindStars/commit/c7732ae0147cc84b1a3a935c0deabf012fc68991)：[验收](https://github.com/rrfdth2-sys/WindStars/blob/c7732ae0147cc84b1a3a935c0deabf012fc68991/checks/r8-unified-20261226/README.zh-CN.md) blob `8191d00b6353634b3c648fc6b1180b1d8c3d7f4a`，[PC交接](https://github.com/rrfdth2-sys/WindStars/blob/c7732ae0147cc84b1a3a935c0deabf012fc68991/checks/r8-unified-20261226/PC-HANDOFF.zh-CN.md) blob `41e87b42d06596043a379ce9e763701f67aa75e6`，实读。合流 P0-56 / M02-48 / C03 joint / M02-49 焦点；原70固定资源及世界来源一致，单一生产97文件，SHA256 `115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a`。空档、站外V2、3服务5车2升降机2挡架、7,784 Forge 碰撞体，初始活动106。
- 同版原生模拟DOM：正常草地出生自驾至站、乘客车往返7,289步；站外续档/自然到站5,037步，载客37.47858m、空召18.73929m。原车、窗座、观景、东端拒离、车内拒收板、离板0.709m安全收板重登及离站续档 PASS。Q 2.831909m 同落点，矿车1,388步正常开关106活动；真实故障回退 PASS。
- 解压实际软件 Chromium 离线高画质正常出生/走1.195152m/关闭重载位置误差0.000458m。站台960×540/640×360各三状态，18次受信触控仅预期两点击，98控件、239,497采样点；实测到空车紧急停车，完整乘降与往返为同版原生而非完整Web。软件性能不推断硬件。
- 17,783,629字节独立私有 Web ZIP SHA256 `b02bca263fcd44fd023191e5b87bcbbf15ad9ff9498bdd2c5c2a056366116dfc`，用户已收到；Windows 双击 Start-WindStars.cmd，独立资料目录。实际 RX7700S 同源55/56与57.1 GPU测试在进行，Android NOT RUN。
- HOLD：正常飞行、Q和客车开门分别触发 out-of-domain-or-motion / dock55-owner 全量7,784回退，不能借矿车证书授权客车；坡道一误攀步及21离地步。P0-58聚焦合法移动回退，不降画质、不放宽未知/越界保护。B25、G、正式地图、5.8m NO-GO双挡架、封闭权限、main/develop、PR 1–6不改；新增轨道0m、不签发APK。M04与角色美术独立成果尚未合入此版。

## 2026-12-26 · 13:24 RX 7700S 真实硬件 P0-37/P0-49 对照（北京时间）

- [66a72f7](https://github.com/rrfdth2-sys/WindStars/commit/66a72f7554bc6ae1f01c19da995597f6f3260c33)，[本机报告](https://github.com/rrfdth2-sys/WindStars/blob/66a72f7554bc6ae1f01c19da995597f6f3260c33/checks/p0-local-20261224/49-rx7700s-20261226/README.zh-CN.md) blob `1bc0772f2f1114ddfe8ba7e9faa992c56d6e3876` 实际读回。Windows Ryzen 7 7735H、RX 7700S，Edge 159.0.4402.78 ANGLE D3D11真实GPU，离线游戏 WebGL2 headless 游戏rAF，不是显示器呈现或EXE。Q1中画质1280×720、倍率1、关自适应，合成8键，独立上下文10秒每场景。103个游戏文件、P0-49原SHA及882源码输入核验，1,263间隔、18原始截图。

| 场景 | 37 FPS | 49 FPS | 49 P50/P95 ms |
|---|---:|---:|---:|
| 地下静止 |9.77|9.72|100.1/133.5|
| 地下首次转镜 |5.75|5.82|116.8/517.1|
| 地下短步行 |10.01|10.11|100.0/133.5|
| 乘车停车 |4.41|6.19|150.2/200.3|
| 地表静止 |6.45|6.39|150.2/183.5|
| 地表预热转镜 |4.65|5.81|166.8/233.6|
| 地表短步行 |5.59|6.18|150.3/183.7|

- 旧停车每百步重建100→1.61，停车平均FPS约+40%。P0-49地下转镜最大1.15秒；地表首次转镜最大5.62秒（仅14间隔，只作卡顿诊断），地表静止4,268 draw/约514.9万三角面，帧内154.6ms，模拟81.9ms、Rapier50.6ms、CPU渲染提交67.8ms（非GPU完成）。地表步行接地样本缺失仍HOLD；不同背景负载及首次/预热视角不强归因。明显不足30FPS，实际用户机器仍卡。未关闭程序或修改真实存档。独立EXE、Android未测。
- P0-56/57是不同私有R8基线，52处本地工程未有确切原源，仍未实机。现安排从已验证P0-55/56生产 Web 私有产物做精确可核验传输，供同机同条件A/B，P0-57仍由唯一合流owner完成后再测。不可把P0-49结果视为最新。用户已收实机图文说明，不修改原地图/冻结/旧档/挡架、新轨0m、无APK、无私有资产GitHub上传。

## 2026-12-26 · 13:17 M02-49 焦点修复与坡道反例（北京时间）

- [5b7086f](https://github.com/rrfdth2-sys/WindStars/commit/5b7086fc695a6cd5f1036d8f3a252e0368b41948)，[回执](https://github.com/rrfdth2-sys/WindStars/blob/5b7086fc695a6cd5f1036d8f3a252e0368b41948/checks/m02/local-m02-train-ux-20261224/49-input/README.zh-CN.md) blob `f78482ff5907f1999f7e5986f833cce866a6d774`，十文件回读一致。唯一运行增量 [`49-focus.patch`](https://github.com/rrfdth2-sys/WindStars/blob/5b7086fc695a6cd5f1036d8f3a252e0368b41948/checks/m02/local-m02-train-ux-20261224/49-input/49-focus.patch) SHA-256 `17d8af58e15cf7badb1bbc7ebd64ca57caddebea5b19f576ae90f8546bf857fd`，C03 a6d9b67 导出后应用12行客车焦点逻辑，joint 285 src从46ab1a75至 `2916a025c5c7cb53cfabf2b1576ca0615b0232fece746523391bb5353248b5f2`。真实 Chromium 原样 DOM 长按Space误切视角1→0，Tab后Space/Enter各一次，触摸/键盘跳跃和模拟手柄输入通过；单次 Space 原异常未稳定复现，未整图重测，原48真实Web边界保留。两个源候选类型/可逆通过。
- 完整R8原生坡道真实同点，持续前推`m02.ridge-tide.exchange.exit.6`，第456步触壁（距脚底0.339107m），0.2s意图候选起攀457→468仅延迟，离地均21步，**不合入46**。无阈值、地形、碰撞、站牌或主控修改，坡道 HOLD。已交唯一 P0-57 合流owner，M02小修阶段停止。不改主干、正式图、B25/原G、原档、PR1–6、Android/签发，挡架与0新轨保留，无APK。
- 用户电脑新注册设备已在线，另启动一条 Windows RX7700S 真机测试；待具体帧数，云计算结果不替代真机。三项运行为 P0-57 综合候选、M03、本机性能验证。

## 2026-12-26 · 12:59 M02-48 完整 R8 正常大世界入口及原客车往返（北京时间）

- [3e5097f](https://github.com/rrfdth2-sys/WindStars/commit/3e5097fc8f43ddb9e1676ced600eff539823afa1)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/3e5097fc8f43ddb9e1676ced600eff539823afa1/checks/m02/local-m02-train-ux-20261224/48-r8/README.zh-CN.md) blob `fb2ede8a3e3e05a9395ef84b8e0dc8aee08e3983`，四提交32文件证据回读。完整R8原生正常草地空档7289步（真实飞行与原坡道14.378m）及站外普通V2 5037步（步行14.283m）分别到站，原两节编组载客18.73929m×2=37.47858m，含空车召回56.21787m，离站返回主世界。真实Web连续乘降采2550步，落座观景、起身40步漂移约8微米、踏板被占正确拒绝，再走开收板及重登同车；实际普通站外重载偏差0.000621m、八合成旧键四次值一致、数据未改原档。原R8正常入口、SW适配、空档出生/V2复制无需47演示localhost或试验场。C03联合960×540及640×360六面板状态18受信按下仅召车紧停2点击；默认角色9控件25,596/25,596可触，22条选择器隔离客车类；联合仅空车紧停，开门/落座未重跑。完整R8载客双向仅原生，Android/Windows/FPS NOT RUN。
- 保留 HOLD：合法首次飞行 `out-of-domain-or-motion`、客车开门 `dock55-owner` 分别使活动106→7784，未放宽保护；P0-57已接真实第二节车体/地板/墙/顶/座椅/踏板核验需求，与原矿车闭舱凭证区分。银岭坡道一次误攀（距中心约4.805m、1步、竖速3.28m/s）；S14 0.2s意图候选偏外40步离地→0，中心仍2步离地。浏览器 Space 松开产生无pointer vista点击，需区分真正键盘激活和角色控制。M02-49独立小范围收口这两点，交P0-57唯一合流owner，不重复48已有长流程。原 A/原 G/B25、主干、PR、正式地图、Android/签发、所有挡架、原档不变，新轨0m；封闭 Forge 无公共路权，无APK。

## 2026-12-26 · 12:57 C03 精简合流源码移交（北京时间）

- [a6d9b67](https://github.com/rrfdth2-sys/WindStars/commit/a6d9b67274b53a4d51b7aee5cf97edc41df17426)，[使用及回退](https://github.com/rrfdth2-sys/WindStars/blob/a6d9b67274b53a4d51b7aee5cf97edc41df17426/checks/cloud-c03-owner-20261226/README.md) blob `60bc63c455dc13041064bf33dd994454c26ec368`，7 文件远端逐字节回读。28,410B `overlay.patch` 及 `control.mjs`/manifest/receipt，M02-48 客车+56 query（或已有触控客车）去重 input-ownership，复用22条客车 CSS class 隔离；不覆盖原大世界 main.ts/轨道/存档/联锁和 Service Worker。六种起点正反、11 份差分顺序重放、10 冲突拒绝及严格 TypeScript 均通过；joint/jointTouch 285 src SHA-256 `46ab1a752fe39cc9586989b32becaa3acfaeeca94dd2f64ed07d2edc0c0bb907`，845全源码 `71dcc47395b65427456f9c203408846aba61cf77e35541b11c61294cb4a783d8`。真实源码合流，非生产Web/原生实玩/Android通过。已交唯一 P0-57 综合构建 owner，禁止重叠手动拼装，优先真实同版入口验证。保所有既有 HOLD、冻结范围、双挡架与0新轨。本 C03 精简阶段收工，P0/M02/M03仍运行；云盘空间不足，并非额度已耗完。

## 2026-12-26 · 12:55 P0-56 查询优化、M04 实景、C03-AR2 完整 R8 角色 D（北京时间）

- P0-56 [c6e61934](https://github.com/rrfdth2-sys/WindStars/commit/c6e61934069dfb3be57b28180effd37d9bfe5fb6)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/c6e61934069dfb3be57b28180effd37d9bfe5fb6/checks/p0-local-20261224/56-r8/README.zh-CN.md) blob `a136ed0f055ca2792c743d99eb4826e8e160b8d2`，[review](https://github.com/rrfdth2-sys/WindStars/blob/c6e61934069dfb3be57b28180effd37d9bfe5fb6/checks/p0-local-20261224/56-r8/review.json) blob `2b7aa017307ec6324fefc78cd63c996c690874ff`，46 文件读回。真实R8 原生到站692步重建683→366，其中intersection635→77，收舱每115步116→2，完整3542步2768→1047（−62.2%）；四轮同画质软件 Web 每移动段572→255，合并帧内416.7/845.2→369.4/696.1ms，但 rAF 1016.6/2333.3→1033.3/2799.9ms，净性能 HOLD。外层查询量不变、额外候选核查开销增加，30逐步守卫射线均保留。实车目标区障碍启用当步双车制动，收板真实胶囊占据拒绝，59故障保持全量，47等距钢轨不同实体94独立命中/94负例确认支撑等效。同一 M04 坡道活动278–344，与55一致，原两步短离地HOLD。误突进8192格上限未改、合法主动突进NOT RUN。M02-48 cc86dd39 5路径只读适配通过，未运行合包；已启动 P0-57 单一宿主owner做真正同源全R8性能+铁路合流及短验证，优先完整地图和原正常入口。原资产、OFF、双挡架保留。
- M04 [afffba2](https://github.com/rrfdth2-sys/WindStars/commit/afffba2cee553bdef78784d4b1882e34e3a827ba)，[README](https://github.com/rrfdth2-sys/WindStars/blob/afffba2cee553bdef78784d4b1882e34e3a827ba/checks/m04-ab/README.md) blob `a88fdbce75e9ad65359b523e3842079b9c2f8e1d`。实际 Chromium 完整地图游记，仰天误到访修复，切层及返回0/6、正确取景1/6，双岩高画质同机位约2cm；M04主相机6 draw、10,071三角面，零新增实时点光/碰撞，原全帧714/3,506,349→722/3,516,420。云软件高画质负载不同，不据此推断真实FPS。原生12,974步279.37m全程满血、原车升井后下车62.24m、回乘才记岩台到访；不加到此前2,089.66m总账。62文件583,680B补丁安装与回退通过。用户已收真实双岩前后图、游戏地图；其余五景及原车浏览器视图和最终单次贯通 HOLD。三轮资源受阻后收口，不重启多余视觉任务。
- C03-AR2 [5a8c65e3](https://github.com/rrfdth2-sys/WindStars/commit/5a8c65e3bb3f0176c917eca2e1eaad6a147a5b01)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/5a8c65e3bb3f0176c917eca2e1eaad6a147a5b01/checks/c03-r8-20261226/README.md) blob `abbec0607ebe0cb3663abc97541eaceef5ec656b`，33摘要、5构建复核。真实R8角色D保65骨28动作169,202面和原材质，同GLB+1,616B；D的R8四击156姿态臂发61→0，2700步764→221，四击14/37/64/101共106伤害不变。实景地表/地下与原动作、原落座观察，两版绘制峰值一致，P0-54独立类型检查及构建通过但未与P0-56/C03最新时序组合。部分跑动/下落穿插、空连10/12、浏览器起身及原收板HOLD；短时间校准仅原版，D未跑。已送用户44.9秒实际实景对比视频及13页报告，保Forge可编辑配方及可回退原模型。云空间严重不足后收口，Android/Windows/FPS NOT RUN。
- 共享盘99%（约193–217MB可用），节省重复大构建、已保全部原成果及冻结范围。M04、AR2完成本阶段后暂不派新重负载线程，仍有P0/M02/M03/精简C03四线运行，周额度50%，40%重点切换未触发；非因额度耗尽。正式地图/原G/B25/主干/PR/Android签发/原档不动，挡架不撤、新轨0m、无APK。

## 2026-12-26 · 12:45 C03 连击预输入及蓄力时序（北京时间）

- [4930ce4](https://github.com/rrfdth2-sys/WindStars/commit/4930ce4f4e72a263efb2a665a0da37794b16519c) 与复现 [c95f4db](https://github.com/rrfdth2-sys/WindStars/commit/c95f4db57a33a660eac8f6a5e1847458aaa199aa)，[回执](https://github.com/rrfdth2-sys/WindStars/blob/4930ce4f4e72a263efb2a665a0da37794b16519c/checks/cloud-c03-timing-20261226/README.md) blob `95fa8fbed03a2cc401a64748f3ee8cc81a4aacb0`。55 文件回读、源候选 273 文件 SHA-256 `a8fc8ec213681ccb7744b88583fb909a6eb221a46f2219691141043785835332`。真实 R8 `game.ts`、`animation/motion.ts` 两处时序增量：预输入42/53→53/53，最早有效松手四连实扣43→106；蓄力姿态与底层减速第8步关联，8/24→24/24。旧美术 e74 仅缓冲数值联合53/53、tail15/15，未引入AR2。原入口54/54、111步法对照相同、65骨28动作、70静态文件不变，实际960×540 Web 受信触摸四连/取消/零残移，控制时间戳非帧率。
- 出生坡地空连仍10/12：0°末击高差4.779m>2.2m原限制、−90°首击固定方形障碍且后续高度/朝向未命中；原星庭平地四向241伤害。38步短移0.420296m，19步正常蓄力减速，原目标积分0.446114m，取消次步恢复正常，未发现吞杆；不改原物理/伤害门槛。满推四步短离地HOLD，真实敌人连追失败保留，E→Q→轻普攻第51步击败、角色满血，不替代失败记录。Android/真机FPS NOT RUN。下一短任务只制作精简可逆组合源码与实证对接，避免重复渲染和云盘资源耗尽；正式图/B25/主干/PR/旧档/挡架与0新轨不动，无APK。

## 2026-12-26 · 12:06 C03 小横屏触摸及换乘 UI（北京时间）

- [3ad40a2](https://github.com/rrfdth2-sys/WindStars/commit/3ad40a218a1bf1841aa4b461dd1887a3fc82de2e)，[README](https://github.com/rrfdth2-sys/WindStars/blob/3ad40a218a1bf1841aa4b461dd1887a3fc82de2e/checks/cloud-c03-touch-20261226/README.md) blob `f80de2e600f7b411316e8a2e8aebe0591087401f`，[差分](https://github.com/rrfdth2-sys/WindStars/blob/3ad40a218a1bf1841aa4b461dd1887a3fc82de2e/checks/cloud-c03-touch-20261226/touch-layout.patch) blob `738cc314c9f3a6cbe5b4c267119c87a6a33f134d` 回读。16 文件全量及干净克隆正反差分复核。真实完整 R8，原小横屏攻击中心被面板覆盖，Chromium 触摸交给禁用收板键。仅 `src/style.css` 最小调整，960×540 20 目标中心14→20，九角色控件内区19,315→25,596/25,596，攻击内区126→2,724/2,724，Q/E各0→1,517/1,517；1280×840同样20/20。回中Q右向点积1，三指攻击、摇杆、相机独立捕获，取消后漂移0m；真实触摸召车、开板、进车、落座起身、返回站台 PASS，坐/起各0m漂移。原技能54/54、65骨/28动作、70静态资源保持，95文件生产构建。额外七尺寸仅布局验证，320高度拥挤；软件启动/可选截图超时留原记录。未测收板、四向空连10/12及旧38步短移HOLD，Android/签发 NOT RUN。
- 新短上下文专修真实空连/短移，必要时同已验 AR e74cadf7 缓冲差分做输入释放联合验证，不重复角色美术或改 M02 收板。保持正式图、B25、主干、PR、原档、挡架及0新轨，未签APK。M02-48独立保持新HUD与客车面板共同验证，待焦点阶段统一清单。

## 2026-12-26 · 11:28 P0-55 开舱局部登记及实际上坡优化（北京时间）

- [f5d454bc](https://github.com/rrfdth2-sys/WindStars/commit/f5d454bc5481c2fcc1abbd7da3e1cc658c7d148d) 45 文件提交后回读；[完整回执](https://github.com/rrfdth2-sys/WindStars/blob/f5d454bc5481c2fcc1abbd7da3e1cc658c7d148d/checks/p0-local-20261224/55-r8/README.zh-CN.md) blob `f2a96dbd5825dc48218ec7cf5f13230a35716c91`，[review.json](https://github.com/rrfdth2-sys/WindStars/blob/f5d454bc5481c2fcc1abbd7da3e1cc658c7d148d/checks/p0-local-20261224/55-r8/review.json) blob `693240d12a033075e3e08324c0f685a3b3225f9d` 回读。完整 R8 实际 Web 开舱/收舱活动 7,784→106，两固定步等窗共288步重建288→5；真实原生3542步六次局部重新登记、一次正确拒收，零全量回退；52种异常仍全量保护。原生同段1818步累计重建53/54/55 =1645/1854/1270。保留原车辆流程、双挡架和52,211视觉实例/材质，70静态资源不变。Web 低画质 SwiftShader 收舱帧内 P50/P95 54→55 为403.7/907→262.9/481.6ms，rAF 间隔反而变长；未证明净帧率，硬件 NOT RUN，不能替代设备测试。
- 原 M04 指定地形返程短段原生真实行走 668 步、44.82m、上升16.30m；旧 R8 活动2→52,211，新278–344，步内索引670→131，XYZ/接地/生命摘要一致，两版坡顶2步暂失地后恢复。原始乘客输入仍 HOLD（起身残留突进0.957942m，引发预测超范围回退），1818/3542步验收使用临时 C03 input-ownership 补丁，未并入生产 Web。默认关闭实际走动通过，字节仍差14，以干净 R8 回滚。
- 召车692步仍683次重建（635次 intersectionWithShape/634 首先遇移动矿车；345调用来自 occupied），车旁收舱115步115次首先遇角色胶囊；每步剩30条安全射线。P0-56 独立下一阶段聚焦等价移动 owner 局部查询索引/有凭证缓存，保未知全量保护，禁止跳过占用检查。M02-48 已接收同 R8 集成注意：旧客车47临时 localhost/新档站台出生入口不得锁大世界，空档正常出生、非站台V2恢复及自然到站；56.218m 含召回，载客往返37.478m、单向18.739m。冻结范围、正式地图、主干、原 G/B25/Android/签发及 PR 保留，不撤挡架、新轨0m，无 APK。

## 2026-12-26 · 11:20 M02-47 客运同车召回及窗座观景 Web 往返（北京时间）

- [ca1dc46](https://github.com/rrfdth2-sys/WindStars/commit/ca1dc46122dccbbcc4221a5fa1ed4d6d6e7266b0)，[原报告](https://github.com/rrfdth2-sys/WindStars/blob/ca1dc46122dccbbcc4221a5fa1ed4d6d6e7266b0/checks/m02/local-m02-train-ux-20261224/47-RESULT.zh-CN.md) blob `1af5ec91f5962c422f055298e7ac44234826a9a6`，[独立核验](https://github.com/rrfdth2-sys/WindStars/blob/ca1dc46122dccbbcc4221a5fa1ed4d6d6e7266b0/checks/m02/local-m02-train-ux-20261224/47-verification.json) blob `7a85b1460e38f35af11691d06f980fb6d4cf76eb`。旧 R20 原资产隔离 Web，4536 固定步同一两节编组 `m02.ridge-tide.exchange.car.passenger`：空车召回 18.739m、载客东端及返回各 18.739m，共 56.218m，2875 位移步，原实体及句柄连续。实际步行上车 6.857m，靠窗落座、车外观景、禁止行车起身，车内收板拒绝，东端无站台下车拒绝，回站步行下车/收板，紧停 0.772→0m/s 及重新进站 PASS；28 受信触控，880×480 / 640×360 / 390×844 面板检查，不改 C03 控件。8 个合成旧键六次逐值相同，30 个存档内存回归通过，OFF93文件 27,941,502B 与前序候选字节相同，原 A 不动。
- 实测低 DPR0.35、SwiftShader 软件 WebGL、关闭 Chromium 音频输出，早期 DPR1 音频错误和截图超时保留，未测音频播放/硬件FPS。完整 R8/P0-49 联合仍 HOLD，旧 R20 不替代实际当前全图；岩台北站 `m02.silver-ridge.b` 距本次最近约50m，误攀/坡口未重测。封闭 Forge 1040.450733m 仍仅实体安装无公共路权，挡架保留、新轨0m，无原档/主干/正式地图/B25/Android/签发更改。下一 M02-48 短任务优先实质适配恢复的完整 R8，复用已验证 input-ownership 乘客联锁、同一真实候选乘降、收板负例；不重复旧 R20 开发。Windows / Android NOT RUN。

## 2026-12-26 · 10:09 M04 六区探索和真实原车往返（北京时间）

- [0b7123a](https://github.com/rrfdth2-sys/WindStars/commit/0b7123adf7fb54cbd0ef9dca9902ecaaae5c0ac5)，[README](https://github.com/rrfdth2-sys/WindStars/blob/0b7123adf7fb54cbd0ef9dca9902ecaaae5c0ac5/checks/m04-ab/README.md) blob `ad4d5e03317e5409770d307c22cb9dd9467f22b7`，[exploration.json](https://github.com/rrfdth2-sys/WindStars/blob/0b7123adf7fb54cbd0ef9dca9902ecaaae5c0ac5/checks/m04-ab/exploration.json) blob `623c5917cec5bb4198b9bd4c76a42d80ef806a7d` 回读。真实原生 R8 同一试游角色经两次普通 V2 存档接续，从出生处步行矿厅及潮汐廊站、原车升降至岩台晒染坡离车往返并回乘、反向制动原泊位、走回草原，经双岩、花湾、归燕隘和桥往返，共 2,089.66m（含升降及站台诊断等三维距离）、46,774 步、最低生命 100；桥面往返各 428 步未失地，4 线索 1 枚归燕星光。涉及旧 D 和新 D 两版本分段，非最终版本一次启动全程；游记重载按原设计清空。既有 V2 只读兼容、OFF 与干净 R8 字节一致、tour 96 文件 28,080,575B、70 原资源一致，54 文件 460,800B 补丁重复安装通过。独立 M04-D 683f1c6 已实际上载。
- 原站牌坡口 18 序列 9 异常保留 HOLD；原地表坡面有跑动离地帧，31 点站立检查通过。旧 R8 Forge 在返程 [-106.00518,-23.54629,-150.67496] 至 [-106.0062,-20.13007,-143.12981] 因 character-near-before-controller 活跃 2→52,211；前后原生逻辑 P50 46.319→156.039ms 非受控对照，不外推 FPS。已交 P0-55，避免重复开发。下一短任务只做最终候选实景、实际导航/观察及截图等缺失链路；真实浏览器画面、完整最新单版连续、Windows/Android 均 NOT RUN。未改正式地图/原碰撞、轨道、挡架、存档，冻结基线/PR/主干保留、新轨0m、未签发 APK。

## 2026-12-26 · 09:40 P0-54 完整 R8 区域退出及 C03-AR 角色精修（北京时间）

- P0-54 [4752f42](https://github.com/rrfdth2-sys/WindStars/commit/4752f42bb8f62f75a718b0fa79178b7c8d5fcd73) + [7d86e346](https://github.com/rrfdth2-sys/WindStars/commit/7d86e346ab0953e0c5cb0c9dd1a5775e5a52a736)（19 文件远端回读）；[原始 review.json](https://github.com/rrfdth2-sys/WindStars/blob/7d86e346ab0953e0c5cb0c9dd1a5775e5a52a736/checks/p0-local-20261224/54-r8/review.json) blob `340cbb2b50879ade3ccea0b9f9a1c387dc58aaf0`。完整私有 R8 而非 P0-49，实际生产 Web 342 步零回退；Forge 52,211→7,784，场景总 66,220→21,793，438 视觉分块、52,211 实例及材质摘要一致。原生两轮正反覆盖后 53 活动 7,622，54 为 203（−97.34%），700 轮轨射线、双挡架及冷复访 203→679→203；不是封闭线路载客或 FPS。已有 C03 ownership 原生对照 1,818 步乘降，踏板首次命中胶囊正确拒绝，再行走 0.5593m 后安全收起，旧键未变。原版输入依旧 HOLD，开舱形状修改永久全量回退 7,784，索引更新 941→1,150，净效益未判；OFF 产物相差 78 字节，以干净 R8 回滚。P0-55 新阶段查已知 owner 变形后恢复区域调度及全图同画质帧时，不改原联锁；Windows 离线，Android NOT RUN。
- C03-AR [1081d93e](https://github.com/rrfdth2-sys/WindStars/commit/1081d93ec13f7ba895f62d1ab255ecc760cc982a) 与 [e74cadf7](https://github.com/rrfdth2-sys/WindStars/commit/e74cadf7c0eb07731e58dd8d2f71408d78fbcd33)；[回执](https://github.com/rrfdth2-sys/WindStars/blob/e74cadf7c0eb07731e58dd8d2f71408d78fbcd33/checks/c03-character-art-motion-20261226/README.md) blob `240c876834446bd46cf5045bc9541c01c2fa0f11`。真实 R20 演武场：27 束背发、两条结带精修，156 姿态结带交叉 156→0、手臂 66→20（仍有残留）；四连击重心/握剑/剑光调整，维持原节奏 14/37/64/101 命中与 106 总伤，输入缓冲提前 33.3/50/33.3ms。65 骨、28 动作、169,202 三角面、原材质及绘制批次不变；GLB +1,616B，gzip +646B。真实 Chromium 在线/离线、原生/演武场多项回归；六页报告和 15 秒对比视频已送用户。完整 R8、Windows/Android/移动性能 NOT RUN；AR2 继续独立整图实景载入、残留穿插收口和 Forge 配方，不重复 C03 控制器。
- 两条新短上下文已启动，原任务完成并停止；其余四线继续。全程 B25/正式地图/main/develop/PR1–6/原挡架/旧档保留，新轨 0m；无 APK、无私有资产上传。

## 2026-12-26 · 09:05 M04-D 探索回路及站牌接触测绘（北京时间）

- [683f1c6](https://github.com/rrfdth2-sys/WindStars/commit/683f1c690c483c527c76e582a3dc45e1e5fa5dec) D协作阶段12文件回读：归燕隘原出生点往返575.088m全程无伤，摄影谜题4类误领奖励修复；岩台原车回乘12,735步/步行62.192m，轨迹与历史两组匹配，3正22负判定通过。旧测试定位文件缺失，以原S12真实站台坐标初始化一次，其后无重定位。12文件22,834B私有overlay，WS_M04_D=1 WS_M04_D_RIDGE=1 默认OFF，浏览器/Android NOT RUN。
- [station-contact.md](https://github.com/rrfdth2-sys/WindStars/blob/683f1c690c483c527c76e582a3dc45e1e5fa5dec/docs/m04-d/station-contact.md) blob183bf15c616ef66fb00123dd5440869b5c264207回读。原岩台北站坡口经过或减速1–2cm短失地；偏站牌0.14m造成约0.057m胶囊重叠，真实句柄 m02.silver-ridge.b.station-sign 触发误攀、连续40步离地。18段压力序列9异常（非独立概率），HOLD，未改原碰撞/站台/联锁；沿中线提示已补充。将实证交给 M02-47及主A+B+D综合候选，尽量复用46误攀修复，不改正式地图。D协作阶段停止，不另派第七条；冻结、挡架、主干/旧档/APK皆保留。

## 2026-12-26 · 08:55 C03 蓄力微步转向修复（北京时间）

- [c8c6189](https://github.com/rrfdth2-sys/WindStars/commit/c8c61898c7af9cd48c63b5fa64318d73b519f88a)，[原始回执](https://github.com/rrfdth2-sys/WindStars/blob/c8c61898c7af9cd48c63b5fa64318d73b519f88a/checks/cloud-c03-control-20261226/README.md) blob4b7746aed661406288219f98831b8a867d1be287 回读。确证完整 R8 私有源恢复（不是P0-49），现有原生三服务/66,100碰撞及生产入口 Web；仅 src/game.ts 差分，保原R20 65骨/28动作、摇杆曲线与伤害/速度/碰撞条件。
- 蓄力微步改进：反向误差180°→0.628525°、实际原敌扣血0→57（血95→38），7组共1,213步完整世界定向1/7→7/7、入口9/19→19/19、原技能54/54，位移/支撑/速度/接地哈希一致，贴墙保原朝向。独立座席起身残移0.000008m，重输入1.648760m；六旧合成键未变。
- Chromium SwiftShader 1280×840 DPR0.36 真实触屏代表场景回中Q右向点积0.000118→1，95文件/70原静态哈希一致、类型检查通过。960×540 DPR0.5 首次攻击按钮遮挡 HOLD；完整空连10/12、车站收板第1,272步仍HOLD，旧短移未复跑。Android、硬件FPS未测；不可用局部触控/软件渲染当真机。整体HOLD，原包保留。
- 新C03短上下文已续办小横屏真实触控遮挡，不重做本阶段；M02负责收板；C03-AR独立资产工作不改原控制器。P0-54已获完整R8源证据可做明确不同旧源的实际Web接入，仍待本机准确49且不抢占DeepSeek。无公式地图、主干、B25、冻结角色/挡架、旧存档或APK变更。

## 2026-12-26 · 08:49 M03 密殿东廊矿脉候选（北京时间）

- [ed6d0d6](https://github.com/rrfdth2-sys/WindStars/commit/ed6d0d64f1f836306b3d1416c8b87abd80264b10) 既有矿廊北壁、原暖灯和柱视觉叠加；[RESULT.md](https://github.com/rrfdth2-sys/WindStars/blob/ed6d0d64f1f836306b3d1416c8b87abd80264b10/checks/m03-rail-vein/RESULT.md) 回读。原R20和真实旧乘降处理器/Rapier原生，S12下车沿S11干地至密殿东廊再登原车，72.5972m、1,357步轨迹匹配、新几何距胶囊≥1.7736m。最终单线宿主，三服务合装尚未最终重跑；角色/初始位置/DOM为夹具。
- 794三角面、912顶点、近景增加1 draw、背向0增量，0新增碰撞/点光/材质；原局部真实场景同机位SwiftShader截图和像素差，默认OFF 93构建文件逐字一致。开关 VITE_WS_PRIVATE_M03_VAULT_VEIN=1，原岩壳/旧灯/统一封存前置，非Android轨道预览。
- HOLD 原S12坡头离地1帧，站台侧余量0.4496m低于既有标准；不把隔离往返当作正式乘降门放行。完整大世界Web/最终三服务合装/Windows帧率/触控/Android NOT RUN。新短上下文继续串联已验M03景观的独立可达路线，不改其他M04区域/P0核心/正式图、挡架、里程、冻结或APK。
- 用户08:47修正剩余额度阈值：从并行开发转重点开发为40%（取代50%），至阈值非重点工作线有界收尾/阶段提交，优先性能和完整可玩接入；不购买或自动使用额外 credits。

## 2026-12-26 · 08:23 M02 第46阶段误攀修复（北京时间）

- [4ed7aeb](https://github.com/rrfdth2-sys/WindStars/commit/4ed7aebecd5618dddd93edc4b10d0e943c699d12) 四文件远端回读；[46-native.json](https://github.com/rrfdth2-sys/WindStars/blob/4ed7aebecd5618dddd93edc4b10d0e943c699d12/checks/m02/local-m02-train-ux-20261224/46-native.json) 原生 Adventure.tick+Physics.move 真实旧场景，92 历史位置/接地样本匹配。D19触墙误攀离地40→0步，E21 30→0；持续顶墙0.2s才起攀、主动跳落稳、反向走3.006m、跨块支撑、输入重置、默认OFF逐步一致和回退通过。仅 src/game.ts 最小补丁，开关 VITE_WS_PRIVATE_M02_WALK_CLIMB=1。隔离 PASS，原 A 保留，完整联合 HOLD；物理源和后续 P0 不同，Windows/完整Web/同车实乘回乘/联锁/真实旧档/Android NOT RUN。下一独立短上下文 M02-47 续办既有正常召车、乘降或车厢体验，不重做46，不涉及C03/P0重叠核心。未改主干/地图/挡架/冻结/APK。

## 2026-12-26 · 08:21–08:24 P0-53 宿主接入及 C03 操控修复（北京时间）

- **P0-53** [89cf9467](https://github.com/rrfdth2-sys/WindStars/tree/89cf9467bb9e598e2a50f3d14b88fb2b853339e3/checks/p0-local-20261224/53-host)，7 个文件；原单一调度器、真实两份封闭施工包 1,040.450733 m、7,784 登记碰撞、52,211 渲染实例。隔离 480 60Hz 步正常全量回退 0/480，481 检查中 24 次规划、457 次覆盖复用；缺一辆车、越界、geometry epoch 更新均恢复 7,784。原控制器越过49.095m，制动50.413m、急停759.379m、实体障碍扫掠停47.226m，双挡架、40/40接地通过。局部宿主 PASS，真实玩家/车辆/升降输入为隔离注入；Windows 离线、准确私有 P0-49 主机/ZIP 未取得、真实乘降/升降/旧档、完整游戏同画质 FPS/P95/Android NOT RUN。新增开关默认 OFF。不改正式图/NO-GO/里程。原调度器仍单调唤醒，活动744→975→1018→4089→4296，已派 P0-54 独立新短上下文，针对远区退出与防反复激活的高收益热点；旧任务停止。
- **C03** [3b0f873](https://github.com/rrfdth2-sys/WindStars/commit/3b0f873dae953b5b2ff712698177d01ba66d476f)，[release-ownership.patch](https://github.com/rrfdth2-sys/WindStars/blob/3b0f873dae953b5b2ff712698177d01ba66d476f/checks/cloud-c03-world-motion-20261224/release-ownership.patch)只改 src/game.ts，修复后续取消误清已有有效攻击队列。原生对照 [release-comparison.json](https://github.com/rrfdth2-sys/WindStars/blob/3b0f873dae953b5b2ff712698177d01ba66d476f/checks/cloud-c03-world-motion-20261224/release-comparison.json)：10种丢招修复，定向 14/25→24/25，四连实际伤害72→106，三档57/82/126；14控制项一致，唯一旧版短移0.420296m HOLD。座椅状态交接、受击、旧档合成键保护、类型/补丁回退 PASS。真实R20角色与控制器原生，模拟DOM/pad，完整Web/真实进出站/Android NOT RUN。冻结角色分支和原骨架模型保留。新短上下文续办空连/移动手感，C03-AR独立资产与动作精修不重叠。
- 用户08:06恢复多线开发、08:08要求后续短上下文阶段接续、08:11追加角色建模技能表现；共6条并行，阶段实证/隔离/保同画质。余额按真实读数，不买额外credits；08:21实查96%。主干、PR、B25、正式地图及签发继续冻结。

## 2026-12-25 · 23:55 P0-52 端部常驻碰撞守卫与按需预热（北京时间）

- [55eb5fc](https://github.com/rrfdth2-sys/WindStars/commit/55eb5fc29bc2b92adea7ba9b65175c873420a90b) 隔离分支新增 [supplement.patch](https://github.com/rrfdth2-sys/WindStars/blob/55eb5fc29bc2b92adea7ba9b65175c873420a90b/checks/p0-local-20261224/52-guarded/supplement.patch)，blob aad4f216e412e103945d6e2c6339392d024223eb，37,661 字符回读；新增可移植 guarded planner、原生测试与原始 JSON。默认 legacy，P0-51 原注册器不改；新模块只返回预热计划/附加唤醒，不主动禁用其他实体。
- 7,784 碰撞体仍全量注册。已确认全部活动玩家/车辆/井/动态体、当前→预测轨迹、域与 owner geometry epoch 正确时，可将远端 16 m 保护域按需激活，真正双挡架2个持续保留；原 legacy 1,791 常驻。缺失/异常/未知/越界/epoch 变动等13种条件全量7,784回退，任一演员接近端部提前唤醒整保护域，双端活动时2,409激活不变。
- 同一7,784候选，32m 区域 legacy 2,036→guarded 247 激活（−87.87%）；已确认无活动轨迹的远端1,791→2。云端原生 ABBA 40测量步每组，平均求解1.352→0.134 ms（−90.12%），显式查询刷新约0.380→0.075 ms；四组各160/160轮查询命中。非整游戏/设备 FPS。
- 低端显式隔离反向权限从24m预热至13.49189m制动；高端从1016.45073m至1028.64381m制动；额外非Forge真障碍在1017.45060m扫掠拒绝。端部冷出生支撑先于求解预热，80/80步接地、0重叠，行走1.708/1.653m，双挡架始终在。结构dry-run、语法、strict TS、隔离原生PASS；精确P0-49实际宿主的完整actor/epoch/域和查询管线仍HOLD，完整游戏、真实存档/乘降/升降、Android/FPS NOT RUN。
- 继续优先取回本机 P0-49 准确源和既有调度器，不能将两份隔离补丁直接视为已运行整图；保留原包与默认关闭。无正式地图/主干/B25/挡架/NO-GO/里程/APK变化。

## 2026-12-25 · 23:50 P0-51 Forge 可移植接入与区块预热（北京时间）

- [490b3dc](https://github.com/rrfdth2-sys/WindStars/commit/490b3dc06b5c34a54373916cc4e31f8e9b970bd3) 单文件 [adapter.patch](https://github.com/rrfdth2-sys/WindStars/blob/490b3dc06b5c34a54373916cc4e31f8e9b970bd3/checks/p0-local-20261224/51-register/adapter.patch)，blob a95d48987eaf14e9482c22faf3d3ef37022a8be7，41,501 字符已回读。包含 3 个 TS 模块、原生可复测、原始 JSON 及接入 README；补丁解析、只新增文件 dry-run、结构化 Physics 接口严格类型核验无诊断，非整工程编译。远端原源适配，不是 P0-49 私有宿主，未直接改运行源码。
- 默认 OFF 原 52,211 碰撞与视觉 hash 原样；明确开启生成 7,784，319 shared mesh、52,211 渲染实例不变；932 个 6 m 单元、18,279 成员关系、4,260 跨格碰撞（最多 12 格）。59,720 实心角点、73,400 Float32 网格顶点实际 bounds 全包含；8 组区块/跨层/边界预热与全量 AABB 穷举一致，非法/远区越界请求全量安全回退。双挡架、非 Forge 碰撞不误注册，模拟创建故障回滚 PASS。
- 1,791 常驻端部起步，47 m 与 758 m 两处按真实路线预热新增 92/72，原控制器正常制动/急停至 50.41319/759.37907 m；额外真实非 Forge 障碍触发 sweep 并停于47.22579 m；三处胶囊步行各 40 步共 120 步接地，实际移动1.48–1.71 m。原生注册与隔离功能 PASS，P0-49 完整宿主/存档/乘降/实际升降/完整游戏/FPS/Android NOT RUN，集成 HOLD。
- 下一阶段需将补丁安装到准确私有基线，更新注册入口 roster 门槛和唯一调度器；严禁与旧 P0-29/30/44/46 发射器叠加，保回退原包。无正式地图、B25、主干、挡架、NO-GO、里程、APK 变动。

## 2026-12-25 · 23:20 P0-50 游戏性优先地下碰撞原生隔离候选（北京时间）

- [e5fac73](https://github.com/rrfdth2-sys/WindStars/commit/e5fac73b744b657006d90f0d767c4f1b5a99da53) 隔离分支 feature/local-p0-region-performance-20261224，新增唯一可复跑脚本 [p0-50-native.mjs](https://github.com/rrfdth2-sys/WindStars/blob/e5fac73b744b657006d90f0d767c4f1b5a99da53/checks/p0-local-20261224/50-playable/p0-50-native.mjs)，blob 1b23ccf9ad7c189a3837a89c63a2fa03ff9f7e2f，逐字回读。以旧源两份真实封闭施工包重建 1,040.450733 m、10 区、20 边，不是 P0-49 完整私有运行环境。
- 52,211→7,784 碰撞体（−85.09%）；保留 52,211 渲染实例与 15 材质组矩阵 SHA。18 普通边移除 18,920 装饰独立碰撞；普通轨头改连续约 6 m 代理，路基/枕木做局部分段代理，端边、P0-30 实心土建与双挡架保留。历史 P0-49 14,467→候选 7,784（仅数字比较，非同基线 A/B）。
- 云端 Rapier 0.17.3 原生隔离 ABBA，8 热身+40 测量固定步每组：全激活平均求解 58.32/57.38→5.40/5.37 ms（约 −90.7%），显式查询树 13.39/12.80→1.68/1.61 ms；454.186 m 中心 32 m 球窗激活 3,324→245，平均求解 2.47/2.97→0.095/0.100 ms。合成激活窗口不是正式分区策略，不是全图/真机 FPS。
- 原始 11,300 轮轨射线失败 742→0（诊断射线，历史反例 49.094978 m/241.694232 m 通过）；原 RailCart 五组隔离行车 PASS，六组 Rapier 胶囊步行 240 步接地验证 PASS。实际正式角色、正式上下车/换乘、完整升降机/道岔/存档、视觉截图/长时、Windows FPS/Android NOT RUN。隔离原生 PASS，完整集成 HOLD；下一步取得原 P0-49 私有源码后接入真实区块 bounds/预热和关键游戏操作，保同画质及回退，不将旧源候选当作新完整包。
- 内部 Agent 原生执行，无新增 Codex/Work 任务；未改正式地图/运行源码、未合主干、未撤挡架、新轨 0m、未签发 APK。

## 2026-12-25 · 23:11 P0 游戏性优先验收修订（用户明确指令，北京时间）

- **本轮方向：** 同等视觉质量下大幅精简非必要物理。铁路、区域加载与开放探索以可玩、流畅、稳定为目标，不再以物理实验级精度为验收目标。历史原始数据、PASS/HOLD/NOT RUN 不改写；新的候选必须按本轮功能标准重新核实，不能把历史 HOLD 自动改成 PASS。
- **允许简化：** 将仅供观赏的钢轨细件、螺栓、装饰与不可达模型改为纯渲染；对玩家可走的连续静态结构采用低复杂度分段/共享碰撞代理、必要时用轨迹约束和半物理驱动代替逐件精密轮轨求解；远区物理按区块激活，行进方向预加载。允许合理近似支撑高度、接触力和姿态，毫米级轨道/轮轨对比、接触流形与冲量完全一致不再作为单独否决条件。
- **功能验收（必要项）：** 角色可正常行走、奔跑、跳跃、上下坡和探索，不出现明显穿模、悬空、掉洞、卡死或不可达；车辆真实起停、前后行驶、限速/制动、道岔及换乘、上下车、升降机和联锁可用，不因碰撞代理出现无故停车、脱轨或越界。原有挡架和 0–5.8 m NO-GO 不撤、不重建，旧存档及回退路径保留。视觉材质、模型、景观及完整地图不可通过降质或强制区域锁定换性能。
- **验收证据：** 同一构建实际体验关键行驶、步行、上下车、跨区及升降；记录碰撞体总量/活跃量、物理与渲染耗时、P50/P95 和实际可测帧率，区分夹具/云端/Windows/Android。没测就是 NOT RUN；目标减量不是结果。既有 P0-44 49.095 m 无故停车仍属真实游戏功能失败；P0-46 的厘米级支撑变化从物理精度问题改为实际步行与观感复测问题。
- **版本限制：** 仅隔离候选分支开发，保 P0-49 原包可回退；不合 main/develop，不关闭 PR #1–#6，不动正式地图、冻结 B25/Android/签发，不发 APK。此次文档只是标准更新，不代表任何新碰撞数量或 FPS 已实测。

## 2026-12-25 · 04:31 P0-49 停车优化收口 / 本机独立私测包（北京时间）

- [e768c60](https://github.com/rrfdth2-sys/WindStars/blob/e768c60b7231301c9dfad9fbabfe53f363a9690c/checks/p0-local-20261224/49-verify/README.zh-CN.md) 已提交回读。上车前和停车后同帧 RGB 一致；动力起步、道岔、跨界、载车上升 58.435 m、驶出及制动通过；双挡架、8 合成旧键回退 PASS。独立本机 WindStars-P0-49.zip（16,517,546 B，SHA-256 3a4b9c8ce61540c6cdf8a7796695ac04f500b806d2389f83e5887dab17380cc9）112 文件校验，Windows 启动约 20 秒就绪；P0-37 原包保留。长期推广 HOLD：载车下降、长时稳定、启动器实测 FPS、Android NOT RUN；停车仍引用 P0-48 9.907 FPS，非本轮新测。未签发 APK，不上传私有包。共享额度实查 0%，停止新派发，不购买额外额度；冻结、正式地图、分支及 NO-GO 保留。

## 2026-12-25 · 04:21 P0-48 停车重复查询树优化（北京时间）

- [07bea07](https://github.com/rrfdth2-sys/WindStars/blob/07bea07265017ce2501215f91a1a10dff2aed8e2/checks/p0-local-20261224/48-park/README.zh-CN.md) 已提交脱敏报告及逐帧证据并回读。Windows RX 7700S Q1 1280×720 完整世界：停车 FPS 6.497→9.907（+52.5%），P95 166.9→116.9 ms，查询树重建 240→4；步行 22.908→25.058 FPS、P95 83.4→66.8 ms，但步行未触发候选，差值不归因。实际乘降、双挡架、8 合成旧键、碰撞失效 PASS；动力行驶、实际升降、同帧像素、长期稳定性、Android NOT RUN，稳定推广 HOLD。候选开关 VITE_WS_PRIVATE_P0_PARK48=1（默认 OFF），P0-35/37 保留，冻结和 NO-GO 不动，未发 APK。

## 2026-12-25 · 04:10 P0-47 主画面与反射实例缓存（北京时间）

- [39db5c0](https://github.com/rrfdth2-sys/WindStars/blob/39db5c01f804d2142341f759189996b72652934d/checks/p0-local-20261224/47-frame/README.zh-CN.md) 隔离报告已回读；草地步行每帧实例上传 6.83 MB→34.7 KB（−99.49%），两处主画面/反射零像素差。RX 7700S Q1 720p 实测草地静止 9.106→8.981、步行 9.150→9.232，地下步行 22.606→20.962，乘车停车 5.905→6.326 FPS；草地步行 P95 133.5→166.7 ms，连续接地 HOLD，乘降、挡架、输入和旧档 PASS。整体 HOLD，候选默认 OFF，P0-35/37 不变；停车模拟 139–151 ms/帧，含乘降窗口 328–331 次显式查询树重建为下一优先热点。Android NOT RUN，未发 APK，冻结保留。

## 2026-12-25 · 03:59 P0-46 地下普通枕木支撑审计（北京时间）

- [35066c5](https://github.com/rrfdth2-sys/WindStars/blob/35066c5714a2faceb5d10dce54ac20c431cf3387/checks/p0-local-20261224/46-ties/README.zh-CN.md) 隔离报告与脱敏汇总已回读。Windows 原生 1,488 根普通枕木均支撑角色；过滤单根后胶囊落点中位下降 11.18 cm，1,470 处相邻间隙均真实存在，实心连续代理会填实。HOLD，实际减量 0，Forge 保留 14,467；P0-35/37 不变。新增 FPS、车辆、乘降及 Android NOT RUN；冻结、正式地图、挡架和 NO-GO 保留，未发 APK。停止重复逐件筛查，下一轮查主要渲染及区域更新瓶颈。

## 2026-12-25 · 03:49 P0-45 平共面轨头筛查（北京时间）

- [9143db8](https://github.com/rrfdth2-sys/WindStars/blob/9143db8d9c514205b276843fd62e92fc4f83ea50/checks/p0-local-20261224/45-flat/README.zh-CN.md) 隔离提交并回读；4,996普通轨头、4,960相邻对无一满足平坦共面同向必要条件。减量0，Forge保14,467，未放宽轮轨判据，HOLD不实施。新车辆、行走、净空、挡架、FPS及Android测试NOT RUN。保P0-35及P0-37原预览、正式地图冻结及NO-GO未改，未发APK。

## 2026-12-25 · 03:30 P0-44 地下普通段实心轨头代理（北京时间）

- [d3b9c923](https://github.com/rrfdth2-sys/WindStars/blob/d3b9c9234fd8245135c1b378a36d8a5f0b147453/checks/p0-local-20261224/44-head/README.zh-CN.md) 26 新增文件回读。普通轨头试验修订使 Forge 登记14467→12460（−13.87%），但坡段代理端面法线产生315/748新增支撑拒绝，原矿车49.095m处6步均OBSTACLE/support（原六步RUN），HOLD禁止接入。四段制动、五段步行、净空、双挡架、合成存档与回退PASS，不抵消反例；完整入口、乘降、新FPS、内存及Android NOT RUN。保P0-35/37，原地图、冻结、挡架、封闭权及NO-GO不变，未签APK。组合本地归档审批阻断，单独RESULT.md追加通过，remote.json未生成。

## 2026-12-25 · 02:56 P0-43 非Forge场景件物理过滤（北京时间）

- [272b093](https://github.com/rrfdth2-sys/WindStars/blob/272b093f3a01ce580db2e11c11e3ebffed8cd374/checks/p0-local-20261224/43-nonforge/README.zh-CN.md) 13新增文件回读，原2151项不变。RX7700S完整地图原区域已遮罩6193非Forge，草地启用7810/地下7820；仅副本排除远区普通场景344/342个，两场景单步中位8.05→7.70/9.40→9.80ms，收益不稳定，HOLD，未接入运行版。真实入口短走、旧键、挡架检查PASS；新增完整游戏FPS及Android NOT RUN，保35与37 ZIP，正式地图/冻结/挡架/NO-GO不变，未发APK。

## 2026-12-25 · 02:45 P0-42 非关键世界更新审计（北京时间）

- [3ae2505](https://github.com/rrfdth2-sys/WindStars/blob/3ae2505119e3034fdb15ba9bcceb87fe4544e28d/checks/p0-local-20261224/42-world/README.zh-CN.md) 四新增文件回读，原2147项不变。P0-35草地实走每帧扣除Physics.move之后剩14.087–16.980ms（含铁路）；历史33独立计时再扣铁路后草地0.954/地下1.528ms，尚含必要交互。205草地位置均在鱼群范围外，已有远区跳过。未找到高收益且可安全跳过的世界更新，HOLD；未改运行代码、未复跑游戏，新FPS/Android NOT RUN。P0-35与P0-37保留，冻结红线不变，未签APK。

## 2026-12-25 · 02:38 P0-41 主画面固定支撑合批（北京时间）

- [6667753](https://github.com/rrfdth2-sys/WindStars/blob/66677537fbeac13019829c371d8dd7854f773078/checks/p0-local-20261224/41-main/README.zh-CN.md) 17新增文件回读，原2130项不变；基于P0-35，208固定支撑件合2批，草地/水边主帧与反射纹理零像素差、三角面不变。RX7700S Q1 1280×720主画面绘制1883→1677、整帧4299→4093，静止8.764→9.183、步行9.361→9.442FPS（+0.87%），P95均133.4ms；画面及合批PASS，稳定整图推广HOLD。乘降、挡架、跨界和8合成旧键PASS；草地连续接地仍HOLD，Android/长期/完整制动升降NOT RUN。默认OFF，保留P0-35与P0-37 ZIP，未改正式地图、冻结基线、挡架及NO-GO，未发APK。

## 2026-12-25 · 02:22 P0-40 分区预热审计（北京时间）

- [a933fe6](https://github.com/rrfdth2-sys/WindStars/blob/a933fe6d0988087a347fe6428bca293148238eb2/checks/p0-local-20261224/40-wake/README.zh-CN.md) 4新增文件已提交并回读。复算既有实测每步1414预热检查，其中1182已复用驻停结果，实际格索引草地约4次/步、潮汐0次；全部步前预热只占草地帧内4.58%–4.68%，可省比例更小，未找到明确高收益，HOLD。未更改运行代码、预热、碰撞、画质，P0-35基线/P0-37 ZIP不变；新FPS、乘降、Android NOT RUN。保留安全边界及冻结红线，未发APK。

## 2026-12-25 · 02:10 P0-39 停稳轨件运动标记（北京时间）

- [e97b280](https://github.com/rrfdth2-sys/WindStars/blob/e97b28052b7065f0409311e45b29ab16cedff62e/checks/p0-local-20261224/39-simulation/README.zh-CN.md) 6新增文件已提交并回读。银岭852个停稳轨件仍有Rapier运动标记，隔离零速模式归零；原生求解P50原1.716→候选1.287→原复核1.265 ms，原模式本身波动超过候选收益，HOLD，未改运行源码、未重跑完整世界。完整帧率/真实乘降/Android NOT RUN；P0-37 ZIP校验未变，保持P0-35基线。无正式地图、冻结基线、挡架、通车里程改动，未发APK。

## 2026-12-25 · 02:00 P0-38 反射轨件实例池（北京时间）

- [a12078d](https://github.com/rrfdth2-sys/WindStars/blob/a12078d24c8dcf4f10a212395bd40d7fbad86d9d/checks/p0-local-20261224/38-draw/README.zh-CN.md) 17新增文件回读。P0-35基线，镜面采样后复用原实例池；草地同帧4314→3722、水边4941→2638绘制，反射602→10及2313→10原轨件提交，两机位主画面/反射RGBA零变化，三角面不变。RX7700S Q1 1280×720实测草地行走7.599→8.616 FPS (+13.38%)、P95 170.3→150.1ms、提交55.312→46.871ms，静止7.891→6.903、P95 167.1→250.3ms回退HOLD。一次顺序样本不能外推持续帧率，连续接地仍波动，未达30FPS。三次跨界、潮汐乘降、两挡架/封闭端/8合成旧键PASS；Android/真实档/全线运营/长时NOT RUN。默认OFF，P0-37 ZIP校验不变，不改正式地图或冻结基线，未发APK。

## 2026-12-25 · 01:47 P0-37 完整地图 Windows 候选（北京时间）

- [dd776d9](https://github.com/rrfdth2-sys/WindStars/blob/dd776d95657be8033b9acfac072a08a8a876bcc7/checks/p0-local-20261224/37-preview/README.zh-CN.md) 六新增文件回读一致、原2,097文件不变。P0-35 完整构建，保30/32/34/35，关闭36，原画质/角色/世界；本机 WindStars-P0-37.zip 16,516,966 B，SHA256 9d23d63a3e8e2981263648aac849b7695aed84e60abb6b7476b7312f8fb40dae，112文件校验一致，RX7700S 23.4s进入游戏、退出码0，启动PASS。性能HOLD：同版历史草地行走7.957、潮汐行走12.334 FPS，本轮未复跑FPS；Android、真实档、全线运营、长时 NOT RUN。ZIP及私有素材仅本机，不上传仓库；不改正式地图/主干/冻结版本/挡架，未签APK。

## 2026-12-25 · 01:37 P0-36 世界矩阵复用（北京时间）

- [0b8c1d8](https://github.com/rrfdth2-sys/WindStars/tree/0b8c1d81592ff884386b715f4be40d4c425d81bb/checks/p0-local-20261224/36-matrices) 已提交、20文件回读一致；复用 e47e999 旧矩阵补丁，保留 P0-35 水面采样。同机 RX7700S 完整地图 Q1 1280×720，草地静止6.899→7.665、行走7.533→8.198 FPS (+8.83%)，行走P95 168.0→147.3ms；地下静止14.981→17.724、行走11.436→8.453 FPS（回退，HOLD），地下无反射且两侧均仅更新一次矩阵，未确定回退原因。草地两次更新减至一次；地表、地下同帧画面及地表反射纹理零差异，绘制和三角面一致。双侧三次跨界、实际乘降、8合成旧键、挡架PASS；连续地表接地及整体推广HOLD。末组短断线后四组回执齐全、锁释放，原终端退出码未取回；Android/完整运营/长时 NOT RUN。默认OFF，保留P0-35回退，不将地表收益外推至地下。
- 01:37 实查共享额度4%；按用户要求继续保画质及已有游戏性，不改冻结基线、正式地图、main/develop、PR、挡架及NO-GO，不发APK。

## 2026-12-25 · 01:25 P0-35 水面反射真实整图验证（北京时间）

- [f853b82](https://github.com/rrfdth2-sys/WindStars/tree/f853b82a3d76727992b400f8ae752fe51e89f0f7/checks/p0-local-20261224/35-water)已提交19文件全文回读，P0-34真实完整入口接入M03 5199ac4原修订版，仅远处反射采样无需贡献的静态盒体跳过，原512×320反射纹理、材料、完整画面和物理不改。草地同帧整图绘制6024→4303，反射站场2636→915，草地和代表水边主画面与反射纹理RGB/Alpha均零像素差；水边未产生减量，不外推所有机位。RX7700S Q1 1280×720草地静止7.063→7.175、移动7.512→7.957FPS (+5.9%)，行走渲染提交58.970→53.609ms、P95 161.0→162.0ms略退；正式接入HOLD，默认OFF，保留原候选。实际三次跨界、潮汐乘降、8合成旧键和挡架通过；草地全程接地仍HOLD，Android/真实档/全线运营/急停及升降NOT RUN。
- 01:25实查共享额度5%，用户明确继续且保画质；原P0-36复用尚未在35启用的M03 FRAME_MATRICES旧验证成果，保持同帧像素与真实同机对照。未改正式地图、B25、main/develop、PR、G、挡架和NO-GO，未签APK。

## 2026-12-25 · 01:07 P0-34 固定井架原材质合批（北京时间）

- [a0a1e53](https://github.com/rrfdth2-sys/WindStars/tree/a0a1e53f11c4d7c0f957f4695aab86628f2c017c/checks/p0-local-20261224/34-render)已提交19文件全文回读。基于P0-32（不带31/33），远处274原静态井架盒件按5个原材质实例合批、近处仍原件，保模型、三角面、阴影、材质和所有物理。实际第672步同机位整帧921,600像素 RGB差0，绘制6572→6034，三角面均5,172,876；不等同于所有机位证实。草地同Q1 1280×720 RX7700S静止6.687→7.442，移动6.668→7.346FPS（+10.17%）；移动P95 218.2→180.7ms，静止214.6→223.4ms退，地表连续接地HOLD。双侧各3次跨界及潮汐站实际乘降、双挡架、8合成旧键通过，Android/完整升降/全线行车/急停NOT RUN。正式接入HOLD、默认OFF，P0-30/32原候选保留。
- 实查反射4261/6559绘制，反射站场2636调用，是下一优先项。01:07共享额度5%，明确继续且不降画质；既有P0-35复用既有M03水面反射成果，必须同机位画面和反射纹理、实际水边及整图测试；不降低分辨率、关反射或删可见物。所有冻结红线不变，未签APK。

## 2026-12-25 · 00:51 P0-33 道岔重复检查候选（北京时间）

- [1ba9560](https://github.com/rrfdth2-sys/WindStars/tree/1ba95608f8da33a9bd0b21a94faf88b70f021a24/checks/p0-local-20261224/33-fixed) 已提交回读20个新增文件、10份关键回执。重复到位检查减少1175次，道岔每步1.482→1.171ms(−20.99%)，但同机RX7700S、Q1、1280×720地下行走13.055→12.391FPS（−5.09%）、P95 103.2→109.4ms，静止17.003→15.806；HOLD默认OFF，保留P0-32/30回退。不将局部减时写成帧率收益。地下接地、实际乘降、8合成键、挡架、道岔失效保护与三次跨界PASS；草地连续接地63/80采样，原有问题HOLD。Android、真实存档、全线行车、完整急停及升降循环NOT RUN。
- 00:41用户重申画质不能降低；00:51实查共享额度5%，此前允许继续用完。现有P0-34优先地表约8FPS高绘制瓶颈，同可见外观/画质/分辨率/完整地图，单项区域可见性或批次优化并真实回归，不改正式地图/冻结版本/主干/原挡架/NO-GO，未签发APK。

## 2026-12-25 · 00:35 P0-32 实际移动查询去重（北京时间）

- [03fa168](https://github.com/rrfdth2-sys/WindStars/tree/03fa168916f17b85591e6793bd8ef707d90e25c1/checks/p0-local-20261224/32-query)已提交且回读。从P0-30较优回退出发，不带P0-31；只传递既有排除玩家自己的站台查询条件，移动中全树重建43→4，帧均建树8.484→0.646ms，保留外来障碍、站台失效检测、预热、60Hz固定步。RX7700S Q1 1280×720 同机本轮地下移动10.865→16.799FPS（+54.62%），P95 127.4→84.9ms；静止17.531→16.410（−6.39%）仍HOLD，默认关闭可回退。实际乘降、八个合成旧键、双挡架联锁、三次地面跨界、外来障碍、站台失效检查通过，同第25步首帧摘要一致；既有短暂离地、30FPS目标未闭合，完整载客线路、急停/升降循环/Android NOT RUN。
- 00:35真实共享额度6%，用户允许继续，既有P0-33围绕剩余真实热点，不重复做已闭合的查询重建问题；原地图、B25、G、main/develop、PR、Android签发、挡架及0–5.8m NO-GO保持，未发APK，新轨0m。

## 2026-12-25 · 00:15 P0-31 银岭站场候选与性能回退（北京时间）

- [eb0043f](https://github.com/rrfdth2-sys/WindStars/tree/eb0043f30d56f935585271526353239ac1ac0b90/checks/p0-local-20261224/31-neighborhood)已提交回读。仅银岭站场固定轨道简化，原视觉、移动道岔、挡架、60Hz固定步不变；全世界注册28485→27201、乘降后启用10342→9107。Q1 1280×720 RX7700S同机地下静止21.412→22.426，行走12.581→11.688 FPS（−7.1%），行走P95 120.9→109.3ms、步求解6.935→6.356ms；按需查询树重建53→61次，原因未闭合。630/630原生轨头支撑、原东西道岔回锁、双挡架、实际潮汐乘降、8合成旧键、三次地表跨界通过；既有短暂离地及平均移动帧率回退，HOLD，默认OFF，不纳入较优P0-30。完整线路行车、急停/升降长循环及Android NOT RUN。
- 00:15实查共享额度6%，用户此前授权继续。P0-32基于P0-30，仅针对短真实移动采样中的查询树/CPU重复操作等确证热点，保原游戏功能与可回退候选；不刷登记数字，不改正式地图、main/develop、B25、原G、PR、挡架及0–5.8m NO-GO，不签APK。

## 2026-12-24 · 23:56 P0-30 地下连续土建代理（北京时间）

- **P0-30** [d489d157](https://github.com/rrfdth2-sys/WindStars/blob/d489d15751bed0ab37960f4837dcbfa2b3b9fd8f/checks/p0-local-20261224/30-civil/README.zh-CN.md)，封闭线路10个施工区均处理。实心土建盒17,874→3,528代理；Forge注册52,211→28,813→14,467（累计-72.29%），潮汐站活跃2,897→2,395，全世界活跃10,717→10,215，非Forge7,820活跃/14,018注册。保留全部52,211视觉实例、原轨头/枕、挡架和60Hz步进；施工线仍封闭，新轨0m。
- 同机Q1 1280×720 RX7700S一轮P0-29→P0-30 A/B：地下静止18.142→24.214、往返8.856→12.099FPS（+36.63%）；P95 90.9→54.6/145.1→115.1ms。草地静止8.186→7.992、往返8.639→8.826FPS，静止略退。地下静止求解器7.001→6.099ms/步，模拟38.68→26.12ms/帧。两版实际潮汐乘降、隔离43断面215探测、轮轨、制动、挡架、合成旧档通过；草地两组短暂离地后恢复，正式接入HOLD、30FPS未达。封闭实车/全程道岔升降/用户真档/Android NOT RUN。初版诊断全唤醒，记录HOLD勿接入；修正版无侵入计数已复核。
- 23:56实际共享额度7%；用户授权继续。P0-31集中真实活跃物理负载，分类远区、非Forge与无效运动学更新，择高收益可回退工法，同机同画质验证。B25及正式地图/主干/PR/原G/Android签发/挡架/0–5.8m NO-GO不动。

## 2026-12-24 · 23:42 P0-29 全图同画质实测与继续扩大授权（北京时间）

- **P0-29** [e57932e](https://github.com/rrfdth2-sys/WindStars/blob/e57932eda46cde8cb05f0b8d47ab6274d7ca0f50/checks/p0-local-20261224/29-forge/README.zh-CN.md)，远端22文件回读相符。私测完整世界可运行、正式推广 HOLD；封闭施工线 1040.451m 上18条普通边 [40.657,961.900)m 约921.243m，原两端、站台/道岔/升降以及挡架独立体保留。5952埋入螺栓仅渲染、17964轨腰/轨底/轨床/垫板盒合518闭合表面组；保留4996轨头、1488轨枕及原土建实心盒，视觉52211实例、材质和矩阵不变。Forge注册52211→28813（−44.81%），公共站点启用3520→2897（−17.70%），草地整图注册66225→42827；不把封闭线当作通车。
- 同 Windows RX7700S/D3D11/独立无头 Edge、E21+P0-22/23、1280×720 Q1、DPR1、倍率1 一轮原入口实测：草地静止7.310→7.349 FPS、往返7.783→8.228、潮汐地下静止18.968→20.761、往返9.561→11.227；P95 分别173.6→175.5、161.5→147.6、84.9→66.7、139.4→127.4ms。地下静止求解器每步7.053→6.514ms。均未达30FPS；草地每帧追6步且绘制6556次，仍较慢。四原入口加载、两次真实潮汐站乘降、隔离承托/制动/挡架/异常合成档案通过；两组草地均短暂离地并恢复，接地原因HOLD。封闭线实际通车、完整道岔升降、用户真实存档、内存、长时稳定、Android NOT RUN。
- 用户23:23明确允许继续用剩余额度，23:41要求迅速推广全图地下并大量削减碰撞。23:42实查8%，现有P0性能线继续，优先剩余碰撞中的细碎静态/重复件、简化承托代理及活跃物理负载，目标按游戏功能等价而非毫米级复现。保留P0-29私测可回退，其他正式地图、B25、原G、main/develop、PR、挡架与0–5.8m NO-GO不动。新轨0m，未签APK。

## 2026-12-24 · 23:01 地下 Forge 碰撞体游戏等价验收与限额收尾（北京时间）

用户 22:29、23:00 明确放宽非关键物理数值一致性：以游戏外观、实际运行与必要玩法为标准，允许稳定的非关键误差；优先过滤无实际玩法作用的独立装饰碰撞、重复碰撞，保留轮轨、承托、制动、道岔、升降、步行、上下车、联锁、旧存档和冻结边界。历史 HOLD 不改写，功能未测仍记 NOT RUN。

- **P0-27** [b9a83de](https://github.com/rrfdth2-sys/WindStars/blob/b9a83deabfb425a514a781f0cc96cc7a87d8f924/checks/p0-local-20261224/27-gameplay/README.zh-CN.md)：360–460m 隔离样段注册碰撞 5011→2466（−50.79%），原角色三组120步接地、4660轮位支撑/侧最大2.59mm、6498连续扫掠/侧、制动通过；52,211视觉实例不变。原P0-24空心网格内部语义差异仍保留历史HOLD。P0-25非关键箱体扩展360步有峰值姿态差异、最终静置稳定；仅原生夹具功能等价，不作为注册减量或实机验收。
- **P0-28** [2c3dc44](https://github.com/rrfdth2-sys/WindStars/blob/2c3dc44498e6a73e272274fb24bc67c9316500b4/checks/p0-local-20261224/28-west/README.zh-CN.md)：新增460–560m下坡反弯段，累计两段200m分别隔离验证。注册5017→2490（−50.37%），段末活跃4694→2325（−50.47%），Forge末活跃8637→6268（−27.43%，仅对应本试验）。保留52,211视觉实例和原60Hz固定步；两组160步接地、轮位承托、扫掠、四次制动、挡架、10异常合成存档拒绝通过。两组起步原轨枕重叠于第3步解除。完整同版游戏、正式实车、乘降/道岔/升降、设备FPS及内存 NOT RUN，正式接入 HOLD；私测开关默认OFF；未开放封闭段，未增加通车里程。
- **E21 实机收尾回执** [135f685](https://github.com/rrfdth2-sys/WindStars/commit/135f68550eee432a012bc9f0a33a8e166fe2a28f)：Windows短测 D19→E21 静止3.958→4.555 FPS、运动3.570→3.825 FPS，运动P95 339.2→302.2ms，仍HOLD；原始召车16.887m、乘降、联锁、退储、8合成旧键恢复通过，原会话中断及接地差异未证明解决。Android NOT RUN。
- 23:01 共享 Work/Codex 实查 **8%**，credits 65；进入原限额最终针对性测试与打包，冻结新增实现与派发。现有独立候选和 A 回退包保留，不能将两个样段或各项收益虚构为全图实测。正式地图、main/develop、PR #1–#6、G/B25、Android签发、原挡架与归档0–5.8m NO-GO均保持不变；新轨0m。

## 2026-12-24 · 20:06 限额综合交付收口（北京时间）
用户18:13实报11%，18:43、19:56实报10%；此后未实查，不自行估算。当前停止实现，保留全部原始有效成果和运行回退版。

- **P0-25** [1abc390d](https://github.com/rrfdth2-sys/WindStars/commit/1abc390d0b351d21abadb84f4eaad60b76bf1911)：北弯100m的644螺栓几何包含5152角通过，最小Float余量0.9965mm；7跨格件保留，屏蔽637后454.186m原箱体接触冲量变化，6步偏差13.154mm，落体从32步起差异，初始重叠并列命中改变。48原生步均值17.311→13.601ms、快照不变，但安全HOLD，**全部644保留**。72步入口、81探针、8合成旧键和图像PASS；READY接收状态未测HOLD，屏蔽版FPS、实车、Windows、Android NOT RUN。
- **P0-26** [461d529c](https://github.com/rrfdth2-sys/WindStars/commit/461d529c534a1726d6ac340d43819d9e19c17c09)：固定Rapier 0.17.3 JS/WASM绑定无Compound构造（不可外推所有上游版本）。三代表位置共享固定刚体测试，实心体10→10、固定刚体新增0→3、原分区可登记10→0；初始重叠、原箱体、落体姿态无过滤查询一致；数量/登记门失败HOLD，不扩到100m，不改运行源码。动态/性能/实车/Windows/Android NOT RUN。三个地下减量方案P0-24/25/26不合流、不推广，保留52211原始实心碰撞。
- **核心最终交接** [fbefccf](https://github.com/rrfdth2-sys/WindStars/commit/fbefccfe255a07fbdc58aa318276027f387084dd)：E21 Review ZIP 50,481B/21文件，SHA256 7455c6fd8688fd173fedf8a1283e712ab2a4d6696cd7ecb8f9dfdba207f7adb5；从文件库取回逐字节核验，已交用户，**源码补丁与验收资料，不是安装包**。原 A 完整地图16,508,000B/111文件文件库回读匹配，SHA256 9bb9dc4d0ed713bdef5f7495d2630bed9e27101de6ee12e90fb58dd259a8fa6f，原WebView2短路径READY30.9秒；用原ZIP，解压新短路径，保留game及三个DLL并运行WindStars.exe。该候选历史草地往返、矿车乘降联锁、8合成旧键通过，非60FPS。
- **最终边界** Windows离线，云端缺874项精确原始输入；E21四文件补丁/关态/原生限定验证通过，接地/乘降/实际整机联合性能HOLD。未构建新整图、未复测真实GPU/Android、未签APK。P0-22至26全未接入；不把局部提速叠加，不把有缺失输入的云端当用户真机。恢复Windows后优先读取原有 evidence/map-p021/edge-5XIHIS/receipt.json、两原PNG及会话90829结束状态，避免重复压测。正式地图、主干、G/B25、PR、双挡架/0–5.8m NO-GO、旧档、新轨0m不变。停止消耗开发额度，待设备恢复及确知最新额度再进行同版实际验收。

## 2026-12-24 · 18:06 地下 Forge 碰撞源头试验（北京时间）
用户16:45、17:35实报共享额度12%；其后未实查，不估算。17:43指令集中优化地下52,211碰撞体，先100米隔离，首轮争取50%，70–90%须安全证据支持。冻结新增功能，不开新任务线。

- **P0-23** [73ddb3e](https://github.com/rrfdth2-sys/WindStars/commit/73ddb3e32ed42cdfa07b80fe6457f70aa12cc854)：云端同画质 P0-22→23 固定步静止轨道重复读取1429→247，均值2.075→0.654ms，P95 7.6→2.3ms；113472跳过项复读一致，96步轨迹/双向跨界/81探针/双挡架/8合成旧键/第24步整帧像素PASS。求解P95 84.0→86.4ms，整体收益HOLD；原攀爬点、Windows/Android/联合未测。独立补丁6230B，VITE_WS_PRIVATE_P0_DOCK_LEAVES=1 默认OFF。
- **P0-24** [23a5581](https://github.com/rrfdth2-sys/WindStars/commit/23a55814e47d876d91062e6c72e0b51a5c976675)：地下北弯360–460m，XYZ (155.722,-22.563,-85.705)→(68.974,-15.180,-45.212)，5011→2466（-50.79%）；地表同100m为20个共享网格（跨界网格去重，含与地下不同的土建任务）。全Forge注册52211→49666，样段预热活跃3100→1528，近区求解均值16.814→15.725ms、P95 31.939→26.336ms；RSS增量79.18→74.79MiB、快照8,006,362→10,196,231字节（+27.35%）。真实地表入口双方Forge激活4210，读图后仅7个间隔1.203→2.059FPS，不能确定归因或外推整帧。完整画面像素、轨头/净空/支撑/壁面/侧道48步通过。但三角面替代实心盒导致2592个中心命中→1，4044射线中787距离变化，最大0.002265mm，落体末步偏差0.9033mm/0.09836m/s，36句柄改变，故**HOLD，不推广、保留原实心盒**。地下实车运行、Android、Windows NOT RUN。实验补丁默认OFF，仅隔离取证，不合流。
- **后续安全候选** 样段644螺栓盒共5152角完全包含在对应原实心垫板，最小内余量0.99747mm；保持垫板实心理论减644（12.85%），仅包含几何证明，尚未独立验证接触、查询/句柄或性能。未发现原生完全相同的重复注册；地下全段细分钢材/轨床0.37m、枕木排0.62m、洞体0.35m。不得将空壳方案携入可玩版本，安全优先于减量数字。所有正式地图、G/B25、主干、PR、挡架、旧档、0–5.8m NO-GO、新轨0m、APK签发不变。本轮现有线程已收尾，等待最新实报额度。

## 2026-12-24 · 16:36 云端性能优化阶段收口（北京时间）
15:09 用户实报共享额度17%，其后未取得最新读数，不自行估算。15:22 用户确认 Windows 暂不可用、转云端。现有三条隔离线均完成本轮，未新增线程。以下指标为不同候选独立结果，不相加；Windows 与 Android 整帧目标未达验收，既有稳定 A 保留，不默认启用实验项。

- **P0-21** [ebb8962](https://github.com/rrfdth2-sys/WindStars/commit/ebb89623372c240650f5bf95187ceb2efb0f532d)：RX7700S Edge Q1 1280×720 完整地图 D19→21 真实移动 4.731→6.549 FPS，P50 216.6→140ms、P95 253→192ms。42 个对齐固定步全查询重建 14→1，平均树更新时间 31.99→2.21ms；有序运行存在负载差异，不宣称单因果。32m 地形更替 66,225→66,219→66,225 为正常共享块保留与退役/新增，非丢失碰撞。81探针/10原生/挡架/跨界/8合成旧键/同像素通过，接地历史回归 HOLD；默认OFF 103文件与D19相同。
- **M03 同帧矩阵** [e47e999](https://github.com/rrfdth2-sys/WindStars/commit/e47e9999281e6e4115305f9a882214ffbfaa4eee)：本机 Q1 同机位20交错对，17对更快；全场景遍历2→1，CPU提交P50/P95 58.6/78.8→52.3/67.4ms，GPU查询38.98/53.48→33.19/42.64ms，绘制6635/三角形5266048不变，主画面和反射覆盖RGB零差异。默认OFF逐字节一致；持续整帧和Android未测，旧镜面实验保持OFF。
- **M03 水面反射样本裁剪** [5199ac4](https://github.com/rrfdth2-sys/WindStars/commit/5199ac4c8317842474c47dfaadbc929b450591b1)：独立静态站场反射绘制2549→733、三角形30588→8796；固定56°恒色覆盖前/转/回/近机位零像素差异，不是完整画面光照验收。原生/类型/补丁可逆PASS，默认OFF 93产物逐字节一致，完整世界启动52,211封闭构件PASS。完整WebGL配对超时410秒，整帧/shadow/P50/P95与云端/Windows整体源码摘要差异HOLD。RX7700S、Android NOT RUN。
- **P0-22** [04ef570b](https://github.com/rrfdth2-sys/WindStars/commit/04ef570b1cf4580e05ffd59bcd45d3540d4f70cc)：云端Q1 1280×720 SwiftShader全图各288固定步，封闭区完整扫描408646→69030（-83.11%）；预热均值10.11→3.92ms（-61.29%）、P95 25.1→11.3ms，3秒安全预热检查408646不变。81探针、288步碰撞轨迹、双向跨界双挡架联锁、8合成旧键、第24步画面一致PASS。返程换块连续接地11步；第151步接触原有meadow-stone、152/161步原生攀爬竖速+3.28m/s、162松键离地、182恢复支撑；该具体云端现象不代表历史Windows接地PASS。物理三文件独立补丁8238B，仅匹配前像，VITE_WS_PRIVATE_P0_DOCK_SWEEP=1，默认OFF。勿与Windows断线未提交补丁叠加；E21联合/本机FPS/Android/APK NOT RUN。
- **E21 联合** [3b66a73](https://github.com/rrfdth2-sys/WindStars/commit/3b66a73c3637006a87b28a4826901c8cad9a14e0)：41 Git对象、D19基础四文件补丁正逆向及交换顺序、四模块OFF产物与D19字节一致PASS。Rapier射线10组/跨越64步/25检查、Three矩阵恢复与异常退出13例PASS。Windows两版已采往返，矿车最后见finite-approach，断线会话最终结果未取回；恢复优先读取原 evidence/map-p021/edge-5XIHIS/receipt.json，不重复压测。接地/同车乘降/联锁/8旧键终读HOLD；云端联合全图/实际GPU/Android NOT RUN，稳定A仍保留。正式地图、冻结G/B25、主干、PR、挡架、0–5.8m NO-GO、新轨0m均不变；未签APK。
- 结论：本轮三条云端任务收尾，未达到30/60/120FPS验收，不将局部优化提升冒充最终帧率。待用户最新实报额度再调度，Windows恢复后先取原始回执及同机同画质验证；不重开专项或重复无判别力测试。

## 2026-12-24 · 13:57 性能攻坚阶段收口（北京时间）
共享额度实查18%（不等于Dot额度、不得推算其后消耗）。60/120FPS、移动流畅度仍HOLD。冻结约束、B25、原G、5.8m NO-GO、新轨0m、正式主干与Android签发均不变。保留同画质真实证据及完整地图可运行候选，不将专项Q0提升冒充正常画质Q1或合成独立改善。

- **P0-18** [69aede0](https://github.com/rrfdth2-sys/WindStars/commit/69aede0cb1ed99b89fc8a996b7ba4f45b79ecb9a) 本机RX7700S Q0 653×361同机同画质实测6.236→7.565FPS、帧隔160.36→132.18ms、非Rapier模拟58.09→32.28ms、停车道岔检查每步7.038→0.619ms，六固定步不变、PNG字节一致；81探针、26原生、8合成旧档、跨界及挡架PASS。原大跨越计数仍HOLD（后续19修正）。两文件 parked-occupancy.ts、m02-transfer-native-fixture.ts，VITE_WS_PRIVATE_P0_CLEAR_MEMO=1，默认OFF。
- **P0-19** [651e0b0](https://github.com/rrfdth2-sys/WindStars/commit/651e0b090ef84858b252f9e8244df6e2530324e7) 实际第20步执行，全唤醒后统计漏记；修正计数保留原断言，64步25对照与42步落体一致。第16+18可独立运行，不需要第17；26原生对照、形状查询1932→968，两Q0入口图像与81探针/跨界/挡架/旧键通过，未重测FPS。高质、真实升井、Android NOT RUN。
- **C18 综合** [9539304](https://github.com/rrfdth2-sys/WindStars/commit/953930419ce84deb7ed3aa10212eb0dbdc28044e) 18独立接入B、不启17和反射；Windows短路径宿主READY24.3s。实际Edge Q1 1280×720 B4.641→C18 4.511 FPS，P95 268.7→295.4ms，非步进模拟59.95→35.23、求解73.42→88.12、渲染51.60→63.85ms。整帧性能HOLD，同帧图像字节同，26原生/跨界往返/原车召回乘降/拒绝危险收板/退储刷新/8合成旧键PASS。ZIP 16,511,162B、SHA256 D37DB60AE06EADFB743A83170989726F9F05E7F0A0F27E5A7C1B2F4C54D12959。保留实验不默认。
- **D19 综合** [7387e8d](https://github.com/rrfdth2-sys/WindStars/commit/7387e8d36029b6c9b4d21c3d268114db566dcc23) 独立Windows READY23.6s；Edge Q1 1280×720 C18→D19静止5.415→6.152FPS/P95 217.3→190.0ms，实际走路5.057→4.560FPS、P50 187.6→205.9/P95 235.5→319.2ms。原第20步/64步25对照/42步落体/跨区返回、矿车乘降联锁/8合成旧键及同帧图像通过，但移动性能HOLD。D19 ZIP 16,512,459B、SHA256 8ba568accb5244595a02d32187f130b11d16d061882abc54f62afd3c8e22af24（构建回执）。A与C18原ZIP哈希未变；真实高质与升井、Android未运行。
- **P0-20 移动回退复核** [fdd9416](https://github.com/rrfdth2-sys/WindStars/commit/fdd9416768fff899432f81ecfa9a4f4762061d0c)：原配对增加303.5ms，70.3%集中返程过零前后两区间。反向补测15对齐区间中值 C18 225.2ms/D19 195.7ms，未稳定复现原回退；两版35次全树更新、D19无新增区域激活/失效/求解旁路，尚未证实区域切换为成因或有安全去重。两版跨界库存均66,225→66,219→66,225，固定数量断言失败保留；D19最终旧档复读未完，松键后落点不同；整体HOLD，无运行代码变更。不要以该补测作为D19默认上线依据。
- **本轮交付判断** 已有完整地图Windows A稳定候选（启动验证而非性能达标），保留源与真实可回退ZIP；C18与D19只作为有实证的实验对照。无法宣称地表—地下全网实车或Android已验。保留后续根因证据而不在缺乏可判别收益时反复微调或消耗额度。所有正式版本、主干、PR、挡架与应用签发冻结。

## 2026-12-24 · 12:49 综合候选与性能专项交接（北京时间）
11:58 用户明确全力攻克性能：保持完整地图、现有画质、近景模型、原材质与光照，不用删图、降分辨率或限制探索冒充提帧。真实共享 Work/Codex 12:49 为23%（非推算），15%冻结新增、8%最终验证打包、5%停止开发；不增线程。桌面60 FPS目标、30 FPS阶段门、120 FPS远期目标，均未达到。逐项区分原生、真实本机硬件Web、Android；不同独立候选结果不得相加或宣称同一构建PASS。

- **M02综合版** [a3394ae](https://github.com/rrfdth2-sys/WindStars/tree/a3394aed469a43d5ff1b0d1fa103577963400cf9/checks/m02/local-m02-train-ux-20261224)。P0-14稳定包+R20、M02、C03、M03+C、M04-A+B+D，9次提交44文件远端回读。Windows独立ZIP实物16,508,000 B、122条目，含WindStars.exe；SHA256 9BB9DC4D0ED713BDEF5F7495D2630BED9E27101DE6EE12E90FB58DD259A8FA6F。Windows宿主同ZIP READY 30.9s。真实本机Edge Q1 1280×720 A稳定2.701→B联用3.876 FPS，P50帧间隔375.7→246.1ms、P95 422.8→348.0ms，绘制7862→6566、求解136.6→95.6ms，同机位截图逐字节一致。原矿车召回16.887m、乘降、车内转向、联锁拒绝、退储、刷新及8个合成旧键 PASS；稳定版探索93.035m往返。车内草花遮挡、长目录存储、实验关态重建哈希、性能HOLD；B仅实验P0-15/16+静态合批，第17只预检未接入。正常更高画质、真实载客升井、Android NOT RUN。保留ZIP但暂不当作流畅成品交付。
- **P0-14～17** [7ee4e10](https://github.com/rrfdth2-sys/WindStars/commit/7ee4e106d897eaca7d7da8b48dea2b1641c50a6f)：Q0草地4315→2767绘制，2.205→2.720 FPS，RGB零差异；[f76fea0](https://github.com/rrfdth2-sys/WindStars/commit/f76fea0eb4e6157877d2b0ebb8e3d0fa55ed3d75)：24m→6m封闭格，活动封闭碰撞5816→3520、完整库存66225，每步26.61→19.13ms，2.758→3.301 FPS，启动11.772→15.333s HOLD，默认OFF；[1f307fb](https://github.com/rrfdth2-sys/WindStars/commit/1f307fb63ebe71202cd17f5336c78b0638ebf0b0)：RX7700S Edge硬件D3D11，固定Q0 653×361同画质2.949→5.074FPS，建树每帧6→1，求解130.7→86.6ms，固定6步不变，81探针与旧档/双挡架/跨区运行、逐字节截图通过；活动17529，库存66225。P0-16依赖完整第15 sealed-cells及Rapier 0.17.3调用序，不叠其他查询包装器；[9ea8aba](https://github.com/rrfdth2-sys/WindStars/commit/9ea8aba7a13f40fc6fa38b8336fd7f09aea052f8)：同Q0 5.321→5.741 FPS，求解活动碰撞17529→11336，完整库存66225、帧外还原原集合，求解81.25→63.42ms，均6步，截图字节同、81探针/25原生/跨区回归/旧档核验通过；首个合成大跨越计数异常HOLD。第17默认OFF，实际高质、载客升井、Android NOT RUN。剩余求解63.42和其他模拟61.56ms；继续针对非步进模拟去重复工作，保全图安全。
- **M03纯视觉性能** [5c06ce2](https://github.com/rrfdth2-sys/WindStars/commit/5c06ce22cfc652ad7afcfe46483022dbfa714515) Q0绘制2767→2012，Q1 7504→6635，554933像素零RGB差，同三角、反射/阴影、物理摘要；提交23.2→19.4ms但实际2.37→2.72FPS，稳态HOLD；静态合批仅可选开关。反射合批 [299805f](https://github.com/rrfdth2-sys/WindStars/commit/299805f18ea04cc69a81a95b7d1e34da1a7baf40) Q1整帧6635→4332、反射4280→1977、同5,266,048三角帧/反射像素零差，但提交49.4→57.0ms，FPS2.86→2.43，性能HOLD，默认OFF；综合及Android NOT RUN，不用调用下降代替帧率。
- **内容合入前验证** C03 [dfe7baa](https://github.com/rrfdth2-sys/WindStars/commit/dfe7baa6e86bb6b177f7e0fa3bfe7477a5e0033d) 28动作保留、操控42/42伤害25/25起停32/32反馈54/54，完整世界10/12 HOLD；M03+C [8fc40fa](https://github.com/rrfdth2-sys/WindStars/commit/8fc40fa6e84131661f7182e5595266795b9b0295) 四构造、6个GLB哈希及0新增碰撞/点光，默认OFF93文件字节一致；M04-ABD [68fba38](https://github.com/rrfdth2-sys/WindStars/commit/68fba3883efae8b87afbae7d980cad8742a45209) 六区324实例/4材质28批次，68,783三角（全LOD），0碰撞/刚体/光、OFF95文件字节一致，保留旧站台HOLD。M04-D [6609965](https://github.com/rrfdth2-sys/WindStars/commit/6609965fc445cf772a54085342a9f178604eea75) 归燕隘176.32m往返、晒染坡62.19m同车回乘、轨迹哈希一致；原桥南遇敌及站台接缝HOLD。以上先独立验证，后综合真实边界见首项。
- **冻结与回退** B25 / 原G / 正式地图 / Android签发不改，main/develop不合、PR#1–#6不关，0–5.8m归档NO-GO、双挡架保留，新轨0m。所有候选源证据于独立分支，不上传私人资产或构建产物。后续同版正常预设运动路线、帧间隔P50/P95、原车/旧档回归，未达60fps实判HOLD；不承诺启动或真机流畅。

## 2026-12-24 · 11:25 限额收尾与集成候选交接（北京时间）
用户11:20正式限额令；11:20共享额度实读36%，11:22用户提供35%。不新增线程/专项/非必要功能，原10线完成当前阶段即暂停，15%冻结新增功能、8%最终验证打包、5%停开发；以现时真实读数为准。优先区域渲染/阻断探索/安全铁路，保留B25、正式地图、原G、Android签发、旧档、main/develop、PR#1–#6、0–5.8m归档挡架。所有以下成果为隔离候选；不可将独立验证拼成全网通过。
- P0 [8b019b5](https://github.com/rrfdth2-sys/WindStars/commit/8b019b5389eec305bc73e06275aa16210ddd1596)本机RX7700S Edge Q0：草地5,541→4,317绘制；封闭Forge主相机保守覆盖剔除40,719→8,018实例、阶段13三角2,660,316→2,267,904，同帧RGB差0。93个24m封闭物理格、库存66,225/求解启用19,825；近区预唤醒、完整索引/挡架保留。短测草地1.235→2.261 FPS、潮汐1.292→2.521，合成地下旧档单次启动114.356→17.833秒；稳态帧率HOLD，Android NOT RUN。继续实际局部视野、材质实例、LOD和前方预载。
- 云R10 [fb9f6bb](https://github.com/rrfdth2-sys/WindStars/commit/fb9f6bb750b8144b8a4bbf2fa2794609a4183383) 200个原生站场夹具79占用/121空全等，58,462→8,809查询；真实全图固定步347.833→131.833（−62.1%）；稀疏软件Chromium帧率HOLD。R2原车召车16.886921m、踏板、步行入车、落座成功，正常刷新可见干地但READY超时，刷新后旧键比较未完成，原井复验NOT RUN；保留R1/R2失败记录，不因省额度弱化断言。R10不作已通过整合。
- M02 [8c24c76](https://github.com/rrfdth2-sys/WindStars/commit/8c24c767395a6283ba941299116a116977a77b02)调速/乘降/车内镜头系列；[dc0a47d] 安全回落单步2.085→0.101m、原车召回16.887m；[d1cd1a4] 下坡超限850→0/960；镜头车外2.502m→内壁内0.318m、9拒绝/3自动返回，封闭客车往返各18.739m。自然路肩HOLD、原生验证，Web/Android NOT RUN。最小22-runtime.patch基于dc0a47d，SAFE_BOARDING/CABIN_VIEW开关隔离，不合宽车厢。
- M02 [071ea3a](https://github.com/rrfdth2-sys/WindStars/tree/071ea3a09202d287bf5649ebb00ffb9726763a29/checks/m02/cloud-rail-cartography-20261224) 真实R8轴线 2584.483318m（L0 1506.724277/L−1 206.908248/L−2 870.850793），含封闭Forge 1040.450733m。122节点104边17站位6道岔2升降。32项测试及五层地图像素通过，图册已交付；全网连续运行HOLD，新增轨0m，0–5.8m仍NO-GO。
- M03 [fc847d1](https://github.com/rrfdth2-sys/WindStars/commit/fc847d1faf6f1abc8f083914878bc18f7c86ed16) 听水洞往返原生、偏差7.1/11.6cm，乘降净空/冷启等HOLD；[347d4f6]月弦观景架1.023m净空、零碰撞/点光。默认OFF；Web/Android NOT RUN。
- 工坊 [088a935](https://github.com/rrfdth2-sys/WindStars/commit/088a9354f4f7632decec0664436c6e36489f220b) 私有本机37 .blend/42 GLB/13项目、26分区106,460放置；R20骨骼65动作28、真实Forge两村落配方+命令第三变体。11 E10-B请求HOLD，任意编辑通用回写/全图替换未验。
- M04-A [1a99603](https://github.com/rrfdth2-sys/WindStars/commit/1a99603a95230c0a5245de5c2535644093d779dc) 双地表区域219株、1材质12局部实例批次、36,930三角、两Forge参数变体、3,526采样/1,961步等同，ON+61,082B，OFF等同。M04-B [c4469dc](https://github.com/rrfdth2-sys/WindStars/commit/c4469dc6124b38c9b4e56e85e301decc37293fa9) 两矿区108.016m/1,892步原生、155承托102墙锚、完整步道净空4.291/1.144m、共享一材质37实例，OFF等同。M04-C [9765031](https://github.com/rrfdth2-sys/WindStars/commit/9765031c9158f126fef6f172adfe874bd10a46a0) 民居/木仓真实近远LOD、可编辑Blender，木仓519支持点6008步，阁楼与铁路包络相交不建；双栋组合未验。三个景观线零新增碰撞及实时点光，真实Web/Android NOT RUN，未并正式地图。
以上已停工线只保留整合，就绪候选统一来源、版本和依赖，避免重复重测。最终仅交隔离综合预览，实际不能验证的功能默认关闭/HOLD，绝不当成正式签发。

## 2026-12-24 · 09:26 R8 原井同版复验（北京时间）

[1ac8029](https://github.com/rrfdth2-sys/WindStars/commit/1ac8029b49a7f070cedfc9d74837a7c09718a0a8)：与上一批 R8 银岭换乘使用同一个95文件 ON 构建。原 Tide 车真实触控登乘、原道岔切换、载人上升58.43519482333088m，3019移动步、带针运行0，高侧固定轨驶出端口4.392302414189018m，19移动采样、864轨头读取，s43.25061m处停稳且拒绝非安全位置下车；六个旧合成存档键不变，两个安全挡架在位、52211原碰撞保留、无故障。本轮仅升井与驶出，不宣称R8下降/全网联运。原始 R4/R5 往返另记录。R9继续读取剩余空间查询来源，非放宽联锁。帧率HOLD、Android NOT RUN、冻结原基线及归档段不动、未合主干未发APK。

## 2026-12-24 · 08:05 早间交接 · R7/R8（北京时间）

- [R7 bb9dc5d](https://github.com/rrfdth2-sys/WindStars/commit/bb9dc5df2e1e9dac42ceb795b743f31e197a52a9)：只读计时，450步/636300刚体访问，安全守卫累计1419.3ms（3.154ms/步）；235725查询包围检查302.5ms。计时含附加控制窗口与开销，不能与单帧直接相减。Rapier P50 167.7ms；普通固定步与查询仍是主要优化方向。
- [R8 e66570e](https://github.com/rrfdth2-sys/WindStars/commit/e66570e03212b50b98dbbd5ce3c5e890f307416e)：银岭封闭接收端两道岔占用，原始每臂23细盒查询由包住全部顶点、外扩50mm的宽盒作预排除；宽盒阳性或不明仍逐项原查询，保留原筛选顺序与安全联锁。0/audit/1原生隔离夹具650姿态、1300反馈（185占用/1115空）全等，2144次宽盒阴性逐项验证全通过；细查59800→10488，含宽盒13088（−78.1%），物理快照/原道岔动态206帧每模式全等。
- [R8 d60954d](https://github.com/rrfdth2-sys/WindStars/commit/d60954d1ea8e5f4225c0676c39e33bc96df59683)：完整95文件世界OFF/ON固定低画质265×146实触控，空间查询172865/330步→139829/402步，平均523.8333→347.8333（每步−176，−33.6%）。相同软件环境全帧模拟P50 333.6→238.7ms；转视角样本3/7不足，**流畅度HOLD**，不得当作手机/Windows GPU帧率。
- [R8 ef75f30](https://github.com/rrfdth2-sys/WindStars/commit/ef75f30933ef553dbd5a2f4b44686c6fca0cb0a1)：同一R8 ON完整构建银岭原矿车实际触屏召车、放踏板、步行入车、落座 revision1、普通刷新安全回原站台PASS；支撑gap=0.010195770263671883m、法线Y=1，6个旧合成键及其他三车不变，接收端仍封闭，无异常，两个挡架激活、52211原碰撞保留。不宣称全网贯通或原井R8往返通过。
- Windows 三任务的最终远端阶段仍为 P0 [346c498](https://github.com/rrfdth2-sys/WindStars/commit/346c4987ba515982b835f61fe31fa4a7da16453a)、M02 [365bd37](https://github.com/rrfdth2-sys/WindStars/commit/365bd3707bf8163ff480c8e6587740cc3655a985)、M03 [ca8bba6](https://github.com/rrfdth2-sys/WindStars/commit/ca8bba687e99947db3a4bcda15cc1014ed1df62b)。电脑离线，P0第六阶段待原回执；真实本地Edge/Android未验。

保持全局红线：不动正式地图或B25，不合主干/关PR，不恢复0–5.8m档案轨接，挡架保留、新轨0m、不发APK、Android NOT RUN。仅隔离证据与候选补丁，不代表正式版本放行。

## 2026-12-24 · 06:50 R6 回归与固定分辨率性能补记（北京时间）

- 同一 R6 ON 95 文件构建：[bc66772](https://github.com/rrfdth2-sys/WindStars/commit/bc6677222b5e6d7b0db4101af348a4da71b7e040) 原 Tide 载人升井 +58.435194823m、高侧固定轨出口 +5.243172414m；3019 次实际升降移动步、带针运行0、816 次轨头读取；不安全下车实拒，6个旧合成键一致，无异常。范围仅原车升井与高侧固定轨，不是车场轨接或R6完整往返。
- [40b4b94](https://github.com/rrfdth2-sys/WindStars/commit/40b4b94128e2b7a128ee5f09ed1340ece751a01f) 实际软件渲染 Chromium 固定最低画质，关自适应，OFF/ON 各6次实触屏记录，同265×146分辨率，47/45帧（真实转视角各12帧）；转视角 DrawCall P50 3194→1912（−40.1%），帧间隔P50 1066.6→950.1ms，P95 1500→2166.6ms反而变差。六旧键一致、无请求与页面错误、保留52211个封闭Forge碰撞体、远端只启用2挡架。**性能流畅度 HOLD**；非 Windows 硬件或 Android 真机，不能据此发版。
- 下一步 R7 只读分项计时，区分旧安全守卫／原生求解／空间查询和渲染耗时，避免简单降低画质或削弱碰撞。正式地图、B25、主干、旧PR、0–5.8m归档挡架保持不动；新轨0m、APK未发、Android NOT RUN。第9号令统一联合验收仍 HOLD。

## 2026-12-24 · 05:50 夜间阶段交接（北京时间）

本次仅记录隔离开发与证据；不改变原第9号令的联合验收 HOLD，不将最新私测当成正式地图／全网贯通，也不改变 0–5.8m NO-GO。B25、主干、PR #1–#6、正式地图及签发未动，新轨 0m；Android 真机 NOT RUN。

| 独立工作线 | 已回读的 GitHub 提交与真实边界 |
|---|---|
| 云端 R4/R5 完整世界    | [ceb84bd](https://github.com/rrfdth2-sys/WindStars/commit/ceb84bddf704e2eef2b70f56b6713644e9c6960e) 审计补丁（非生产合流）；封闭 Forge 的 52,211 碰撞体保留，远处只激活两个安全挡架；R5 固定轨视觉实例化。实际同环境软件渲染全帧 DrawCall p50 5472→3191；严格移镜样本不足，流畅度仍 HOLD。 |
| 云端原 Tide→银岭→Tide | [76e6ccf](https://github.com/rrfdth2-sys/WindStars/commit/76e6ccf57a88e25788bd564c5f63df638404afe9) 同一 95 文件 R4/R5 Web 构建真实触控：原 Tide 车升降各 58.435194823m，银岭地表 s=131.10035m/v=0 停稳、下车、重登并返 Tide s=1.8m/v=0；6038 个升降移动步、带针运行0，正反固定轨见证485/463，轨头最大误差0.304495mm、床面0.161721mm；旧六键保持原样，普通刷新位移0.006446mm。非车场矿车进井、非全网跨车换乘，不计升降为轨道里程。 |
| 云端 R6 道岔实例化 | [ce160ca](https://github.com/rrfdth2-sys/WindStars/commit/ce160cab4bad151e622fadb8fecea8c265d8fcad) 双车场道岔隔离原生206动态帧/模式，视觉矩阵与物理轨迹一致；[fb6c96d](https://github.com/rrfdth2-sys/WindStars/commit/fb6c96de463fbfe36441f80f7509a6b1118772f9) 实际完整世界单帧绘制3633→2453（三道岔1185→12，14,220面不变）；[7fce7d4](https://github.com/rrfdth2-sys/WindStars/commit/7fce7d4425f10fd3b30258c28f363e88ed873a18) R6 ON 同版真实召车、踏板步行、落座及普通刷新安全回原干地 PASS，6旧合成键不变。R6 OFF 与旧 R4/R5 构建并非逐字节一致，不宣称；原井 R6 首次启动因浏览器包装器缺失，未执行游戏，使用已验二进制复跑中。独立触控A/B性能复验待跑。 |
| 本地 6.3 持续 P0 | [346c498](https://github.com/rrfdth2-sys/WindStars/commit/346c4987ba515982b835f61fe31fa4a7da16453a) 五阶段已提交，草原低画质绘制5541→4317、车场1844→1392，324条射线及碰撞清单一致；植被同步生成280→207、1652次活动格核对一致、实际键盘跨界复用12格。51帧十秒采样草原1.329→1.219FPS、地下1.453→1.238FPS，Rapier约89%记录耗时，故流畅度HOLD；这些非真机手机数据。电脑离线，第六阶段对照是否完成未知。 |
| 本地 M02 | [365bd37](https://github.com/rrfdth2-sys/WindStars/commit/365bd3707bf8163ff480c8e6587740cc3655a985) 三阶段远端审计，5380次轮轨检查、三个1345步原生测试、7物理快照一致；矿车召车/倒向模型旋转修正，轨距1.06m、长2.40m；实际 Edge/Android NOT RUN。 |
| 本地 M03 | [ca8bba6](https://github.com/rrfdth2-sys/WindStars/commit/ca8bba687e99947db3a4bcda15cc1014ed1df62b) 溪崖岔口灯石纯视觉默认关闭，原生最小净距1.236m，0新增碰撞/实时点光，2823步/公开源码2858步，OFF/未设置/0构建字节一致；实际触控、日夜画面、动态铁路及FPS NOT RUN。 |

**后续**：保持私测开关及原铁路的安全限值，完成 R6 原 Tide 真实运行及 A/B 诊断后才考虑下一轮性能候选；电脑恢复后先核查 P0 第六阶段原回执，再串行安排 M02/M03 实际浏览器验收，避免重启同任务与抢占用户电脑。已发布正式安装包未更新，不签发 APK。


## 最新跨会话交接 · 2026-12-18～12-19（北京时间）

### 2026-12-20 · M02 桌面 Web 隔离双入口预览及状态口径

- **交付体不是统一贯通版。** 精确集成源码 `fde824701558c054ab932d8bfecad3a937d587ed`；`notSameBuildEndToEnd: true`。车场入口 `yard` 采用 93 文件 `c48ca6294289aadf1d4eb239e46a80a90f0edbb3774b8f41283bdb98427a6ae9`，银岭车场／踏板／座位／安全刷新开、井与车场直连关闭；原潮汐井入口 `shaft` 采用 91 文件 `1e3dc16bd2566b588946484c040e0797e3e027b6db59ac3275540435ed43af4e`，封闭原井开、车场关闭。两个入口的 M03 河岸观景台与美术样板均 OFF；保留两套原构建文件，不改开关互斥守卫。
- **私有桌面包已实际解压验证。** 单包 19,198,353 字节，SHA-256 `4ccfbcae93ef139ca562c87b61323f0df9a694bb65cd0f8674992df671b8ff28`，包内 `README.txt`，桌面 Node.js 20+ 与 Chrome／Edge，解压后用 `node preview.mjs yard` 或 `node preview.mjs shaft`；独立浏览器上下文，合成档，不接触用户存档。交付包的两个入口在 Linux Chromium 用用户同一启动器实测，真实召车开始行驶、实际登车并显示前进按钮，两进程退出 0；这是启动冒烟，不代表在 Windows、macOS、Android 或同一趟实测贯通。普通桌面启动保留沙盒，试玩上下文拒绝外部 HTTP(S) 请求。此物非 APK、非 B25 更新、非公开站点。
- **同树逐项证据保留。** 门 1A 真实全关逐字节 PASS（799 碰撞体、切口表 0）。第 9 号门 2 已通过项：原生换乘／42cm 踏步、车场 Web 四相刷新、另构建原矿车载人升井 58.435m；**M03 往返 HOLD，Web 的 null 保存→还原仍 NOT RUN，联合验收不放行**。门 1B 全开仍不可对照。地下 V2 `95a46cc` 与地表 R4「栖灯驿」`4cfd6b5` 定为美术标尺；本次预览不将美术样板挂入正式地图。
- **触屏设置小修单列。** [`feature/m02-yard-mobile-settings-fix@aacac22`](https://github.com/rrfdth2-sys/WindStars/commit/aacac22a62e83b603dde8dec15bf1711f16b949a) 在 d28 原经验证布局后只加第 7 号令回执。实际重建与该令 93 文件清单 `e31f3fa…` 逐字节等同；三相齿轮、四相刷新、五项联锁经过同 Web 构建实测。未合进上述双入口。Android 真机冒烟、原生档案桥与 `bfe619a` 宽车厢本轮隔离／NOT RUN。主干、PR、B25、原 G、归档挡架和签发未动，不出 APK、新轨 0m。

### 2026-12-20 · 第 9 号令：同树门 2 回归与首包放行结果

- **基线与美术定案。** 集成树 [`fde8247`](https://github.com/rrfdth2-sys/WindStars/commit/fde824701558c054ab932d8bfecad3a937d587ed) 不动。门 1A 仍 PASS：`ccedb4b` 和集成 tip 全关实际 Chromium 各 799 个碰撞体，排序字节 SHA-256 `4b2401c72808e35033b8a31f2a718f1b96b99dee2c2ee53d62de694d4c73e194`，地形切口表均 0。地下矿洞风格定案用潮汐廊 V2 [`95a46cc`](https://github.com/rrfdth2-sys/WindStars/commit/95a46cc371b6d382a8535df8b5624e55a4a09f06)，推广时用户要求 minPathClearance 安全边距 ≥0.8–1.0m，新视觉层零实时点光。地表标尺定案用栖灯驿 R4 [`4cfd6b5`](https://github.com/rrfdth2-sys/WindStars/commit/4cfd6b508d817cddd16d029c3b2b446082b1d26c)；本次只记录标尺，不执行全图推广。
- **同树原生 PASS，彼此是独立夹具。** 同一角色乘原客车去、回各 18.739289849m，换乘步行 2.111570366m，原客车空驶回库 22.117255519m、原矿车驶到站 16.886921427m，同人登上原矿车落座；未让车场矿车进井。原生踏步开、关均 exit 0：开启实际走出 9.044378034m、回原站台 6.058777690m，关闭保持七级原踏步和 0.4153864387m 原落差（约42cm）。2.40m 原矿车车体及 1.06m 设计轨距均重新核对，3.40m 保守占用箱不可混称车长。档案参考车箱 s=0–5.8m 581 个静态姿态在同场踏步前后均最低 25.310523986816406m（s=5.8，Δ0），达到未舍入 ≥25.310523m；只用于对应档案参考姿态，不代表动态/全图。实停在月台的原矿车是另一实际姿态，净距仅 5.793128490447998m，不得合并为上述门槛通过。
- **同树 Web 刷新 PASS，配置独立。** 93 个资源的车场开、观景台关构建 `c48ca6294289aadf1d4eb239e46a80a90f0edbb3774b8f41283bdb98427a6ae9`。踏板、停厢站立、落座、原矿车离站归库后四相都经真实 Chromium 冷刷新，进程各 exit 0，回原安全站台，六个旧测试键逐字节不变。离站指车离站、玩家留站台，不包括玩家离开站区。
- **同树满载升井。** 91 个资源的封闭井构建 `1e3dc16bd2566b588946484c040e0797e3e027b6db59ac3275540435ed43af4e`，车场和观景台关闭。原 a3b2030 Web 真触控脚本通过、exit 0；原同一矿车满载实际升井 58.43519482333088m（3019 物理移动步，带针运行 0），上端驶入固定钢轨 5.357452414189019m，轨头读数 864 次，在 s=44.21576 处停到 v=0，同一席位；不计升降为轨道里程，不是车场矿车入井。
- **M03 / null 及门 1B。** 集成树 M03 观景台缺构建锁定原场地回执 `e5b26988…` 与触控原路线回执 `924ff3c0…`；真实不匹配旧回执触发原守卫，构建 exit 1，集成 Web 往返 NOT RUN，不算 6c0115f 历史 PASS。独立真实 Rapier 障碍使现有 `yardTransferSaveTarget()` 返回 null，移除后恢复正控制；源码仍明确在 null 分支不覆盖旧位置，不绕过旧还原守卫。正常消费者的 Web 保存→还原负例 NOT RUN。门1B 全开运行时碰撞/南鞍切口差异仍 NOT RUN；正常 Web 无该原生切口挂载，且车场与观景台有既有互斥，不通过删守卫解决。
- **门 2 整体 HOLD，不发统一试玩包。** 以上属于同源码树，不是同一全开 Web；未改集成 tip、main/develop、PR #1–#6、B25、原 G、正式地图、Android 或签发；原挡架保留，归档轨接仍 NO-GO、新运营轨道 0m；Android 真机 NOT RUN，不出 APK。

### 2026-12-20 · 第 8 号令：受控集成，门 1A 通过、门 1B 未放行

- **仅集成分支真实二父合流：** [`integration/m02-walk-transfer-20261220@fde8247`](https://github.com/rrfdth2-sys/WindStars/commit/fde824701558c054ab932d8bfecad3a937d587ed)，基线 `main@f5043d1`。按指定来源顺序，远端合流节点为 `ccedb4b→9672477`、`e664e7e→5b4b73b`、`4191d95→722d278`、`5d14386→e9cd10d`、`a3b2030→679484e`、`6c0115f→fde8247`。本地首节点保留二分标签，所有远端节点的源码树与同序本地测试树相同；末树 `ac8466716e1a18f354fca9c05dbf3a68b18fb60d`，本地探针节点 `a0cb90a`。未合 `d7d2a12`、`c791c80`、`bfe619a`、`4f11028`、`7bb6b2e`、`9ad55bf`；移动齿轮独立变更 `d28a20f` 待合，不在本轮。
- **冲突最小处理：** 指定五份文档无实际文本冲突；南鞍同名测试保留原生独立测试超集，增加的试验仍默认关闭。最后 `m02-dual-entry.ts` 并接只保留两侧所有权与条件，Vite 保留车场和观景台互斥原守卫。保存分支 `else if (yardSave===undefined && ...)` 保留，`null` 的真实端到端负例没有运行。
- **门 1A PASS（09:45 用户修正口径）。** `f5043d1` 仅七个文档／配置文件，不能构建物理世界，**未作主干运行时哈希通过**。标准 Vite 全关，无 G/统一铁路/井、sealed、车场、南鞍、M03 等试验旗。以真实 Chromium 开启 `ccedb4b` 和等树集成 tip，起点、初帧、输入和已加载九个地块相同，各 **799** 个实际 Rapier 碰撞体完整排序清单逐字节相同，SHA-256 `4b2401c72808e35033b8a31f2a718f1b96b99dee2c2ee53d62de694d4c73e194`；实际地形切口表均 **0 行**、其原始字节相同。未外推其它区域或动态覆盖。
- **门 1B HOLD：** 本地等树集成候选的真实 Vite 守卫诊断，车场独开对照构建退出 **0**（93 文件，`c48ca629`），车场和观景台同时请求的构建诊断退出 **1**，保留的校验拒绝组合；诊断使用仅可读标记触发构建分支，不是原版观景台私有收据。守卫源码对车场旗为真时无条件拒绝，不依赖标记内容；南鞍实际切口注册仍只在明确的原生试验入口，正常 Web 无挂载。因此全开后的运行时碰撞清单与切口字节比对为 **NOT RUN**，不将构建拒绝或静态源码冒充动态碰撞差分。
- **门 2 未开跑 / 试玩未发布。** 同版乘车换乘、踏步、四相刷新、满载升井、观景台往返及 `yardTransferSaveTarget() === null` 负例均 **NOT RUN**。2.40m 车长、1.06m 轨距、约42cm踏步及 `≥25.310523m` 静态跨证据边界保留为验收断言，历史独立通过不替代本轮。原 G / B25 / Android / C03 / 签发 / 正式地图、归档挡架及 PR #1–#6 状态不变；主干未合并，新轨 0m，不签发或发 APK，Android 真机 **NOT RUN**。需协调统一场景的互斥规则与允许碰撞清单后再提门 1B，不自行松绑。

### 2026-12-19～12-20 · 通宵核验（北京时间）

- **T1 · 隔离 Web 刷新修复 PASS。** [`feature/m02-yard-safe-reload@5d14386`](https://github.com/rrfdth2-sys/WindStars/commit/5d143860c6f33340f9ab96c7189e4588de9b647f)，父基线 `e664e7e`，开关默认 OFF；只在隔离封闭车场临时登乘相位回退原同站已验证干板，保留原恢复守卫。真实 Chromium 普通刷新：踏板中途、车厢站立、停稳落座、原车实际退储离站后均启动且可控；支撑 `m02.ridge-tide.exchange.board`，法线 Y=1，脚底探针差分别 0.0121031 / 0.0121031 / 0.00987534 / 0.0121832m。六个旧/G 测试键每相刷新前后逐字节相同，四个独立真实回执退出 0；此前五项触控/键盘联锁负例复跑 PASS，另旧存档套件 21 PASS。离站指**原车离站，玩家留站台**；玩家步行离开站区、既有坏位置迁移未测，不以局部验收代替完整换乘。
- **T2 · 纯只读 Gate 0 完成。** [`audit/gate0-20261219-lineage@01fd22d`](https://github.com/rrfdth2-sys/WindStars/commit/01fd22dc41f33e47c8f35abfda02351fdc555cdd) 提供 9 个 merge-base / ahead counts、8×8 含祖先判定、6 个共同基线 diffstat 和分支差异。九个相对 main 的基点均为 `f5043d1`；六分支共同基点 `1fec7c7`；`ccedb4b` 与 `d7d2a12` **互不包含**（共同祖先 `88c62b2`）。三个指定文件的即时补丁相同：矿灯可视模型、只读支撑探测及界面变化，无该补丁改变碰撞注册的源码证据；不等于已比较运行时碰撞哈希。M03 观景台默认关闭，只在验收收据和私有 sealed host 下挂载；main 未引用。没有执行合流。
- **T3 · 显式档案往返 HOLD；静态采样门槛 PASS。** [`feature/m02-yard-explicit-save-ui@cec13b6`](https://github.com/rrfdth2-sys/WindStars/commit/cec13b68f9b6309df98d6ad724bdb46ade2f20ab) 只加测试脚本和净化回执。踏板中途、车厢站立、停稳落座三相，真实触屏设置齿轮均被车场面板盖住；原有 Esc 打开设置后，实际触摸导出均报“安卓导出尚未就绪”。导入按钮确实打开原文件选择器，均未选文件；同相重新导入和导入后读回 NOT RUN。六个旧键在此失败流程保持逐字节相同。无模拟原生桥。
- **静态净空边界。** 581 个跨证据采样，s=5.8 最小值 **25.310523986816406m**，以未舍入门槛 `≥25.310523m` 通过，差 **0.000000986816406m**。另一连续保守下界仅 25.300523986816405m，不足以证明全程通过。不替代同场实装、动态净空或 Web 实测。厘米级错位、断电、倒行、双承载者争抢、42cm 真踏步 Web 触控、Tide/车场跨候选对照为 NOT RUN。
- **冻结与恢复点。** main/develop 仍为 `f5043d1`，PR #1–#6 均开放，C03 仍 `4f11028`，轨接归档仍 `76ee86e`。挡架保留，新轨及通车增量均 0m；正式地图、原 G / B25 / Android / 签发未动；无 APK，Android 真机 NOT RUN。下一步决策：正式合流表仅用 Gate 0 证据、处理重复补丁；决定为档案往返走真实设备桥还是另行批准隔离 Web 浏览器文件导出入口；补同场净空或真实控件前不开放步行换乘闭环。

### 2026-12-19 · 第 5 号令：轨接正式归档，步行换乘进入验证

**正式拍板：车场→Tide 轨接 0–5.8m 已正式归档 NO-GO（152 接触体全清零，闭壳 36 姿态实撞挡架 −0.854m，挡架保留、新轨 0m）；主线切换为步行换乘闭环 GO。** 这里“全清零”指 152 个接触体全部分类、**未归类数为 0**，不是接触清零；“实撞”指原生静态闭合车身形状与真实挡架重叠，不是移动车辆撞击。GO 指进入步行换乘闭环的联锁验证，不代表步行闭环验收完成或开放。旧轨接调查原始字段和值仅作历史留存；`yardPair` 判定口径与复算按数据作废，不得作设计依据。原 G、B25、Android、签发及 PR 状态不变。

### 2026-12-19 · 第 3 号令收口：银岭车场 0–5.8 米维持 HOLD

**裁定：暂停该段施工和铺轨试探；新轨 0 米、通车里程增量 0 米，原挡架保留。** 不改正式地图、原踏步、工法限值和车辆权限，不合并分支，不发 APK。原生只读专项：`feature/m02-yard-shaft-5m8-feasibility` @ [`9ad55bf`](https://github.com/rrfdth2-sys/WindStars/commit/9ad55bf13d8a67eb2a4896302c2d16b981e2a543)，父基线为原测绘 `7bb6b2e`；关联踏步仍为 `4191d95`。四项卡点均未闭合：

1. **连续四轮承托 HOLD：** 117 个原生静态采样姿态，仅 s=0 的四轮落在原 Tide 主线、s=5.80 的四轮落在车场钢轨。中间 115 个姿态无一具备四轮承托；没有跨两个钢轨所有者的四轮承托。坡度和曲率合格不是实体轨道已铺的证据。
2. **地基工法 HOLD：** s=5.80 的九点探深 0.663941–0.798351 米，最小仍超既有短基础工法 0.35 米上限 0.313941 米；最大差 0.134410 米，高于 0.09 米上限 0.044410 米。宽基础最佳支座净高 0.245574 米，仍比 0.34 米门槛少约 0.094426 米。未安装承托件，不放宽限值。
3. **挡架及周边车体净空 HOLD：** 实体挡架侵入保守静态车体盒的采样区间为 s=3.45–5.80，共 48 姿态，最小有符号间距 –1.000546 米（s=4.55），不代表车体碰撞或制动位移；既有踏步保留，跨试验静态最小间距 +25.310524 米，不是同场载客通行验证。未做动态制动。
4. **井口几何及交权 HOLD：** A、B 到已注册高侧端口的三维直线差分别 26.613577、26.105554 米，不是沿轨里程；轨距均为 1.06 米不能代替净空、对位、机械锁定或正向车权。井主机当前为原 Tide 车，车场矿车未获井口接车授权。

**117 个姿态碰撞分类复核（只读，不能当作实驾净空）：** [审计 `936aeac`](https://github.com/rrfdth2-sys/WindStars/commit/936aeac37aa321f0d8e216fe655d40027c411b1d) 在同一专项分支上继承 `9ad55bf`，诊断通过、接轨仍 HOLD。 旧报告的 117/117 为保守占用包络与原场景碰撞体重叠，不等于车壳在 117 个位置撞岩。按原生注册来源、碰撞组、实际形状及世界坐标包围盒归类；未导出的原轨单体名称不造名。复测共有 152 个不同碰撞体（覆盖姿态 / 独立实体）：原 Tide 固定运行轨头网格 37/1、原 Tide S43 运行轨头 117/115、原 Tide S43 轨头下钢型件 78/18、车场运行轨头 53/15、车场封闭挡架组件 48/3。18 件轨头下型件的最高面比配对的实际运行面低约 21.000 毫米。旧 117/117 原场景接触在本次采样中归为原线钢轨/道岔钢型件，除单列的车场挡架外，未找到岩土、其他非轨道固定物或其他车辆接触记录；这不等于验证了另一辆车到场时的动态净空。独立复测的实际闭合车身包络（2.40 × 1.24 米）与轨头/钢型件的采样最小静态净空均为正，但实体挡架仍撞入车身包络，共 36/117 个姿态（s=4.05–5.80），最差有符号间距 –0.854193 米（s=4.95）。没有运行安全、连续四轮支撑或跨车主车权的推论。

`rig.head(frame, hand)` 是单侧钢轨探头：只接受启用且非传感器、组为 `steel` 的碰撞体；单次探头是轨距一侧的短射线，接缝回退还同时要求前后两侧射线与 42 毫米踏面形状探测，向上法线阈值 0.92、相对轨头高差阈值 0.024 米；不是整车四个轮点的通过证明。原生测绘另做四个轮点。矿车 `halfLongM=1.70` 来自 `railCartPreset.occupiedHalfM` 的保守占用值；2.40 米车身半长为 1.20 米，前后各预留 0.50 米。这不是实际壳片外缘，也不是制动距离；原停车余量 `stopBufferM=0.12` 米另计，本次没有改它。

**设计边界与当前实现（不同层次）：** [车场规划](https://github.com/rrfdth2-sys/WindStars/blob/e664e7e84da4c262bc0189440c36f6c2ea8db52a/studio/examples/m02/ridge-transfer.candidate.json#L3-L18) 保留独立地表客车与矿车；[Forge 车场定义](https://github.com/rrfdth2-sys/WindStars/blob/e664e7e84da4c262bc0189440c36f6c2ea8db52a/studio/forge/m02-transfer-site.ts#L98-L117) 把矿车分支名义接到原高线 s=58.40（A），沿用[12-17 原设计说明](https://github.com/rrfdth2-sys/WindStars/blob/6143b1275214b136c6c6f9ac5a1b8e501c9f7219/studio/forge/m02-transfer-site.ts#L94-L111)，规划停车交接点为原高线 s=51.25，距 A 沿原线 7.15 米。这个点不是升降台；原高线自身 s=0 才是高侧井口，A 到该端在原高线的弧长为 58.40 米，不是 26 米。26 米级读数是直线坐标差。[线路构造](https://github.com/rrfdth2-sys/WindStars/blob/e664e7e84da4c262bc0189440c36f6c2ea8db52a/src/cartography/m02-transfer-travel.ts#L21-L45) 只做到原高线交接标，入台归独立的原井主机；[调度合约](https://github.com/rrfdth2-sys/WindStars/blob/e664e7e84da4c262bc0189440c36f6c2ea8db52a/src/cartography/m02-transfer-dispatch.ts#L207-L223) 仍要求井在上层、已对轨、销锁、甲板空以及对该具名矿车的真实授权。实装车场 [`observeShaft` 仍为未接入](https://github.com/rrfdth2-sys/WindStars/blob/e664e7e84da4c262bc0189440c36f6c2ea8db52a/src/cartography/m02-unified-yard.local.ts#L86-L94)，原井仍由原 Tide 车与控制器持有。源码支持“原主线有条件的矿车进近交接”，不支持“直接驶 26 米进井”，也没有“车场矿车永久货运专用”的裁定；同一车上实际升降台没有证明。

### 活跃分支补记（已核实快照，不合并）

下方 12-18～12-19 的十项原快照保留；这里补上其后的独立成果与限制：

| 分支 @ 提交 | 当前证据等级 / 状态 |
|---|---|
| `feature/m02-unified-saddle-civils` @ [`bbb7450`](https://github.com/rrfdth2-sys/WindStars/commit/bbb7450b3b3c06d3bc7f517ea04e8b1d115b8296) | 旧 91 文件私测构建，独立 Web 触控 PASS：原 Tide 矿车载人升降各 58.44 米，返原站零速下车并冷开，6 项模拟旧档不变；不是车场矿车、全图或安卓验收。 |
| `feature/m02-yard-shaft-boundary-survey` @ [`dc565bf`](https://github.com/rrfdth2-sys/WindStars/commit/dc565bfb39b870654ddce32ffadd27952f732195) | 原生测绘 HOLD：另一条约 18.77 米候选两端在严格车体扫掠中与车场原钢/井端岩土冲突，井端四处桥台均未通过；只存诊断，未施工、未开权。 |
| `feature/m02-yard-shaft-5m8-feasibility` @ [`9ad55bf`](https://github.com/rrfdth2-sys/WindStars/commit/9ad55bf13d8a67eb2a4896302c2d16b981e2a543) | 原生隔离测量完成，0–5.8 米正式 HOLD，不铺轨、不拆挡；安卓及跨车主入井 NOT RUN。 |

以下按指定提交及其回执记账。夹具、原生和 Web 触控的通过仅限各自场景；从 APK 解包的 Web 资源在浏览器里通过，不等于安卓安装、真机或真实用户存档通过。本批不合并分支或 PR，不发布 APK，B25 保持冻结。

| 分支 @ 提交 | 验证层级 / 状态 | 已核实结果与边界 |
|---|---|---|
| `feature/m03-unified-river-lookout` @ [`6c0115f`](https://github.com/rrfdth2-sys/WindStars/commit/6c0115f1578e3b700776e314fab6adbf5ada1c47) | Web 触控 · PASS | 同一次 Chromium 移动视口会话：潮汐廊原矿车下车，步行 60.49 米到实体观景台木面，步行 60.88 米回原泊位并重新登上同一辆矿车。停车车辆及 7 项模拟存档值不变；Android 与真实用户存档未测。 |
| `feature/m02-yard-shaft-boundary-survey` @ [`7bb6b2e`](https://github.com/rrfdth2-sys/WindStars/commit/7bb6b2e0cac7312c8a332bd4f62356d944667070) | 原生测绘 · 接轨 HOLD | 银岭车场分支约 5.80 米缺口：0–11 米每 0.05 米共 221 姿态，四轮同获车场钢轨承托仅见于 5.80–11.00 米；无跨两车主的四轮连续承托。挡车器保留，约 3.45–7.40 米区间侵入整车包络；未铺新轨、未移交车权，通车里程未增。 |
| `feature/m02-dry-yard-last-tread` @ [`4191d95`](https://github.com/rrfdth2-sys/WindStars/commit/4191d95a82974fb588df92186ae072b94369d931) | 原生隔离夹具 · 局部双向 PASS | 原末级到干地落差约 42 厘米。夹具中增一块有真实地基承托的踏步：同一角色实走 9.04 米到原干地，6.06 米返回原站台；9 处地基读数、905 处车辆净空检查通过。仅夹具，未装入正式地图，也不证明步行贯通松岭南站。 |
| `feature/m02-unified-transfer-ground` @ [`e664e7e`](https://github.com/rrfdth2-sys/WindStars/commit/e664e7e84da4c262bc0189440c36f6c2ea8db52a) | 原生 · 同角色换乘落座 PASS | 同一角色乘原客车往返地表（各 18.74 米），从实车下到共用站台，再登上独立原矿车并落座。没有载人矿车出站、井口接车或全图贯通证据；Web、Android NOT RUN。 |
| `feature/m02-unified-saddle-civils` @ [`a3b2030`](https://github.com/rrfdth2-sys/WindStars/commit/a3b203059be7b21984d403910409d0a340230bde) | Web 触控 · 载人上行 PASS | 同一原潮汐矿车载乘客实升 58.44 米，驶出上层井口 5.36 米后零速停稳，原车原座及封闭挡车器保留。仅该指定提交的上行；不含下降、换乘、全图或 Android。 |
| `feature/c03-touch-skill-polish` @ [`4f11028`](https://github.com/rrfdth2-sys/WindStars/commit/4f11028efd62ea5547499c83c5922fdd98404c6f) | Web 第一版对照、自动回归 · 技术项通过；美术待验 | 灵角璃月第一版角色、单手剑和参考视图已落库，构建及 C03、C06、存档、内容协议回归有通过记录；角色模型尚待美术验收，暂停动作细调。Android NOT RUN，未签发。 |
| `feature/m02-android-private-preflight` @ [`c791c80`](https://github.com/rrfdth2-sys/WindStars/commit/c791c8025a865dc8566690a9ce9d046d7d4d57ad) | 仅浏览器 · PASS；Android NOT RUN | 从未签名候选 APK 解包 93 个精确 Web 资源，在隔离浏览器验证模拟存档预览/取消、导入、备份和新页面冷开；未安装 Android，未测系统文件选择器、真实用户旧档或铁路运行。 |
| `feature/m02-unified-sealed-forge` @ [`ccedb4b`](https://github.com/rrfdth2-sys/WindStars/commit/ccedb4b9ab704fa51506cc4a9fffddc479e38ff8) | 原生实体共装 + 局部 Web 触控 · PASS | 10 区共 1,040.45 米 Forge 轨道按封闭实体共装验收，两个端挡保留、零路权。同构建通过潮汐廊局部移动端控件和有承托矿灯测试。不是千米线路已通车或全图贯通；Android NOT RUN。 |
| `feature/m02-unified-interlinks` @ [`d7d2a12`](https://github.com/rrfdth2-sys/WindStars/commit/d7d2a12e4900620e1fede5c7f1d2dde3a2766305) | 局部 Web 触控 · PASS | 原潮汐廊到下层信号短程控制、笼式矿灯及真实墙/地支撑通过；128 盏装配，2 处无合格支承跳过。未改铁路实体或碰撞体，不证明三大互联贯通；Android NOT RUN。 |
| `feature/m02-passenger-auto-cold` @ [`bfe619a`](https://github.com/rrfdth2-sys/WindStars/commit/bfe619af5f3167d475d0f6efbc2593ecc7042d8a) | 局部 Web 触控 · PASS | 约 2.50 米宽客厢的外观与触屏操作面板、实际短距离发车通过；轨距仍 1.06 米。160.70 米是候选线路长度，不是本次实驾里程；此提交不证明全线、自动巡航往返、冷启动或 Android。 |

### 历史 S0–S2 交接积压 PR（待清理）

核对时以下 PR 均为 Open、未合并。本次只列清单，不关闭、不合并、不改变任何 PR 状态：

- [#1](https://github.com/rrfdth2-sys/WindStars/pull/1) · 导入可运行的 V0.2 基线、V0.3 原型与 S0 验证记录。
- [#2](https://github.com/rrfdth2-sys/WindStars/pull/2) · S1：永久地图内容包、存档迁移与云岭驿站。
- [#3](https://github.com/rrfdth2-sys/WindStars/pull/3) · V0.3 S2：C02 与七站循星之旅、跨版本探索存档。
- [#4](https://github.com/rrfdth2-sys/WindStars/pull/4) · 交接总账：S2 七站路线、云端回归及恢复断点。
- [#5](https://github.com/rrfdth2-sys/WindStars/pull/5) · S2 阶段交付：五层探索、云舟、月脉双庭与全图素材适配。
- [#6](https://github.com/rrfdth2-sys/WindStars/pull/6) · 0.3.2 第一轮：风车花坡、湖岸光照与可上下通行的月脉矿口。

## 最新跨会话交接 · 2026-12-13（优先于下文历史）

### M02 三处独立贯通与地表/地下差异化首样 · 2026-12-17
- 23:10 U01 碧峡安全岸锚真冷启 PASS（c662b0ffcd4bc1f38746dbe29c793412a710009b），私有导数 a835354e…保留原精确G的69非程序资源。对照原G真实冷启HOLD 06d1d5d：真实碰撞脚下差0.570m超原0.42m支撑门，保留失败。导数拒写坏坡位置、保留原安全锚，设置和探索照写，在第二真实Chromium冷启回同区干岸误差1.6914cm、6旧键未改，不强制挪位或放宽物理。原G/B25/Android/签发仍不动；备份中。M02地表160.70m首触屏候选 a5f2edb 因原殿阻断西站入口HOLD，钢轨净空原宿主通过，优先换到同泊点另一侧，原殿不移。地下封闭原宿主注册 dc45c8d；f602a774 真胶囊会被望台南侧墙拦，侧袋尚缺落脚台，不开放。
- 22:58 两类独立试验均达目标长度：原90.329m地表和30.493m地下回执保留、不重复计数。另选西中干谷160.696594m/1.979%/R105.132m/0°，86支点、桥6.90m单跨、105读的旧路最小净空4.374m，原8.36m车双向与障碍制动通过（143fba247bc37e3fc8fffc1f9d828797146f4564）；地下全长121.973775m/10.614%/R10.983m/14°，436岩壳承托、7.658769m跨层，任一层真实占用只拦该层，同车双向通过（ee1369361aeae3fa90db6f64aed976a31ec91498）。双车型工程图已更新；主网V8不增米，不算真实浏览器、安卓、开放车站或发布。地下封闭原世界 opt-in 已编译，通行仍不授予；地表原宿主入口准备中。
- 22:51 后续核对：V8对应同车南鞍175.200149m新增实驾覆盖，去重Web下限1664.817354m，实体仍1683.421723m、无新站/环。构建2c9e6074精确同包两入口真实触屏 f36b825b5dae32749345a80c3fe1499617297144：玉谷越接缝6.33371m、潮汐廊道岔锁到西支后3.50280m，旧档各7键不变、其他车静止；不是三线或两路线完整联合验收。第三线预检7b28303：236地形半格无冲突，但两站/宿主及南鞍端帽重叠，需共享原宿主和实体授权。换乘共享角色原生样4689791（两侧真实胶囊各走1.98m，座位仍测试回调）；实际Web换乘未验。南鞍最终80文件精确备份、四截图和801连续实测样点已私有归档并回读；B25冻结、Android未验。
- 南鞍林场—银月南麓最终 3/3 独立通过：专用候选 c52474602f01ceade7aeed695e0f966ce7b9af7c，同一车真触屏每向 197.51793m，两站零速、返站误差0、正常下车、10旧档键不变；增量124.998059m早已在实体账，接线去重175.200149m。无新公开站/闭环；独立通过不等于统一版本运行。
- 玉谷—镜月湖和潮汐廊—银岭统一候选 4ccd071bf7a07a0ebabd2b6c162894ba579a986c，精确生产包2c9e6074…已经构建，离线真Rapier装配三台独立车、11站、529不重叠切面；共享生产Web触屏截至本记录待验，B25不动。换乘客厢门 29daf0a 双侧开门/闭门/运行/未靠泊实体胶囊通过，真实角色控制交接待接入。
- 22:29 用户授权地表缓坡舒适与地下立体探索两套隔离Forge工法，保留旧连接，不阻塞M02主干、换乘或U01。真实几何审计：固定路L0=1646.113415m，L−2=37.308308m；总1683.421723m（独立候选叠绘）；其他地下层无可证实装轨坐标，最大15.954683%、最小平面R6.038544m、纵断面R9.554140m、固定轨超高0°；5.55m活动轨与竖井分别标明。
- 西南干谷地表独立短样 8c72b1e5ee224c81cc1a9ba90f46ed0453de762d：90.329m、两处平直台、2.945%/R44.615m/0°，8.36m车真Rapier双向停车/实体障碍制动、56支承落地；首筛没找到合格150–180m走廊，不扩大解释。东侧地下121.974m螺旋测绘 ceccaa5705d2b98dd559947dd517b1b36bd0e6dc，隔离实构首段30.493m/14°原车往返、实体岩壳/109段承托及未开挖阻挡负例 1255d0f48f06be90a62e136f5136a2e48c7f5c85。后两项不计主网累计、不算真实游戏/安卓或发布。合同继续覆盖路径共用姿态、限速联锁、旧档回滚；图示分主网、分层、纵剖、轴测、横断面、可信门禁。

### M02 21:40续接：南鞍首向到站、统一入口首建、枢纽矿车自动储线 · 2026-12-17
- 南鞍生产游戏局部门禁改用坡轨面法线、保持旧1mm接触；定点e12先确认可见轨段端面抢射线，再换同截面共源连续钢轨，4,001微米邻域检查及缺轨负例。第一实际 Web 原车南鞍→银月南麓实站197.51793m零速，返71.47m仍行驶时墙钟外部脚本超时，只认首向，保中止；重新从原站同字节完整跑，不拼接、不改游戏速度。完整双向/防护/存档待回执，仍2/3。跨候选图V7实体1683.421723m、生产覆盖下限1489.617205m，不把预跑或旧短样叠加。
- 玉谷和矿井统一入口 `feature/m02-unified-interlinks`：开洞/替换区至少394.473m分离、445+84半格不重叠，`land.ts`原单写者禁止硬开两入口，隔离版一次提交几何；避免重复银岭与潮汐旧车，初次TypeScript strict及真正生产Web构建90文件/26,144,901B，原生联合与真Chrome还待。保持两个旧通过包可回滚。
- 银岭枢纽 [c59f45f](https://github.com/rrfdth2-sys/WindStars/commit/c59f45fc8254aefe489eda4d77d6920dc1c503ad)真客车18.739m自动入台，[2101390](https://github.com/rrfdth2-sys/WindStars/commit/2101390173e8c4c2f756eaae85e2a936a15fdd2a)实际拆销及读回丢失两车零位移，[3bb3356](https://github.com/rrfdth2-sys/WindStars/commit/3bb335616cf7b62b6af709ff6538a4457c70935b)原矿车自动出储→台→入储两轮四段67.548m、实际堵位/清除不自动解锁及人工确认。玩家由操作员模拟上下车确认，不是游戏角色、下井或Android。独立90.479m试构不记主干。


### M02 跨层生产双向实驾通过，南鞍接轨实体完成待局部复验 · 2026-12-17
- [矿井1fec7c7最终真正生产Web](https://github.com/rrfdth2-sys/WindStars/blob/1fec7c7b8c4a4c49906371c5093607dc7727dcfa/checks/m02/ridge-tide-link.production.touch.json)：独立 b04afb99 同车原潮汐廊↔旧松岭南往返258.601m轨程、116.870m垂直总程；14.25m实体驻停复读锁，原站回到s1.80，零速下车，6个旧档逐字节不变。冷启实际3D漂移0.00645mm过2mm，6038升降步无带锁运动、125621真实扫掠，正486/反463固定接缝，无错误。上版真实往返但Y43mm的HOLD独立保留，不拼接。111.950m新轨已在V6单向覆盖，双验不重复加。3目标中2在独立候选双向通过，非同图，自动全程/真机未跑。
- [南鞍-银月隔离实体9366b14](https://github.com/rrfdth2-sys/WindStars/commit/9366b146ed579b8fce22b82b00d4960093f0eb60)：124.9980594918m新接段+既收50.202089594=175.200149086m，真同车原生两向各184.500149m含旧两端，两端零速，324122扫掠，无碰撞或最终阻塞；中段首次s266.989瞬态轮面拒绝独立保留为HOLD，不向Web/运营开放。精准40轨坐标 studio/examples/m02/saddle-silver-intertie-steel.candidate.json。旧126.625规划因根盘保护弃用。下一步局部实因及用户入口复验，唯一Chrome已转此线，不重复其余旧线。
- [双车换乘隔离实物3c2f35e](https://github.com/rrfdth2-sys/WindStars/commit/3c2f35e55820fe38ce0a2a57d117fc610aac6eb3)：90.479m独立工坊候选轨和2个稳定实体（3物理车体），真实客车81.713m+矿车109.604m/8运动段、12实切、4次实体踏板占位拒绝、独立停车回读；人工参与控制，不作自动载客换乘、下井、实际Web或Android。候选小样工程不计主干或新站。


### M02 银月西转实构、矿井生产单程附证、换乘枢纽首批 · 2026-12-17 20:39 UTC+8
- [银月提前西转 d90ed2c](https://github.com/rrfdth2-sys/WindStars/commit/d90ed2cbd5774b8607f13b66fd4156b06cbd43ad)：50.202090m新轨隔离同车双向，原步道保持；互斥14.659m旧样不叠加。接南鞍剩余126.625m仍未实构，轮廓遇树410原根盘保护，另解避让。台账V6实际12曲线入图，跨候选累计1558.423663m，含单向的游戏Web实驾米数下限1489.617205m，三目标独立候选1/3，0新增公开站/环；不作一个整图已开放里程。
- [矿井实际生产单程 3d9e957](https://github.com/rrfdth2-sys/WindStars/commit/3d9e957)：d5b006c5 潮汐廊→松岭南同车升58.435m、覆盖111.950346m新固定轨并实地下车、6旧键保护。修订78f8b3c4整趟真实往返回原位，但冷启Y+43毫米超过2毫米，整体HOLD（车行本身过）；对齐原宿主58毫米落脚常量的新独立包 b04afb99 从原站完整重验，不拼接、不改阈值。
- [枢纽实坐标和状态机 6143b12](https://github.com/rrfdth2-sys/WindStars/commit/6143b1275214b136c6c6f9ac5a1b8e501c9f7219)：松岭南东侧，原站保留，10m新台、16m平直台轨、双储/挡车/三真S43隔离组装验证中；87.069504m源方案不计已通。车辆 [99254c9](https://github.com/rrfdth2-sys/WindStars/commit/99254c9fc2cedd92de4b39cfb5fd8ee33ce1917f) 8.36m机车+客厢、4座及双门灯窗、6轴、1.06m原矿车兼容，7项L1通过，两车实际换乘及Android未验。B25冻结。


### M02 新增独立地面客运／地下矿车换乘枢纽 · 2026-12-17 19:26 UTC+8
- 不改变原三大互联优先、不重复动力学、不让车辆美术或枢纽阻塞主干。以银岭—潮汐廊实图，优先松岭南地面侧、避旧站路及玩法。复用1.06m轨距Forge和有效资产，地面独立机车+客车（窗、座、灯及实际车界），地下原小矿车；两真实实体稳定ID，独立速度/牵引/制动/轴距/车界，停车位持久化。不换皮、不生成移除、隐藏或瞬移。
- 设施：换乘台、两条实体储车线、自动实体道岔、挡车、占用与井口联锁。真实下车、进储、锁定切换、另一辆出储、真实上车；双向执行，目的地引导及可人工接管。验证连续调度、取消、储线满、净空、停稳以及持久化重载。独立分支分别做地面勘测/Forge调度和车型接口；未实测不能计新铺/换乘通过。U01并行、B25冻结、不签发。


### M02 玉谷西岸—镜月湖首条互联双向生产 Web 通过 · 2026-12-17
- [be1758ab 双向原始实驾](https://github.com/rrfdth2-sys/WindStars/blob/be1758ab7102304c3a725c6452e71f636909b152/checks/m02/jade-mirror-drive.production.json)：85 文件 8375fbb9 同包，同车同座rev1，双岔先人工物理锁好，栖月西岸手动倒至镜月北岸零速，再选目标原生自动返同栖月原站[141.03,8.62,203.62]，零速下车。369.03728m单向含旧轨，738.07456m往返不当新增，两岔及西口前后均过，311182轨头、6514轮体、347253车体检查，旧档隔离和原位复位通过。258.493038m 新轨两方向均覆盖，不二次计新铺；+1/3跨网目标完成独立候选双向验收，0新站/0环。不宣称自动自行扳两岔、全图共运或Android。
- [dc31185](https://github.com/rrfdth2-sys/WindStars/commit/dc31185)原包首次 s14.81067、行357.82661m北岸斜轨被未校正竖探命中触发制动；[80a9dfb](https://github.com/rrfdth2-sys/WindStars/commit/80a9dfb)按实际轮轴计算探针踏面、不改轨形/检测门槛，0.0629445异常复现与失轨/错位负例保留。最终独立同一实际会话不拼旧趟。
- [ac4b4bb 同包补验](https://github.com/rrfdth2-sys/WindStars/commit/ac4b4bb655cf1cf0220b2ca083ca0ad6f2e52e78)：自动沿原北线到浮岛湾118.57635m，保持岔心原线位后正常过；地图7唯一站/3车，北岸共站不重复，不当新站。施工候选累计1508.221574m；Web覆盖至少1377.666859m，均跨候选去重，原694.688m独立闭环；不能加成同张地图贯通。B25/default G未动。


### M02 潮汐廊—银岭独立跨层载车双向实跑 · 2026-12-17
- [实车回执 69524e3](https://github.com/rrfdth2-sys/WindStars/blob/69524e3e1f4c00ad58a86456b1caf48c86cc2028/checks/m02/ridge-tide-link.connected.json)，[坐标与实体 28065b1](https://github.com/rrfdth2-sys/WindStars/commit/28065b1a7d1993396b32d919a12291c0424eb732)：地下23.308308m+地面88.642038m，新固定轨111.950346m。独立5m共用活动咽喉是替代旧区域直轨不重复计；58.435195m升程另记。潮汐廊 L−2 实站→可动轨→原车升井→松岭南→岩台北 L0，再倒回原站，共304.200686m轨上行程及116.870390m升降行程，不当新增；23068 步/221534真实扫掠/0安全干预。默认G、既有首环 S43 与B25不动，Web/自动/Android 未验，无新增公开站或闭环。
- 后续独立插拔宿主优先做真实双端接缝、地图/站点及回退；不重复再跑已验岭西长段。玉谷镜月另开唯一Chrome测试在跑，已有双转辙L1、真实旧栖月口与深谷岔入新实体段实证，尚不宣布站到站贯通；共享站atlas去重 a0037d2 隔离，不改正在实驾的包。南鞍—银月直连最近旧步道约3m，无提升/覆土空间，另找绕到站外的立交。


### M02 玉谷—镜月隔离实体 +258.493m，双转辙生产联通待验 · 2026-12-17
- [坐标及源码 b5d2984](https://github.com/rrfdth2-sys/WindStars/commit/b5d2984e40bc9af284435084334918e0645a9903)：改镜月北岸旧线站间约s14分出，经东湾与旧路立交，接玉谷西岸首环深谷段反向s10口，避保浮岛湾原站。19曲线、518坐标，36落地承托，最大坡15.82%、最小R9.117m。独立Rapier预选固定线路同车去275.270m/返275.248m，两个数含旧轨，不当新铺；实际新258.493038m，0新站/0新环/0跨区正式贯通。生产双动态岔、原站仍可用与同车跨线候选继续，冻结B25。
- 地下 [897b971](https://github.com/rrfdth2-sys/WindStars/commit/897b971f655badb0939025c7dfa1cc29f0add969)旧方案勘测；改走潮汐站间另一侧和银岭南原站步道外，上下引线独立实体长度、升程及施工坐标以新实证再更正。南鞍银月改远端绕行，不以118m直弦标施工。

### U01 地下从L−1沿干坡走到L−2、冷重载通过 · 2026-12-17
- [现有精确Web触屏回执 08ad576](https://github.com/rrfdth2-sys/WindStars/blob/08ad576019bf140fca41ec49dca37df51eb945fd/checks/u01/g-dry-descent-touch.production.json)：沉星阶道46.00m/降16.30m，126帧125接地，坡顶离地一帧即复地；层图与位置对应；同测试profile冷启位置差0.022mm，5原合成键及5车未改。原岔口双环挡镜头仅进优化队列；不改运行时，Android未测。另 [南鞍局部联合 55071f4](https://github.com/rrfdth2-sys/WindStars/commit/55071f41237dc4acc5d0483539b9a72b26f5d741)封存29.976m实际站外往返、不脱地，以及局部120.742m树冠/LOD及风摆证据，不再阻塞轨网。


### M02 用户最新调度：全图互联优先 · 2026-12-17 17:39 UTC+8
- 互联三线并行：南鞍林场—银月南麓（避已失败直线/保护旧路）；玉谷西岸—镜月湖（不重复侵浮岛湾停车区的约210m走廊，换端口、桥隧或高程）；地面—地下矿区（改下端/衔接方向，不重复旧干廊碰撞）。力争百米级可施工走廊；用既有 Forge、桥隧、削填、长井/Z与真实联锁，保护重要建筑、旧交通、核心探索与功能。真正接通后再扩大主环和区域环。
- 普通景观独立，不阻塞互联。U01并行，B25/default G冻结，不签发。各批附实际施工坐标全图及统一口径：新增实体/累计去重/证据覆盖/实体贯通、唯一站点、闭环、区域连通、真实阻塞与替代；严禁把规划、往返里程及候选叠加当通车。保留已验、原输入和关键候选私有校验备份。17:39 为调度变化，不是新增施工或通车。


### M02 岭西—南鞍林场实体延长及同车实驾通过 · 2026-12-17 16:35 UTC+8
- [最终生产 Web 回执 ce98775](https://github.com/rrfdth2-sys/WindStars/blob/ce987757d1614483f9ab5bfb3b2e1a58fb045b00/checks/m02/ridge-link.production.json)：自已验90.472291m延长136.142645m/1站，新同服务226.614936m/4站；松岭南自动跨双实缝至南鞍新站、原车零速下车，再上同车手动倒至岭西零速落地。各向新轨实际132.54265m（末端3.6m实体缓冲不计）；8318采样、6138接缝读最大差0.162mm、89612真轨读最大误差0.763mm、10个旧合成键不变。独立多线候选本身520.381258m/16站，不叠计首环、未连银月南麓、未新增闭环。Android未测，B25未动。
- 两处分层承托实证，收边版 e23ded2 八处墙侧射线 0/48→48/48，最终版89文件/21,484,990B、86482dfb…；原对照及中止都不拼接。站外坡道人行仍 HOLD：原轨道候选未含 [efa8418](https://github.com/rrfdth2-sys/WindStars/commit/efa8418) 的独立坡道修正；弯道树冠只属视觉 HOLD（不移旧树根/不伪装碰撞），继续离线核最小变体。与银月南麓的直连粗测触旧路和保留带，未施工。


### M02 岭西实体延长及新站生产 Web 实驾通过 · 2026-12-17
- [实际生产Web回执 9e9b166](https://github.com/rrfdth2-sys/WindStars/blob/9e9b166b474ac5584e33d2753044652ebf660ef4/checks/m02/ridge-west.production.json)：原30m银岭线向岩台北外侧新增60.472294m、1个实站岭西观景站，合90.472291m/3站。松岭南原车自动上山、岭西零速实体台下车、复上同车手动倒车归松岭南、停稳再下。行程166.521m非新建，最外3.6m缓冲未计实驶；旁四车及八原测试槽不变，2418路/地/水保护查询通过，实际另走旧路未跑。
- [796d69a](https://github.com/rrfdth2-sys/WindStars/commit/796d69a5db2fcdd173e901313984ae34a50c492e)保留首趟 s74.61 站前竖曲线扫到原生轨头与制动；曲线加长至3.5m，0.13/0.19/0.26m双向8328次前瞻通过，修后整趟独立通过，不拼接。独立候选本身384.239m/15站（不将独立首环加总），未连首环、未增加闭环，Android NOT RUN，B25与签发不变。


### U01 镜月湖旧环路至北岸站步行往返通过 · 2026-12-17
- [独立生产 Web 实走 0846991](https://github.com/rrfdth2-sys/WindStars/blob/08469915d8a11d5e7372347c23b54562144cf6d3/checks/u01/g-lake-north-bank-footpath.pass.json)：旧岸路自然接真实北岸原站，步行原路折返47.416m；167/168运动采样接地，返起点约0.073m，5辆矿车不动。五个旧合成存档逐字节不变，16次写入只落候选副本；副本唯一收集进度为触及原旧星014。首趟断言拒绝保留，不拼接。
- 恢复与旧实证同一85文件指纹1406b72e…后才运行；原嵌图柴堆字节精确重建，原Web、清单及脱敏证据有私有回读核验。未改生产源码，不重新测试已验游泳和铁路，Android/正式素材准入/签名无新结果，B25/default G未动。


### M02 玉谷西岸—镜月上游跨区勘测：未达施工条件 · 2026-12-17
- [209.696m路廊 ab6824f](https://github.com/rrfdth2-sys/WindStars/commit/ab6824f325ebc361cb6c677734d85c02c48a7d33)，[1520点纵断 a734c75](https://github.com/rrfdth2-sys/WindStars/commit/a734c7559beddcb61869d86c94b19286b7f00b69)：旧步道与北峡溪相连导致无中间安全干基，估需27.07m净跨及约13m高构，未试造。
- [两真实接点探测 cea18a0](https://github.com/rrfdth2-sys/WindStars/commit/cea18a0de7f423e702afef16ae5918d09fb754b7)：镜月分岔最有利纵断仍触浮岛湾原停靠载客车体；待实际双向转辙、共用占用联锁、起点净空151.920mm相对180mm及连续包络通过才可重启。暂不重复同端局部试探，不建无可接端点的桥。实体新增0m/0站/0闭环；既有首环与银月—镜月联合不变。独立 U01 仍推进，不改 B25/默认G。


### M02 银月南麓—北环—镜月湖双端联合实驾通过 · 2026-12-17 13:20 UTC+8
- [实际生产干态同一趟 92b6a57](https://github.com/rrfdth2-sys/WindStars/blob/92b6a57178298da1a705ea682453a9606362933d/checks/u01/g-dual-end-same-station.pass.json)：原线125.776352m，新增西15.117783m与东18.2m，合一条159.094134m实体封闭候选。银月南麓原车原站出发，真西挡停、经旧线跨东两个实体接缝到真东挡，实际选原银月站再返，原坐标同里程零速落脚；无换车、重置或模式切换。三缝实际双向、26,900新钢头读；4其他车不动、6旧槽字节不变、两端禁下。不把路程往返约309.78m或测试步进算新铺里程。旧导航公开范围不变，0新公开站，安卓/真雨/签名未做。合并的87文件精确Web指纹 1ab92271…，实际 trace 与证据已有一份独立私有备份。
- 两侧新端保实体挡，尚未与原跨区首环相接；隔离中轮渡、地下原洞等不动。跨层勘测[15c61457](https://github.com/rrfdth2-sys/WindStars/commit/15c61457)找到35个地面/洞体分离测窗，但下层709条满足坡度曲率的引线均触旧干廊，不挖井、不降门。下一条跨区联系需真正可接、避旧设施的新走廊；不重复已经通过的联合干态测试。B25/default G仍冻结。


### M02 银月南麓西口独立实驾通过，转双端联合 · 2026-12-17 12:29 UTC+8
- [银月南麓原车往返西口 5de31d2](https://github.com/rrfdth2-sys/WindStars/blob/5de31d2230dc20c17d8e8124c896876e9c4adc56/checks/u01/g-silver-foothill-west.pass.json)：15.117783m实体独立候选，16实际干基。原北环车从原站倒跨实缝，真西挡在s2.06967m零速拦停，新端不能下车；原触屏换向回同站s18.71778m停稳落脚。441倒/460正实际接缝读、12,126新钢读；4其他车不动、6旧槽逐字相同。保留旧环径前外端真挡。不含镜月东，不公开、不签发、真机与真雨未跑。
- 既有镜月东18.2m单侧[33fcfe1](https://github.com/rrfdth2-sys/WindStars/commit/33fcfe1695623d480250a21e394bf3aa0dcb4ac8)通过，另有私有精确可恢复包。下一批用独立第三候选测试两端同一北环车，先验组合轴、老站和旧档，再完整跨三道新缝与旧线并从原站落脚；未经联合不得将两个候选里程当成已贯通。保护既有首环、DEFAULT G和冻结B25，未开任何新外端。


### M02 镜月东浅滩桥接入，18.2m封闭实体段实驾 · 2026-12-17 12:12 UTC+8
- [镜月东两缝及浅滩回站实证 33fcfe1](https://github.com/rrfdth2-sys/WindStars/blob/33fcfe1695623d480250a21e394bf3aa0dcb4ac8/checks/u01/g-mirror-trunk-shore.pass.json)：同一北环车从浮岛湾跨125.77635m/136.97635m两道实体缝，真远挡于141.84166m令车停稳，倒回原浮岛湾台正常下车，回归误差22.93mm。原11.2m加7.0m实体轨共18.2m，车心进入第二段4.86531m；第二缝正、反各461，14,822原生轮头读，4干岸墩。停用岸墩、缺钢和保留旧挡的负例均拒；旧地、路、S4指纹以及6旧槽未变，邻近下一段旧路未单独步行重跑。新公开站/上市运营0，雨天、安卓、签名未做。
- 18.2m远端原路保护不足，不续铺也不去挡。下一个独立接驳任务为银月南麓西口15.117783m闭端，保原环径，不和镜月合并为同候选，不重复跑东线。不抢主线，不改冻结B25/default G。


### M02 镜月湖东首段真实接旧轨通过 · 2026-12-17 11:57 UTC+8
- [同车实际生产 Web 往返证 0d26ed2](https://github.com/rrfdth2-sys/WindStars/blob/0d26ed226dbdd3059ae1925524bfb4d00a12a9c8/checks/u01/g-mirror-trunk-first-approach.pass.json)：旧浮岛湾同车触屏过原缝，在11.2m实体段内行9.06476m受真挡停，施工段禁止卸客，反越同缝回旧站停车并落地（回归误差22.92mm）；439正向/460倒向实时接缝读、8,954实际新钢轮头读。其他四车不动、六旧槽字节未变；新增正式站0，不开放、不签发，真机与实际雨天没做。原旧站车壳阻点及对照负例留[8ce1bb7](https://github.com/rrfdth2-sys/WindStars/commit/8ce1bb789436239e9e4cfd6ea61c01cae76cb0ca)，未移除真实钢或障碍。
- 继续接同一候选已实构的7m浅滩跨段，移除/替换只能按原封闭施工票与真实外挡实证。18.2m远端前旧步道净空不足，之后不贸然铺。银月南麓西口[独立馈线15.117783m 706ea3f](https://github.com/rrfdth2-sys/WindStars/commit/706ea3f24600925ce863d066e18f283eb39107e0)仅构造、未生产实驾，远端因旧环径保持挡；不和镜月湖加总为已通车里程。
- 待选跨区域口：[北环保护窗 f0527ee](https://github.com/rrfdth2-sys/WindStars/commit/f0527ee8abc5575a45708cf1d942fe6f1ae16449)、镜月双层同场实碰 4d6a7bb；银岭/潮汐南廊附近12处井位侵旧洞或引道无足够纵坡（027e1fa），不降低保护或用局部筛查代表全图无可连。B25/默认G保持冻结。


### M02 全图主干首批实构 18.2m，仍独立封闭 · 2026-12-17 11:36 UTC+8
- [镜月湖东端 11.2m 干地样段 2ab1e158](https://github.com/rrfdth2-sys/WindStars/commit/2ab1e158)由实际旧轨端与切向定位，实体钢与支撑、双向扫掠及挡车负例通过；旧端生产接驳未验。
- [外延 7.0m 跨浅滩 fd607a20](https://github.com/rrfdth2-sys/WindStars/commit/fd607a20)，两批构造同链 18.2m，新增站 0、开放口 0。4个实体岸基，0水中墩，实测水面至梁下约1.15m，保S4和旧步道；416前后扫、416轮读和缺钢/缺墩/挡车负例通过。仅离线和真实物理检测，不代替生产实驾/通车；远端保真挡。
- [宿主区域接入预检 a130873](https://github.com/rrfdth2-sys/WindStars/commit/a1308732277eeca3b0db7e4a52b30d225fa6fe10)用真实镜月—北环端口验追加、拒绝和回滚；当前宿主支线先验冻结11.2m首段的原轨接驳，同车前后真实有限验收，不抢占后续道路保护和地形施工。已交手机施工图及私人精确备份索引；严禁把独立线路累计为同线通车里程。B25未改。


### M02 首个跨区实体环线手动、自动双验通过，启动全图主干 · 2026-12-17 11:29 UTC+8
- [手驾原站归位 b8c2930](https://github.com/rrfdth2-sys/WindStars/commit/b8c2930cbdc50b3a772e3f71ce354a449ad1a58c)与[独立生产 Web 自动完整一圈 d014c50](https://github.com/rrfdth2-sys/WindStars/blob/d014c5035ef558d9456072ce30e628afa5b3569a/checks/u01/g-return-automatic-one-physical-circle.pass.json)均通过。自动只按一次，同车同乘员走实际轨道 694.688185m、原19.73m载车井和实体西岔，29个真接头、201550次原生轮读，回到原栖月西岸 [141.03,8.62,203.62] 以0速停稳并下车。候选原档对照和默认G未变，实际雨天运行及Android均未跑。雨天限制的负例实测仍拒绝启动，原挡未拆；未签、未公放。
- [623.65m环境中断原始回执摘要 81314d4](https://github.com/rrfdth2-sys/WindStars/commit/81314d488fecef812e018908d9e9cedc0109014b)保留为未完成。最终通过是同一字节包重新从原站发车的独立行程，不拼接。原 V01-B/V01-G、精确场景构建输入及最终候选有经核验的私有备份，不把原件送上公共仓库。
- 用户 00:11／09:34 UTC+8 的规模化施工授权已满足。已启动独立主干几何/Forge和宿主接驳验证，先找首环与镜月湖北环、银岭等现有线可真实连接的一段，再依证据扩主干/区域环及分支。初期不宣称已有新铺里程；验收前保实体封端，不修改冻结B25、默认G、主线或真实档。U01继续独立，雨天/真机另验。


### M02 自动整圈试验越过旧停点 · 2026-12-17 10:40 UTC+8
- V01-B/V01-G 的 Drive 原始 ZIP 已按源 SHA-256 与压缩包完整性校验，已留独立私有备份；以精确旧素材重新生成候选，不以其他 APK 或替代素材补缺。回程几何按[恢复记录 9d767b5](https://github.com/rrfdth2-sys/WindStars/commit/9d767b5372a8e9d071adfd47df9aea5393b4bfb8)逐阶段核对。
- [真实停点和原司机制动刷新修复 4a95730](https://github.com/rrfdth2-sys/WindStars/commit/4a95730e6069e8ff8ff9ee175f5a019efd5aaa7e)：原 WEST 锁销真实到位，旧选线停牌读数使原司机保持刹车。继续用原司机正常制动积分和前方实测刷新；不移除安全锁、实际障碍或联锁。严格 TS 与 13 项针对性测试通过。
- 重新从原站开始的独立生产 Web 自动实驾，10:40 检查同车已到轨道坐标 301.23m，越过实体升降、道岔及原 259.46m 停点，无人工接管、无记录故障。**进行中，不是整圈通过**。验收须同车回到栖月西岸实际站台停稳，再按用户已给授权开始全图主干；雨天运行、Android 未验。B25 与默认G保持冻结。



### M02 首个跨区环线手驾回到原站 · 2026-12-17 UTC+8
- [手驾实圈完整回执 b8c2930](https://github.com/rrfdth2-sys/WindStars/commit/b8c2930cbdc50b3a772e3f71ce354a449ad1a58c)：独立生产浏览器触屏，同一矿车从栖月西岸进线路再回到同一物理站台停稳。轨程 694.688185m，另经 19.73m 载车升降；两处原实车阻点已通过；29个实体接头与201,548次轮轨真读，终点速度0，原合成档及普通G索引不变。自动整圈与Android均NOT RUN，公共通行未开启。
- [连续真实钢头与全线原生回执 3ab6b58](https://github.com/rrfdth2-sys/WindStars/commit/3ab6b587b45d427136d79acc579da54a94b1f6ca)：把保松段两件改为同股真正连续钢件，仅在密封登记点用双顶面与原轮踏面补证，保外接头双件和旧阈值，缺件负例仍拒绝，不改旧树地基。手驾精确独立包87件/25,636,724B，清单 eaaa1312e83ac7adaf19b0943dd95dff8e7ecb0551ff147e4f47b0d2d4bf087f。
- 下一门：独立同车自动走完整闭环，真实锁销、雨拒、原站真停与异常取消/联锁保持。手动通过不等于自动通过，更不触发规模化建设；自动也实证通过才按原授权扩全图。B25和默认G保持冻结。
- U01 [B26 未签候选网页联调 dc56abf](https://github.com/rrfdth2-sys/WindStars/commit/dc56abf52fa1a029cb422b4c5e6fa2c2ca831e4d)：直接提取同一85文件包现存网页资源，风语草原与溪风村触屏双向26.512m，原五个合成槽逐字节未改，真实游戏仅写候选副本。不是Android安装/覆盖或真机存档通过，未重跑不同包的511m旧验收。


### M02 首圈实驾断点：东弯已通过，保松接头待修 · 2026-12-17 UTC+8
- 回程实体长度 482.180483m，拟完整环线路程约694.688m，另有19.73m载车升降。两端及升降均有同车实测，[dfd7679](https://github.com/rrfdth2-sys/WindStars/commit/dfd7679d362dda69de978a1d41bc4c53eab617df) 不等于同车绕完整环。
- [R2 实车回执 8cd7140](https://github.com/rrfdth2-sys/WindStars/commit/8cd7140d82380fb2afffce643deb7b8724b805e1)：同车从栖月西岸出发，通过升降及原 s223.125m 东弯阻点，在 s259.45746m 的新轨头承托检测处停稳，实驾254.42746m；终点未回站，最终存档比对与自动整圈未运行。
- [接缝修复及边界验证 54b972b](https://github.com/rrfdth2-sys/WindStars/commit/54b972bea0a3437db9cbfac6032395f1ab5a1d47)：原实车停点的独立轨头微缝已离线修复；全线碰撞压力验证仍有玉谷保松段钢头10/11 的真轮投射失败。0至1mm的有界接触对照没有满足原上表面法线门槛，不修改判据，不把离线压力点算作又一次实车失败。仅继续检查原路线的局部纵坡过渡，保护树、地基与钢头归属。离线通过后在精确生产候选从原站分别做同车手动和自动完整回站；雨天/真机另验。首环仍为 HOLD，未开始全图建设。
- U01 独立并行：[B26 未签包检查 12e1d48](https://github.com/rrfdth2-sys/WindStars/commit/12e1d480e206f2ce0fa5263b5fd696dbd326aeb9)已确认镜月湖候选包名、实际版本及冻结B25保护，安卓真机、覆盖安装和签发均未做。B25和默认G不变。

### M02 回程482.179m整包冷载，实体两端接续在验 · 2026-12-17 UTC+8
首批长段[71.542558m双向生产实车22ece8d](https://github.com/rrfdth2-sys/WindStars/commit/22ece8d134514f94e07156918f13fbb41834e7f5)已修原微缝：同车双向五实接缝、两挡间车心67.24581m；59,608运行钢头读回，不再缺钢。后续[北83.055m独立同机7c046db](https://github.com/rrfdth2-sys/WindStars/commit/7c046dbb5b88148eb6f2609c06b42bf944e45393)增加绕原松11.5125m、两缝实车双向。手机图914da3a为71m已验当时冻结，原G原5线14站323.77m，候选不得混计正式运营。
北绕最后[s68→s100实体接齐8eb1fbc](https://github.com/rrfdth2-sys/WindStars/commit/8eb1fbcd59545f8e6f9a797d0669e02239626245)32.045m，保原松/旧田/屋路与S4；东侧原Rev3连3批至s100实构75.188m，未冒充各段已独立实驶。[全回程工程账def220ee](https://github.com/rrfdth2-sys/WindStars/commit/def220ee1a15f3cfee5ef21a7f21c6e4aa9542bb)482.179386m，30真实区、29同址接头，原保旧脊14.900m只计一次。已批准的绕线后更长，不再声称初测331m是实际精确施工长度。[最终封闭完整生产冷载0814c6b](https://github.com/rrfdth2-sys/WindStars/commit/0814c6b3ee584df7be08011b820782f9b06f97ad)：6,441实体、445同源切片、29活缝及22施工挡、19.73m两端状态、旧cw-main 13原生探针无漂移、三原档键逐字未写。
[真实两外口缺件拒绝正负回执8db3e5e](https://github.com/rrfdth2-sys/WindStars/commit/8db3e5e868d8798207ef032d85756cbd22215d59)：玉谷/S43均零对位缝和两边真实独立钢头，原键与硬挡不自动开。当前在同一次干态生产候选用唯一原车实际短距双向越两端、实际载人经原井（独立旧19.73自动往返证据7bb1b8c）。不以两只车、里程归零、简化路线或分别试两端冒充同车完整一圈。通过后才分别真实手动/自动循环，若天气/原锁/支撑拒绝即保挡，不签发。雨水物理[原低端入口承重硬阻f051171](https://github.com/rrfdth2-sys/WindStars/commit/f0511710)仍HOLD：42m只建末端3.24m和301.84L有限干池；现有s68沟至北绕管线10.282m/落差.575m却穿原洞壁、承重底板及挡墙，不能省去或假造S4出水。干态工程与雨天公共准入必须分开。B25和默认G不动、Android未测、实体运营环0。

### M02 北样实测过、四段开始铺设，长段实驾查出微缝 · 2026-12-17 01:40 UTC+8
[北绕20.531m样段及实体检修阶井最终生产触屏4088476](https://github.com/rrfdth2-sys/WindStars/commit/40884763cdd06ae11eac9314f342d4fd1894f167)：地表原路与实体阶井，原车行驶两真挡之间约16.058m，修四片内围护55mm及原检修底台70mm后，最终真实正2015/倒1726次安全扫，非端挡/缺轨均0，旧档不写。不是公共站，实雨/Android未运行。已依用户批准立即交 Forge 分段；[更新手机图5c5c3e9](https://github.com/rrfdth2-sys/WindStars/commit/5c5c3e9c8fe5fde7c28c5e79ae82989133d5532e)为北样通过、36m待铺时刻，保旧图。
[四段36.111m实构30b412d](https://github.com/rrfdth2-sys/WindStars/commit/30b412d87414d0c04d844b188680ab6d8cf39193)与原样段/经真裁保旧脊14.900m合[71.543m工程链91ec178](https://github.com/rrfdth2-sys/WindStars/commit/91ec178de71927f8461a980b7969eeeab8ce3490)；隔离只有九内QA挡暂拆，外真挡保。实际生产北端可达真停，倒向于s20.388安全停在低微缝，[真实轨头负例 2b60a76](https://github.com/rrfdth2-sys/WindStars/commit/2b60a767b3903bbf2bbdd972880cd8656b51c67e)确定位独立碰撞原点单精度导致两轨头端纵向微缝约10µm，不扩大射线/动力阈值，复用同轨实体焊与共享原点保接头两原归属，待精确新包实驾。
北坡在另建[11.512m绕原松5b62398](https://github.com/rrfdth2-sys/WindStars/commit/5b62398fbd5c762d97dd0f2263b6f611c2de5601)真保地表、松和1.25m门；s68后不足指证，端仍封。另一边东Rev3北出[18.670m干地高架18c6df3](https://github.com/rrfdth2-sys/WindStars/commit/18c6df3e5932af03ada6883f8c022e27389899ad)六干脚、实际原屋37体不碰、原生通过，等待宿主，绝不与另一包合称已经贯通。
原19.73m同车载人[生产Web自动双向实停7bb1b8c](https://github.com/rrfdth2-sys/WindStars/commit/7bb1b8cd9644d6178d38f18566e0181551fbb120)，玉谷东↔东草甸原站，2168实步零提前伸销；不等于回程实体闭环。B25/default G不改；无APK签发；U01独立镜月湖及场景实证保留。

### M02 首环东缺口批准图内北绕 · 2026-12-17 00:42 UTC+8
用户明确选择“同意图内北绕，先验再施工”。只在独立候选启用[175.121m方案 27198ce](https://github.com/rrfdth2-sys/WindStars/commit/27198ce4ceb01b9dba56f39b9224235e513fafb7)，保旧可玩边界、原房农田及旧路，先做最难桥隧样段并在真实候选验地基、覆岩、净空、承托、接缝、原景和排水范围；验证通过后交现有 Forge 分段，不再等逐段批准。31条保护预警的[原对象只读回执 c81f3bc](https://github.com/rrfdth2-sys/WindStars/commit/c81f3bce0f48fa5f770946965fc12c49197f2823)仅辅助保旧，不等于构造通过。禁止未验先开端、超图、砍改重要旧设施或宣称全线已通。19.73m自动载车另验，U01并行。首环真手动与真自动各完一圈后按00:11授权直接转全图主干率先；B25和默认G不动、不签发。

### M02 回程待确认具体北绕范围，独立补自动载车 · 2026-12-17 00:28 UTC+8
北绕175.121m详细测绘（相对旧案按同起点折算 +32.282m；不等于整环增量）仍只读。已在私聊请用户选择“同意图内北绕，先验再施工”或“维持原走廊，暂不动东端”，不是重复要求后续全图批准，不因等待中止其他任务。[c81f3bc](https://github.com/rrfdth2-sys/WindStars/commit/c81f3bce0f48fa5f770946965fc12c49197f2823) 的31点/74横样全部为L0原散景保留：一棵真碰撞松的拟洞冠至模型底3.913m（不等于根系、地质已验），7株无碰撞蕨类的拟梁底余量最小0.802m，墩基须避根；没有新授权开挖、没有新增土建。本批正式环境复核后仍需承托、地面保护、接缝、排水、真车。
西排水[修六外托鞍 a0d7d6f](https://github.com/rrfdth2-sys/WindStars/commit/a0d7d6fb42a4e280d346f93a039deb0222c1a2c2)真实生产干检：170管腔0碰、36独立承托/外壳读回、间隙≤0.0183mm，333件，旧路/地面/树、S4及三挡不改。场景无可施加设计降雨/毫米时强的已有接口，实际雨流与下游NOT RUN，不能提前撤挡。已调同一宿主独立复用19.73m自动载车到站门，前次手动不重跑。B25/default G未改，闭环0。
U01 [镜月湖最小分档 30ebb37](https://github.com/rrfdth2-sys/WindStars/commit/30ebb373ca775147a649e6ec15d2fa75a543a5d5) 实际水下低档52→36粒、毁档负例不写旧槽，正常触屏入水、下潜、稳深、主动上浮回原岸，0新素材、增120B，关闭原包逐字节一致；不含完整W14/R2、Android未测、未签。

### M02 已授权阶段切换：首环通过后直接全图施工 · 2026-12-17 00:11 UTC+8
先完成当前回程的实际施工与实体贯通，再以同一实际矿车分别手动、自动跑完整圈回同一站并实停。两项均通过后，已授权自动进入独立候选的全图铁路线规模化施工，**不再等新批准**。顺序：全图主干环线，区域环线、跨区连接、山地、地下矿区、探索支线。以 Forge 分区批量复用桥隧、道岔、转盘及单体/多级组合升降（各能力按真实门），合理地形改造、开凿、高架、盘山或跨层；保护重要建筑、原交通及玩法。保留稳定端口、地图/DLC增量和回退接口。统计同构建新增实体米、可运营里程、实际站数、实体闭环；覆盖率/区域连通率先定义目标区域和分母。U01并行，B25/default G、主线签发、真实用户存档均不动。本次是**后续阶段**授权，不把尚未通过的回程假作闭合，不替代需要另核准的地图边界/显著新占地。
当前真实断点： [西链227.841m全量生产冷载和回退 62fb82b](https://github.com/rrfdth2-sys/WindStars/commit/62fb82b33fe7b08936ea1a609fe34b5d979c0b3b)，134原地半片视觉+碰撞同裁，390替补三角逐片验，关闭冷启全部恢复；保留三处实体挡件，未跑整段。原散布树490在独立场景原模型/原碰撞一并就近迁2.433m，开启关闭各冷启真实见[3c06b5e](https://github.com/rrfdth2-sys/WindStars/commit/3c06b5e81426517dad4ff2c68a6b34b2e87dff9f)。西排水[5ae24c4](https://github.com/rrfdth2-sys/WindStars/commit/5ae24c4b5593c72350aa01f552ba3dc0aae03aa4)仅独立70秒设计脉冲，不是实雨；实际生产落载发现3处承托侵入套管，按实证修鞍座，不屏蔽碰撞；持续雨/实际下游NOT RUN。
东侧[Rev3绕阁楼桥11.398m真实双向 d7a5be2](https://github.com/rrfdth2-sys/WindStars/commit/d7a5be20c140116eb1a2bf94c47dd609d9401b08)，原房和原步道保留、同车跨5缝到新挡再倒回岔前。东侧连接最后待处理：原口在0.90m越旧可玩界，进路提前4.1m可避界但旧cw-main低位短接不能沿合规转弯、坡接[ba70537](https://github.com/rrfdth2-sys/WindStars/commit/ba705379e6e7e06f7286e17046503fbbaab98c58)。138.34m长回转仍过坡/边界/保护。更北的[175.121m测绘 27198ce](https://github.com/rrfdth2-sys/WindStars/commit/27198ce4ceb01b9dba56f39b9224235e513fafb7)仅是可核对选项：R6.50/坡14.724%，旧路覆岩1.301m、全幅不越界/不涉水，原loft真实37盒扫不撞；尚有31通用保护脚印待核原对象，约75m隧、86m高架的实际承托未验，未获该具体扩幅施工授权，不预铺。轮转：实体排水修复与只读保护归属并行；不做第三轮无区分平面盲筛。实体闭环仍0，Android未测，未签发。
U01 [田缘18株、院落柴堆、F08两户贴图同包 743f299](https://github.com/rrfdth2-sys/WindStars/commit/743f2994f92d71b2bc7bfa5bef8a5a44c6ae5428)，85文件、原G关闭逐字节恢复，实际院落触屏7.54m，住户PNG 11→7和旧5槽不改；农圃本轮未走，Android与正式准入未宣称。

### M02 回程西链结构接齐，仍按真碰撞拦车 · 2026-12-16 23:40 UTC+8
玉谷西门户[三缝同车往返 6dd1c88](https://github.com/rrfdth2-sys/WindStars/commit/6dd1c88c882694747ac85888b932152fb07aca18)：三批20.294m结构、车心可驶约16.636m，旧岸走到旧台、触屏同车往返并安全下车。保真实前挡，后方原树490未移且真实扫掠可拦。中段12.661m出洞、23.500m续入岩均隔离候选。向玉谷岩跨16.629m、西折82.252m、[末段54.508m结构接合 c474050](https://github.com/rrfdth2-sys/WindStars/commit/c47405003771674af32e4848df339c2c91d87be7) 联成[12来源、227.837m、11个几何接缝 ab758db](https://github.com/rrfdth2-sys/WindStars/commit/ab758db765cf839772195e99ec525249d4f38337)。这仅是编译隔离几何，不加成通车。原八段同世界大包络2类61碰a2c756d，调竖曲及短洞侧壁后[同验1668双向姿零碰890540d](https://github.com/rrfdth2-sys/WindStars/commit/890540da7904860e3d82aedeb80cb389f22c2ae6)；其试验不含原实景树，不能代替生产，原挡保留、原松绕行与排水仍待。本轮两轨面缺件负例、旧岩未切负例均留。
东端[护田新增15.504m生产Web双向 952e7ef](https://github.com/rrfdth2-sys/WindStars/commit/952e7ef896c42f88a7f134797fe18ef3c835469a)，同车越4真缝、真挡拒下。修了共享数字里程错误套用旧主线门/停靠：按实际边归属。原S43与扩展包同点复现主线撞原西支钢轨（锁MAIN仍真），是既有HOLD，不减碰撞。井场桥原34坏斜桁生产真实拒启；Rev2保持真几何并通过[原步道桥下实际触屏往返 3043f52](https://github.com/rrfdth2-sys/WindStars/commit/3043f522b9b78e31b078f9015339492e90c34b0c)，桥上真过缝但近末端撞[原可进阁楼屋面36号件 ec2aabd](https://github.com/rrfdth2-sys/WindStars/commit/ec2aabdcb7cf5c1c85c93813aaf1c1321ee2026b)，原屋不得动，桥仍HOLD。
[同车真实闭环验收门 0a238e2](https://github.com/rrfdth2-sys/WindStars/commit/0a238e2dfea37ffd1a55e53510ad9f63f653e210)严格TS+24隔离测试。稳定有向边、实际锁、实测几何和同车同点停车必须齐全，拒原路倒回、陈旧反馈、错向/零跳；合成对照非实际试车。19.73m单升降仅真手动，自动跨层未运行；跨区实际闭环0，未开边，未签，B25/default G/真实旧档不动。
U01 并行：[G15一组原庭院柴堆 811b71d](https://github.com/rrfdth2-sys/WindStars/commit/811b71d54f0bee1e88be76a13f4232b02ef40fd5)，对照/新候选触屏7.924/8.054m全接地，+1绘制+108面、0新碰撞；旧档与五车不改，关闭可逐字节恢复原G。下一批同候选合G田缘/F08/G15，不以三独立测试冒充联合通过，Android仍未测。

### M02 331米回程首批双向实车 · 2026-12-16 22:40 UTC+8
先验[最难桥隧样段 e563c7d](https://github.com/rrfdth2-sys/WindStars/commit/e563c7d195879f977c90d0d01a6acf793589ca77)：22.3m土建，生产Web同车载人跨桥入洞、实体挡停、拒绝洞内下车、倒回原隔离台。原岩负例s8.70012真挡。按同意直接续建。西侧[两批实装 c462bc8](https://github.com/rrfdth2-sys/WindStars/commit/c462bc8d7e60769e328a39f8367f1630fe64445d)形成43.84236m独立全长，两实际内缝同车双向，旧档不改；西中段原石stone.311保留。
东草甸端[S43两段 c3ffcb9](https://github.com/rrfdth2-sys/WindStars/commit/c3ffcb9b0141663b1f1250273bc406fa7c5d7358)新增24.4873546m，同车原东草甸站→原岔锁销→两个实体缝→新挡，再倒过原岔到岔前，未回原站。原挡负例保留能停；共同路基最大嵌接约7.686mm，5mm优先目标HOLD。额外北肘39465a6约8.005m仅静态，后续不得侵入cw-crop农田（b01cbc0）。
玉谷西门户861908a＋e6d664c＋a829d0e约20.29401m实体候选，在合成生产候选中联测，保松和旧石，外端在真实陡岩前闭锁。先做合法短隧或局部绕线，不因任何单区停工。排水托槽、管道及有水/堵塞对照21e62f1：正常仍溢水，正式容量、真实雨流和旧路步入试车台未验。地图[独立图层及证据登记 235efac](https://github.com/rrfdth2-sys/WindStars/commit/235efac775a521c345d4b7d87fa0ac74f1aa6e30)按图面冻结时刻分列，玉谷20.29401m为之后的静态增量，不反向覆盖原图。不得把支线跨候选里程合称贯通；0运营新增、0闭环，Android未测，B25及默认G不改，不签发。
U01 F08 冷加载两户位图11→7和像素、实际触屏/档一致见[bce393d](https://github.com/rrfdth2-sys/WindStars/commit/bce393d22a5ebd1d587ae5a0e802895652e97cb1)，独立可关，未测手机性能。

### M02 331米图内回程获准施工 · 2026-12-16 21:28 UTC+8
用户明确批准在独立候选内开展[331.295m图内回程](https://github.com/rrfdth2-sys/WindStars/commit/2a49cb0dc752dfd72b2a0ad09da1924f2bd83b4c)，覆盖此前仅限小修/择线的约束。批准合理大范围局部地形改造、开凿、隧道、高架桥、桥墩、挡墙、坡道；保护重要建筑、旧交通与玩法区，普通景观可合理调整。先真装并实车验证最难桥隧样段；通过即交现有 Forge 分段批量施工，无需再问本段/分段批准。最终先验实体轨道连接，再真实手动和自动同向循环返回同点；保持未验远端关闭。东草甸真岔76e0cf9与栖月西岸实驾fcaee8b为起讫门禁，不把331m测绘当已建。U01与其他区域并行；默认G和B25冻结、不签发、Android未测，不改真实玩家旧档。当前进度是受权开工。

### M02 331米图内回程待用户选择 · 2026-12-16 UTC+8
[图内方案测绘 2a49cb0](https://github.com/rrfdth2-sys/WindStars/commit/2a49cb0dc752dfd72b2a0ad09da1924f2bd83b4c)：真实栖月西岸→s43 封端附近内绕331.295m/R≥6/拟坡≤11.885%，比图外北案约多21m。不越现图，当前拟坡约101.493m需深切/隧道、166.345m需高架类，峰岩侵9.681m、离地7.045m，非最终设计/盖岩、地基及旧设施保护未认证；既查的外扩方案仍深切。仅询问批准独立最困难处桥隧小样还是暂缓此圈，未批准整圈/外扩/正式施工。原两口闭，物理环0，G/B25保持。另并行核对待验素材准入，不因未确认此回路中止 U01。

### M02 s43 新址真实游戏封端通过 · 2026-12-16 UTC+8
[同车生产Web回执 76e0cf9](https://github.com/rrfdth2-sys/WindStars/commit/76e0cf989fa9691e5a9f748c2bf487cb003c423c)。独立显式开关构建84文件 `9688213c…ec3defa1`。原东草甸上原车、无命令岔前零速、触屏请求后实际轨位/独立销读回，通过真实岔头到闭端 s8.02065m/零速，实际挡件触发预制动，按下车被拒；旧正式槽及G槽不变，0页面异常。未拍同页图不重跑，默认G未开启，0新增站/运输边/运营里程。19.090m候选不当通车；闭环仍0。后续重点是从原已验栖月西岸到这个不同于 upper.14 的真实并口完成全走廊勘测，保护旧松和原高架。Android未测，B25未改，不签发。

### M02 s43 真实道岔原生整车、U01 G田缘未签包 · 2026-12-16 UTC+8
[新址承托 44cb987](https://github.com/rrfdth2-sys/WindStars/commit/44cb98770b73569dd531ff9198ee45596e7cc71a) 干地避原桥，5基、45探针，有19.09m几何备用但不计实铺。[s43整车 9909323](https://github.com/rrfdth2-sys/WindStars/commit/9909323c22ac7bd0ff53f380573d540b984518d3) 隔离真实Rapier 280kg两路线各正反、10,328次四轮0失撑、最大0.0874mm；实锁、占线、车尾退出门禁过，默认G未装。[控制句柄 5c96c87](https://github.com/rrfdth2-sys/WindStars/commit/5c96c871e06d645a249d5454c249cec62ad140b1) 仅隔离通过，无生产入口；支端封停不下车，不登记通行，当前在尝试狭窄可撤回生产宿主胶合，Web还未验、闭环0。
[U01田缘896451e](https://github.com/rrfdth2-sys/WindStars/commit/896451e9e173e03d2be98baa5baece54d8d03d1e) 新18株、合计79例原5种，15.08m真实步行，旧水/路/碰撞/档不改，移除增量逐字节回G。[G田缘B26未签 c5d3161](https://github.com/rrfdth2-sys/WindStars/commit/c5d31611053141f528e192d3e90e48f0786b8f89) SHA 93f1df20884faa12a83a4ebb3a285692fe7df2685ea3c8712a24303bffa3de79，14,499,484B、82 Web项，原签名未使用。实际包Web分别冷开过两处新缝，合成旧档与5旧键保持，0.4.0/B26来自实际Manifest/浏览器代理，不是真机。未重走511m，38+3正式素材、Android同签覆盖/实档/签发仍HOLD或NOT RUN，只本机无发包，B25不改。

### M02 原桥位并轨的两项实体否决 · 2026-12-16 UTC+8
回程北案约174.5m、梯度最大15.7%可配上侧；旧西口保护为有实体的松，不是可拆占位。东草甸 upper.14 的 12.397m geometry 只证明接近；直接叠两条钢轨有 [18对实体碰撞](https://github.com/rrfdth2-sys/WindStars/commit/ef783c9353484347c961fc5b5f5f4dfb4a64cb86)。[垂直换位 0425416](https://github.com/rrfdth2-sys/WindStars/commit/04254167a6014ae50c8ecc07788bdcb3d08d24f0) 正位支承采样过但换位撞桥/轨；[单心轨水平摆动 1f6e8fe](https://github.com/rrfdth2-sys/WindStars/commit/1f6e8fe207c4413352b8f062a53c694908b760e7) 181位置不撞桥，却在西岔两端错50.2/53.9mm、承托及轮缘失败。仅否决原桥现有小盒方案，不说所有道岔无解；不切旧高架、不降门限、不试车或开外端。下一步转可容纳完整道岔的不同接点；G默认里程未增、闭环仍0、B25未动。

### G 手动升降与既有玉谷西岸实接 · 2026-12-16 UTC+8
[独立手动并口 46f499a](https://github.com/rrfdth2-sys/WindStars/commit/46f499a44cf0d5c1e351146d0208be9ed35df60b)，不安装到默认 G：同车实际载人升降19.73m双向出井，返回低口并倒驾穿 G 原玉谷西桥，栖月西岸真实停靠下车。2168运动步0提前伸销，2736接缝承托点最大0.110mm，原普通档及G槽未变，另三服务不动。未在本轮复测银月和高侧至南田，不开自动。北回线 [测绘 d605452] 174.5m 梯度上限15.7%可匹配实轨，但西口保护是有物理的旧松树，东草甸原5.70m内部轴不足，门禁保持。正在找真正可落地的道岔与并口，实体环仍0，B25冻结，Android未测，无签发。

### U01 G 双扩展同包通过 · 2026-12-16 UTC+8
[生产 Web 实驾回执 e41db14](https://github.com/rrfdth2-sys/WindStars/commit/e41db14098f6f21e0dfe8e408247e2d182e8855d)。在 8db626c 后从中断工作区恢复，源码 32e734c，Web 7bca4d00…／82文件。实际同候选 323.766319m／14站／5辆原车，两次独立冷开分别实驾玉谷西→栖月西岸及银月南麓→北环望湖，停站下车，原旧档保持；同包净增72.192m／2站。未开新增外端，无跨服务路线、物理环0、Android未测、未签发。手动升降接驳另在 G 衍生候选验证是否保留新段，默认 G 与 B25 不变。

### M02 两段实驾增量与 U01 旧档门禁 · 2026-12-16 UTC+8
[手机分层图及台账 ebf24c3](https://github.com/rrfdth2-sys/WindStars/commit/ebf24c350bbf1b97292ae1b92a8a85211d90cc76)：F 默认仍 251.573937m/12站；另 [银月南麓 d3c93fd](https://github.com/rrfdth2-sys/WindStars/commit/d3c93fd79edf8e639aad66dd4c0240b420d6e871) 41.083346m/1站与 [栖月西岸 fcaee8b](https://github.com/rrfdth2-sys/WindStars/commit/fcaee8b2e7f233c386c7947c6ce4985de8766394) 31.109036m/1站各自完成真实双向、接旧步路与存档保护，跨候选实驾累计 323.77m/14站，默认同包没有两段。西跨桥保留原石，19.7m河床不加墩，西端实按后退仍闭锁；两新区端口均未成环。[东岸备选回程 25c72b9] 北案约174.5m、已有坡度超限及高架轨面离地约19.5m，南案159.4m深切，均 HOLD、未铺。[U01 可选升井 953d460](https://github.com/rrfdth2-sys/WindStars/commit/953d4601a4c445d8e16dc8d6c7828a7e26b2a3f9) 同一车玉谷载人19.73m上行并至南田、反行现有接缝至西南。非默认F，自动跨井不开放；引轨与升程单列。
[存档型 B26-V2 全程 f68c0cb](https://github.com/rrfdth2-sys/WindStars/commit/f68c0cbcf681c0c08f59213eda9d19f22946a092) 按实际未签 APK 27d35565…中81项网页资源，在 B25 合成 v2 真冷启动迁入私有副本，511.185m、31段、6次门闸、旧图→两屋→农田→旧桥→返回，5个旧键未改，72次写入均为副本；不代表 Android 覆盖、用户真实档、低版本回装或设备性能。沿用资产附带私有文本已发现，原包只本机；净化独立候选4208da11…只移元文本，解码像素和网格等价待最后真回执。未签、不发、38+3只在授权用途待审。两段新轨排下一综合批，与迁移补丁不在同一次验证混合。B25冻结。

### U01 B26 未签预检与存档阻塞 · 2026-12-16 UTC+8
[未签 B26 私有候选回执 c385af9](https://github.com/rrfdth2-sys/WindStars/commit/c385af9c83ae344c034a9b3f740d0c64f7fd3ec9)：14,479,172B SHA `42094b6a7768b0695432d5052282929f95cf4730d9731c6f4e93116970ccd9ea`，81份Web与F一致、原生dex和资源表同B25、清单仅 versionCode 25→26，校验确未签。真实生产触屏单次512.323m/31段、6次门闸、两栋居民房/农田/木桥往返，原槽不改。F原生候选默认读取试验 sessionStorage，不会在同包覆盖后自动显示 B25 的持久进度；因此**正式覆盖签发 HOLD**。独立默认关闭的合成 v2 只读迁移、浏览器重启/损坏档拒绝/旧槽保护验证正在做；Android、跨进程及同签覆盖未跑。候选未发，冻结 B25 和真实用户档不动。
[20/50/100m单井 004ee78](https://github.com/rrfdth2-sys/WindStars/commit/004ee78d3b440c59f3dbebbaff0051c792e960c6)：独立原生 Rapier＋生产WebGL触控两端，同车双向/分段实体/闭锁/断电与卸载、100m实体障碍拒绝已验；默认24m门禁不变，中停/正式地质/Android未验、不计路网。玉谷西回程 [0307d9e](https://github.com/rrfdth2-sys/WindStars/commit/0307d9e3b7caaf632a711d44883c626e76917898)：Forge 31.085m，19.7m干岸单跨、双侧旧路落脚碰撞通过，实际生产车往返正在验；外口仍关闭、不计闭环。

### M02 实体贯通与环线施工优先 · 2026-12-16 10:42 UTC+8
用户要求保留现有任务和源，不重启，开发资源转真区域连接和闭合回路，现有独立候选准许合理局部挖整、桥隧、坡道及升降，不迁重要设施。镜月湖朝另一既有线、东草甸/溪风村/玉谷方向真正不同的回程走廊两路并行；Forge 批量施工后凭源/真实游戏验收计入，不再以无连接孤线凑里程。实际线长/站数、开放贯通、实体环数及综合体验分别计。升降两技术及 U01 并行，B25不改。
[U01-F 1b49c75](https://github.com/rrfdth2-sys/WindStars/commit/1b49c75c7992c2616f25cbfef6fa22e4b5e25571)：综合五线251.573937m／12站，北环望湖实驾直达浮岛湾77.493m、独立 E真实入口回执8a96872；玉谷视角遮挡以乘车时适量收镜头修复，未挪树，非乘坐与旧档又验。未默认安装升降；正式未签 Android 候选预检中，真机未跑。
[A及并口合同 1cef48f](https://github.com/rrfdth2-sys/WindStars/commit/1cef48fd01068ca23c634c6feac8f91c81e40647)：独立真实场地19.73m同车载人双向和高侧到东草甸原站；实物末帧移位时保持插销缩紧，再确认零位移/零速伸销，生产Web复跑2168运动帧0提前，没授权自动，也没默认接入U01。[B c9e876e](https://github.com/rrfdth2-sys/WindStars/commit/c9e876e0855b6ec6f092d5fea735fc8383bc7bcc)：独立原生 WebGL/Rapier 8+8+3.73m 双向同车自动接力，6次闸销序、12次进出、失电闭门轮挡；不计世界轨道/路网，未迁移正式存档、Android未测。50/100m独立参数化仍验证，不以样件为世界实测。

### U01 综合 D 同包验证 · 2026-12-16 UTC+8
[同包真实游戏回执 60b3179](https://github.com/rrfdth2-sys/WindStars/commit/60b317953f62ccfe05c1bb086c79efc83e99848a)，[五线分层输入/实跑 d1500a0](https://github.com/rrfdth2-sys/WindStars/commit/d1500a0098ee116a7cc3673cdbddc54cac4e5473)。81 文件20,967,124 B，旧 68 非代码资源不变。五条线同一生产候选 209.893405 m／11站，五个不同旧档进站→触控上车／自动／地图／刹停，各非当班车不移动，旧槽未变；L0 为9站/17边/4车，L−2 2/1/1。仍不声称五线贯通或都在同一局完整往返。原有地形与村庄功能不覆盖，补入岩土分层＋82簇岩缝草及溪风村东路3款复用素材33实例、无新增模型纹理。实际触控溪风村桥下游泳4.874m，L−1步行+重载，蓄力和飞行下落接地通过；玉谷相机被树短暂挡住已记录，后续候选实证修，不移树。W14/W12/W13未确认联合准入、F06/F08仅未纳合、复杂灌溉/水磨坊隔离。另 [北环 41.681m/1站 abeb248](https://github.com/rrfdth2-sys/WindStars/commit/abeb248492a4d8013bef988317e094468398e9c2) 真车北环直达浮岛湾，拟下一批替换镜月旧入口（不双算），当前 D不含此段、升降跨区未接。Android/签发NOT RUN，B25不改。

### M02 A/B 升降技术储备 · 2026-12-16 10:16 UTC+8
用户明确两种路线同时研发；不阻塞 U01 整合和区域铁路。A [13dd7e8 同车实测](https://github.com/rrfdth2-sys/WindStars/commit/13dd7e8c691882fd68c61612c457d6f26f8643f9)：同一车同一乘员 19.73m 双向、两口驶出及回玉谷西站，闸锁和错误输入拒绝；高侧完整引轨真实阻挡，不宣称东草甸到玉谷已贯通。先定位实体和修候选，再分阶段参数化 20/50/100m 并实测多层停靠、分段资源、手动自动。B 复用原机械/半物理/Forge 的独立 ≤8m 三级 Z 字例（8+8+3.73m，中段实体载车接力），不自动替代 A，不登记真地图未验证跨区边。各自保留真实 Web 回执、可回滚，无签发、B25不动。

### M02 三条区域线与 U01 首次联合增量 · 2026-12-16 UTC+8
[M02 分层总图及账本 5811f6d](https://github.com/rrfdth2-sys/WindStars/commit/5811f6dba5e418d4acecec867aa66da90b7a580d)：跨独立候选真实五线累计 209.89m／11站。[镜月湖 7ffaeca](https://github.com/rrfdth2-sys/WindStars/commit/7ffaecaf86f0cff06541a37bc527c0e191133fa2) 43.012m／2站；[银月北岭、潮汐南廊 c564bb1](https://github.com/rrfdth2-sys/WindStars/commit/c564bb141a0e1708a35d1e9ea0610a753159f607) 30m L0 与14m L−2／共4站，实际往返、步行接入、读档。还不是五线同包或互联；区域环未通过所筛地形，旧样段48.93m／4试验站另计。升降 [3b64e77](https://github.com/rrfdth2-sys/WindStars/commit/3b64e773737e9a921d35b6c9a8f1cc0547e029fc) 引轨92.35m待接、井程19.73m；[85d3f8d 预检](https://github.com/rrfdth2-sys/WindStars/commit/85d3f8d43a518a066fc262c588c0e223a904fd6c) 现场扫掠及独立载车夹具通过，真实乘员同车已驶上台、完整两向接通未验，未加跨区通行权。
U01 [首批组成 b6d2039](https://github.com/rrfdth2-sys/WindStars/commit/b6d2039c26cc3589a89d0a2ad702dec529ecc936)：岩土分层与岩隙草入综合候选，无新模型；实际双线分开点测、旧档未变；动作、水下、真实联合回执仍验。[溪风村补景 4871489](https://github.com/rrfdth2-sys/WindStars/commit/487148985a4cdb8c003bb5acdae422ba71a5b9c1) 复用3款CC0、33实例，无新增纹理碰撞，独立触屏通过，尚未合进联合包。B25不改，Android与签发NOT RUN。

### U01 大世界综合候选 · 2026-12-16 09:20 UTC+8
用户转向统一整合和成规模世界建设。[已验证的双线五站大世界 7a10d4b](https://github.com/rrfdth2-sys/WindStars/commit/7a10d4b1704a085a4f12cbe733dbd2eb080f2232) 为首个综合继承候选，不重启旧工程。不覆盖更新后的功能，先确认 V01 地形/道路桥和村庄、S4/W14/W12/W13、V01-D 地图、C06、S6-B、F06/F08、M02 的实际继承和证据，再以可回滚批次加入已验部分。Forge 复用 531 库存及已授权资产批量实际部署，按唯一资源与实例分别计数。联合实游验证旧档、跨区步行/铁路/飞行/水域、碰撞、地图/导航和资源释放；移动性能只用真机证据，不虚报。灌溉/水磨坊/复杂机械未成保持独立，六元素与雪山不启动。M02 原分线继续，不挪抢。阶段交付应列已并功能、实际内容与资源数、未并原因、联运问题与签发准备；冻结 B25，安装包签发另获授权。

### M02 全图并行施工 · 2026-12-16 09:10 UTC+8
保留 7a10d4b 双线五站，不重开 M02、不等载车跨区接通。东草甸—玉谷优先单体载车升降；单体如不可行，按用户定案做三座各≤8m 的真实 Z 字（2号在1号上左、3号在2号上右），实体过渡轨/承重平台、双向、自动接力、人工接管与安全联锁。与地表干线/镜月湖、山地/地下/区域环线并行，在独立候选按地形允许局部挖填、桥隧、挡土、盘山；保护原重要建筑、道路、水域及玩法设施，重大地形改造与设施搬迁另提。Atlas 下一批合并真实规划图、已建里程、站数及未接端口，阶段状态空间上区分，预留 DLC 稳定合同；不把孤立路线冒充贯通。维持冻结 B25/正式地图，不签发。

### M02 载车升降接通双线 · 2026-12-16 09:06 UTC+8
用户选用升降机连接东草甸与玉谷南，玩家留在车上。以 [7a10d4b 五站实测基线](https://github.com/rrfdth2-sys/WindStars/commit/7a10d4b1704a085a4f12cbe733dbd2eb080f2232) 为回退点。站位、两端实际有源轨口与承托，及独立半物理载车机构/闭锁安全并行推进；[旧5×4m地形侵入与8m合同](https://github.com/rrfdth2-sys/WindStars/commit/9234b701b1094e6e601ecfdbdc2d04d3849444eb) 是淘汰证据，不可直接套用。两端均验收前不登记连通；平台获确认后才允许驶入/出，实际正反向、乘员随车、失败联锁、地图与旧档一并复核。现为施工开展，未证明选址或通车；不触原矿梯、正式地图、冻结 B25、签发。

### M02 开阔地点闭环筛查 · 2026-12-16 UTC+8
[真实地形与可复跑负例 2ae7148](https://github.com/rrfdth2-sys/WindStars/commit/2ae714867c041d276355dac58c1fec0bb659e926)：杉木里东台地58.458m，半径6.071m、接原路入口可行的离散证据存在，但843/2934轨车扫掠点落保留区、54点撞旧石树；栖灯村道南入口已有石木阻挡，溪风村东需要切削约4.89m且侵犯既有道路和民居。都不施工，不开放环线。保留已验双线五站，避免把同一受保护位置反复变线。符合保护约束的低改动现成场地目前未找到；后续可保留为地图扩建的一体化布局，或待明确授权后评估正式场地与分层设施。不是全图无法建环，也未做 L2 或 Android 测试。

### M02 双线后续连接否决 · 2026-12-16 UTC+8
[两线步行换乘勘测 ca75205](https://github.com/rrfdth2-sys/WindStars/commit/ca752051e0ad6f8924bb673595b8ca6864386d1e)：夹口水平 5.408m / 高差 20.582m；绕现有栖月桥约 323m 的自然野地变体仅旧地形离散通过，无双线共存触控；无证据表明新铁路截断旧正式道路。连续换乘 HOLD，不造线/传送。[玉谷南直线就地闭环负例 6bd3a76](https://github.com/rrfdth2-sys/WindStars/commit/6bd3a768dc1fa8945844a1b4e454272bdac2c3b1)：101.458m几何环半径6.071m但南绕伤旧水与石且需大挖填、北绕侵朝灯山道，均不施工。下一批若选闭环需另择开阔可到站区域，不再重复固定玉谷两端的相似调参。双线5站实测基线完整保存，Web恢复包已私下逐字节回验，B25冻结，Android未测、未签发。

### M02 同一大世界双线五站 · 2026-12-16 UTC+8
[联合源码及实测 7a10d4b](https://github.com/rrfdth2-sys/WindStars/commit/7a10d4b1704a085a4f12cbe733dbd2eb080f2232)。保留 91.381m 溪风村三站自选经停，增 [玉谷南数据 90b4782](https://github.com/rrfdth2-sys/WindStars/commit/90b4782b37d6bcd1b4d1f48fd3e4e0e2e26495a79f0262) 与 [31.5m 两站单线实驾 e40242d](https://github.com/rrfdth2-sys/WindStars/commit/e40242dd9f1918c031c282b5b0f74db9c8473ff6)。同一 77 文件 Web 构建 SHA `723648a28903c94410a15db8407e0b274967083a78010213d8d3575bcf7283ca`，各自以旧档实际走进站、触控上车与短程运行；另一车零速、无授权；全域 5 站/11 段/2 车金线仅本线，地图暂停／关闭制动，原槽字节不变。[双线地图合同 4a8f4e5](https://github.com/rrfdth2-sys/WindStars/commit/4a8f4e584735818ee41fabcf7cb37202d984eee5) 保留稳定ID与隔离，未虚构连通/传送。两个各自全程实测见已有回执，未声称同会话跨区步行；正在只沿原有路径勘测两线间步行换乘。B25/正式地图未变，无APK/签发，Android NOT RUN。

### M02 矿口独立接驳的边界 · 2026-12-16 UTC+8
[站位测绘 d3b4d9a](https://github.com/rrfdth2-sys/WindStars/commit/d3b4d9a287dc46cb9c0e9302176b7134e9039bc4)、[上端往返 055ea17](https://github.com/rrfdth2-sys/WindStars/commit/055ea178221b5b5c63205d8db7c61175ce4c44b2)、[下端绕原固定巨石 9d191f2](https://github.com/rrfdth2-sys/WindStars/commit/9d191f238543808c9f511949138dd46c6394672c) 各自独立验证。并未垂直接通，两端其实同属 L0；无地下/载车验证。[宿主审计 9234b70](https://github.com/rrfdth2-sys/WindStars/commit/9234b701b1094e6e601ecfdbdc2d04d3849444eb) 显示原生 5×4m 台在下端候选穿地最高1.822m、闭锁确认不足；QA8 原升降合同最高8m且只许空台下降，不能复用于该20m行程。此处 HOLD，不安装、不造连线、不动原矿梯/签包。保留91.381m三站及可选经停的实测基线。并行转向真实旧道路和缓坡筛选另一条可双端步行接入的区域样板，仍明确不与主线假连。

### M02-03 自选经停、往返与人工接管 · 2026-12-16 UTC+8
[生产 Web 实测 034229b](https://github.com/rrfdth2-sys/WindStars/commit/034229b66511dd5561a1ae56fd1bd564121d026b)。自选西南站经停和南田终点后实际跑出东草甸→西南→南田停稳换向→西南→原东草甸，回站误差22.23mm；途中可暂停锁停、明确确认才续行，按住后退接管则取消目标、先过零速度再反向。91.381m既有三站和地图几何不变，无实体闭环故循环入口禁用，不签包、Android未测、B25不改。
[矿区反勘 / 南田东接 3cfa9b4](https://github.com/rrfdth2-sys/WindStars/commit/3cfa9b4930b9e67d651414a2c171e5f766a14b35)：矿区断面两侧可走地形水平仅4.47m但落差19.49m，按现坡度短桥不可行；保留10.350m几何线头，不设假站。不改原矿梯，先勘测独立垂直方案。三条南田东向和后续早节点侧支均未满足保护门禁，跨溪保留独立。[跨溪南岸实走 8a0bd1c](https://github.com/rrfdth2-sys/WindStars/commit/8a0bd1c95749464a9b6ba2225475f5b6d832fff6)：原候选 Web 双向走3.445m接现有村东路，不把步行验证当铁路连通。
 
### M02-06 东草甸—南田三站实驾 · 2026-12-16 UTC+8
[生产源码及回执 d52979e](https://github.com/rrfdth2-sys/WindStars/commit/d52979e8fcf3753e1a8721792a1b7c481b64ba5f)，[实测地形 cf5af9e](https://github.com/rrfdth2-sys/WindStars/commit/cf5af9edcf81dfd565a5e5f65f90e652dbdb3f71)，[注册验证 ce5bea8](https://github.com/rrfdth2-sys/WindStars/commit/ce5bea83624dc190c7a5b2101e61a684585a87e3)。全长 91.381m、新增 19.045m，初始旧站坐标与 ID 不变。生产 Web 真实触屏：东草甸上车、自动越过未选的西南站、南田停车，实际走进原井场环径再返回上车、手动倒回西南站，停靠误差 22.52mm，接缝支承探测最大 0.110mm。地图 3 站/10 段/1 车，普通旧档槽字节不改。两次生产构建 77 文件逐字节一致；Android、签发 NOT RUN，B25/主线未改。西向矿区 [测绘 da719ac](https://github.com/rrfdth2-sys/WindStars/commit/da719ac00d541197195b92a12a47fe5c29e9bbe6) 进入下一独立候选，优先可接旧步路方向，不改既有矿梯。湖向所测直连需切约7.09m岩坡，已拒绝。

### M02-05 两种地形实驾验证 · 2026-12-16 UTC+8
[源码及生产 Web 回执](https://github.com/rrfdth2-sys/WindStars/commit/ce33c84f036fc69bf8366ffa5ffcc386025e37b7)。24.488m 贴坡和 24.446m 双岸跨溪样板各独立正反向、回站与读档，回站误差 21.56/23.81mm；跨溪双岸实体台阶可步行，467 条真实 Rapier 射线水中零碰撞，桥下最低净空 2.6597m。2,907 点旧桥及旧水联合指纹保持，活体实体挡杆负例在接缝前 2.237m 稳停。贴坡台外自然步路仍 HOLD，两样板未接入正式线路，Android NOT RUN，冻结包未改。验收已交接后续溪风村接续线测绘，从真实站点延伸而非假连样板。

### M02 大世界首段触屏往返通过 · 2026-12-16 UTC+8
[运行源码 d9dac9b](https://github.com/rrfdth2-sys/WindStars/commit/d9dac9b31370fcc7ad1e36c69815ce130085af2b) / [真实触屏回执 4c03537](https://github.com/rrfdth2-sys/WindStars/commit/4c0353758b948edb98e2626a6760630800d4077d)。[改线 7b111e8](https://github.com/rrfdth2-sys/WindStars/commit/7b111e89b06a43b1abf7245f3c68919547d8ef1f) 缩回东端避让实体农田，保持原地块、道路、稳定站 ID；总长 72.336 m，泊位间 65.136 m。Chromium 生产触屏用隔离旧档实走上车，滑行与行进拒绝下车、自动跨原 x248 界停东站、步行进入既有村路，返程实驾回西站，停车误差 23.77 mm，隔离档重载、正式档字节不改。大小地图 2 站 / 7 段 / 1 实时车。Web 77 文件 20,770,446 B，清单 SHA256 `efcbca736a54ee6357de117ab82c810c50ac4e88aae47d40667ea608b138dfd8`。此批未含多区枢纽/升降/环游，未签包，Android NOT RUN，B25 冻结。下一批继续 [贴坡及跨溪两种样板 fc02e59](https://github.com/rrfdth2-sys/WindStars/commit/fc02e59b15195a390f66412a5d404eef68b9bb8c) 的真实游戏复用验证，几何通过不等于实驾通过。

### M02 首段实景联调 · 2026-12-16 00:40 UTC+8
QA10 已以同一独立试玩身份私发；[源码](https://github.com/rrfdth2-sys/WindStars/commit/59e3267561223759cfd6b670e84271a357ed5f61) / [生产触屏回执](https://github.com/rrfdth2-sys/WindStars/blob/1da4afe52cb363c6262f6fa47efe9c8f351e48eb/checks/m01game/rail-qa10-combined.json)。自动/手动接近未对齐空盘可提前召唤，锁定对齐后才放行；Android 真机 NOT RUN。用户 00:21 确认大世界铺轨。以 `6965ad9` 隔离候选为基线，东草甸至溪风村西南入口初版 [4a48244](https://github.com/rrfdth2-sys/WindStars/commit/4a48244f69be21de243b1621c21210d2dea01e96) 79.477m、两端接路；[地图校验 d521ba8](https://github.com/rrfdth2-sys/WindStars/commit/d521ba8c93275a4cd921793f8eb2672c5d0f8b67) 为数据级结果。实景启动发现该初版东端路基与现有农田承托冲突，故此线路尺寸仍是初版，游戏验收 HOLD。保持农田和宿主门禁，先局部改线、再实测全程触控和正反向。横坡/跨溪独立验证，未扩大正式施工。冻结 B25 未改，未签新主包。

### M02 全图铁路 · 2026-12-16 00:13 UTC+8
用户批准独立候选内真实世界建设，冻结 B25 不变。QA9 [源码](https://github.com/rrfdth2-sys/WindStars/commit/5ba4fdffc9c5510cefe564d538ff3281af0eb0a2) / [同站闭环回执](https://github.com/rrfdth2-sys/WindStars/blob/30f1946db4cfbc13247d2bebd1cc37159a8710f9/checks/m01game/rail-qa9-combined.json) 已私发。QA10 空盘提前召唤 `59e3267` 尚跑最终打包触控，不能冒充已发。M02 先真实地形/五层勘测一个首段及两种不同地形样本，扩现有 Forge、版本化区域端口和只读地图位置；明确旧世界/存档不变、无缩放欺骗。手动自订途经/回站及单程/往返/环游在真实站点后统一扩展，保持机械唯一所有者。未授权在冻结包施工，不做多车/NPC/货运。

### 铁路 QA8 已私发，QA9 按真机反馈修正 · 2026-12-15 UTC+8
QA8 [源码](https://github.com/rrfdth2-sys/WindStars/commit/13f2aa40fa943f4e21d980b8e0b38d290e0ac4c8)及[签名包触屏回执](https://github.com/rrfdth2-sys/WindStars/blob/71abdaef7c50f1aa8c194211c31fcce8fdd589df/checks/m01game/rail-qa8-combined.json)，可同签覆盖 QA7。实测连续右、右、左转，锁定后放行，升降 2.8m，实体导向牌；Android 安装性能未测。用户随后截图报告低环缓坡 41.10m 的高低环交叠及无法手动倒车，已由同一负责人从 QA8 开始修复，不重复派发；修复同一包验收，冻结 B25 不改。R01 R2 隔离审计 13/13、补丁 19/19；R02 独立物理站台样本通过，原件与详细回执私有，未接入运行包。

### 铁路 V1（QA7）合包已私发 · 2026-12-15 UTC+8
精确源码 `ba528e08`，[最终签名包生产触屏回执](https://github.com/rrfdth2-sys/WindStars/blob/adeac3e99e56e502ef22b16894b06349f6f38fec/checks/m01game/rail-qa7-combined.json)。四站地图、双单向线、高低两环、四向实体转盘、2.8m 升降、手动及自动改目的地/取消/接管均有对应回执；重新启动为停稳重置，不持久化转盘中途。精确 QA7 与 QA6 同专用证书，vCode7；SHA256 `d5c8dd85cc930033e6a292b9125d3b84147c71fa6699f5fcb6df32cdaa8a2165`。仅私发，原生 Android 安装/性能待测，冻结 B25 不变；外部 R01 R2 和 R02 部件未接进该包。

### 22:40 巡检与阶段断点 · 2026-12-15 UTC+8
[铁路 QA6](https://github.com/rrfdth2-sys/WindStars/commit/807d8a858b4c7b7885bdf0707d80ae79b8d6851f) 已同 QA5 专用证书私发，已验两路实体箭头、占用拒绝和签名包生产触屏，Android 安装未测。QA7 独立做去回双线与末端转盘；用户要求驾驶键底部居中，保留步行摇杆。B25 不动。
[场景四路 Web 组合](https://github.com/rrfdth2-sys/WindStars/commit/36badbb09e8de6ab6222442a4f39cdf202f404ab)已通过生产预检；[加高岸植被](https://github.com/rrfdth2-sys/WindStars/commit/6965ad94cb706f301705201e1b56b5284c541cb5)只做编译和窄复核，未整线、未签发。岩壁材质 [6b7f462](https://github.com/rrfdth2-sys/WindStars/commit/6b7f462d3ae219b80f43902dfea62cd22fecee80)已验，稀疏短草仍独立。中世纪首栋 [5a61a05](https://github.com/rrfdth2-sys/WindStars/commit/5a61a05b0e809216e6880b4b2cc5349f553defeb)实景对照已发。G15 四个原件找到，验证中；雪山仅储备。W14+R2 独立镜月湖实测归档中，不阻塞既有候选。全部运行中的子 Agent 保持原 6.3 Astra 持续配置，不重启。

### 最新场景反馈与真实验收 · 2026-12-15 UTC+8
[贴崖线 e7a520b](https://github.com/rrfdth2-sys/WindStars/commit/e7a520b4154dca07d9c08b79312e82e85c96860f) 保留陡谷，木段同岸斜撑入岩，天然落脚接14.69m土路，去掉拒收的12.85m路堑；生产网页往返480.19m真触控、6处旧址冷启。[水联合 f4ba643](https://github.com/rrfdth2-sys/WindStars/commit/f4ba643d6a8d4dd2b92147e27fca481008488299) 检查42,657水岸点、9,293湿床和单一S4，桥段未变而复用游泳证据。不视为整村/Android PASS。[三型小屋 d1998a1](https://github.com/rrfdth2-sys/WindStars/commit/d1998a1032376a11c384d992b2c1bf3b17f8224d) 外墙与旱路通过，按体验反馈独立补共享小院与生活化细节，不增房数。地图[触控 2cf582d](https://github.com/rrfdth2-sys/WindStars/commit/2cf582d5a1b47d637b255056bb30a98c24e5469a) 拖、捏、回中兼容已有层与传送权限，正在做 69/70 按生产水体启用的上下文对照及临时标记。铁路 QA4 正处理复现轮轨穿模、8–10°缓倾、自由看与一/三人称，原 QA3 已私发。所有场景修复未签；冻结 B25 不改。

### 铁路 QA3 已私发；地图交互独立开发 · 2026-12-15 UTC+8
[铁路 QA3 c85faab](https://github.com/rrfdth2-sys/WindStars/commit/c85faab455e7a0a68236bd7f5007182e618e28a3) 与 QA2 试玩专用包 `art.windstars.realm.railpreview2` 同证书，vCode3，1,508,801 B SHA-256 `346926980d55a79a400226d15634496f333d196d14475f3e9f2410b87a475c41`。三维车体车轨、左右缓倾与高差通过精确生产触控，五处上/下；真机覆盖待验，不动 B25，环线及升降留后续。地图升级继承 V01-D，数据端 [d1e0388](https://github.com/rrfdth2-sys/WindStars/commit/d1e03885cd37da28ce57b39347523879a9ec52e2) 70 条共享目录、原五层 43 控件通过；大/小图触控新线独立，联验待完。石木小屋 [46b65d4](https://github.com/rrfdth2-sys/WindStars/commit/46b65d4be4a61116ef7d6b4676e009e6c5b7a281) 三型可重复生成，首栋已实走，后两栋落位仍待实测。

### 备用机反馈处理断点 · 2026-12-15 UTC+8
[西接缝 d74d485](https://github.com/rrfdth2-sys/WindStars/commit/d74d485bb8d9ec1492ca80c8ffd6c1a965f24df4) 旧石桥→新木栈道→溪风村主路往返 510.05m 实触屏、三处旧档冷启；贴面土路局部仍独立优化；[桥水联合 7efde5b](https://github.com/rrfdth2-sys/WindStars/commit/7efde5bc4bcfd0877ca46f65df9ee9de71e82f54) 一处 S4 端口、约 7.4 万旧水/湿带采样不变、汇流口实际触控游过 5.522m；[水面反馈 588a04d](https://github.com/rrfdth2-sys/WindStars/commit/588a04de8e4e3eb036875d8d7c317fb4d983b8e7) 镜月湖真实双尾浪与入水对照，保持单一水域所有权，未与新水道合并。房屋旧候选 dcfe66d 体量美术 HOLD，按单层石木小屋、短支路与院外细节制作基于 Forge 的不同预设，原双可入民居保留。轨道 QA2 改双向长按、松手滑行、相反方向先刹停，岔前缓停车提示、任意路段停稳上下车；独立试玩不得覆盖正式包。上述修复均未签发，Android 真机另验。

### 铜脉线安卓独立试玩已私发 · 2026-12-15 UTC+8
从 `feature/m01-transit-gameplay` 的验证线路派生独立安卓 QA1，应用 `art.windstars.realm.railpreview` / 矿车试玩，不覆盖 B25/B24 或共用存档。独立 QA 证书，v2/v3、16KiB、零权限，1,504,705B SHA-256 `1fd9da2f74f27f0311bb5eb18ad28b9708b8856ccb56e0e73330b071dee5dda5`。从确切最终 APK 的 appassets 生产载荷实测触屏上车、牵引、制动；Android 安装/手机性能尚待本人实测，不是正式发行。

### B25 备用机实景反馈与独立修复 · 2026-12-15 UTC+8
[桥下断流 faece97](https://github.com/rrfdth2-sys/WindStars/commit/faece9770a2a147d323e2eab7f171b2142aec54c)：旧 B25 生产加载地形和桥却未注册 S4 支流，修复只复用有效正式区水口，现 468 样点由干转湿、桥下深 1.433m、冷启触控实际游 5.536m、7,389 旧水样点不变。旧签包不变，后续与缓坡、连栈道独立增量联合；Android 修复未测，无新 APK。新增外观屋独立处理，保留可入两屋、不做新内景。水域长期标准按游戏级半物理，独立波纹/尾迹不另算浮力。桥线已从交接断点转 GPT-6.3 Astra 持续模式。

### B25 备用机私测签发 · 2026-12-15 UTC+8
[联合触控及未签构建回执](https://github.com/rrfdth2-sys/WindStars/commit/2c6cdc379c77c32a7af4f6fb47905a20fe5c5473)：同会话 31 段、511.211m，旧地图→两户→农田→木桥→旧地图；阁楼原异常见证在当版生产 Web 首显 2.042mm，真机仍待验。用户仅授权同 B24 原证书签名并私发备用安卓 QA。签名后包名 `art.windstars.realm.release`，versionName 0.4.0/versionCode 25，v2/v3 验证、16KiB 对齐、75 ZIP 条目含 71 资产逐项与原候选一致。14,032,969 B，SHA-256 `e391b257e5479dda5035544612cfefb075524c5004a12295d79c6c08656a169c`。已向本人私发 B25 与 B24 对照。未公开、未自动安装、未确认 Android 覆盖/存档/性能，不升正式准入。

### 游戏级半物理铁路首段及 B25 恢复 · 2026-12-15 UTC+8
按[长期交通标准](WINDSTARS_EVOLUTION_AND_HANDOFF.md#交通玩法标准--2026-12-15)，[首段 c4e4cd0](https://github.com/rrfdth2-sys/WindStars/blob/c4e4cd07b2ef71d02ee2210d516e9594f9373046/checks/m01game/p1-touch.json) 在真实 Chromium 手机触控跑通 57.848m 直弯坡主线、正反向及道岔支线、两次上下车、占用与行进换向拒绝、实际障碍扫掠停车。路径唯一积分，保留实验物理原样，不入 B25；移动真机及联运未测。B25 71 件候选产物已按哈希恢复，私有备份已回读，双屋/农田通过；路点触控未完成木桥及回旧区的整段验收，封装仍拒绝、未签发。

### 恢复后实测：M01 影子模式与 Forge 兼容性 · 2026-12-15 UTC+8
[M01 C4/R1](https://github.com/rrfdth2-sys/WindStars/commit/47da514d255e1f3f482ecfd5f6ba85381422663a)：完整包及 B2 子清单核验；真实 280kg 直轨触屏往返、急停及拆轨，2,298 步单向影子观测，每步只由宿主施力、Rapier 单次积分。渐进制动实停 1.140m，满制动力预测 A2/B2 0.602/0.687m，不能用于授权；拆轨当步识别失撑，原控制下步才停。其他风险仅复制输入，Android NOT RUN；实际控制禁用，矿车不进 B25。[Forge 窄对照](https://github.com/rrfdth2-sys/WindStars/commit/ce1974641cc0aba0df23d922977c317df5f584b2) 5 种植被/28 实例/16 来源、8 碰撞引用一致，5 负例拒绝；仅 L0、不新增准入。B25 恢复仍核对原 G6b 派生闭包哈希，不以相似产物替代。

### 19:21 额度中断后恢复 · 2026-12-15 UTC+8
实际查得 B25 `b5f3f4d` 保留 38 项独立审核证据及封装拒绝，旧地图到双屋已实走但未留连续完整回执，当前云工作区未检出当次 B25/C5 临时目录。从提交与原始归档恢复，只补发布联合证据缺口；未签发、真机 NOT RUN、用途准入仍按原门禁。最新 M01-A2/B2 完整交付包进入独立接收、核哈希与 SHADOW_ONLY 直轨实测；C5 当次未推送，远端 C4 可恢复。Forge 增量修订 `9dd9a0c` 与批处理 `926c5d1` 已验证远端，各线接续且不阻塞 B25。

### Forge V1.1 首批工具已实测 · 2026-12-15 UTC+8
[增量验收与分级](https://github.com/rrfdth2-sys/WindStars/commit/a563de9cf071e2217bf9db6c52100568ef560258) 从 F05c 独立分支扩展原 CLI；13 个 L0/L1 入口全跑 35.31s，同输入 13/13 复用 2.18s；仅改农田 PNG 一字节后 12 命中、1 实际拒绝且阻断依赖联合门；恢复后重验；10 个调度负例通过，L2/L3 此批不复用、真机 NOT RUN。[素材统一入口](https://github.com/rrfdth2-sys/WindStars/commit/926c5d1926b538aa450c1e8ef1181403c3cbf5c6) 从 E10-B `f2d695e` 独立分支复用 M4/M8/M5：20 次 CLI（含负例），7 件含 1 件原 HOLD、6 件 WebGL 双视角、1 个 LOD 候选；原 83 准入不变，新准入 0。单独导入未比原 M4 快。不外推整工程或手机；下一批用溪风村独立副本验证，并提取已验工件及本地测试回执，不改 B25/B24。

### 01:58 用户调整：可玩候选优先 · 2026-12-15 UTC+8
B25 从 `b383e78` 复用有效证据，先做 38 件正式准入逐件核验、完整联合路线尚未覆盖部分及本地未签 QA 构建/真机方案。溪风村场景优化、F06/F07 独立性能、直轨乘驾可玩接入三线并行、分支隔离；直轨无需先过复杂道岔或 A2。rolling-18 与后续留存，暂停相似调参；A2 等实际源码。巡检已同步新优先级。现有未跟踪轨道重放/联锁测试保留。B24、正式地图、签名、玩家存档不动；不公开、不签发。

### B25 生产 Web 存档首帧复测 · 2026-12-15 UTC+8
[生产回执](https://github.com/rrfdth2-sys/WindStars/blob/b383e7862c7999bf2a6c10c7e1097657a8f8811d/checks/b25/rendered-restore.json)：原 B24 与 F05 候选通过相同的三个 v2 合成档及原 UI 对照。B25 旧区、阁楼平路、踏步边首次无遮盖画面偏差分别为 37.830、44.919、3.427 mm，均低于 50 mm；再保存最大 3.398 mm。B24 对两个新区位置按预期回退旧区，不作新区定位通过。本次为真实生产 Web 观察，未覆盖底层 restore 旧失败或 Android；38 件素材正式准入未完成，F06 不提升，无村庄 APK，不签发。

### 01:41 巡检：B25 按 F05 继续，M01 保持隔离 · 2026-12-15 UTC+8
[B25 逐文件与设备门禁](https://github.com/rrfdth2-sys/WindStars/commit/9b527091cad9c3e754a31c839ff50e0ec7e6e7be) 38 件来源已核对、测试白名单不等于发行准入；无 adb/模拟器/KVM/Android 设备，覆盖安装 NOT RUN。F07 [3fb4e2d](https://github.com/rrfdth2-sys/WindStars/commit/3fb4e2d886461f02ca77559f4eba2f298baa86ec) 近区收益不提前推广，完整触屏未过停点；保留 F05。[外踏步隔离对照](https://github.com/rrfdth2-sys/WindStars/commit/ef65e7a0124b9aa4d20ae90ed0833ee5688ac7a4) 修正原始定位误差，不放宽 50 mm 冷启动首帧门禁；接续真实生产与未改 B24 对照。水磨隔离去撞后仍无整机、水流及真机，柜组合掉层保留不带，不签发。
[M01 A2 P0](https://github.com/rrfdth2-sys/WindStars/commit/90aa2f330ef318243b4044feb9f4846686b3c5ab) 仅脚本文本私有，修改后源和历史输出 UNKNOWN，编译/运行 NOT RUN，反溜位移、防溜施力和实体平台握手未闭合，不合并。[左岔入口](https://github.com/rrfdth2-sys/WindStars/commit/6808af393774d62ba462ff208e11868c549c60a6) 新构型只是把真实失撑推迟 95.7 mm，HOLD。[双头弹性止挡](https://github.com/rrfdth2-sys/WindStars/commit/c1aae89ffec1bd41b1908b314d38d9d6a0b12ebb) 偏载减小，横移/回弹仍超限。原直轨保留，不重复调参，不阻塞溪风村。

### 00:40 生产候选恢复点 · 2026-12-15 UTC+8
F05 [4190857](https://github.com/rrfdth2-sys/WindStars/commit/4190857bbff8c97d56f05f3bc74bb2abba9ef8df) 固定原运行源 `49de70a`，真实生产触控、地图无扰动快速复测、田桥与双屋冷启；[B25 独立 852a534](https://github.com/rrfdth2-sys/WindStars/commit/852a534c85eeaccf4b0b498735b5eea0bec652d2) 已验 v2 合成档 B24→候选→B24、实际设置构建号及 13 个拒绝门禁。签名未授权，无村庄 APK，无 Android 设备/覆盖安装实测。F05 仍原区加载 38 件村庄资源，准入也仅私有白名单。独立近区加载 [F06c 54ab64c](https://github.com/rrfdth2-sys/WindStars/commit/54ab64cf6381081157f432ff4714d8941df0900b) 旧区资源 38→0、碰撞 932→814，但软件帧时更长，分段证据不当作完整联合，不替换 F05。待整线、状态连续、性能边界与可发行资源处置。柜掉层首轮 HOLD；[磨坊](https://github.com/rrfdth2-sys/WindStars/commit/bf879fd37d9d1af71020440ad66f8aacc13d280c) 隔离扫掠不再挡轮，真实地基、齿轮、水和真机未验，B25 不带；G14 干槽及清单有效。
M01 [严格停车 143146a](https://github.com/rrfdth2-sys/WindStars/commit/143146ae95de2bfda3ec2fb6074c9ceaa4a47e6c) 35/35 实体或联锁拒绝，首失撑制停实测，正常过岔 HOLD 新 Claude A2 未核实。独立止挡 D 从 `372ea516` 单批对照，不变动 F、A 或 C。00:06 审计未覆盖改动；云盘只清历史确证重复缓存，保留原源码、原测试、签名和存档。

### 22:41 两条主线的最新合格证据与剩余门禁
- 溪风村 F02 [265e196](https://github.com/rrfdth2-sys/WindStars/commit/265e196926f5c8cce382faa4bb0fb450b3979950) 四条土路与地图 5613 步通过。F03 [e829e2b](https://github.com/rrfdth2-sys/WindStars/commit/e829e2b81d6e9c657663ba37e2fe27231b050fe2) 木桥实测 14 趟、桥下泳行 638 步；旧区经环线往返 5881 步，原 B24 默认不变。B [9f09af2](https://github.com/rrfdth2-sys/WindStars/commit/9f09af27d1541dacc1f8ee4cb83d5e58b036686a) F02 两户 5555 步和两户冷读，台阶边 60mm 与草穿屋仍记录；G [83cb7e5](https://github.com/rrfdth2-sys/WindStars/commit/83cb7e592cc7ff7f579c9d85da5361dc12e14617) 清理作物，待实景同场。F04 将实际房屋、农地、实体桥和地图同场验，不使用独立通过代作统一验收。溪源和岸线美术、W11 动态接驳、Android 未放行。
- M01 A [ef44530](https://github.com/rrfdth2-sys/WindStars/commit/ef445307eaa93dd1355d71905adfc27a5da570e2) 同一实体六轮切换与 11 个故障拒绝通过，仅空载、无实际过岔授权。C [5260218](https://github.com/rrfdth2-sys/WindStars/commit/52602187a8b85ab29476321dade517784a1d471f) 真实触屏乘坐和冷启独立通过，反刹最低实测 2.681846 m/s²；B [b2443f5](https://github.com/rrfdth2-sys/WindStars/commit/b2443f5979c2fc344f342d9ef862fbba4c65ee61) 28 项只读门禁，新 Claude A2 未核实；D [372ea51](https://github.com/rrfdth2-sys/WindStars/commit/372ea516c8b997c092f76ec4619400408d324e95) 机械台架通过范围已定义，止挡偏载 13 组 HOLD。E 从已有 Forge/坐标与轨遵接续可选直轨数据，不写其他线。

### V01 与 M01 双线：晚间可恢复位置 · 2026-12-14 UTC+8
V01-A [896c685](https://github.com/rrfdth2-sys/WindStars/commit/896c685d7cd21e0e18a7f3b5e6c57775646b15ab) 两个外扩实走，各 2,782/2,764 步，冷重启验证；旧玉道长回线 HOLD。D [7913a36](https://github.com/rrfdth2-sys/WindStars/commit/7913a36b93410a476227ef39ee462db607430aa8) 干路联合 2,976 步及地图投影通过。C [483c115](https://github.com/rrfdth2-sys/WindStars/commit/483c115f64b2846c90de5ab286a7b65f4d80c627) 同一 S4 新水场取样和泳走验证，源池/草显示或动态 W11 未放行。F 接上述证据联合复验，不将独立子测试当完整体验。B 两户本地独立走测，E 正式联合和桥仍未验，G 独立修场景实例锚点。
- M01 [B3 道岔接收](https://github.com/rrfdth2-sys/WindStars/blob/1d6eb85ee315daf71ce0db63be5feff21c84922a/docs/M01_B3_MOVABLE_TURNOUT_INTAKE.md) 与 [B3 机械接收](https://github.com/rrfdth2-sys/WindStars/blob/2d6ae9f4a9055ffafce8976508461d9bffa34837/docs/M01_B3_RAIL_MACHINERY_INTAKE.md) 已保留原件和原测试。机械两项漏检实证已记录，D 隔离修复，不发布。A 保留实际缺辙叉/后轮失撑。C 乘坐从 [86d1dcd](https://github.com/rrfdth2-sys/WindStars/commit/86d1dcd9c8f203fc596912f1c8f75effdf4d39ed) 实测三杆抽取接续，不称载人通过。正式地图、Android 和签名不动。

### 20:56 V01-G 接收及 M01 并行续作
V01-G 私有原件哈希一致、8 项复跑和 114 GLB 索引/共享纹理通过，已复现农田的水文实例参数覆写同名锚点；[接收与修复入口](https://github.com/rrfdth2-sys/WindStars/blob/2ce93264a4f2f89248cad53876c5029351f59a6a/docs/V01_G_RURAL_LIFE_INTAKE.md)。后续待空闲席接 Forge 离线身份隔离及单件机械，不枚举批准。M01 与 V01 并行，[恢复调度](https://github.com/rrfdth2-sys/WindStars/blob/12f9b4e4872e20304a9467b6bf601583dd364d74/docs/M01_PARALLEL_RESUME_2026-12-14.md)：道岔复现后轴双侧失撑 50ms，缺件仍通过、HOLD；直轨乘坐先完成控制基线抽取，不是乘车通过。B24、正式世界及已交付签名不动。

### 下次 Android 更新必须在设置里显示实际构建号
用户要求以后每次更新可在游戏内确认。独立源码 `72ef384e60f8aee27e9c3d35cd77caafeaa27b53`，[两组解包设置页回执](https://github.com/rrfdth2-sys/WindStars/blob/0f6519b3dcb1344968480b05d8ce0176ee4a7e02/checks/android-visible-build/native-version-settings.json)：安卓壳取得已安装的 versionName / versionCode，经本地只读资源交给设置页，必须同时集成 Java 壳与游戏资产；已安装 B24 不自动出现此功能。下一包仍需授权、同包名签名、versionCode ≥25。Android 真机未测。

### V01 溪风村：授权启动真实外扩隔离实验
[集成登记与门禁](https://github.com/rrfdth2-sys/WindStars/blob/af7cd0aa8b8a121b221057f99751c744296c5b7b/docs/V01_XIFENG_WORLD_EXPANSION.md)，B24 精确运行源码基线。A/D 先启动，现已核实旧世界移动 ±248、渲染 ±260 和地图裁剪是不同边界；共同使用 X/Z 米制不规则边界，村址未定。C 仅准备 W11/S4 数据适配；Gemini 建筑与水磨坊待实际原件、Claude M01-A2 不重做。外扩连续试走、地图同步、真实水文、Android 尚未验收；正式地图/签名 APK 不动。西段 -108 新增支架另线[通过](https://github.com/rrfdth2-sys/WindStars/blob/12d1c72dca3c50a099540646471a08f56fa9058d/checks/miners-loop/west108-straight-frame-native-socle-runtime.json)，未入 B24，东段继续隔离。

### B24 私有安装候选已交付 · 2026-12-14 UTC+8
B23 同包名、同签名，versionCode 24，下一版至少 25；[APK 签名和恢复说明](https://github.com/rrfdth2-sys/WindStars/blob/06439e6c4e6809bd63a088455435e854e2986297/docs/R01_ANDROID_B24_PRIVATE_UPDATE.md)，[真实解包入口测试](https://github.com/rrfdth2-sys/WindStars/blob/ed706f22e0df80ebd5506942cee58c217ed0c8e2/checks/b24/unsigned-extracted-production.json)。合入六项已验证反馈；签名包与实测包内所有条目字节一致。模拟旧档与启动通过；Android 真机覆盖安装和性能 NOT RUN。未公开发布；W11、直梁和加密未入包。

### 西支直梁与 W11 均独立于 B24
用户批准上抬平直木梁、岩体局部找平，早期弯木仿形从准入候选撤回。[西支直梁回执](https://github.com/rrfdth2-sys/WindStars/blob/068d9200e0d53158b52b8cfe061e01b595120bef/checks/miners-loop/straight-west-seat-v2-runtime.json)：原料架保留、旧落脚 1589、24 条双向无回归。加密首选 -101 影响 9 个旧点而拒绝；改进的 -108 岩台托座仍待完整回归。W11 原件私有归档、39/39 独立复跑与重建通过；隔离快照指纹候选 42/42，S4/Forge/真机未接入或未测。


### 西支首榀抬梁整跨贴岩原生实测通过 · 2026-12-14 UTC+8
独立 [36dd82e 回执](https://github.com/rrfdth2-sys/WindStars/blob/36dd82efe5a3374119e8d5c950863e08bdb25bef/checks/miners-loop/west-raised-native-pass.json)，源码 `070daff84414500d643f378e2a8435bece7f499d`。原主梁设计与已准入铜条承托射线冲突（实际加载 FAIL）；改为保留原料架、新梁沿轴错开 0.79m、提高样点分辨率，不改陈设、不降旧校验。实际 Chromium/Rapier 贴岩跨 4.99m/68站，顶拟合最大误差29.7mm，最低净高3.767m，厚0.356m；1760样点、其中1589旧落脚、24路线、旧存档标记和宿主标识不变。仅西支一榀通过新样式，其余三榀还是对照支护、未把六点视作已施工。继续用已有 Forge 与矿道合同先从53断面筛出的六点中选一个验真实加密。联合候选仍 `9f32f9c`，未纳入该木架实验、未建APK、Android NOT RUN。

### 19:32 联合生产回执与巡矿加密复核 · 2026-12-14 UTC+8
[精确联合生产回执](https://github.com/rrfdth2-sys/WindStars/blob/c7bb439cbc78a785831b2ebcea3c1c41e398ad40/checks/b23-feedback/joint-water-controls-production.json) 复核 `9f32f9c7f71ad661cac8a64403fdf3426cf46636`，实际浏览器生产入口、触屏潜水/稳深和飞行下落斩通过，未构建 APK。密度 [53 个原地图断面，6 个待试装](https://github.com/rrfdth2-sys/WindStars/blob/6bac142d9f35c07f7cc5ca72fa9a7143f32a162c/checks/miners-loop/density-screen.json)，排除转弯/岔口/已近邻等；无新增实际通行或存档测试。[整跨大垫木对照 HOLD](https://github.com/rrfdth2-sys/WindStars/blob/c027532ffaa5dc7d28e9763ac5ee2ccc18704353/checks/miners-loop/contour-wide-bearing-hold.json)：回归未退，但原横梁至岩顶最大约 2.10m，实景形体不合格。续做西支一榀随岩顶近恒厚的上移主梁与立柱/膝撑实接，过实景、净空、实体碰撞后才加密。保留两点承托的可逆对照，不合入任一旧造型。

### 19:31 B23 场景/操作联合候选；木架艺术要求继续 · 2026-12-14 UTC+8
[联合候选 9f32f9c](https://github.com/rrfdth2-sys/WindStars/commit/9f32f9c7f71ad661cac8a64403fdf3426cf46636) 保留花瓣光点、飞行下落斩、回光密道局部岩纹/生态、两处水景的局部水路和松手稳深。精确树 `5ee357bccd622003a39402ecb7bd3ff69c4c71f7` TypeScript、C03 23检查、实际 Chromium 双触控操作（下落斩、潜水）通过；两处水景在前一联合祖先已验证旧溪流、旧木桥、原水判定/站立/合成存档不变化。回光密道 [14,714帧两条连贯路线](https://github.com/rrfdth2-sys/WindStars/commit/e81129cc83709ff8f920afb0c24be7492073ec15)。悬瀑望台只纳入可辨来水/汇水线路，不称全岩壁美术完成；正式山体、APK、主线不动。巡矿木架四点支撑原型 [实测](https://github.com/rrfdth2-sys/WindStars/blob/cd58add8e271e1c67bc8674ad5c8b686b3c4f7dc/checks/miners-loop/four-frame-native-bearing.json) 路线通过，但用户 19:27–19:28 要求整梁贴岩、窄/破碎带更多榀，旧独立短垫块不合入当前联合候选；以该原型作对照，实测跨梁接触和分段间距。标准 [补充梁跨和间距回执要求](https://github.com/rrfdth2-sys/WindStars/commit/c88ce33ca8697460c8b7758d60d4f5db0f6e5220)，真实浮空粒子回执适配有 7 项负例通过、仍是部分输入 HOLD。Android 真机均 NOT RUN。

### 19:21 恢复 B23 反馈与 Forge V1.0 · 2026-12-14 UTC+8
云工作区恢复到早快照，优先按 Git 与真实回执恢复，原 B23 安装包、地图身份与旧档不动。已用一致 Git 树建立 [三项联合候选 d2b8dc3](https://github.com/rrfdth2-sys/WindStars/commit/d2b8dc3dac8706b1c50dc6edd90e18699eb644e9)，整合花瓣/光点、飞行下落斩和回光密道精修；TypeScript、粒子回归、真实 Chromium 触屏下落斩均实跑通过。未签发 APK/未合并主线。巡矿木架用原图重新验四组、两处水景按已归档候选重核；回光密道可恢复已归档 [140点/同机位证据](https://github.com/rrfdth2-sys/WindStars/commit/3f8013a9c0f613593d48fa38ab64547fcf9c6f3b)，补单水路连续验收。潜水先前只有会话结果、旧本地源码和回执缺失，独立恢复并重验，不直接并入。Forge 永久施工标准 V1 首批 [af803ca](https://github.com/rrfdth2-sys/WindStars/blob/af803caad82c4d18ecfcd71616d6f251c4ac3d42/docs/FORGE_CONSTRUCTION_QUALITY_V1.md) 扩展现有 CLI 的质量回执入口，1 合成正例及 17 负例通过；生成器接线与实际地图/Android证据未完成，不把合成验证冒充正式准入。五线已启动独立恢复，保持总规则和版本门禁。

### B23 用户回报后：飞行下落斩 · 2026-12-14
独立 [C06 分支 b95bdfe](https://github.com/rrfdth2-sys/WindStars/blob/b95bdfeecf25a33f6e7f892c2fee703016973587/docs/C06_FLIGHT_PLUNGE.md)；实际 Chromium 触屏在动力飞行/滑翔中按下攻击即时收翼，实际剑尖朝下、Rapier 单次撞地并接原收招。96m+ 测试在 3.45s 落地；测试中原地面连斩蓄力、普通跳落、上升气流、极近地面拒绝和入水取消路径通过。Android 真机未测，未签发 APK。

### B23 用户回报后：浮空遗迹环境粒子 · 2026-12-14
独立 `feature/sky-ambient-drift` [同机位 night-flight 回执](https://github.com/rrfdth2-sys/WindStars/blob/ea2df20f76b6f1ecb6d32645e90ad73a5dd5f06c/checks/ambient-sky/night-flight-ab.json)。B23 的花瓣同半径三角函数、光点随相机贴近同一窄高度带；候选按世界格分布，花瓣各自随风下落和翻滚，环境光点稀疏漂移与异步亮灭。浮空遗迹 23:25、低画质四帧，视锥内花瓣中心约 15–16→5–7、光点中心 117–124→11–13；绘制调用不增加。跨格、天气/地下隔离、TypeScript 与保留 B23 素材闭包的生产构建通过。未签发 APK，主线和存档协议不动。

### B23 签名候选已私发 · 2026-12-14 16:37（UTC+8）
锁定 [发行回执](https://github.com/rrfdth2-sys/WindStars/blob/5f00404696817e57810fe9561fed9bc3515d80d0/docs/R01_ANDROID_B23_PRIVATE_CANDIDATE.md) 与运行时 `2142576754003ea47c76735ac68ed9f2026e1978`。仅将左侧装卸台两组实体斜撑接到原落地石柱，未纳入隔离轨道、桥、阶、山体和接驳。B23 `art.windstars.realm.release` vc23、同 B22 签名 SHA-256 证书 `1bf07bcb9a4d56968f89082c5dd29bb1390bad86a9e66c6fe10f38c3244c3393`，13,528,496 B，APK SHA-256 `3454e0340c36c6f9a023ffdde2b25625e3aaa44f756eb457d1354e04eeced19a`。确切签名包资源在同 Chromium 磁盘档案完成旧扩展、两次冷读和触屏移动 6.24m；Android 真实覆盖/原生性能 NOT RUN。不公开发行或合并主线；B22 保留为安全运行时，B20/B21 禁用，下一安装包至少 vc24。M01、P4 与后续人物动作未取消；M2 [联锁](https://github.com/rrfdth2-sys/WindStars/commit/8384d65dadc1013882284d495d7cbbd269fb87ed) 的七项拒绝仅合成读数通过，真实机构 HOLD。

### 2026-12-14 16:22 长期演进与跨模型接管为交付规则
[长期演进与跨模型接管约定](WINDSTARS_EVOLUTION_AND_HANDOFF.md) 是各专项共同工程规则，不拆新项目。阶段交接必须锁定源码、数据合同、参数来源、真实测试证据和最后可回滚基线；保留已通过的 P/M 证据和未过的 P4/M2 数据，不改变施工、存档或发行门禁。后续性能/算法替换在独立分支实测，对照通过才申请替换。

### 左道岔锁定直行实车通过但不能变轨；P4 西廊真实面板来源已证实 · 2026-12-14（UTC+8）
- B2 [e0653ef 锁定构型](https://github.com/rrfdth2-sys/WindStars/commit/e0653ef5cae839d86804c5f99d388f3a1f568524) 主/支静态各93断面、延0.90m窗口，不是同一实体机械。实测两构型并置会让固定翼轨/辙叉堵住主77/906、支72/906轮缘样点；活动端约78mm横移且改约8°切线，不能单轴摆尖轨带过。[实际几何对照与装配HOLD](https://github.com/rrfdth2-sys/WindStars/commit/1c8d77b2415dd7f62206e41a9d675a4cdc1cd660)。需要真实两端限位/锁止、可动尖轨和可控辙叉，不可同时隐形换两套图。
- [6c0e09f 真实锁定 MAIN](https://github.com/rrfdth2-sys/WindStars/blob/6c0e09f94e622c9606cabcbd0eec0006315ae50f/docs/M2_LEFT_LOCKED_MAIN_DYNAMICS.md) P 280kg 没有整面代理承托，真实前后轴越过辙叉、后轴越过出口 s10.9，标称通过。正常后轴每侧鼻口窗口仅3/6步有钢轨接触；缺右辙叉心前右接触2/6（正常6/6）、后右1/6，车仍从端口通过。失撑可观察不能保证识别制动，故两轴持续承托、缺件防护、真实机械及分岔均 HOLD/NOT RUN。不动旧B2侧推HOLD或第一批三杆PASS。独立 M2 实车跑完暂不反复；需要真实机械构型或可测分段证据才能继续。
- P4 [3334d0c 候选截面](https://github.com/rrfdth2-sys/WindStars/blob/3334d0c4d79cebf4b9e53ce583518c3ceedf0350/checks/g07-west/west-apron-stock-section-c2c4aaf.json) 对旧正向共享体无交集，非工具失准。[9645359 实际单射线](https://github.com/rrfdth2-sys/WindStars/blob/964535997adda17eddaa7c96c73474499dcd1637/checks/g07-west/west-apron-hit-owner-7292c08.json) 命中唯一变换过的旧西廊壳而非前述正向岩层。[5a586d3 有序生成器实证](https://github.com/rrfdth2-sys/WindStars/blob/5a586d302bd9edaac7ea6c42bca6decbed990199/checks/g07-west/west-apron-rim-generator-9be4a5b.json) 将实际渲染/碰撞各 7544顶点/3772面逐值比对并命中原 `caverns.ts` 的 `trim-side` z段[74,79]（原变换）；不是凭面数猜测。隔溪 ≥6.50m 成对实体尚未证明。继续只找一次可验证的对向保护证据，未切壁未施工。所有工作仍为独立副本。

### M01-M 第一批同场联试 PASS，转实体左道岔 · 2026-12-14（UTC+8）
[130c77b 实体三杆同一矿车往返](https://github.com/rrfdth2-sys/WindStars/blob/130c77b5c15fe436d23c66b310a5f012e6eaf4e4/docs/M01M_FIRST_BATCH_COMBINED.md) 非拼接：同一 280kg 样车真实动力杆 t101 起步、人工渐进普通制动 t160 停 s4.15542、释放实物制动并重给有向动力 t358、去站真实换挡 t634 零位移/授权、倒车 t635、t848 回位 s2.58394，实速约 .000157m/s 连续 12 帧符合门槛、无越权。独立实物卡杆+注入监督故障时，紧急制动接管，未重新牵引或倒行；这不是自动障碍定位。原独立 PASS/HOLD 和全日志仍保留。本批隔离（无坡轨/正式场景/玩家乘坐/Android），主线和版本不动。
依用户顺序转第二批：B2 左道岔先查已有真实辙叉、翼轨、护轨和可动尖轨，原端口后0.158m不够实车双轴拓展；利用恢复的原件精确 SHA ee47db4f…4ee1，独立试验接受对照，只有几何通过才做车体主/支线运行。未把加长0.90m当作证明。P4 并行从实际共享岩层宿主只读导出截面摘要，未切墙。

### 实体动力/制动杆与渐进制动通过单项验证；P4 岩壁工具停点 · 2026-12-14（UTC+8）
- [实体三杆单项 7d51cf9](https://github.com/rrfdth2-sys/WindStars/blob/7d51cf98b1a3edfbd677a6a9a39efa060a140722/docs/M01M_PHYSICAL_SERVICE_AND_POWER.md)：动力必须真实到位、有本帧授权且制动实际释放才能牵引。常用制动请求切断牵引，旧方案等实物杆走满1.68s才施加常用制动，保留局限证据；实体卡死时不能假报到位，紧急制动走独立监督通道（脚本注入信号，不是障碍自动感知）。
- [渐进制动 3ffdeae](https://github.com/rrfdth2-sys/WindStars/blob/3ffdeaea2ab10bc8a155e2be512fc6903c9755a7/docs/M01M_PROGRESSIVE_SERVICE_CONTROL.md)：同约1.350m/s入速、同真实机械测量，按实测制动杆角度有界渐进加力，提前至0.083s开始制动、0.283s额外减速度≥.2m/s²，停车距离1.5913→0.9951m（约−37.5%），停车时间1.883→1.250s。完整驻车仍须真实终点，紧急绕过卡杆；12步真停稳和授权仍不变。分别验收三杆和真实往返，下一批仅组合一次同轨联跑人工停走/自动换向复测；未进正式玩法。
- P4 [26c3809](https://github.com/rrfdth2-sys/WindStars/blob/26c38091a1804cfeee88dc889f95b8e28e317351/docs/G07_M01_WEST_APRON_RESERVATION_HOLD.md)：纸面靠晶溪最近6.532806m，只比6.50厚度门槛多32.8mm，不能当实体隔岩。+0.25/0.50向远离晶溪平移会超出已测旧落脚面；仅外侧移不解限制。现有 Forge 区域雕绘拒绝新切口，未证明在共享旧岩壳上精确长出连续洞面。P4 真实开挖 HOLD，正推进一个只读局部边界提取工具验证，不能授予施工或对外层壁厚报 PASS。正式世界保持不变。

### 280kg 真实机械往返 PASS；45 点旧落脚面确认 · 2026-12-14（UTC+8）
- [95e8e68 实际签发与 Rapier 动态往返](https://github.com/rrfdth2-sys/WindStars/blob/95e8e68ad010c25b5f32caa9c3f443b209310d16/docs/M01M_CALIBRATED_SUPPORTED_RETURN.md)：原真实 HOLD 保留。只在≥2真实轮面承托时沿横向施加反速度、1s时间常数且限50N的被动耗散；此法全段生效、不写位姿不调公差。正常280kg峰值横力0.05697N，无正功；真实换向零位移，返回s2.58469，t543连续12步≤.001m/s及≤.001rad/s、速度0.00008863m/s，越权0。阻挡换向机构仍无反向动力，空载扰动耗能小样、无轮接触力为0。仅已验隔离直轨、现有实际换向杆；实体动力与常用制动杆仍另测，坡道/曲线/升降/载人/B2和Android NOT RUN。
- P4 [c4d4a89 旧岩壁法向 45 点](https://github.com/rrfdth2-sys/WindStars/blob/c4d4a8904e3f18e27fb10992f0bd69a2afebe611/checks/g07-west/west-apron-normal-45-summary.json)：0.10m贴内墙整排0/9可站、中心净高2.31546m；在墙内0.75/1.50/2.25/3.0m的四排各9/9可在旧辉晶廊站稳，0.75排最低净高6.25095m，确定保留的旧入口落脚面。剩余洞口面和对向隔岩≥6.50m仍未证明；下一批只针对这一已知旧入口做局部预留和成对保护，不凭空洞射线猜空间。正式地图/旧档/版本未变。

### 实体往返路程已走完但停稳 HOLD；P4 短折回换局部入口验证 · 2026-12-14（UTC+8）
- [5ac6104](https://github.com/rrfdth2-sys/WindStars/blob/5ac6104c904c7481c222ea50672362f9301437cc/docs/M01M_SIGNED_PHYSICAL_RETURN_HOLD.md)：真实 280kg 车和实体换向杆，正向至 7.46845m、真实签发的换向帧零授权零位移，反向至 2.58469m，均在硬端/授权内。第一遍修正轴向旧字段与二维实速口径后，仍有 0.00145–0.00175m/s 横向余速；虽进站窗口，连续12步二维停稳为0，未报返程完成。实物卡杆重复阻断反向。接续只对照在真实车轮承托时施加受限耗散横向力（全轨、生效方向与速度相反、不改位姿/停稳阈值）；另设无承托和空载对照。动力和制动杆实体未单独验完。
- P4 [短折回 6528374](https://github.com/rrfdth2-sys/WindStars/blob/65283741310f54065d7a872adf7ffea56c019f5b/docs/G07_M01_WEST_REALCOPY_18M.md) 保持旧地板需升3.34m，原短距离最多2.74m，不满足22%。[80点真实测量](https://github.com/rrfdth2-sys/WindStars/blob/c34d2d85745baf0a2ca4284931b1a24725bcbe28/checks/g07-west/west-alternatives-80-summary.json) 显示早起坡侵入旧辉晶廊，20m外绕纸面坡度约18.55%，但入口后七个中心无匹配地面/顶面，不当成空腔。[3eecdcd 入口](https://github.com/rrfdth2-sys/WindStars/commit/3eecdcdafddd0d59ad205a456bb2a44740b55208) 仅3/5断面点有旧地面，负侧两点缺地面和洞顶，需按实际岩壁法向测量；共享岩壁不拆。[只读焊接预检](https://github.com/rrfdth2-sys/WindStars/blob/771567a0a25ec71217bf7c35e65a71af39f93455/docs/G07_M01_SHARED_GEOLOGY_WELD_PREFLIGHT.md) 14/14拒绝测试通过，尚不支持编译和真实焊合。下一批只检全宽靠岸式旧入口及独立隔岩，若不成立保留 HOLD；尚未施工或改变正式地图/存档。

### 15:52 用户解除 P4 局部阻塞：仅在真实 B22 独立副本施工 · 2026-12-14（UTC+8）
此条覆盖此前“只读比较”边界，不解除正式施工禁令。西南双线环优先；矿车主线与高低行人环分开；原四锚点、区域 ID、存档语义不变。首段约 18m 只能局部重新生成地面、岩顶、侧壁与承托，围岩接缝须与真实 B22 煮制数据定位一致，禁止删整块共享地质网格或把既有采样缺口当开通。实证包括可读施工范围与保护点、≥6.50m 隔岩、≤22% 行走坡、≤50mm 误差、既有最小净空、连续双向进退；矿车以独立实体轮轨工况验收。不满足就保留具体 HOLD。接续安排独立 P4 真实副本与 Forge 局部数据合同/验收两线，先通过局部能力再接现有工坊，M01-P/M 并行不等待。正式山体和矿区、真实存档与 APK 均未授权修改、发行。

### M01-M 实体换向杆 + 有向返程授权，组合试车复原中 · 2026-12-14（UTC+8）
- [5ea37dc 真实换向杆](https://github.com/rrfdth2-sys/WindStars/blob/5ea37dc1bfcd61cd4f24290493d142a367a7fae3/docs/M01M_PHYSICAL_GEAR_BENCH.md)：原 280kg P 测试轨用 Rapier 铰链和碰撞，到挡按实际姿态/端点读数而非动画；实证停稳满 12 步才发拨杆请求；实物卡阻有碰撞、到不了挡、超时锁停，无牵引授权。未验证动力/制动杆实体或往返。
- [6be9eaa 独立 41/41](https://github.com/rrfdth2-sys/WindStars/blob/6be9eaaae470f94d447a6df3459db725b556294b/checks/m01-rail/m01m-a-signed-41-independent.json)：精确 A v3 补丁在原包上复跑，真挡位证明、前进授权原子撤销、反向有独立硬端、停稳连续 12 步，若步幅或停车余量不够必须锁停。纯 Node 不能替代往返。
- 云执行一度离线且恢复到旧快照，候选分支及所有原件哈希可恢复；已从私有 Library 取回原 A 精确 ZIP，不重新设计。保持同一 280kg 已验轨和原停车公差，冷重拉 exact v3 与实体换向试验后继续联跑。启动尚未完成则往返 NOT RUN，不把环境故障记成物理失败。B2 保持 HOLD，A2 只读观测不参与力。正式地图/存档/APK 不变。

### M01-M 机械到位门禁、A2 力所有权、B2 接缝实测 · 2026-12-14（UTC+8）
- [机械门禁 3659b13](https://github.com/rrfdth2-sys/WindStars/blob/3659b13b1fb8695ded171303f408b1710322a63a/docs/M01M_MECHANICAL_INTERLOCK.md)：模拟拨杆原型，手动/自动同请求入口；≤.001 m/s 且站位连续 ≥12 步，机械挡位连续另验 3 步，且当步必须有同方向同轨授权，不合条件不牵引。11 步不放行、障碍/卡住等负验收有记录。下一批在现有 Rapier 样段验证可见实际杆件和挡位指示，并等隔离反向签发实现，**未实际往返**。
- [A2 三补丁联合 22/22](https://github.com/rrfdth2-sys/WindStars/blob/3e69e2925001a12b0254e66057d5b1856cf58248/checks/m01-rail/a2-config-track-ownership-combined.json)：真实 P 余速读数约1.266m/s可使旧 A2 挂平台状态错误报停；补丁将无有效物理、平台、脱轨和异常切面保持非停稳且不给授权。真实轮轨占主模式只读，不盖掉 P 的质量、力、力矩、碰撞、弹簧或挡块；虚拟约束保留为独占纯实验。仅核心 TypeScript PASS，缺 MotionModel 的全 A2 和真实力联试 NOT RUN。
- B2 [接触诊断 9c9c2cd](https://github.com/rrfdth2-sys/WindStars/blob/9c9c2cd9bd801effbc126cc98a9db2c68c324020/checks/m01p/b2-exit-contact-diagnostic.json) 复现强斜向前轮轮缘撞右轨出口顶边；[a6aab53 形状等价对照](https://github.com/rrfdth2-sys/WindStars/blob/a6aab535d32b967a22c5d113d0376c873b273b3f/docs/M01P_B2_EQUIVALENT_SUPPORT_COLLISION.md) 以实际钢轨棱柱相同的碰撞盒消除第一次冲击，但后轴近接缝仍减速、最大抬升约 49mm。不得据此归因具体后轮接触或放行。B2 真车准入保持 HOLD，下一道须验证贯通轨头形状和承托，暂不反复调整或用于机械往返。实验、存档和发行状态不变。

### 接手 Claude A2，并启动 M01-M 第一批 · 2026-12-14（UTC+8）
- A2 从用户原聊天完整恢复 10 个源文件；私有归档 SHA `932227ec38387d847f49b0d810200485816d2baadf6411ee81dcec308454c080`，未执行外部 shell，不冒称 Claude 成品 ZIP。原 A 未导出 `MotionModel`，全量 TypeScript FAIL。[A2 配置门禁 13/13](https://github.com/rrfdth2-sys/WindStars/blob/86fb7022883ac5dca2d9eb563a15b4c39d94243c/docs/M01_TRANSIT_A2_SOURCE_INTAKE.md)；[轨道边界回归 4 组](https://github.com/rrfdth2-sys/WindStars/blob/beb69d4a002dfd773ac46508aa3e4d078731e3c8/docs/M01_TRANSIT_A2_TRACK_GUARD.md) 抓到空间弯道真实坡角正弦 .647、原报 .514。600kg/0.9m 不覆盖实测 P 基线，纯模型+修复不等于 A2 宿主实车。接续报错/脱轨/无证据时不得假定停稳，真实钢轨承托/挡块和虚拟弹簧只能择一，不能叠加抵消缺口。
- B2 [4m 实物换装](https://github.com/rrfdth2-sys/WindStars/blob/302760c15efe5c29caed06f69c105a627ea20819/docs/M01P_B2_SINGLE_STRAIGHT_SWAP.md)：正常实车双接缝通过，左右钢轨独立承重；85N·s 侧推导致约 54mm 抬升及卡住，HOLD。下一步 [655a345 接触仪器](https://github.com/rrfdth2-sys/WindStars/commit/655a34540a8cfb4bd0e6eed9af3aa7057ac90935) 同条件查轨壁/端面，禁止以减侧推或加整板通过。B2 [2.40m 车/4m 台静态候选](https://github.com/rrfdth2-sys/WindStars/commit/68e91b3544fc78c4e6086ed3e7afdd1fda7e0487) 未实车；[左道岔 HOLD](https://github.com/rrfdth2-sys/WindStars/commit/437f81aa93fff18cef15d72b54c0daac3ac3f473) 要先解决辙叉、翼轨、护轨和端延伸，不是单拆尖轨。
- M01-M 新范围按用户优先级：首批只做动力杆、制动杆、换向杆和现有 280kg 隔离直轨的真实往返。自动/手动共用机械请求与到位状态，安全停稳、到挡和旧授权释放后才许可反向；分开车辆换向、选轨、转车盘转向。道岔、升降/卷扬/转车盘、可复用 Forge 通用接口和其他车型为后续门禁，未做 NOT RUN。只沿已有 A/A2/B/B2/P 与 Forge 验收路线，不另建引擎、不改正式地图/山体/存档、不出 APK，不阻塞 P1–P4。

### B2 原件已锁定；保留旧 A/P 单程实证，等 A2 才统一接口 · 2026-12-14（UTC+8）
- 用户提供 `WindStars_M01_Transit_B2_PhysicalAssets.zip`（277032 字节，SHA-256 `ee47db4fcd10a55e05c9008e9bc144f98ec4d086c3591fa14c0c8b2465114ee1`），原版本及交付报告保留在用户私有文件中。独立 CRC 与全 [42 个 GLB 哈希/实测索引面数](https://github.com/rrfdth2-sys/WindStars/blob/4407a0ab458e3d20682072ce083e1505af606ca0/checks/m01-rail/transit-b2-original-intake.json) 都与清单一致（21 双，视觉 5272、碰撞 840 三角）。管理侧 42 文件可重复生成的实测独立留存，不把 B2 原始验证器的自报预算/硬编码高差算物理结果。待先修 4m 直轨整板碰撞、两根真实钢轨及实际承托，保持 P 其余 24m 和 280kg 车不变作对照。B2 原车 1.80m / 原台 3m 不能替代合同 2.40m / 4m；道岔尖轨/弧长/碰撞扫掠、LOD 和新长车/平台须继续验证。不计正式准入。
- 旧 A/P [v1 真实负对照，366d1dd](https://github.com/rrfdth2-sys/WindStars/blob/366d1ddb9d8516cd13589169ed678cad4b1bb956/checks/m01p/coupled-a-v1-flat.json) 留存：宣告到站却仍有 0.508m/s，实际下一步多动约 7.915mm，判 HOLD。[A v2 Node 独立 37/37](https://github.com/rrfdth2-sys/WindStars/blob/97a8313bebf8d8a043be10a355d63b919b3dc17b/checks/m01-rail/transit-a-braking-envelope-independent-37.json)；[v2 实体 P 单程真实场景 b6d26bc](https://github.com/rrfdth2-sys/WindStars/blob/b6d26bcd9348688f80d1038dce87e61bba8f920a/checks/m01p/coupled-a-v2-flat.json) 在目标 7.50m / 硬边界 7.55m 前进停在 7.46845m，12 步速度 ≤.001m/s、授权越界 0，错误 ID 零位移，障碍急停余行 .22261m、锁停。仍仅平轨单程；返程、轨岔、坡道、乘坐/升降/旧档和 Android 未通过。
- 用户最新边界：等 Claude A2 才做统一动力学与资产接口。旧 A/P v2 只封存为可靠对照，返程联合接口先暂停；B2 静态修正、同宿主的单构件独立换装可继续，不改正式矿区、山体、存档或 APK，不阻塞 P1–P4。

### M01-P 平轨载重/制动力/固定步帧率，A/P 真正联试前置 · 2026-12-14（UTC+8）
- [a43f0af 实际动载回执](https://github.com/rrfdth2-sys/WindStars/blob/a43f0af970e06f3c64ae11eca23b994ca91ffe0d/checks/m01p/dynamic-straight-controls.json)：约 2.76–2.77m/s 起刹，同 900N 时 220/280/340kg 实测停距约 .775/.997/1.201m。280kg 同速 480N/900N 为 1.646/.997m。实际离屏渲染 30/120Hz、相同 240 固定物理步时，采样位置速度差为 0；只说明该试样步进一致，不说明 Android 帧率。轮辐相位按真实行距按半径转换，仅显示层，不等于轮轴扭矩/悬挂。真实坡轨、联运、载人和设备 NOT RUN。
- A [19898c5](https://github.com/rrfdth2-sys/WindStars/blob/19898c50660cb7448f2e2821a2222dc520eaa2ab/checks/m01-rail/transit-a-physical-seam-independent-33.json) 在私有原包上应用精确补丁独立复跑 33/33。[74d49a2 显式隔离站点](https://github.com/rrfdth2-sys/WindStars/commit/74d49a25ba766f5bd7707c07633c5c4f0fa271ee) 用新的 m01p-flat-proxy 与真实 28m 轨对齐，不借用旧存档 ID，也不借名 B 40m。当前调速目标与每步允许运动不能简单用目标速度×步长等同；高速接近站台时惯性仍在。A/P 正分开方向许可、剩余走廊、速度目标及实测制停包络；正常停稳采用实速 ≤.001m/s 连续 12 步并距实验标记 ±.05m，不把 <.04m/s 显示阈值当停靠。联合调度实际未通过。
- B [38dcbe2](https://github.com/rrfdth2-sys/WindStars/blob/38dcbe29166c66fa337c98eed33d50536baedd11/docs/M01_TRANSIT_B_FORGE_AUTHORING_PROBE.md)：用原 Forge 编译入口验证默认关闭的隔离审查切面，5 轨/4 接缝、7 反例；普通 Jade 输出逐字节不变。没有碰撞输出、地形修改、素材入库或发布，A/P 样段不必等待 B 导出。

### M01-P 控制反馈切面与工坊直轨数据边界 · 2026-12-14（UTC+8）
- A [97f1b36](https://github.com/rrfdth2-sys/WindStars/blob/97f1b3670b6217c1b9092bc2caa3463da9119a61/docs/M01_TRANSIT_A_PHYSICAL_SEAM.md)：只允许隔离单轨、每实际 1/60s 步回传稳定边 ID、实测三维里程/速度/方向和故障；复用移动授权和目标速度，不输出位姿、不运行 toy 积分。原件加两份补丁候选 Node 33/33；实车联试暂未跑，不将 P 28m 样轨别名为旧 e_depot，也不以 P 显示阈值 <0.04m/s 冒充 A 停稳阈值 ≤0.001m/s。后续用独立新 ID 显式匹配量测。
- B [64af751](https://github.com/rrfdth2-sys/WindStars/commit/64af751f83095f61bacbc2055518556d58a0b923)：40m 直轨五段、轨面高 +0.18m、端口零缝与相反切线已静态核对。真实原工坊当前拒绝路线 `rail`，必须 fail closed（不可导出），不可拿普通道路冒充真轨或另造一套引擎。P 独立 28m 场地不是 B 40m 实体。后续只在工坊既有层验证最小专用数据接口，不阻塞 P 实车。

### M01-P 实体直轨真实动力首测通过 · 2026-12-14（UTC+8）
[0b38a2e 说明和机器回执](https://github.com/rrfdth2-sys/WindStars/blob/0b38a2ebca284ef1c49f319d4df01d39c5e8540c/docs/M01P_DYNAMIC_STRAIGHT_LAB.md)：现有 WindStars Physics 类、实际 Chromium/WebGL/Rapier、固定 1/60s。可见承托/枕木/直轨/挡块与实体碰撞相符，车和载荷是真刚体，创建后不写位姿。280kg、640N、1.6s 末速 2.771m/s，撤力滑行 2.4s 行 4.753m；同速加 900N 制动，约 .733s/.997m 降到 0.04m/s 以下。85N·s 侧冲量后 126 步导缘接触、最大侧移 25.3mm；挡块与车全身实体接触。仅作平轨样段证据，不外推制动数值到正式玩法；无悬挂/真实坡轨/弯道/道岔/载人/升降/安卓。下一批同轨做质量和制动力对照、固定步长的不同画面帧率，并准备向 A 的实际速度反馈。旧样车跟路径运动仍只算净空对照。

### M01 A/B 原件接收、三项 A 修复及 B 静态闭合 · 2026-12-14（UTC+8）
- 已从用户文件库核实两份原 ZIP（CRC 通过；原件保留原版本和私有权限）：A `974052ba49b9142f526e1989e7965c32ccba35971f21de227054eeb3e44511b6`、B `e25b95b753dad2596d0c4ec61735f46e9ffff469d596b251cb7a14061adedf02`。[共享隔离合同](https://github.com/rrfdth2-sys/WindStars/blob/2662316afaea9c9ff8a4b780a3dfa878c1a4c3cb/studio/forge/m01-lab/shared-contract-v1.json) 固定 2.40m 车长包络、4m 轨长平台、1.00m 轨头内距、1.06m 中心距、轨面相对基础 +0.18m、轨道三维弧长 s 和独立稳定 ID 映射，均非实体接通认定。
- [A 独立复验](https://github.com/rrfdth2-sys/WindStars/blob/6570604ce9cac6b4dc7269a8378bce56d048b66f/checks/m01-rail/transit-a-independent-29.json)：原包 23/23；补丁修复非法变轨、未知设备/楼层、同轨相邻站绕行后，29/29（含 6 项新增）。Node 控制，不等于真实车体运行。
- [B 独立复验](https://github.com/rrfdth2-sys/WindStars/blob/168ebca2943d1398b49ff4eff4cd6290b35a335e/checks/m01-rail/transit-b-independent-static.json)：直轨样段 40m（站台/制动区不重复计长），2×4m 缓和段坡度约束及 3.84/8m 高差在静态方案闭合，12 项错误反例拒绝；B 1.80m 车和 3.00m 台代理不足共同包络，不能放行。原件轨上平接 48 点正例、20mm 缝 9 点缺支撑，未实测承载。Kenney 作者镜像 CC0 v1.0 实物（3,301,033 字节，SHA 02e14a114bb2904a24a8f5cf0d5c89e21aebe2ba199181a509bc7ae0e10b4aa1）可作候选，内距 0.50/中心 0.60 源单位，不能同倍率转成 1.00/1.06；官站 1.1 未核验。无正式素材准入。
- P4 [真实 B22 60 点回查](https://github.com/rrfdth2-sys/WindStars/blob/ed45670012b97cc3ed1d5efcd1a191e6d1828d11/checks/g07-west/bypass-probe-3be35a8.json)：西折回中线首点 z−77.5 有旧底（低 1.69725m），后四中心均无对应地面或顶；东离轨中线 z−90 可站、z−88 顶净距只约 2.23m 且无对应底；共同接回点也无可直接复用的连续包络。两绕行仍 HOLD。按用户新偏好优先[西南双线环](https://github.com/rrfdth2-sys/WindStars/blob/bfa6616870cbd0f266052525bd6a7fa241c8548b/docs/G07_M01_EXPLORATION_FIRST.md)概念，短路不是第一指标；矿车走顺弯主线、步行分高低环游，均不授权开挖。
- M01-P 启动真正动态 Rapier 小样段：固定步长、质量/惯量、施力滑行与制动、轨道承托和缓冲实体。旧位置驱动样段 2f1a619 独立复跑曾因重复 Vite/WASM 模块失败，不能报 PASS，亦不能作为动力证据。下一批只在隔离宿主继续；正式地图、旧档、注册表、APK 均不改。

### M01 矿车和多层轨道交通前期验证启动 · 2026-12-14（UTC+8）
用户要求在现有矿区与未来山体规划中加入矿车：主线与支线、直/弯/坡轨、站台/挡车/道岔、缓坡与升降机或斜井提升机。隔离样段分别验证自动站间运行、玩家手动变轨、升降停靠互锁、实体共用净空/转弯/坡度及安全读档；只预留未来触发接口，不开发元素系统。先核查已取得的 Train Kit 实物、来源/哈希/适配和准入状态，不假定有全套合格断面。步行路线 22% 上限不直接适用矿车；实际模型+角色+线路未联试的一律 NOT RUN。绕行比较并行但只读，不提前新建洞体；正式矿区、山体、存档、APK 均不改。

### 用户选择：先比较绕行，不试挖 · 2026-12-14（UTC+8）
仅接续 S6/G07 西矿轨接驳的路径对比，不同于开工授权：保留原矿轨锚点、旧矿区 ID 和正式地图，以直连为对照比较同目标的两条绕行候选。保留 22% 坡度、净空、碰撞/退路等原验收约束；区分真实旧地形与拟新建段，不把退路当作已贯通。获准获取隔离只读实体抽样，但不建新洞体、不改地图、存档、版本或发布状态。交付可复核推荐后再决定方案。

### 本轮接续暂停：真实西矿轨接驳需要新几何决策 · 2026-12-14（UTC+8）
[P4 岩壁来源和 18m 断面，a214d1e](https://github.com/rrfdth2-sys/WindStars/blob/a214d1e9a85746a7a7d53c95d69a20241ae3db33/docs/G07_M01_WALL_PROVENANCE_HOLD.md)：真实 +Z 的 12 个壁面命中全部属于共享的 32,046 三角面矿区地质网格，不是可单独停用的部件。洞口后首 18m 的 50 个采样中 33 个不能站立；中线在 z−88…−82 不可站，z−78/−74/−70 没有成对可信地面和顶面。两次实体浏览器复测与远端原始回执字节一致；不切壁、不把模拟洞口结果冒充正式通行。下一可验收项需确定是否为西矿轨在隔离真实副本中设计首段连续 18m 的地面、顶面和区域边界，或另选接驳线路；必须保留原矿轨锚点及旧区域 ID，核查双向通行、退回和默认岩壁仍封闭。正式地图施工另需授权。
P1 独立左装卸台与生产入口验证已完成；P2 木阶/补强木桥隔离验收通过，岸边木栈桥 HOLD，无与当前接驳相依且已选址的其他专项；P3 两层四点存档及坏档隔离已通过，本轮完成；P4 至决策点 HOLD。没有剩余非重复且无需决策的已授权批次，因此暂停空转巡检并保留本文件及各证据为续接点。主线、B22、签名、玩家档、六元素和雪山未改。

### 独立模拟开口通过；抬高栈桥不准入 · 2026-12-14（UTC+8）
- P4 [b6ceb25](https://github.com/rrfdth2-sys/WindStars/blob/b6ceb259b217041ee87d8aae05756fd2026af6b9/docs/G07_M01_PLUS_Z_MOUTH_MOCK.md)：空白隔离试验保留已测 z−88 和 −9.7m 底高，1.60×2.80m 模拟口（0.30m 模拟墙不是岩壁实际厚度），现有 Rapier 胶囊实走去 143／回 144 步、无失撑或碰壁、脚高偏差不超过 2cm；封闭和偏侧对照保持阻挡，试验只可显式进入。远端回执逐字节复跑。正式 HOLD；接续只读核查真实岩壁碰撞来源，若非可独立分离或缺实测覆盖，不得据模拟结果切壁。
- P2 [ab53a79 原始回执](https://github.com/rrfdth2-sys/WindStars/blob/ab53a797ee005c73b1cbecc279033d03641a6dbb/checks/e10b/bridging/pier-shore-lifted-hold-50aea45.json)：精确 50aea45 在同一月湖隔离岸位抬高实测，湿区净空通过（最低被覆盖点距水面约 0.425m），但原岸地面无法给出满足 21% 上限的可靠干坡座，桩脚门禁也未通过。此岸位 HOLD、试走 NOT RUN；停止再试同点，不准入、不改单地图地形或水位。

### P4 +Z 正向原岩壁已实测定位 · 2026-12-14（UTC+8）
[5747825 原位 B22 副本碰撞测量与试走](https://github.com/rrfdth2-sys/WindStars/commit/5747825907dad17ee251bef3751d0487dfcfb7ad)：真实 +Z 距原锚 3.000m 命中墙（z−88）；角色触墙前达 z−88.3121，发现一次攀爬、五帧离地后中止并原路退至 z−91.238；125 物理步，77 采样/51 可站。岩墙后存在地板射线但中心至 z−86 均不能安全站立。两次真实浏览器回执与远端字节一致，正式仍 HOLD 且旧矿墙/玩家档未改。下一项只在空白隔离实验模拟可双向通过的插段，不视为 B22 切壁或正式接口验证。

### 木栈桥真实岸缘原件 HOLD · 2026-12-14（UTC+8）
[138ff99 岸缘原始测量](https://github.com/rrfdth2-sys/WindStars/blob/138ff993093dc6be0c0533d11f79d2fcd984b9fc/checks/e10b/bridging/pier-shore-stock-hold-b9b37fc.json)：独立复用已适配 GLB（a8ced254…bc3b），精确源码 b9b37fc，TypeScript PASS；真实月湖副本岸缘 27 点筛选后仅测最佳一处。网格与物理匹配最大误差约 0.016mm，但接岸、桩底、湿区净空全部拒绝，实走 NOT RUN。下一项仅在隔离站位尝试有可见结构的短引桥、桩底延长与抬面；原件及正式世界、地形和水均不更改，不影响准入统计。

### 四处斜坡冷启动、坏档回退及首道接驳缺口 · 2026-12-14（UTC+8）
- P3 [f2e782f 原生试走回执](https://github.com/rrfdth2-sys/WindStars/blob/f2e782fdae4969dbb10eb55c3fde6f828e03e2ec/checks/mountain-volume-lab/planar-traverse-cold-6f7cf03.json)：独立刷新后精确源码 6f7cf03 在实际 Chromium 用键盘驱动角色逐层走过三个接缝，48 步/层、抬升约 0.514m、无离地；四个分层落点冷读均恢复正确。夹岩档被拒绝返回风语草原，探索进度和导入前备份均保留，邻接和平常槽字节未变。运行时/正式地图未改；P3 后续仅配合 P4 分离真实接驳证据，避免重复。
- P4 [327a184](https://github.com/rrfdth2-sys/WindStars/blob/327a184fe2fb86ca490077574ba999ef53a2cb05/docs/G07_M01_FIRST_CONNECTOR_HOLD.md)：旧实测 −Z 碰壁不是拟议 +Z 线路；已验证的平移实体段距锚点 73m，不能外推到首段。接续单做隔离副本 +Z 原锚点前 5m 的可核验承托和退回，若需正式切壁则保持 HOLD。
- P2 0ef6768 独立验证器通过，核实真实模型字节、14 条通行和 9 种变造反例；已接续同库木栈桥/码头的隔离岸缘落地与净空门禁，非正式开放。主线、签名、B22 与用户档未改。

### 木桥结构实测与 M01 隔离身份接续 · 2026-12-14（UTC+8）
- P2 [dc46866](https://github.com/rrfdth2-sys/WindStars/blob/dc46866795c4dc94284fa8eac5781b22fd6db8c4/checks/e10b/bridging/wood-bridge-visible-deck-summary.json)：精确源码 926eb52，原桥网格五条走线各 26–37 处缺失真实面、原版 HOLD（fe1d2e8）。加入可见走面、纵梁、落地桥墩及端座后，真实浏览器坡地 14 条实走通过，无腾空或误攀；10 条有接缝支撑线与 10 条刻意断缝对照通过。下一项为可复用的安装条件/受力验证，不入正式资产库、不更改 83 款口径，Android NOT RUN。
- P4 [62fd9af](https://github.com/rrfdth2-sys/WindStars/blob/62fd9af44d846b27d5efd066ae7493e675a18e0b/docs/G07_M01_IDENTITY_HOST.md)：已平移的近 M01 几何实验中，98 个实体碰撞/胶囊落点均能映射回两条真实语义 ID，共用原逻辑 L−1。原矩阵无开关结果逐字节不变；无存档访问、无正式注册。下一项仅核对实体入口前缘是否存在未重复的验证空间；B22 正式接驳/读档 NOT RUN，保持 HOLD。
- P3 172bd3c 扩验首次在夹岩坏档后的保存值断言失败，启动回安全草原本身成功。源码显示普通启动会在结束时保存安全位置；候选验收脚本 6f7cf03 改按真实逻辑核查隔离备份字节、进度和邻接存档，真实重跑中。上次两层单点冷启动通过记录保留。

### P3 连续坡面两层真实保存冷加载通过 · 2026-12-14（UTC+8）
[53605d2 真实宿主证据](https://github.com/rrfdth2-sys/WindStars/blob/53605d2ce12fc67c79e2bce8cc5170a6a09988e2/checks/mountain-volume-lab/planar-world-cold-restore-27c949a.json) 对应精确源码 27c949a。初次测试假写档时实际角色留在 L0，触发页面离开自动保存覆盖；改为在坡面落地、按常规流程保存再重新加载。实际同 XZ 上 L−1、下 L−2 分别读回各自区域身份和坐标，均无回退提示，原地表及平面实验槽哨兵未改；正常入口不开接入。TypeScript 通过；正式山体、真实用户存档及 Android 未触及。下一项：同层不同坡段实走后重启读档，以及坏档对照。

### 连续坡面接续：保留冷启动拒绝，验证矿轨局部移位对照 · 2026-12-14（UTC+8）
P3 `86ebb0f` 合同和 TypeScript 可构建，真实第一次上层平面存档记录持久化及当场识别通过；新游戏载入却回 L0（期待 L−1，测试拒绝）。保持 FAIL，正在查保存读回及坡面支撑，不关闭护栏。既有平层快照 `82dd02a` 及连续几何试走 `e8ab209` 不受此判断影响。P4 [99bfc2f 分离合同矩阵](https://github.com/rrfdth2-sys/WindStars/blob/99bfc2fa59b497c51c38d0d8b4a68ff3c7144ceb/docs/G07_M01_P3_CONTRACT_MATRIX.md) 只在平移且测试换层标识的 24 格样段通过真实 Chromium/Rapier，48 对射线物理最薄约 6.703m，最大坡 21.8%、落脚误差 6.53mm，上下胶囊分别 81/134 步无支撑丢失。新鲜远端复跑回执逐字一致。真实坐标、原高程和两个真实 L−1 标签分别被实验合同拒绝；正式接驳仍 HOLD，接续只验证隔离坐标映射及几何槽和原 ID 的区分。未改正式地图、岩壁、用户存档或 APK。

### P2 木阶可复用隔离验收合同 · 2026-12-14（UTC+8）
[7a52adb 隔离候选合同与验证器](https://github.com/rrfdth2-sys/WindStars/blob/7a52adb553a5495eec26b46cc20e7f0f400ecf6c/docs/E10B_BRIDGING_GROUNDED_QA.md)：从真实宿主压缩回执和稳定模型哈希验证原样板座标/朝向、24 个基础点及 161 地表采样、结构碰撞角色和门槛。原始遥测 14 条实走及 2224 步、10 线断缝对照均核；10 种合同变更反例均拒绝（含资源哈希、地表、朝向、门槛、正式注册表）。这是可复核的实验室站点，不入正式资产。按接续规则转验已入候选的桥件，不重复木阶、全库导入或无用视觉改造。

### P3 连续坡面双层隔离实走通过 · 2026-12-14（UTC+8）
[e8ab209 完整宿主回执](https://github.com/rrfdth2-sys/WindStars/blob/e8ab20942629ed9e743fd44972f8f552715109ce/checks/mountain-volume-lab/continuous-shell-host-af09f21.json) 为精确 af09f21：TypeScript 与纯几何用例通过，二层约 16% 连续坡、272 三角面、邻接无新台阶，真实胶囊两路通过，旧档标记不变。这一狭窄平面样板不能代替正式地图楼层和实际矿轨交汇。已接续 P3 将连续平面接入受限的开发数据入口，P4 并行检查实际 M01/M02 是否能用此窄合同而不降低隔岩、坡度和落脚误差门槛。仍未开工或发布。

### 坡地护边真实承托负控通过 · 2026-12-14（UTC+8）
P2 [9b81296 实坡回执摘要](https://github.com/rrfdth2-sys/WindStars/blob/9b81296b23ebe5a32a7f0d8639e2578570acc607/checks/e10b/bridging/grounded-fit-support-proof-eda1f54-summary.json) 与同提交 `.json.gz` 原始数据：源码 eda1f54，真实室外试片（−8,120.25），14/14、2224 步，实际自然地面起落，零离地/攀爬。正例真实支撑和构件支撑同时有；负例十线各 20 点结构断开，上端五线全缺实际支撑，下端五线土坡继续承托、未假装跌落。原 JSON SHA-256 d22545407983f8a14f2137723c88acd2d1ba3570906f4fdbe1b26d937c6d45cc。仅验证一个受控实坡场景，不批准正式素材或部署。顺接只读导出样板验收元数据/拒绝变更；P3 连续坡面宿主仍在复验，P4 正式接驳继续 HOLD。

### 新一批：双层数据输入通过，坡面与承托继续迭代 · 2026-12-14（UTC+8）
P3 [6038996 工坊数据合同与回执](https://github.com/rrfdth2-sys/WindStars/blob/6038996d1d6c2a40289f40215b707ceb2fa0d8a2/docs/MOUNTAIN_P3_AUTHORED_TRIAL.md)：精确 9fda187 TypeScript 与真实浏览器双样板成功（−5/−17m 和 −6/−18m 组分别识别，指纹分别隔离，缺数据／中途被改拒绝），原双层冷启动旧档保护继续通过，生产模式本地 Web 构建不含开发试走入口标记。已从已验收点接续下一批：独立连续高程接缝原型，不做正式坡面。P2 [c6d812b 木阶实坡回执](https://github.com/rrfdth2-sys/WindStars/blob/c6d812b62dbbea3eed225f6252c4795230c838d6/checks/e10b/bridging/grounded-fit-held-gap-c01f786.json)：（−8,120.25）实坡 14 条、2224 步均上/下自然地面，浸没/埋地约束和正例通过；移除低边接头后土坡可承托，旧检查无法识别结构断开，总体仍 HOLD。已从 eda1f54 启动分开检测结构、地表和整世界真实支撑，留存旧失败原始回执。P4 等候连续高程，P1 测完本独立生产入口。没有发版或施工正式山体。

### 持续接续：原生隔离楼层回读通过，另两线保持拒绝门禁 · 2026-12-14（UTC+8）
P3 [82dd02a 精确宿主回执](https://github.com/rrfdth2-sys/WindStars/blob/82dd02ae12af646e3fb505fccc94eecdab6d7ffa/checks/mountain-volume-lab/native-world-cold-restore-a78776c.json)（运行源 a78776c、TypeScript 通过）：同 XZ 真正走原生 WorldCore 和既有 SaveBook，L−1/L−2 分别保存、解码、两次冷启动落回原层。错误层、隔岩和两处未登记深位拒绝/复位，旧地表档和普通试走档保护值未改。默认关闭的新能力仅限隔离测试；下一批已启动通用测试数据合同、第二套合法样板与失败负控。P2 [b2a45bb 两方向坡地实测](https://github.com/rrfdth2-sys/WindStars/blob/b2a45bb919a943e216c512d8f9e6b96c880411e7/checks/e10b/bridging/grounded-qa-two-bearing-no-fit-c1a4de5.json) 每方向扫描 2,760 个位置，均无合格预筛；8 个 Rapier 近似站点亦因坡度、填高或穿地等失败。无实体安装或普遍地形结论；下一批改按实测梯度定向和检验进近长度，不盲扩网格、不降低标准。P4 继续 HOLD 在 7a3a99b，待多洞区间与连续地板真实门禁后再试；P1 隔离生产入口完成，真机需另外验收。主线、正式山体与 B22 不动。

### 接续首批：P1 已验，P2 换向复查，P3 继续双层回读 · 2026-12-14（UTC+8）
P1 [2142576 生产资源入口验收](https://github.com/rrfdth2-sys/WindStars/blob/2142576754003ea47c76735ac68ed9f2026e1978/checks/prism-bay/production-origin.json) 通过：真实 Chromium Android 资源入口读回合成旧档（约 4.6cm 落稳偏差），网页默认出生不变，触屏发一条触感消息、关闭后不发，未做真机性能或升级。无新运行时改动。P2 [08749fe 第一实坡拒绝证据](https://github.com/rrfdth2-sys/WindStars/blob/08749fe35ece5c56c0abb1169cefb8d01ef01319/checks/e10b/bridging/grounded-qa-no-fit-bd04b66.json)：固定朝向范围内没有一个站点通过保守地形预筛（0 候选，未进入实体射线或安装），不等于所有实坡不可用。接续记录拒绝类别并按实测地形有限换向搜索，不降门槛。P3 `b3177a9` 的上层实际回读测试通过，进下层后通用深度护栏把角色送回地表，依法拒绝；`a78776c` 隔离修复仅识别精准实验岩腔，正式地图回退逻辑保持，正在跑完整双层与洞外回退用例。P4 实体 HOLD 留在 7a3a99b，等待相关能力解锁。

### P4 西矿轨量化与真实岩壳负例 · 2026-12-14（UTC+8）
[7a3a99b 隔离物理报告](https://github.com/rrfdth2-sys/WindStars/blob/7a3a99b2812bd1d29d7bf9ab6078b0e8e6a944f7/docs/G07_M01_SHELL_NEGATIVE.md)：实测已拉远端复跑 7 组 Chromium/Rapier 回执逐字一致。当前原生格只保留一个洞位，叠放时两注册方向均丢失一个洞，24 个交叉格无一同时保留上下洞；单独曲线方案的最大楼面偏差 5.38cm 超过 5cm，格线高差约 11.34cm。交汇实体工程 HOLD，不把数学纵剖通过当施工许可。后续待 P3 多高度独立 ID 与连续高程表示可用时再复测；其他独立工程继续。

### 调整持续开发方式 · 2026-12-14 14:17（UTC+8）
[持续接续约定](WINDSTARS_CONTINUOUS_DEVELOPMENT.md) 已提交 `7e35e15`。批次验收、提交、存证后不等待提示词，直接接下一可执行项；单线阻塞切换其他线。例行巡查仅兜底，不重复启动已有执行者。P3 真楼层/区域/存档优先，P2 山坡落地、P4 矿区接驳隔离、P1 已完成左台基础上的真实剩余验收并行。双层洞道世界接入已形成独立试走源码；第一次 `bd2513a` TypeScript 通过，实玩展示检测发现原批处理移除有名岩壳节点，未放行；狭窄的试走专用组修正正在复跑。正式山体、六元素和雪山仍禁止提前启动，不发包、不合并主线。

### P2 护边真实回执复跑 · 2026-12-14（UTC+8）
重获可写工作区后清洁检出 e992fac，用已核原包单独重制同字节木阶 GLB、不重复入库。在有效原有静态结构角色下，[04dafcc 原始行走回执](https://github.com/rrfdth2-sys/WindStars/blob/04dafcc160f137ba3284b81ab79b2ecfff9d502c/checks/e10b/bridging/actual-stair-join-guarded-replay-e992fac.json) 验证 14/14（10 条直线、4 条斜压，1773 步），接缝 410/410 有支撑、所有线检测到 30cm 缺口负例、零离地／误爬。与断线前原文件不是同一回执，这是独立已持久化复跑。仅隔离台架；真正山坡落地、外横坡、临崖地基、安卓和正式准入不通过或 NOT RUN，维持 83 正式款。

### P3 从远端精确复跑成功 · 2026-12-14（UTC+8）
主工作区恢复可写后，清洁检出 21b67b3 实际 Chromium/Rapier 复跑并立即归档 [回执 1eeef3e](https://github.com/rrfdth2-sys/WindStars/blob/1eeef3ed6265bb58710d6c38347a72d9d2db7d94/checks/mountain-volume-lab/closed-columns-replay-21b67b3.json)；12/12 可站、双层各 97 步、旧地表复位坐标逐值相同、旧槽保护未变。澄清：原生仍将未登记试块识别为 L0，新洞与正式存档、入口水域、6591全段回归仍 NOT RUN；正式地图没改。

### 重连后的 P2/P3 源码保全 · 2026-12-14（UTC+8）
云执行端重连中断了两项隔离测试的原始回执入库；重连快照未找到最新工作目录，旧原始回执恢复 UNKNOWN。P2 [e992fac 护边源码](https://github.com/rrfdth2-sys/WindStars/blob/e992fac7a184f3bb2036044d9712c7dd789df8c/docs/E10B_BRIDGING_STAIR_JOIN.md)：断线前采用实际可见网格加已有静态结构角色，观察两组 14/14；默认攀爬护边的四条斜压路线失败；重连后源码语法过，真实回执需重新生成，正式准入仍 HOLD。P3 [779a76c 封闭干洞列源码](https://github.com/rrfdth2-sys/WindStars/blob/779a76c467e8a932a75527fbae2ec2e6e98a3118/docs/MOUNTAIN_P3_CLOSED_COLUMNS_LAB.md)：隔离原型不拦截浏览器响应；断线前观察生成 26 列/296 三角、两低振幅试片各走 97 步，原生楼层仍 L0，旧档复跑未保全 UNKNOWN。两线分别从 Git 恢复，不改正式地图、主线或 APK。

### P4 西矿轨平顺纵剖门禁 · 2026-12-14（UTC+8）
[7767426 独立纵剖](https://github.com/rrfdth2-sys/WindStars/blob/77674263775af8a8e32e6a8af8f0a9d783aa8754/docs/G07_M01_SMOOTH_PROFILE.md)：平滑候选保留四锚、5m 平台及旧区域 ID；541 个点与解析复算最大坡 21.900%，整断面名义最薄隔岩 6.702m。给定非实测误差后仅 6.520m（高于 6.50m 约 2cm）、21.950%，扩大误差反例继续 HOLD；8 项静态测试通过。实际岩壳、自然地面、旧档和新通行 NOT RUN，西矿轨旧岩墙未动，不能作为开工凭据。

### P4 第一贯通线完整交叉断面候选 · 2026-12-14（UTC+8）
[484b890 M01/M02 候选](https://github.com/rrfdth2-sys/WindStars/blob/484b890adde517c8659367345428be3400743f6f/docs/G07_M01_SECTION_CANDIDATE.md)：原几何中心线 3.524m 非整断面；6×4m 名义重叠面实际计算最差 2.627m。仅改 M01 高程，不动 XZ 和旧锚，保留老矿道前 5m 平段，断面试算隔岩最小 6.854m（门槛 6.5）、最大坡 21.882%（门槛 22%）、蕨林斜井投影横距 15m（门槛 9m）。降低坡峰和增加入口平段各有独立失败反例；新鲜远端检出四项几何测试 PASS。真实岩壳、平顺过渡、通行、存档 NOT RUN；B22 西矿轨原墙仍在，正式接驳 HOLD。

### P3 同 XZ 双层隔离适配实测 · 2026-12-14（UTC+8）
[8419488 试验报告](https://github.com/rrfdth2-sys/WindStars/blob/84194880305f7c965707a810238fc8eff512ec5d/docs/MOUNTAIN_P3_RECOVERY.md)：仅测试响应注入临时双层适配，原游戏定位与 Rapier 在同一水平坐标分别正确识别 L−1/L−2、−5/−17m 两个地板，两个登记顺序各 18/18 可站，实测两层均 5m 头空、7m 实体隔层阻挡；6m 隔层负例拒绝，旧档哨兵未改。原生 Forge/地图仍未修，同 XZ 正式生产仍 HOLD；下一步对原生列区间并集、邻接岩壳、出入口、水域和原位存读分别验证，完整 6,591 步与真机 NOT RUN。

### 清理磁盘并恢复开发 · 2026-12-14（UTC+8）
[清理与续跑报告](WINDSTARS_CLEANUP_2026-12-14.md)（c5260d3）：可用空间 4.58→7.39 GB，实际释放 2,803,773,440 B，只移除 11 套可再生重复依赖和 3 个字节相同的 E10 重跑缓存。原始档、独有改动、签名存档、B22、Git 与物理证据保留；四条依赖解析、P1 TypeScript、P4 五项静态测试通过，未全量重建。P1 左装卸台 `4101c4b` 完成隔离回归（3,723 步）；P2 `31ecee8` 贴边留 HOLD；P3 `8cd2643` 室外阶与贴壁样段仅隔离验收，同 XZ 未通过；P4 `9e4ac28` 1,041 步证实旧西廊不是新接驳。P2/P3/P4 已续做护边、同 XZ 隔离、多层线路断面复算；不合并、不重发 B22、不挖正式山体。

### 自检后的第一批远端证据 · 2026-12-14（UTC+8）
P3 [50454bf 横坡与叠洞负例](https://github.com/rrfdth2-sys/WindStars/blob/50454bfb81afe6ce21fc7d78569f822e6fb0689b/docs/MOUNTAIN_P3_RECOVERY.md)：局部整坡后 36/36 可站，抽验最大外侧落差 2.035→0.055m。上下相隔 12m、同投影洞道交换注册顺序，仍只第一条有地板及正确楼层；另一层累计 6 个预期落点缺失，禁止正式叠洞。P4 [acc4aac 预算与端点](https://github.com/rrfdth2-sys/WindStars/blob/acc4aac5b585a4573511f2717ea88a501f024c20/docs/G07_RECOVERY_GATES.md)：5 个静态测试通过，9 套超预算里 7 套只裁不承重的次要装饰回到上限，2 套仍扣留。C01/C18/C19/M04 候选坐标静态通过；C13/C15/E04 暂不放行，M01/M02 交会名义岩厚 3.524m 低于 6.5m，未建新接驳。工作中发现旧快照缺贴图解码生成文件，已找回既有文件而未重导素材。旧工坊 WIP 的 11 个路径与远端验证版字节不一致，不能判定等价；已独立留存，不合入。main/develop 均核对为 f5043d1，本次未写。

### 自检和并行恢复 · 2026-12-14 13:16（UTC+8）
[完整自检](WINDSTARS_RECOVERY_2026-12-14.md) 已提交 b1f234e。上一轮有效总账 33e3d66 后无常驻任务；新连接恢复旧本地快照，不能把缺失缓存当作远端成果丢失。已验证并恢复原 B22 安全版本底线（B20/B21 禁用，下一版本至少 23），不重发。旧 S3-E 6 个已跟踪、5 个未跟踪文件已保留在独立备份，是否已有等价实现和不可见快照中是否有本地独有工作仍待核，不混入恢复分支。P1 左台、P2 结构接缝、P3 隔离山体、P4 G07 几何/预算从各自锁定 HEAD 并行推进，独立提交、正式地图和主线不动。

### E10-B 山地结构候选：Castle 与 Bridging 技术入库 · 2026-12-14（UTC+8）
Castle 原包许可证与哈希已核；[独立 M31 5852c71](https://github.com/rrfdth2-sys/WindStars/blob/5852c71212ce1f4f36a9f6dfdb8125ee955e9a87/docs/E10B_M31_CASTLE_COMPLETION.md) 76/76 技术入库，分 11+65；重导零写入。直桥在正确方向贴缝时有支撑，横向余量仅 0.20 m，20 mm 接缝已有支撑缺口；拱门和窄原尺石阶挡角色胶囊，两种岩石实景外观不合自然坡面。Bridging 已核原发布页与 ZIP 字节相同；[独立分支 19b48e6](https://github.com/rrfdth2-sys/WindStars/blob/19b48e68128bb20bddab4640831a1856115f6ef4/docs/E10B_BRIDGING_STRUCTURAL_INTAKE.md) 五件拆分、UV/PBR 适配、E10-B 初次入库 5/5，重复导入 0 写入。五件实景隔离碰撞检查，木阶带两端临时实体平台实走上下 51/50 步；石桥碰撞对位有 26 处超差，木桥中心有开孔。先以木阶做独立接缝/临边/山坡落地测试，修复或更换桥件再做桥墩及接缝试验。正式准入仍为 83；两分支未合并，不进正式地图、核心或 B22。


### B22 矿厅岩顶真支护，已私发 · 2026-12-14（UTC+8）
折光大矿厅右侧顶梁通过三块按岩形拟合的垫木撑住洞顶、两根粗柱落石基；左侧装卸台不改。锁定 [409a05e 运行时](https://github.com/rrfdth2-sys/WindStars/commit/409a05ed1d5295533b821219c5df2109cbb62515) 和 [4b636ce 侧飞/验收记录](https://github.com/rrfdth2-sys/WindStars/commit/4b636ce108f1f8f1c4d8f3f10880e16dfe660dc3)。全新两路试走 3,723/9,156 步；梁下净开口 3.895 m，新增一个固定网格碰撞，飞行可撞梁并退离，保留旧落脚、地面向导、水域和 B19 触感。B19→B22 独立热更新与两次冷读在同一 Android 资产 origin 的 Chromium 重演通过，原档/通过路线/内容配置保留；非 Android 安装或真机测试。B22 13,528,520 B，正式包名 art.windstars.realm.release、vc22、同 B19 发布证书，SHA-256 `16186e9efc4a49c3e3473a98976c500ae94ba75df8c42044c4b5c08ac2b97809`；B20/21 不外发，下一版本至少 23。未合并主线；旧档迁移仅在已有 B19 正式线可按相同身份覆盖。
G07 最终录像证据 [12 秒游戏加速预览回执](https://github.com/rrfdth2-sys/WindStars/blob/a6e7134eca872bd8e357a9abcea0a4e16df8a13b/checks/mountain-volume-lab/timelapse-receipt.json)，成片已私发。未施工正式山体。


### 山体施工前专项：隔离试验、四锚点及矿厅支护修正 · 2026-12-14（UTC+8）
保留 C06/B19。G07 v2.3 36 套、22 节点、34 连接和四矿区接口的原件已归档；[正式施工门禁方案](https://github.com/rrfdth2-sys/WindStars/blob/174a38bac53ab9fcf266a31ee341d40f0c706e2a/docs/G07_MOUNTAIN_CONSTRUCTION_PLAN.md) 定案为仅做准备，不开工。隔离山体 5bacf6b 实际 WebGL/Rapier 6,591 步，L0/L−1/L−2 往返和五处恢复通过；室外实体台阶、真实贴壁悬挑、同一 XZ 叠洞及一处外侧横坡未验收。四锚点 941ece3 实走 3,822 步、100 点可站可恢复；西南点实际属折光大矿厅，东点距矿梯下站约 3.45m，两西接缝应保留双方旧存档 ID。M29 素材 f2d695e 正式仍为 83；取得合法枕木轨道候选，未准入。
矿厅右侧候选 1aeffe5 的落地木柱已验证，但用户明确横梁应撑住上方岩体而不是只托住旧木架；该候选不发行。下一修正按岩顶→顶梁→粗柱→石基的真实可见承托链实施，左侧矿车台与右支护分别处理。B19 仍是已发送基线，B20/B21 为撤回的预留编号，不复用。正式山体、元素和雪山 DLC 未动。

### G07 v2.3 新旧矿区贯通设计复核 · 2026-12-14（UTC+8）
用户要求保留山体内外路线、未来新矿区与现有矿区贯通，作为工坊跨区域连续空间能力。实际读取 WindStars-G07-VolumetricMountain (4).zip，27193 B，SHA256 edab554dbd34d974df1682969059f49c910f3465214be27101ae939e03172c43，8文件 CRC PASS。22节点34边（19内部、11外部/洞口、4矿区），36配方178实例，13 ways+21 passages，2未来接口。实际核对B18候选src/cartography/world.json的27要素：4接驳锚点均为原feature真实端/折点（ore-line西/东、miners-loop西南、vault-link西端）。M01主矿道137m、M02废弃支路193m、M03深层暗河362m、M04东返程233m，合计925m水平投影长；逐段最大坡比14.59%、20.17%、43.75%、16.43%，各在自身声明上限内，M03水路/跨层实际水场及碰撞未验。M04终点距声明N-DEEP-BASE 36m，需与C18真实接驳而非直接声称节点重合；此前C01首尾各81.49m反向、C13末端32m、C18起端36m、C19末端44m偏差仍在。无向规划图连通、环路秩13，六桥接边、四割点（新矿区节点为叶，另有外部叶），未合并旧矿区原路网，不能以该图证明端点或任一路断开后仍通行；旧ore-line西/东及loop锚点原路确连通，跨区冗余尚需真实路网与实走验证。M01 21m与M03岩壳/水域避让为设计声明，非现场测量。作者validator只读withinContract、layout检查21 passages非13 ways、旧28款fixture；未重算全端点/真实坡度/岩壳/碰撞。实际最新注册表83（68+15）与Python逐件复算36配方，27 exactTriangles不符、9超限，其中新废弃矿车岔道1808>1380；柱/木架的solid-offpath及铺石floor-decor不能充当可承托结构。设计阶段接收，暂冻G07设计规模，建议Dot基于实际B18/后续稳定底座及原Forge进行跨区接驳勘测、独立短样片与旧路/水/档回归，先补端点/预算/支撑，不提前挖正式925m路线。保留2扩展接口（东北山脉、西侧深渊），不另造引擎、不启动六元素/雪山；矿区精修及结构资源门禁保持。本轮实际ZIP读取、图论/长度/坡度/预算计算及远端原地图核对；未重跑来稿validator、真实游戏或Android，不派发/合并/发布。


### G07 v2.1 可施工性复核 · 2026-12-14（UTC+8）
实际收到 WindStars-G07-VolumetricMountain (2).zip，21000 B，SHA256 d23255d9b6dd1c0d9ee2a79cdba69134ac5022306045a59b4cf30f8f8680658f，8文件CRC PASS。Python/NetworkX独立核验原JSON：12节点19边、8独立环路、0桥接边/0割点，新增C14绕过岩柱大厅，任一节点删除后其余规划图连通（无向假设，不等于物理通行）。保留28配方138实例/6拓扑母版；新增02结构化兼容配置，16 passages+3 ways，19条waypoints与02相应points一致。逐段水平坡比独立复算，东口19.375%、南口35.0%（说明称31.5%，已到T2上限）；18条非升降梯实际最大坡比均未超各自声明与分级上限，但C13竖直升降梯的0坡度是独立交通类型而非步行坡度；C13上端与高层节点相距32m，C18深部起点相距36m，C19南出口相距44m，仍缺实际连接；C15一级通道宽4m而T1标准6m，C17声明上限46%高于T3的45%（实际21.43%），部分跨层way未有实体承托证据。原01纵剖样例仍只有4条通道且保留旧超坡入口。作者validator读自报withinContract而非重算坡度及端点，只将16 passages合并旧world校验，未校验3 ways；02兼容配置非已通过原生Forge schema2编译（原Route使用kind/title/nodes，现为kind=way/points）。按本轮实际远端E10-B bc06ed5375e35076e8a28cced211bed278af33df（68+15=83）注册表面数和Python逐件复算，21/28 exactTriangles仍不符、6/28超上限，与v2相同；作者明确仍用28款旧fixture，不能称最新正式表。分类50 decor/83 solid_structure/5 walkable_traffic核实；5个铺装全部solid=false且不等于承托批准，RockPath_Square_Small_2仅干L0 floor-decor，不作楼板/桥面。设计拓扑冻结、02适配草案有条件接收；建议Gemini停止重复整包设计，将最新83款真实注册表及三端点/坡度/宽度差交Dot统一Forge适配，旧01更新或明确废弃，先隔离实测中腹分叉—上层连接—外路—返程。未改正式山体，资源和矿区门禁保持，六元素/雪山暂缓。此次实际ZIP读取、独立图论/几何/预算复算和远端注册表核对；未运行作者validator、Forge真实宿主或Android，未派发/合并/发布。


### B19 触感已私发与矿厅支撑反馈 · 2026-12-14 11:09（UTC+8）
- B19 触感源码 `feature/c06-mobile-haptics@e5cead861578319b20fa98b5e6c0c572146c9b8f`，已私发 `Sentinel_e08e9e035b9081918ec3b8729657037f`。实际 APK 13,528,520 B，SHA-256 `b83328ab243d6943f364872245a9475ea12d7072bb92eb3503ce80f2835ee5fe`，art.windstars.realm.release，vc19，同证书，v2/v3 和 16 KiB 对齐。只新增三种触感及独立本次游戏开关，遵循系统触感，无新增权限和存档持久化。确切 APK 资源模拟反馈消息、关闭行为及 B18→B19 保档通过，未进行真实手机震感/安装。下一可发行版 ≥20。
- 用户实景指出折光大矿厅 L-1 左矿车平台与右木架缺可信承托，已定位原有 loading-bay 和 entry-collar，独立准备贴原岩壁斜托和连接，保护原通行/存档/石龛及碰撞。该修补不在 B19。G07 新设计保留，不借此次矿厅反馈启动正式山体。

### G07 v2.0 多分叉立体交通复核 · 2026-12-14（UTC+8）
用户要求增加分叉、路口与跨层回环。实际收到 WindStars-G07-VolumetricMountain (1).zip，18887 B，SHA256 653290a4e3a8142a14a1d38961524489e7cd1f88ec9abbd9cf50089746b6a97e，7文件 CRC PASS。独立 Python/NetworkX 对原v1与v2 JSON复算：7节点7边→12节点18边；无向规划图连通，独立环路秩1→7，桥接边4→0，割点3→1（N-HALL-PILLAR岩柱大厅仍是全网关键割点），各节点度2–5、5个外部出口标签、五级交通、6拓扑母版、2规划立体跨越、28配方138实例，26示例景观+4实际通道声明=132要素。图论结果假定所有边双向可用，不代表隐藏/单向/水路/升降梯或物理通行已验。正向保留新版拓扑，不再重复扩大规划数量；应增加绕开岩柱大厅的独立上下层连接，并使实际坐标、通道及拓扑ID一一对应。原包实际仅东入口、南水门、Y=-12直线所谓中腹环道、-12→54升降梯；18规划边未形成实景路网，东口29.5/58=50.86%、南口28/52=53.85%超过总48%及T1/T2上限22/35%；东口规划边16%、升降梯规划24→54与样例不一致。T1上层悬桥接驳宽4m而标准6m，T3外部石阶坡度46%超过45%，悬崖观景塔配方55%超过报告48%，antiBottleneckRule写3处立交但实际仅2项。脚本仅检查整体声明及度数/字段，不检查完整连通、割点、分级坡度/实际几何或空间体积。按最新E10-B HEAD bc06ed5375e35076e8a28cced211bed278af33df（83款）与E09正式面数复算，21/28 exactTriangles不符、6/28超上限，原28款旧fixture仍未更新；尤其井台1868>1735、嵌岩住宅1790>1532、深工坊1660>1426、东洞口2110>1969、返程口1582>1443、山顶井亭2504>2008。岩壳32%/6m隔层及流式裁剪仅设计字段，未实际测。设计拓扑阶段通过、施工蓝图暂不放行；下一轮优先修真实注册表预算、坐标连线、分级坡度、双向/安全返程、割点绕行及现有Forge真实小规模隔离验证，不做整山施工，不另建生成器、不放宽门禁、不开发六元素/雪山。此轮实际核对ZIP、原/新版JSON、现有注册表及独立图论/坡度/面数计算；未重跑作者旧fixture验证器、真实宿主或Android，未派发/合并/发布。


### B18 已验签私发；P0–P4 验收断点 · 2026-12-14 11:04（UTC+8）
- **B18 已交付**（Dot 消息 Sentinel_f31b220ca734819189050a44dad96809）：`feature/android-release-b18-candidate@b67f5105cf502a833b615679e5329d5ab896f622`，tree 2e44541d33462af785b0adda48370803ef53d3dc。实际 APK 13,524,424 B，SHA-256 `7ba8e9cd9b15f336059821098b09e62e19807ac9d132918686527ff6c6b012e5`，art.windstars.realm.release / versionCode 18，B14/B16/B17 同证书、v2/v3 及 16 KiB 对齐，DEX/权限不变，33 份生产 Web 资源。B17→B18 确切 APK 资源同源三次 Chromium 冷起，保留旧进度、设置、扩展与备份，星图目标/清除/显示开关通过。Android 真机覆盖尚无回报。下一可发行版 ≥19。B18 **不含手机触感**。
- P0 C06 动作完成，运行时 a560ffce1c000a76abc3cde1420c6fc8b9aa87a7，证据 751c45c1d0cbb4a54691bd21b7b76933bdc519f6，实际键盘、触控、20 项宿主检查、探索/交通/游泳/攀爬验收；8.93 秒游戏实录已私发。保持四段与拖尾，新增长按蓄力、下落攻击和收势。新角色自制 GLB 按独立生成两次一致更新旧指纹，仅改该记录，未放宽发行审核。
- P1 联合了已验 G05 灯龛/检修角及铜矿样 c0ec8f829f1065cc740636b8f5f0cb91263e732a，仅增四份按需资源约 14 KB，旧通路/碰撞不改。联合干线 3723 步、栖灯谷 9147 步、两个水域循环通过，休息角尚未找到不占旧通行的可靠支承。
- P2 M27 cf078840… 七候选五超门槛两实景不符；M28 bc06ed5375e35076e8a28cced211bed278af33df 既有简化没有合格结果，累计仍 83。后续优先可用低面数残岩等独立来源，不凑数。
- P3 3e9b6b3857e353e8027bd01843326d69fc180dff 真实 2496 步和 55/55 接缝站立点通过，限定 L0 有地基木栈道接山路；G06 预算校准 6e0f25f6685e3a5c359f4c1ff11fb624b463381e。正式山体未变，露天石阶、悬挑和 4.4m 洞口还需隔离验证。G07 上游设计记录保留，不直接施工。
- P4 bf3fa5e47dc5c06e7a3404a92984162c0180f023 为只读补丁审计；长奖励 ID、旧镜像失败和只读诊断可拆分审查，多标签覆盖、双重故障备份回滚、`damaged.N` / `meta.held` 未集成。用户 11:03 新请求触感，单独走按键/动作联动及 Android 入口门禁，不改存档架构。

### G07 全山体立体空间设计接收与复核 · 2026-12-14（UTC+8）
用户明确将整座山（包括中腹、高层内部）作为立体探索空间，洞穴→复合山体→更多地貌的生产验证用于沉淀可复用工坊能力，不另造引擎。实际收到 WindStars-G07-VolumetricMountain.zip，16159 B，SHA256 371777f07160fa4699e50544b552a3e16b98f865440f30bffa267187fe561388，7文件 CRC PASS。核对原JSON与脚本：4空间层、7拓扑节点/7规划边、22配方107模型实例、7素材需求（P0 4/P1 2/P2 1），21示例景观+3通道共105声明。作者以旧28项注册表/27旧要素报告合同PASS，liveHostRender NOT RUN；管理AI本轮未重跑依赖旧fixture的Node校验器，仅实际阅读及独立Python复算。最新E10-B cf078840165d062dfb6202b586c801a8a6f4e41e 实际68增量+15旧=83，按真实面数逐件求和16/22 exactTriangles不符、6/22超声明maxTriangles（升降井站1868>1735、嵌岩住宅1790>1532、深工坊1660>1426、东洞口2110>1969、返程口1582>1443、山顶井亭2504>2008）；G07所用扩展资产的层/比例/solid布尔与当前基本登记无冲突，不代表现场用途/承重许可。作者脚本仅查岩壳字段>=5.5、净空数组长度、maxSlope<=.58、素材与面数及layout合同，不实际测32%镂空率、6m隔墙、真实净空/通行、图连通或32x24x32流式加载。示例只3条portal/tunnel/lift，东口坡比29.5/58=50.86%，超过自定48%及该规划边18%，所谓中腹环道在Y=-12且直线，无闭环；升降梯由-12至54与规划24至54不一致，未示西崖洞口/登顶/安全返程实路。7节点7边只有低层单回路，高层升降梯为关键桥接边，未落实垂直双路。岩壳、遮挡、裁剪、流式加载、局部增量均为设计约束，非已实装。设计有条件接收，优先将G06/G07修成真实注册表+真实勘测+可计算拓扑/坡度预算，先隔离验证一段中腹洞厅→高层洞厅→外部栈道与独立返程；保留现有Forge、现有材质/水域/存档/交通，不用装饰柱或木板堆承托，正式山体施工待矿区验收与资源结构充足；不重复S5-A、不提前雪山/六元素。此轮未合并、未派发、未运行游戏或原作者validator。


### Dot 实际接管 · 2026-12-14 10:51（UTC+8）
用户已在 Dot 对话授权按 P0–P4 增量接管；不重复 S5-A，不重构工坊，不启动六元素/雪山，不合并主线。
- P0 C06 远端 HEAD f7635dda183cbbed9232e46cc14819f070ce74b3。原两提交保留剑体/挂点、四段挥剑和拖尾；与 B17 共祖 daaee989d6cc3ce28cec3051dd8aa529257c35e4，原 HEAD 临时合并无冲突。继续下落攻击、主动蓄力、动作衔接及真实游戏和探索回归。新动作未验收。
- P1 G05 6bbcfc861679814e04613b55c53cfdba6c6fa7fc；P2 E10-B M26 504e77b48a77e8204d560102a6ae4a74516189cb，累计 83；原验收保留，矿区与素材增量另验，100/200 不当配额。
- P3 隔离山地试验 5c6a6daca1ae8fbb85d3c82331b5d1cc3ee622fb，准备清单 51db8ec69ccaa04f05b0b3f09efc9490bba2791e。既有木/石桥、平地木屋和室内梯不等于通过露天石阶或悬挑；G06 另核预算、坡度与洞口，不用原坐标施工，正式山体仍暂停。
- P4 实审两个原 ZIP 并做小步适配，不覆盖完整文件、不加入未经单审的新持久化结构。
- **B17 已私发**：实际签发消息 Sentinel_652d8682ae148191a3b6c9bda07a40a4，重验成品 SHA-256 47067095f0d57e45f14f17cf05815f5f1abf81ced708e9788131f5a64b1a2c18；art.windstars.realm.release，vc17，v2/v3 与 16 KiB 对齐，证书 1bf07bcb9a4d56968f89082c5dd29bb1390bad86a9e66c6fe10f38c3244c3393 与 B14/B16 相同。B16→B17 确切原生资产域的合成旧档冷启模拟通过，Android 系统/真机覆盖 B17 未回报。正式下一版本 ≥18，包名、签名和存档协议保持；密钥和真实用户档永不入库。

### 用户决定：Codex额度耗尽，剩余工程统一由Dot接管 · 2026-12-14（UTC+8）
以现有分支和真实交付为恢复点，不重做、不覆盖新旧基线，不因换执行者新建平行系统。优先完成角色C06：HEAD f7635dda183cbbed9232e46cc14819f070ce74b3 已接原骨骼/足IK、重画剑及腰扣、持握收纳、四段全身动作和剑端点拖尾；开发记录模型审计及9项动作测试通过，真实实景质量仍待验；下一步下落攻击/蓄力技、触控及探索/飞行/游泳/交通/存档回归，独立分支先验后发行。E10-B HEAD 504e77b48a77e8204d560102a6ae4a74516189cb 实际68+旧15=83/531，M26三小型残墙/碎石仅封闭不可达干L0布景，100/200为生产目标非放行配额。复用既有成熟批处理及共享缓存。G05 HEAD 6bbcfc861679814e04613b55c53cfdba6c6fa7fc：灯龛和检修角实际局部验收通过，3723干路步、6旧脚点冷启约1mm，铜条121地面/9高位负点与旧一致；新增2文件5385B，未合入APK，其它20套未测。结构实验HEAD 5c6a6daca1ae8fbb85d3c82331b5d1cc3ee622fb：既有原生木桥/石桥各87/87可站，完整两桥+开门入屋+返程2732物理步，存档恢复≤0.013m，冷启0.0002m，原生室内木阶独立通过；未证室外石阶/悬挑/长跨/真机或外部素材承重。山地准备51db8ec…不变；G06实际原件7文件CRC及SHA核对符合已有审计，设计条件通过，14/22按最新注册表原始面数超配方预算，原蓝图坡度/洞口净空需重新核算；优先补类别/支承，不直接应用坐标。C04-R1保留已有成果，新增持久化及跨标签冲突风险须单独审核，禁止覆盖最新版main等文件。S5-A已完成不重复；V2真实挂载后续专项，六元素/雪山暂缓。用户要求接管，给Dot单一恢复指令：读取总账、实际分支HEAD及未完成证据，优先C06和实景验收，继续矿区/素材批产、按条件准备山体，阶段增量验收后沿B14/B16同app ID/证书且版号高于实际已交付最高版本；B17成品仍需核对签发回执，不猜测或复用已用版号。此次仅核对远端、G06实际原件及写总账，未直接派发Dot、未合并/签名/实机执行。
 
### 用户指示：剩余工程由 Dot 接管 · 2026-12-14（UTC+8）
用户表示原执行侧 context/额度耗完，剩余工程转由 Dot 继续。恢复既有分支与实际成果，避免重做；本条为交接记录，不代表已向 Dot 发送消息或授权无条件合并。
本次远端复核：C06 HEAD f7635dda183cbbed9232e46cc14819f070ce74b3，已修正实际剑体、腰挂/手掌/归位，原角色骨骼与足IK上四段全身动作，24点击只结算4段、240ms单次缓存、剑端轨迹拖尾，开发日志9项PASS，待实拍、下落攻击、主动蓄力技及全游戏回归，不重做武器/状态机。G05 HEAD 6bbcfc861679814e04613b55c53cfdba6c6fa7fc，灯龛与检修角实际两场景验收：3723物理帧、6旧脚点、约1mm隔离冷启，灯体离壁12mm、最低净空3.278m，121地面+9高位样本不变、无新增碰撞/灯，铜条两个文件5385B；未全图/Android/联合发布。E10-B HEAD 504e77b48a77e8204d560102a6ae4a74516189cb，M25累计80、M26累计83（68增量+旧15），本批10技验/3准入，仅干L0封闭不可达缩比残墙碎石布景，非通行/承重/防坠；不强迫100/200配额，按实际用途和工艺批产。山地结构实验 HEAD 5c6a6daca1ae8fbb85d3c82331b5d1cc3ee622fb，既有timber/stone两桥各87/87站立探针、栏杆/4柱命中，原木屋阶梯三回环、平地木屋真实开门入内，全路线2732固定步、恢复最大0.013m、冷启0.0002m；不含室外石阶、悬崖贴壁悬挑、动态载荷、真机。G06原ZIP已检、设计条件通过，最新总账已有预算与蓝图问题；用户要求先备料，未授权正式山体施工。
交接优先：1.从C06现有断点继续武器实拍、下落攻击/蓄力技及探索回归；2.G05现有矿区继续精修、统一工坊与成熟素材，逐批合立验证；3.C04/R1增量修复按最新源码移植并验存档，新增持久化键/held元数据方案不得未经批准上线；4.E10-B继续批产和山地资源/结构独立验证，吸收G06设计而非原坐标，纠正预算、坡度、素材用途与层级。S5-A已完成，V2真实运行时另行授权。雪山、六元素、正式山体施工继续暂停。B16稳定发行记录与B17现有候选先查实际签名/源码/回执；后续在同一应用ID art.windstars.realm.release 和同一证书、严格增版号，达到完整门禁再交付；不覆盖原档、不换签名、不擅自合并主线。
本轮实际检查G06 ZIP字节/CRC与文件内容、远端开发记录，未独立执行游戏测试或派发Dot任务。保留用户转发交接的方式。
 
### G06 山地设计交付复核 · 2026-12-14（UTC+8）
实际收到 WindStars-G06-MountainDesign.zip，16029 B，SHA256 15e15f748038b4bce46c96085ef6c208cd27c5ce65721608979e70edef5e1698，7文件 CRC PASS。4地表海拔带、4内部空间、5交通类型、22景观配方/94模型实例、10素材缺口（P0 4/P1 4/P2 2）、5雪山迁移规则。管理AI在隔离目录安全解包原G03-R2、G06，按原脚本期望路径布置G03自带28项示例注册表与旧world快照，实际运行Node校验exit0、60新增示例要素/0合同错误、liveHostRender NOT RUN；非真实当前宿主。独立复算发现原样本11/22配方实际模型三角面合计超各自声明预算；对照最新E10-B HEAD 504e77b48a77e8204d560102a6ae4a74516189cb（68增量+15旧=83批准）和E09当前三角面字段，14/22超预算，例如山顶废弃神殿12264>3400、古拱11249>2650；这只是原注册表面数合计，不是运行时LOD/全场景渲染测量。原validator仅查预算字段正值，不求和；只编译portal/tunnel及模型，忽略盘山way，不能证明立体交通贯通。蓝图盘山两段水平坡比24.4%/55.5%超过22%自定上限，portal约52.7%，示例洞口/隧道宽4m而规划4.4m，贯山86m与概念48m不一致，13组示例景观没有实际连接栈道、吊桥、石阶或山顶。需用真实山体勘测、现有Forge路线/岩壳/支撑与角色通行门禁纠正，不直接使用绝对坐标；L+1/L+2层与海拔不得等同，木板堆/庭院栏/装饰石墙不作桥面、防坠或承重，山体内部需实际岩壳、水域、出口净空和返程。最新M25注册表新增L0 rubble_half、wall_broken、wall_half_endcap_sloped等floor-decor，只能按批准用途布景，部分遗迹外观缺口已缓解；10项suggestedKey为需求名非已存在模型，按真实源库存/授权匹配，不造假ID。保留设计意图、四段空间及内部四区，G06设计条件通过；要求Gemini仅修正预算、蓝图/注册表及设计参数，结构验证交现有技术线；不另建生成器、不动正式山体、不启动雪山DLC或六元素，不将雪山迁移称零成本。已见feature/c06-character-actions f7635dda183cbbed9232e46cc14819f070ce74b3与feature/mountain-structure-lab 5c6a6daca1ae8fbb85d3c82331b5d1cc3ee622fb，尚未复验具体成果，不能认定完成。本轮仅审G06实际原件、静态复跑及注册表核对，未实景运行、派发、合并或发布。
 
### M24、G05 矿区首批、山地准备及 C06 需求 · 2026-12-14（UTC+8）
E10-B HEAD 3405067c28d2b9a53ffdd9c3a3ef317dc55b98db：实际注册表63增量+15旧=78/531；M24 14种去重复几何均经一次工坊/游戏双区检查（开发记录79.307s），6准入，8保留；L0扁叶草、长须草、岩脊小石，L-1短凳/残损桌/布台器皿仅封闭不可达龛静态无碰撞，非坐立/攀爬功能；13文件1086903B、复用128对象，正式地图新增引用0，Token未计量。M23已72。 
G05接入HEAD 1c50a3c60d758f03fa4e0da6ed027d442816c474，原22套设计JSON已存docs/g05-source，候选灯龛/检修角采用已有灯托/旧岩壁及高横架，铜条转90°获得合法支承；仅新增Copper_Bar（干L-1、比例1、无碰撞），拒绝占道箱/木堆。TypeScript/静态门禁开发记录通过，真实游戏及正式APK未验；其余景观未测。B17 APK仅文件库有成品，未见对应完整签发记录。
山地准备HEAD 51db8ec69ccaa04f05b0b3f09efc9490bba2791e：用户明确先素材与技术储备再改造现有裸露山体，内外洞厅/房屋/山腰聚落/盘山路/木栈道/石阶/残垣遗迹，为雪山奠基。正式山体不施工，无坐标，现有Forge结构用于独立验证；78款中外部可承托桥/栈/梯素材0，庭院栏/薄板/静态装饰不可替代防坠/承托。按必要资源及结构实测齐备、矿区精修通过后才开工，累计数量不是放行门槛。C05/G06建议任务，未见交付。
用户反馈当前人物挥剑动作不合常理、剑未显示；建议Codex C06独立分支，首先查真实模型/骨骼挂点/状态机与剑生成持握，再设计3–4段连贯单手剑、下落攻击、主动剑技，真实触控/地面/水/飞行/交通回归；保留探索与存档，不提前六元素或复杂敌人装备经济，不重做引擎。当前未见新角色专项远端提交，不等于未执行。
C04-R1 实际ZIP39534B SHA256 f91cc6bc95a995080bb67c7c57ac0cab6e89b4a79e7793f70396c6aaeb2c34e9，CRC通过；本轮读取作者C04_R1_REPORT.md与static-checks.txt：三模块及两新测试，作者报告11+7新增测试及旧59通过；保留坏主档及好备份、诊断并用户确认停用损坏扩展、首次写失败导出。新增持久化damaged.N与IndexedDB meta.held需单独批准，存在配额、老版清理、停用后位置、非原子跨标签写和双标签试载竞争风险；真实main/完整构建/Android NOT RUN。本轮未独立重跑R1测试、不予正式集成放行，不改协议或存储。S5-A已完成，V2运行时独立后续专项。仅复核远端、实际R1 ZIP/报告及更新总账，未派发、合并或发布。
 
### G05 环境叙事与美术配方接收复核 · 2026-12-14（UTC+8）
实际收到 WindStars-G05-EnvironmentalDesign.zip，16580 B，SHA256 e716d480bca8a03103a76917d6dd036fd1f52a9f6cf17798fad041722a9aecdd，9文件 CRC PASS。22套景观、92项相对模型布置、6区域美术规则、5环境导航通道、5组素材需求；原标18套ready/4套hybrid只是设计标签。三个示例分别5/5/4套、22/22/18模型实例。管理AI在隔离目录安全解包实际G03-R2/G04/G05，按脚本要求重排G03 fixture；Node22.16.0原fixture及换入真实旧B12 E09/world（仍使用R2的13项样本E10表）两轮3/3 PASS。脚本只实例化模型并调用旧G03适配器的layout合同；不实际验证baseTemplateConfig/navigationWays/atmosphere/美术规则、支撑净空/碰撞/水域/灯光或正式Forge宿主，真实渲染NOT RUN。最新E10-B远端565142f1b326bceff3dda361aea49b766c236dcd 实际增量表57行+旧15=72款，G05用28款旧基线，旧表不能作为最新准入凭证。现有Forge Project schema2及Route(title/kind/nodes)与G05自定义project_recipe.1/navigationWays(points)不同，需薄适配，不另建引擎。重点风险：wall_scaffold/pillar仅干L-1 offpath且比例1，不作承重支护或阻塞原路；torch_mounted只是无灯光壁饰，真实背衬与射线仍需验收；地下水岸需逐件确认湿区边界；通用缩放、方向/间距规则须让位于正式资产限定、宿主导航和旧档保护。保留22套美术意图与四层构图、过渡、留白、环境引导，优先在现有矿区试用已适配的低风险工作龛/检修角；用最新正式表中适用的新干L-1物资代替旧不合适占位，禁止未经勘测使用原示例坐标、全量硬套或为配额开绿灯。后续由Dot/Codex复用统一Forge薄适配及实际WebGL/Rapier验收，Gemini不再写生成器。此轮设计条件通过，原ZIP未入库、未正式派发/合并/发布。仅核对当前注册表行数，不将未复核的其他分支变化当完整进度报告。
 
### S5 状态口径澄清 · 2026-12-14（UTC+8）
用户提醒 S5 已完成。复查 feature/s5-dynamic-world-design HEAD 52dd350a06e0c8bbf38215474c9655033882e0f9 的 docs/S5_A_HANDOFF.md 与 design/s5/checks.txt：原授权 S5-A 动态分区及增量地图设计、V2 合同、有界离线原型已经交付并通过阶段验收，原任务按范围完成，禁止重复开发。原 V1 声明式扩展导入是既有功能，B16 仍沿 ABI 0.3.5；离线合成闭包 38687B、传输22092B、复用16595B，强ETag续传、SQLite异常退出/磁盘满回滚测试已通过。下一阶段仅指另行授权的 V2 真实运行时集成（签名/网络/CDN、IndexedDB多标签、区域挂载及真机），并非 S5-A 未完成；B16 发行文档仍明确没有游戏内联网更新。今后总览区分“S5-A 已完成；V2 运行时后续专项未启动/未验收”，不把设计与原型任务继续挂作未完成，不重复派发；当前优先素材批产、地图精修、存档安全和工坊连续生产。此次仅澄清状态，不新增工程任务、不修改运行时。
 
### M22 批量生产、连续场景与环境导向复核 · 2026-12-14（UTC+8）
E10-B HEAD feab8847bac44d6b3cb6b0c1697d8bb74eed1ce7：41加工、40技术及实际运行通过、15美术准入、25因重复/色调保留、1超原区级预算隔离。实际审批表46行+旧15=61/531；冷处理0.471s、重跑0.066s且41复用/0重建，工坊与实景275.203s不含人工审美；30新对象429348B、共用原图集/旧75对象。新件仅干L-1原路外名义比例静态陈设，不支持碰撞/拾取/承重；正式地图新增引用0，不降低门禁，复杂桥梯玻璃独立。阶段目标累计100，尚差39，未测实际Token。见 docs/E10B_ASSET_APPROVALS.md。
环境引导 HEAD d36caa63f2dabc56f87c0a53431d7b53f608d5cc：悬瀑望台相邻岩相补齐，固定贴壁路牌与岩座铆钉、四角不贴合拒绝、减少重复HUD、磨损材质引导；原顶面、水、碰撞、档位不移。已见代码、配方和测试脚本，未见本分支完整验收结果。文件库出现 B17 APK（13507474B）和实景图，仅核对文件元数据，尚未核对实际APK字节、签名及发行回执，不宣布B17已完成正式覆盖门禁。
连续工坊新分支 HEAD 399c7fc533286438632127076b7f2072f0b6195c：B16真实地图合用G03人工矿道与G04天然洞穴，553B组合配置，编译约209ms（开发记录），局部2.1m衰减、1454旧勘测格/湿区保护、幂等与单段增量；旧干路3723步、隔离重载约0.9mm、287旧旱合法脚位及8水探针无偏移，两个取景位绘制/三角/灯数不变，实际Studio与CLI一致。仅两局部区域验证，未与环境引导补丁合并或发行，M22新件未引用，不能推断全地图/手机性能。见 docs/S6B_CONTINUOUS_FORGE.md 和 checks/studio-continuous/live.json、dry-trial.json、editor.txt。
S5-A及B16发行分支未变，未见C04-R1或G05新交付，G05仍为建议任务，六元素/DLC暂缓。本轮仅复核远端源码/开发证据、审批表、文件库元数据；未独立运行、签发、派发或合并。
 
### C04 核心稳定性交付复核 · 2026-12-14（UTC+8）
实际收到 WindStars_C04_QA.zip 42779 B，SHA256 67760110188f934e1f29ec8080ef35dc2fc2b1e70f0d102ae8716167a90de8bd，CRC PASS（30条目含目录）；5个变更文件新SHA全部匹配。隔离解包实际原 WindStars-C04-Claude-Offline.zip，C04.diff dry-run/应用成功，3原文件与5产物SHA全部符合 CHANGED_FILES.json。作者报告基线G5 10111558dbf72da024021cc2b3ab96eaa049d788，修复长任务奖励ID读回失败、写失败后进度无法导出、旧镜像失败导致新版停止保存；作者9/9新增测试及protocol/saves/journal/remote PASS，但用替代Vite、main.save为测试替身，整项目构建/类型检查/真实游戏/Android NOT RUN。管理AI实际以本机tsc strict编译原/补丁save.ts、protocol.ts并运行独立Node模拟Storage测试：长奖励ID、旧镜像失败、写失败后导出含当前进度，原3/3失败→补丁3/3通过；额外验证原/补丁均会在坏主档导入时覆盖已有好备份，首次写入因配额失败时loaded仍false。作者另实证损坏扩展每次启动writable=false、加载0而清单仍1，整局保存影响/界面不能自救是静态推断；多标签mounting回滚等其余候选待验。当前B16远端daaee989…实际读取save/manage/main仍为旧逻辑（blob 9f5593bc…/a7d04ac4…/81444029…），main已含导航等新功能，禁止用G5整文件覆盖；只在独立集成分支移植小补丁并真实依赖全量类型/构建、正常入口WebGL/Rapier、配额/多标签/导出恢复及旧档覆盖回归。建议下一小轮先解决好备份不被坏主档覆盖、坏扩展可恢复的非破坏策略；保留坏原始数据/好备份，禁止自动删包或改协议，无法安全恢复则明确提示且可导出。现有C04三项有条件原型验收，未合并/发布，原ZIP未入仓库，未独立跑作者浏览器测试（本机无项目Vite/Playwright依赖），未派发。保持B16及工坊/素材生产不阻塞。
 
### B16 私发成品、统一工坊八类试走、E10-B M21 复核 · 2026-12-14（UTC+8 09:56）
新正式线HEAD 21a2811e46028b50eca74fbc570316a4ddc8cc42 记录用户已回报B14真机可玩，尚不等于原位更新/保档验收。B16候选HEAD daaee989d6cc3ce28cec3051dd8aa529257c35e4，冻结源4da5acd40fd9dcf7951806bd16b71894e621d769：地下固定地点导航/小地图/六岔口路牌（不自动走、不传送）、潮汐祭场岩面接缝、棕陶瓶与备用齿轮。增量两件5文件45407B，原水、地形碰撞、档格式、应用ID art.windstars.realm.release、B14证书不变；vc16、0.4.0。开发记录两区Forge新票9156/3723步、旧湿路线4679/14714帧、真实B14→B16原生资产域冷启合成档原位差0.04590m、探索/物品/任务/星标/设置/备份/扩展保留、改音量及再冷启通过，导航开关/目的地保存通过。签名v2/v3、16KiB对齐、33归档条目/29 Web资源、无新权限为开发证据。管理AI从文件库取真实 WindStars-0.4.0-B16-S6B-Release.apk，container ls/sha256sum/unzip -t 实核13503378 B、e366f4f51d032810497238f6094b8671c5abc5710184d1796cd844f9ad8de809、CRC PASS，与文档一致，已提供链接。无apksigner、未独立验签/真机；用户应从B14同应用覆盖，不卸载/清数据，不必重导档，异常先停。后续vc>=17，同证书，仍无游戏内联网更新。见 docs/R01_ANDROID_B16_RELEASE.md。导航HEAD 852eafe8d7fd0de613f18eef8bb7c98dfe7d43e8，岩壁/两件HEAD 8748a2dddb4e2909d05f68ed8250b77d7e5e4d33 后者仅补验截图、98原地面+18高处负例、1017步、重载0.103mm，运行源457d74b39e5dbf90c3a87e7f7491006f515bf17c已纳B16。
统一工坊HEAD 0e46654af96bd984d52fff41bbcfd405c4b3cecc，G03真实批次、G04八类配方已映射真实宿主Forge，UI/CLI共用编译、隔离候选根、拒绝覆盖/缺测、分布参数影响结果、种子复现及局部再生成；八类同生产Vite/Three/Rapier实际加载/步行/渲染/隔离重载开发证据通过，森林404/峡谷407/洞穴187/矿道187/遗迹383/河岸362/村庄431/浮岛181步，重载最大1.713mm，G03 26地表模型探针/98步/1.811mm。配方350–517B、声明数据8005–16258B，整组静态检查9–66ms，实玩重启32.2–73.9s；不代表Token、手机FPS或所有参数覆盖。仍独立候选分支，未并入正式APK，未来跨区域/大规模生产、S5加载、正式合并另验。见 docs/G03_G04_UNIFIED.md、checks/studio-unified/G04-live.json。
E10-B HEAD b340e4dcc8681893743337cbb747efb543a62997 M21：4适配/2严格实景通过/2批准（实体木墙根饰材与宽固定窗板，干L0、比例一、真实墙背衬、无交互/碰撞/承重），累计31+旧15=46/531；4新增对象16069B、旧71对象复用、图集0转换12命中。448只归一化、26改过候选、1结构原型、10暂缓。M20楼梯/薄板仍未批。S5-A未变，未见C04交付；S8/DLC仍暂缓。管理AI仅核对远端开发记录及实际B16字节、更新总账，未独立运行工坊/游戏、未派发/合并/签发。
 
### B14 新正式应用线、工坊统一接入与 E10-B M20 复核 · 2026-12-14（UTC+8）
Android新分支 feature/android-permanent-release HEAD `84d54b33bf254e543d3410ee3f645fe0f0e5928e`：按用户此前批准的新长期身份 art.windstars.realm.release / versionCode14 / 0.4.0，独立于旧 .official 安装；首次手动导出旧档、先装原兼容扩展再导入新版，不卸载旧应用。开发记录 v2/v3 单RSA3072证书 SHA256 1bf07bcb9a4d56968f89082c5dd29bb1390bad86a9e66c6fe10f38c3244c3393、16KiB对齐、28归档/24 Web资源、无新权限；同证书B15高版号签发仅结构验证、不分发，下一实际发行至少16。模拟旧B12导出/B14导入/冷重启保留探索设置扩展，原位置差0.0462m，非真机。专用云电脑持久保管新密钥，独立灾备尚未验证，不承诺永久；以后只用同ID同证书。管理AI从文件库取得实际 WindStars-0.4.0-B14-S6B-Release.apk，container实核13457591B、SHA256 efa538a75b63f6fa6d76022f87046f70a092f66e7386ec0dc58646f8aebd6bdc，unzip -t PASS，与远端交付一致；当前环境无apksigner，签名结论引用开发日志，未独立验签或真机。已提供可下载APK。S6-B冻结生产输入不变，旧B13候选保留但不是B14更新路径。见 docs/R01_ANDROID_PERMANENT_B14.md。
工坊新分支 feature/studio-unified-g03-g04 HEAD `72b5beec971d2fbe2ea9ee0112f3519d7c020890`，已读取G03-R2/G04实际原件（SHA与前次交付一致）；新增qa.ts与严格隔离审图入口，拒绝等效/链接路径、非严格模式、未登记资源及覆盖原字节；实际宿主registry/layout合同、原候选根原子写入；TypeScript与静态回归开发证据PASS，真实栖灯谷74物件地形/227道路探针，NEEDS_GAME，WebGL/Rapier/存档NOT RUN，不可发布。G03自动布置和G04八类真实参数映射仍待完成及逐例游戏验证，不声称已全部集成。见 docs/G03_G04_SOURCE_AUDIT.md、checks/studio-unified/G03-audit.txt。
E10-B HEAD `daf8c307649a595600d742a87bb51cdc8ca8132c`，实际批准表29+旧15=44/531。M18新增木/砖直门框2（12次双向穿行/8挡止），M19直栏/折栏2（12挡止/4绕行，72探针最大差3.21mm）；限定干L0非原路、非承重、非桥梯防坠。M20六个楼梯/薄板源几何筛查不放行，既有四方体上限不能贴合5/14级踏面，薄板0.02m不足0.03m静态门禁，复查PASS不等于实际通行。后续复用Forge/WorldCore/Rapier支撑做独立结构门禁，不降质量。S6-B、S5-A、B13旧线未变；C04未见新交付。S8/DLC仍暂缓。本轮仅复核远端与实际APK字节/CRC、更新总账，未派发、签发、真机或合并。
 
### B13 正式续签候选、S6-B 小增量及 E10-B M17 复核 · 2026-12-14（UTC+8）
新增 feature/r01-s6b-android HEAD `f26d25dd662356b53427707f8ef197915b2552ea`，基于S6-B冻结Web源55f62f6040cbbf97b8e3d64756d13410f1da4db0，正式包名 art.windstars.realm.official、versionCode13/name0.4.0，正常原生入口不走试玩槽；未签名输入13450001B SHA256 70fdda29ad858b15fa4cf1bfb3be784ded0e03159ae03b82a1db6276673d6b99。开发记录24 Web文件逐字节对应、28条APK白名单/CRC/16KiB对齐、无新权限；Chromium模拟原Android资产域、合成旧档及云渡星台内容扩展，冷启动原位差7.65µm，旧探索/设置/备份/扩展及IndexedDB保持，改音量实际写入并重启成功。并非Android真机或实际覆盖安装。管理AI从文件库取得真实 WindStars-S6B-B13-Official-Windows-Signing-Kit-UNSIGNED.zip，13442773B，独立sha256sum为14827fed7430defde802b900dc49dff13f98d105da512ce52ab2faa4b940f5db与交付文档一致，unzip -t无错误，含SIGN-S6B-B13.cmd、未签名APK、README及校验清单。已提供附件链接给用户；尚未签名，需原B12同证书的所有者Windows签发与手机保档验收；不卸载、不清数据、不公开密钥。见 docs/R01_S6B_ANDROID_B13.md。
S6-B HEAD `eebd6057ed675b646b7347c18531a22406030ff5`，M13棕陶旧瓶候选增量独立验收：9,307B/144面/215UV、旧灯托共用atlas、九射线支承5.66mm高差、旧走面净空2.606m、25旧脚位/9负例/836碰撞体一致、3723步干路。未找到合适木料位置不强放，未替换已交付Web或B13冻结输入。E10-B HEAD `61496e58cfeb62b29d437915d85afca31a52e374` M17；实际正式增量表25行+旧15=40/531（M15新增3株遮罩植被，M16新增3村庄石饰，M17无新增批准）。M17六件共享PBR贴图冷加工2.698s/3次图集转换，重复0.038s/0模型0图集，单改尺寸0.104s/1模型0图集，源一张共享贴图变化仅重算一张；原媒体/审批表不变。阶段技术耗时非完整生产或token测量。S5-A和旧R01不变，未见C04新交付或G03/G04集成分支；仍冻结辅助功能扩张、先Android验收、后续统一工坊，不启动S8/DLC。管理AI核对远端提交、审批表、开发记录及签发ZIP，未独立运行游戏、签发、真机、派发、合并或修改代码。
 
### 用户确认：G03/G04 冻结功能并统一接入星图工坊 · 2026-12-14（UTC+8）
用户同意上一轮建议：保留 G03-R2 的辅助布置/质检与 G04 的八类场景配方，不再让 Gemini 反复增加功能或重写独立生成器；后续由 Codex 在真实星图工坊接口上统一收口。优先使用现有 Forge Project/Recipe、registry、validate/compile/scatter、实际地形/岩壳/水域及碰撞接口；先修复候选/正式路径隔离、未完成门禁拒绝、数据合同、真实支撑、幂等及局部生成，再逐类通过真实宿主验证。保留原交付包及现有有效成果，不把候选测试等同正式准入。该集成不阻塞当前安卓试玩与 E10-B 持续生产，不启动六元素或雪山 DLC。原包尚在会话附件、未入仓库；集成前需要将两个实际 ZIP 转给 Codex 或在候选位置入库并复验，禁止凭摘要重造。此次仅记录用户批准的方向，未派发任务、未修改运行时代码、未合并。
 
### G04 通用场景模板库接收与复验 · 2026-12-14（UTC+8）
WindStars-G04-SceneTemplates.zip 22574 B，SHA256 `55d8e4b451de6c8b26dab483a579cc8badb6e8c8255e602cf28903f0846d3c93`，13文件CRC PASS。G04依赖未入库G03-R2；原两个ZIP直接合解后 node --test tests/g04/g04.test.mjs 0/5（测试fixture路径不匹配）。管理AI仅在隔离副本按测试要求重排原fixture到src/resources及src/cartography后5/5 PASS；再换入C04包内真实B12 E09数据和world.json，保留R2 E10合成样本（非最新真实M14表），5/5 PASS，CLI 8/8示例合同通过，146模型+浮岛/观景标记2=148新features，分别30/23/17/14/14/23/17/10；Node22.16.0，宿主渲染NOT RUN。保留八种场景配方、种子、密度、尺度、分层布置及参数化输入。
正式接入阻塞：CLI与自带测试用正弦合成地形/地下高度，不能证明实际支撑、岩壳、水域、净空；真实S6-B studio/forge/spec.ts（blob 56a4d720842f5f2b5e930dbbd99d0573185aba52）Brush要求kind/x/z/radius/value，Route要求title/kind/nodes等，G04却输出id/at/delta及id/points/width，模板kind cliff/cave/shore/sky并非现有合法种类，atmosphere也非已证合同，不能直接导入。额外负例：distribution传非法字符串仍生成完全相同delta，部分groundSampler返回null（111次坐标未验证）仍passed=true且产25件；重复同配置+既有输出作base时0新增被判失败。CLI可在liveHostRender NOT RUN时按passed写文件。G04继承G03未集成风险，且新布置与Studio现有scatter有重叠。建议保留配方和意图，改为真实Forge Project/Recipe参数或薄编译适配，复用已有S6B_FORGE_RECIPES、registry、validate/compile/scatter与真实地形、保护水域及通路；合成输出标候选、严格缺数据门禁、参数有效性/幂等与局部重生成，实际宿主验收后才开放。无需再大规模重造工具。原G04/G03 ZIP保留对话附件，尚未入库、未建分支或派发、未修改游戏；不阻塞Android预览及既有S6-B/E10-B，S8/DLC仍暂缓。
 
### S6-B 联合Web交付、E10-B M14 最新复核 · 2026-12-14（UTC+8）
S6-B HEAD `a771040bf75b5b8b01310a460ef867c375897c38`，F阶段复用S4视觉附崖水帘（低中高56/482/482面、0/12/24雾点、洞外零绘制，不新增水动力或碰撞）；A–D/F合立覆盖17个已有分段。开发同树记录PASS：五层33914步连续交通与干湿路、原西5141步、天瀑4679与东潜14714步；独立重构旧932+8410点、28负例、235旧安全点及8拒绝保持；实际工坊按钮与CLI编译一致、局部复原/越权拒绝。可复用配方见 docs/S6B_FORGE_RECIPES.md，交付见 docs/S6B_WEB_DELIVERY.md。实际从用户文件库取得 WindStars-S6B-Underground-Web.zip，13446050 B，独立计算SHA256 `3e30257b17f3b68673df2bbf29db86e7b3ba657ac49b8afe962c9343d2540254` 与开发记录一致，CRC PASS，源树55f62f6040cbbf97b8e3d64756d13410f1da4db0；已核对包内启动器及web目录存在。管理AI未独立运行游戏；本地Web非公网链接、非APK，未合并或覆盖正式安装。新版仅引用一款E10灯托，不等待全库或C04/G03。用户实际打开/设备验收待确认。
E10-B HEAD `a1a840bcaf4e373fcc3acc831ffeb5ab9c7fd6a1` M14：8加工/技术通过、6美术批准（4干L0、2干L-1），累计新19+旧15=34/531；469仅归一化、17改过候选、1结构原型、10首批暂缓。6新件增量12对象159472B、4贴图复用、重跑零新增；Studio/CLI共用可限定技术预算、稳定ID与变更回执，逐项人工准入保留，默认构建不含新19。开发日志PASS，不推断手机性能或Token实际节省。S5-A、R01、V040集成HEAD未变；未发现C04/G03/G04远端分支或新交付，G03-R2保留候选，G04仅建议/待确认，S8/DLC仍暂缓。后续优先可安装预览需求与正式兼容集成/真机测试，签名、迁档及S5独立授权不变。本轮仅核查证据及真实ZIP并更新总账，不派发、合并、发行或修改运行时。
 
### G03-R2 接收与复验 · 2026-12-14（UTC+8）
WindStars-G03-R2.zip 42071 B，SHA256 `494e1ab9ba226273c9b072758fd688f5ee5e4a80ff72c52a4efc12a855d29931`，14文件CRC PASS。Node22.16.0原包6/6 PASS；换入C04已核对的B12真实e09-data.json、world.json（27 features）并保留R2自带E10 fixture再跑6/6 PASS，CLI真实基础world合同PASS，识别旧15/fixture新增13。R2自带E10 fixture blob `016672c0c43416bde7d7bfbbc03d3de9d2c1096c` 与E10-B M13真实表 blob `fe65b40555fdad231762193e9f4229d00069d287` 不同，不能声称完整实际注册表与宿主集成已通过。保留动态分包读取、未知坡度null、逐件未验证、默认strictNotRun、原子临时文件写入、宿主注入接口；仍存在生产阻塞：独立负例 candidateOutPath=outPath 覆盖正式sentinel（即使抛门禁错误）；strictNotRun=false仍写出正式文件（CLI暴露--allow-not-run），报告passed=true而acceptedForOfficialWrite=false；G03允许旧稳定ID qtn:nature:Rock_Medium_3，实际M13 layout仅允许旧模型名或正式扩展artByKey，故合同不等价。bridge仍有重复fallback、模板调用未传hostScatter，测试为mock注入而非真实宿主。建议冻结R2为候选工具，不再开启泛化重写；由Codex在现有工坊接口收口时最小补丁修复输出路径隔离/禁止未验收正式写入/统一状态/真实validate、registry、scatter、track及模板透传，使用真实注册表、真实工坊及WebGL/Rapier验收。待当前Web试玩优先交付后再整合，不阻塞S6-B；R2原包未入GitHub，未创建分支、派发或修改游戏，实际集成NOT RUN。
 
### S6-B A–D 与 E10-B M13 生产复核 · 2026-12-14（UTC+8）
远端 S6-B HEAD `d81cee2b43c374ccdfc0bdc7b329256db05342fe`。A已完成824格；B悬瀑望台/蕨林斜井222格、37处净空以上石垂，7999合法/1227负例，4959干路步与14711原湿路步，补齐9个旧格式开页重载（最大差3.823µm）及10878干底遮挡采样；C琉璃暗河/回光密道/蓝萤庭408格，72966原判定无漂移、14705双水路步、5旧档重载0m；D西廊四段97.6m、3110新增三角面、9570合法/4773负例、4520接触、3955水场探针，5036贯通步含1759游泳。D实际候选地图引用M9铁灯托一件（32791 B、12mm壁缝、3.278m净空、无碰撞或发光行为），两生产线已实现首件真实候选应用。下一步悬瀑望台复用S4轻量瀑布视觉、保留原水动力，随后A–D联合回归及交付；各阶段PASS为开发提交证据，不等于正式世界默认启用、合并或安卓发行。见 DEVELOPMENT_PROGRESS.md、docs/S6B_B_KARST.md、S6B_C_EROSION.md、S6B_D_WEST.md 与 checks/s6b/D-approved-one.txt。
E10-B HEAD `793c5107bd3a9915fd6b48bca4bb0e46c0811563` M13：旧15+增量13=28款已批准（开发注册表，非发行包）。M13审8技术通过8、审美批准5（地表细叶丛/小菌簇/矮方石饰面，干燥L-1捆扎木料/棕陶瓶），增量12对象503008B，重复零写入。全库531：只归一化477、旧15、增量13、改过仍候选15、独立设计原型1、首批暂缓10；503未准入。M12一套实景6件技术门禁32.924秒，M13双区8件72.397秒，仅工具/测试用时，不代表总工时、token或手机性能；全库分类不等于批准。M11a真门洞原型尚未正式开放，禁止生产使用。依现有原则逐批批准、按引用加载、地图作者单独验收，不为消化库存强行布置。见 docs/E10B_ASSET_APPROVALS.md、checks/e10b/production-m13-inventory-summary.txt、production-m13-regression.txt。
S5-A、R01无新远端提交；C04未收到离线交付，G03-R2未收到，S8/DLC继续暂缓。管理AI本轮核查HEAD、提交及开发日志，未独立复跑、未取得新图片/成品包、未确认其他AI未提交状态。仅更新总账，不修改代码、不派发、不合并。
 
### G03-R1 修订包复验 · 2026-12-14（UTC+8）
收到 WindStars-G03-R1.zip（40371 B，SHA256 `0b70508cb58603c08e02389cff26784321d6bc1622bc3a778dff9ede31e3b8c0`），14文件 CRC PASS；隔离 Node22.16.0 执行 node --test tests/g03/g03.test.mjs 6/6 PASS。保留字段分离、Map防原型继承、E10层/尺度/碰撞校验、确定性模板、增量和紧凑摘要。测试为合成fixture，非实际工坊。
正式接入仍阻塞：在已核对的C04 B12真实源码取 e09-data.json（nature.models 68中11批准、village.models 176中4批准）复验，R1误按顶层models读取，实际e09Count=0，真实world.json中的Rock_Medium_3及Bush_Common_Flowers被拒。真实 E10-B HEAD `793c5107bd3a9915fd6b48bca4bb0e46c0811563` 的registry.ts由分包源数据推导productionCatalog，e10b-approved.json已有13行；不能用fixture代替。studio-bridge.mjs仍重写clearance/footprint（仅检查非通道对象首点，宿主检查全部点，且未复用track曲线），未实际调用现有scatter/check。独立负例：空layout/空plan、无QA数据默认strictNotRun=false，仍写出目标文件且compactReport.passed=true、status PARTIAL_NOT_RUN、9项未跑；一件有支撑数据另一件缺失，floating检查WARN且不列入notRun；缺邻域高度样本grade返回0；fs.writeFileSync非原子。修订应限于真实registry/布局与工坊接口薄适配、缺数据默认拒正式写入、部分未测逐项记录、只写独立候选且原子提交、真实接口负例测试；不再扩展模板或复制引擎。原包未入库、无G03分支、真实WebGL/Rapier/Android NOT RUN。本轮只登记审核，不派发新任务或改运行时代码。S6-B远端另见 `d81cee2b43c374ccdfc0bdc7b329256db05342fe`，未深入审核其增量，不在此声称新阶段通过；S8/DLC仍暂缓。
 
### C04 离线任务包已准备 · 2026-12-14
用户确认 Claude 无需直接访问 GitHub，采用管理AI提供任务包→用户转交→Claude离线增量交付→用户转回→管理AI审核与候选入库的方式。已从用户文件库真实取得 G5 源码归档 WindStars-0.4.0-Source-Studio.zip（10111558dbf72da024021cc2b3ab96eaa049d788），CRC PASS；核对 B12 aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7，src/studio/tools/content/updates/specs 的Git tree一致，package及锁文件、入口一致；compare显示tests仅新增R01专项测试，原测试未改。已生成 WindStars-C04-Claude-Offline.zip，913350 B，SHA256 d967c2898ac0a520df867ef41b6b7f5091ac8515c6a47f69ea8d6ed8b0ded9e1；278个真实源码/测试/相关说明文件均与原归档SHA256清单一致，附任务、管理摘要及基线清单，最终ZIP CRC PASS。不是完整B12发布树，不含新增R01测试、二进制模型、依赖、密钥、真实存档。优先审查存档/异常恢复与资源生命周期，按需读其余源码，输出 WindStars_C04_QA.zip 最小增量；实际依赖测试不可运行则NOT RUN。当前包在对话附件中，未上传仓库、未送达Claude、未开始C04代码修改或测试；不改变S6-B/E10-B/S5/R01优先级，S8/DLC仍暂缓。
 
### G03 地图美术质检工具接收与审核 · 2026-12-13（UTC+8）
用户上传 WindStars-G03-MapArtQA.zip，22917 B，SHA256 `14e4be243568ef830cdcf9701aa8f9de81b169ab9008a5890e5bef8874958127`，10文件 CRC PASS；Node22.16.0 执行 node --test tests/g03/g03.test.mjs 5/5 PASS。附带小型fixture（3项）批量生成25项，重跑新增0/跳过25；是隔离JSON测试，不证明真实工坊或游戏运行。保留四类确定性模板、规则扫描、CLI与结构化摘要思路。未执行真实Three/Rapier、WebGL、手机测试。
正式接入暂缓：核对S6-B `dca6f54db4a0a4b8f9f82e5da0e0b63164b592c2` 的 src/cartography/layout.ts、studio/forge/check.ts、scatter.ts，宿主已具正式注册表、地形采样、净空、保护路网和布置功能。G03输出额外lighting/assetId/supportY/embedDepth等违反现有schema:1严格字段合同；现有示例输出不能直接导入。白名单是硬编码副本，非动态注册表。独立负例：非法ID+负scale+null坐标+model/assetId冲突组合被validateLayoutEnvelope接受；resolveApprovedAsset('constructor')返回原型继承项；空数据runVisualQA显示passed=true（仅缺光照警告）；QA失败仍实际写出目标文件。模板自己填supportY且固定间距，不是真实地形/碰撞证据；粗模和接缝依赖输入标记/AABB，不是实机画面判定。建议G03修订为现有工坊的薄适配/只读诊断，使用正式registry、实际地形/碰撞/场景导出，禁止伪造支撑高度，未知/无数据标NOT RUN，先完整门禁后原子写出独立候选，严格字段/ID/范围/资源与输入预算，真实工坊与负例复验；不直接改宿主check/scatter，不另造注册表或地图生产流程。原ZIP未入GitHub，未建G03分支，不宣称生产可调用；待修订再候选入库。无正式源码改动、无派发或合并。
本轮另核对 E10-B 新HEAD `c3f915295c5217270889c2105cee561b4ea2e8c3` M9：首个新增正式准用 `kaykit:dungeon:torch_mounted`（仅干燥L-1固定非碰撞灯托，无自身发光/行为），278面、3对象32791字节；开发证据为真实工坊与隔离Chrome WebGL、站位净空及按引用打包，原普通构建仍5原艺术文件；新正式准入1，总计16（开发分支，非已发布游戏），其余20已适配仍待现场审核。真实矿道应用/Android NOT RUN。G03须复用M9注册表及区域限制，不冻结15款。S6-B HEAD仍dca6f54，S8/DLC保持暂缓。管理AI仅复核提交和证据，未复跑M9。恢复以本节及下方生产核查为准。

### 长期生产原则：持续完善星图工坊 · 2026-12-13（UTC+8）
用户确认：持续完善地图生产“工厂”，目标是在更少 AI token 消耗下生产更大地图、更丰富细节及更复杂地形。地图交付与通用生产能力积累并重，优先复用现有工坊、CLI、素材注册表、生成器和测试体系，不为每张地图重复编写专用运行时代码。
管理AI建议实施口径：把实际生产中重复出现的步骤沉淀为参数化模板、可组合规则、稳定资产ID、确定性种子与局部重生成；共用地形/岩壳/水域/道路/布置、碰撞与预算检查，允许地标和关键景观人工精修。用紧凑结构化输入、按需读取源码与资产索引、增量差异及机器可读验收摘要减少上下文消耗，详细证据留仓库按需查阅。记录生成面积/覆盖格、有效细节、人工干预、返工及质量门禁；可取得真实 token 用量时记录同质量同范围的单位成本，无法取得标 UNKNOWN，不将工具耗时冒充 token 节省或整体提速。运行时性能、包体及真机预算独立验收；不以随机堆砌、重复场景或降低质量换取面积。
不新增当前阶段的独立大型工坊重构，不中断 S6-B/E10-B/S5/R01 收尾；在现有生产中增量完善可复用能力。S8/雪山 DLC 仍暂缓，后续沿用已验证工厂，不另建引擎。本次仅记录用户长期方向及管理建议，未改游戏源码、未派发任务或合并分支。
 
### 最新生产核查 · 2026-12-13（UTC+8）
- S6-B HEAD `dca6f54db4a0a4b8f9f82e5da0e0b63164b592c2`：继西线顶壁修复 `42d07fa7e8f09686bab3be01f39990a2c0b123c2` 后完成干层 A 候选；沉星474格、潮汐248格、密殿102格，共824格真实顶/双侧岩壳。开发证据 PASS：31209合法/4312负例、6660侧接触、16890湿干采样、3961物理步、7旧格式重载；原位最大新增位移0，主壳+1584三角面、199 draw calls不变。候选默认关闭；未新增外部模型、未发行、未合并。见 docs/S6B_A_DRY.md、checks/s6b/A-gate.json。下一批天然B，继而C/D，保护既有通路和水域。
- E10-B HEAD `79ac622f860c7fcfb9aaedf35e84e457174906de`（M8）：优先36项=5既有+21完成可复现适配+10暂缓；485其余非首批待审，另10既有E09，总库存531。新增正式准入0，旧15不变；21项仍须实际场景光照、物理、预算验收后逐件/逐批注册并验证工坊/生成器/运行时。M8工具日志PASS：21缓存命中零重建、单项修订仅重建1项、错误隔离与M7增量衔接。见 docs/E10B_ASSET_APPROVALS.md、checks/e10b/production-m8.txt，stage SHA256 `ccbc38ccd615a34701a7167236a2145857e73a8dc500a934a223418cc6335f11`。不等全库完成才释放已通过门禁的单件；不降低门禁。
- S5-A、R01 HEAD 仍分别为 `52dd350a06e0c8bbf38215474c9655033882e0f9`、`aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7`；C04/G03未见独立远端分支，离线执行/交付状态未知。S8/DLC保持暂缓。
管理AI本轮仅核对远端HEAD、提交变更及已提交测试证据；未复跑、未获取新图或游戏包、未修改开发代码或派发任务。当前恢复位置以上述HEAD为准；S5实际实施需既有独立授权，正式安卓仍待集成及真机验收。
 
### C04 辅助审查访问阻塞及离线恢复 · 2026-12-13（UTC+8）
用户转达 Claude 当前网页会话只能读仓库首页，git clone/安装npm依赖失败、无可用GitHub写入连接器；按其报告，C04审查/测试/修复尚未开始，无提交。管理AI核实R01正式B12基线 `aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7` 及其 package.json，建议将该固定提交的源码归档与管理交接 `ddc5a9850fee21638870633cf59b7cdf00022264` 的归档交给Claude离线审查。归档入口为 https://github.com/rrfdth2-sys/WindStars/archive/<固定SHA>.zip ，管理AI容器git访问DNS失败，归档本体未下载验证；不声称Claude已取得资料。只审查既有运行时、提供最小差异补丁/新增测试/问题复现与NOT RUN声明，依赖缺失不伪造结果；不改正在生产的S6-B/E10-B，不扩展S8/DLC。C04编号仍为候选，未建分支，未派发或实施；收到实际补丁后再核对基线、占用及冲突并在独立候选分支验收。G03执行状态未核实。现有项目优先级不变。

### 当前优先级与远端复核 · 2026-12-13（UTC+8）
用户明确要求先汇报进度、先完成当前项目。S8 P0/P1/P2、S9、DLC-01工程实施暂缓，保留两份设计包与三项已定规则，不新增相关任务；优先收尾 S6-B、E10-B、S5 动态世界基础设施及 R01 正式安卓。S5 下一阶段授权边界不变。以下新断点覆盖下文历史快照：
- S6-B HEAD `65d814ea82b859d28720ca26e2e8c77d75ec8131`（07）：新增西线连续实录证据/复现工具，213真实帧、960×540、20fps、10.65s，MP4 SHA256 `5269e9d3b3705508dfa0c63d9cf7a7a08423ab5cf97ba1f8efacc2c1f3a6115f`（开发回执）；三个既有ZIP未改。此次没有新增区域，仍待干层A范围确认及天然B、水蚀C、西线D，保持保护区和原存档。证据：docs/S6B_WEST_REFERENCE.md、checks/s6b/west-video-format.json。
- E10-B HEAD `1fe9e931888107f1a7656bd0b532bcb99e973e25`（M7）：中性曝光重拍531/531、模型/几何/依赖未改，13张联系图，36款矿区候选重选，Studio/CLI回归证据已登记；新正式准入0，仍只有原E09 15款。证据：checks/e10b/refinement.json、docs/E10B_ASSET_PRODUCTION.md。下一步不再重复全库取景，优先实际材质/尺度/碰撞/LOD/预算审核与合格批次注册，工坊放置→生成→游戏复验。
- S5-A `52dd350a06e0c8bbf38215474c9655033882e0f9`、R01 `aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7` 无新远端提交；S5 真实挂载仍待，B12真机迁档及覆盖未确认。
管理AI核对实际远端 HEAD、两次新提交变更及上述记录，未取得本次新视频/图片实物，未独立运行测试（NOT RUN），其他代理本地执行状态 UNKNOWN。建议先核对占用，推进S6-B新范围与E10-B正式准入，保留S5独立门禁与R01签名/迁档流程，集成及正式发行仍按既有验收与授权。仅更新交接总账，不合并、不修改游戏、不派发重复任务。

### S8-A 用户确认的设计决策 · 2026-12-13（UTC+8）
用户明确确认以下三项，作为 S8、S9、DLC-01 与星图工坊后续合同及验收依据，覆盖下文历史待决记录：
1. **环境持久化：解谜永久、自然复原。** 解谜完成状态、已解锁的永久机关/路线以稳定 ID 持久化；自然元素状态按材料和区域配置逐步恢复，不永久记录全域每格变化。恢复不得导致玩家被困、掉落或丢失解锁成果。具体衰减、离线恢复和版本迁移参数待技术验证。
2. **火焰传播：限定标记区域。** 仅授权且显式标记的可燃区域可传播，禁止跨区域无界蔓延；未标记区域不可由传播点燃。有限燃料、传播预算、熄灭及安全退路须验收。
3. **DLC 反应规则：首版统一核心规则。** 地图内容包仅引用已注册规则、材料及允许的机关配置，不新增/覆盖反应算子、不执行脚本；核心规则版本与 ABI 兼容性由核心升级处理。未知规则/能力拒绝，不静默降级为可执行内容。
以上为用户已定方向；具体实现约束是管理AI据此拟定的验收要求，非已实装能力。下一工作为 S8 P0：从实际稳定基线审计 A1–A9 接口，补合同与负例测试，随后再审查 P1/P2 实施条件；不重新策划、不抢占 S6-B/E10-B/S5/R01，不擅自合并。原设计包哈希及 16/16 原型证据见下文，运行时/安卓仍 NOT RUN。当前仅更新管理交接，未派发新代理任务、未改正式代码；S5 实际集成的独立授权要求不变。
 
### S8-A 接收与 DLC-01-A 联合初审 · 2026-12-13（UTC+8）
用户上传 `S8-A.zip`，23135 B，SHA256 `b54f4e1e49f514d67c941eb38d2cf941989568e80fca14e71f5b00d9e4ae515e`，11文件CRC PASS。三份JSON解析PASS；Draft2020-12 schema及样例完整校验PASS。管理AI在隔离容器执行 `node feasibility/element-verify.mjs`（Node22.16.0）16/16 PASS，26规则覆盖15组合（19 simplified、4 visual_only、3 deferred）；冻结至92kg/m² 9.25s，回暖至64以下42.25s，非水库格水冰循环10kg/m²守恒，3000步随机压力有限、同输入复现。4096格tick中位19.35ms/p95 42.10ms（作者11.03/12.04ms），均非手机；不能据此保证分帧预算。原型未核实游戏源码接口A1–A9，不含真实物理、分区、存档、分帧、事件限额；实际宿主、安卓 NOT RUN。
保留刺激/状态分离、2.5D稀疏格1m/16×16、4Hz目标、物理投影、跨tick连锁、无脚本数据、旧档基线与可恢复路径。技术门禁：P0以实际源码映射A1–A9；P1按阶段过滤规则（原型全部执行）、明确纯表现不改变状态（wind_water.spray当前扣水）、冻结/融化同阶段与水库收支、分帧原子提交与关键反应超预算策略、事件限额、燃烧区域上限、规则hash迁移。独立负例检查发现现有schema接受负/零盒尺寸、未知材质、缺sourceId的repeatableSource、重复region ID、极端风速；需数值/总体积上限、条件必填、跨引用与命名空间授权校验，不得直接用于发行。API需补水刺激、风向矢量、层/世界命名空间、卸载恢复策略与S5 256m地图块到16m元素块映射。所有值为候选。
联合对齐：Geo统一rock、Y-up；冰湖厚冰1.2–2.8m超过动态冰500kg/m²总限（0.545m）及lake_water 140kg/m²（0.153m），永久冰川/厚冰用固定几何、薄冰交互与动态冰桥分开；蒸汽凝结平台不在合同，改为预置可切换机关或后置；水渠导流/升降台/岩震碎冰仅地图预制有限状态并待接口确认，非流体或任意地形模拟；风播种P3，P2用预设种床/藤蔓，神殿登顶不得依赖未实现组合。保留DLC八区与双环，不强行缩减。R02→R04等路线补端点与回程，安全路径不依赖未实现反应。两包初审通过不等于最终合同冻结。用户随后已确认解谜持久、自然复原、火限制标记区、首版统一核心规则；以本节上方最新决策为准。下一步P0代码审计与合同修订（不重复设计，不提前抢占S6-B/E10-B/S5任务；运行时实施需按既有授权）。原ZIP仍在会话附件，未上传GitHub二进制或原始文件；仅更新总账，不修改其他分支、不派发、不合并。
 
### DLC-01-A 最新接收回执 · 2026-12-13（UTC+8）
用户上传 `DLC01_Everfrost_Design_Package.zip`；SHA256 `590916cc83cd15cec6e1c1fdf062ee3ab98e9120b31318bddacfa95d80e9b26b`。管理AI独立解包，11文件CRC PASS，两份JSON解析PASS，7份指定设计文档齐全，4张1344×756 JPG概念图实际查看；不含运行时代码。设计候选初审有条件通过，保留8区、双螺旋立体动线、六元素局部交互、无致死严寒惩罚和星轨美术母题。4,096m边长、16.78km²、Y=-180~1480m、256逻辑块均为设计目标，非实测可玩面积。暂不承诺8–10/14–16周、1.1–2.2GB、62%复用、60fps或9块高精度同时加载；须经真实工坊/手机预算验证。P0精简版为作者建议、未获用户定版。
阻塞：统一Y-up（美术/参数误写Z-up），四张概念图的孤岛/海岸仅参考、不得替代北大陆连接规划；地表高度图与多层洞穴分离；真实E09/E10-B资产稳定ID和准入核实（目前仅15款原E09正式，文档示意ID不可直接调用）；补路线端点、方向、层ID、回程/安全恢复、R02→R04主线接口与P0六元素最小可用场景，避免推迟R05/R06后阻塞登顶；冰桥消融、蒸汽凝结、岩震碎冰、温暖域等遵循S8-A合同，禁止自造反应或永久卡路；确认S5真实V2挂载及核心ABI升级后才可发布独立无脚本DLC包。手机帧率/内存/包体、真实地图生成、碰撞及存档 NOT RUN。
本次仅更新总账；原ZIP仍在用户本轮会话附件，GitHub未存放原始二进制或七份源文档，不能宣称Codex已可下载。下一恢复：按上述SHA取得原ZIP；Claude S8-A交付待核实，再联合审查技术合同与Gemini设计修订，不另开引擎、不重复派发、不修改S6-B/E10-B/R01或合并分支。

### 新会话接管核查 · 2026-12-13 23:20 后（UTC+8）

管理 AI 已读取 CODEX_START_HERE.md 与本总账，核对 GitHub 远端分支列表：原交接备份 `67b1499ec75c2609212d875c0f38515ced799598` 与当时 handoff HEAD 一致；S6-B `3ef2388668846111c0e00629db7652bfa9cb35ce`、E10-B `46178db35b4f505d021cde3bd9904b468315a661`、S5-A `52dd350a06e0c8bbf38215474c9655033882e0f9`、R01 `aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7` 均与下表一致。main/develop 同为 `f5043d1a79cc72edb401c28019b2d764f6d089e4`；不把它们误认为正式 B12。未发现 S8-A/DLC-01-A 独立远端分支，外部交付仍 UNKNOWN。

- S6-B：读取 `checks/s6b/strict-pass.txt`、`west-pass.txt`、`SHA256SUMS.txt` 及 `docs/S6B_PRODUCTION_PLAN.md`，已有日志 PASS：37,096 探针、3019 合法点/965 负例、1796 面一致；三份 ZIP 哈希与下文记录一致。继续前确认 Dot/本地工作树，下一候选干层 A；全域、默认启用及 Android 尚未完成。
- E10-B：读取 `docs/E10B_ASSET_PRODUCTION.md`、`checks/e10b/bring-your-own-pack.txt`；已有日志 PASS：531 原库存规范化和真实渲染（生产文档记载），原生 Resource Bits 76 写入、重导 76 复用、CLI/工坊产物一致及异常隔离；正式仍为 E09 原 15 适配件。下一步审核材质、尺度、LOD、碰撞、预算，再用已批准小批走通工坊→地图→游戏。
- S5-A：读取 `docs/S5_A_HANDOFF.md`、`design/s5/checks.txt`；已有离线合成增量/续传、SQLite 提交前后退出及磁盘满回滚、冻结 V1 兼容 PASS。真实 IndexedDB、V2 签名/CDN、区域挂载及安卓 NOT RUN；影子 profile 阶段仍需用户授权。
- R01：读取 `docs/R01_OFFICIAL_CONTINUITY.md` 与 `checks/r01/OFFICIAL_B12_SIGNED_RECEIPT.txt`；既有验签回执 PASS，B12 APK SHA-256 `faee1e6fa922f26024f7e824482d5845504f6eebec4854b3c8288c0d0e8808ae`，包名/证书保持，后续版本码至少 13。真机安装、迁档、重开、覆盖未确认。

本次仅远端文件和证据核查，管理 AI 独立测试 NOT RUN，未取得二进制实物、其他 AI 当前会话状态或本地未推送改动；不重复派发、不修改游戏代码、不合并、不签发。恢复位置仍为下表各自分支；六元素及雪山 DLC 原分工保持。先确认已有工作占用再推进，S5 下一阶段单独授权。此次记录只更新 handoff 总账。

用户决定保留旧对话并新开窗口。继续 WindStars 原创日式幻想观景与自由探索，不重策划、不重复开发。下一窗口优先核对 GitHub 实际 HEAD、Dot/各 AI 已有交付及本地未提交工作，按任务所属分支恢复。以下为本次远端核查快照，非实时 Agent 状态。

| 任务 | 固定断点与恢复入口 | 状态 / 下一步 |
|---|---|---|
| S6-B 全域地下重构 | feature/s6b-underground-world@3ef2388668846111c0e00629db7652bfa9cb35ce；docs/S6B_COMPATIBILITY.md、docs/S6B_WEST_REFERENCE.md、docs/S6B_PRODUCTION_PLAN.md | 原233处冲突已修复，37,096严格探针通过；首批辉晶南肩/沉钟北喉仅各3.7m高位墙区，3019合法点、965负例、1397步试走通过。06源码重解压复验完成，未默认启用、未全域完成、无APK。继续干层A（dry-descent/tide-hall/vault-link）前核对实际工作；逐批验收再天然B、水蚀C、剩余西线D。 |
| E10-B 全量素材生产 | feature/e10b-asset-production@46178db35b4f505d021cde3bd9904b468315a661；docs/E10B_ASSET_PRODUCTION.md、checks/e10b/bring-your-own-pack.txt | M1–M6：531/531完整、规范化、真实渲染，436几何签名，565共享依赖约109.86MB；50款LOD诊断，15款减面候选（35244→27784面），36款矿区送审。原生CC0 ZIP无自制清单也可在工坊/CLI一次导入（填写来源作者与URL等），Resource Bits 76写入、0隔离；重导0写入、76复用，两端一致。支持静态glTF/GLB、哈希与版本、错误隔离；尚不是全自动正式准入，当前仍15款原E09正式适配。下一步材质风格/尺度/真实碰撞/预算审核，按合格批次扩展现有注册表并实际工坊放置、生成与游戏复验；不将全库存塞APK。新包沿同一增量管线，非CC0须另行人工授权核查。 |
| S5-A 动态世界架构 | feature/s5-dynamic-world-design@52dd350a06e0c8bbf38215474c9655033882e0f9；docs/S5_A_HANDOFF.md | 设计、V2合同、合成增量/断点续传/SQLite回滚验证已交付，非正式运行能力。下一阶段需授权：影子profile只读V2清单、闭包、真实IndexedDB多标签/损坏恢复，再独立区域真实挂载。保留V1、离线运行，主动联网，不执行内容脚本。 |
| R01 正式安卓 | feature/r01-android-migration@aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7；docs/R01_OFFICIAL_CONTINUITY.md | B12已在用户Windows本机签发、独立验签，art.windstars.realm.official，code12/0.4.0，仍G6/B11内容，无S6。后续同包名、同证书、递增版本码（至少13）、所有者本机签名；真机安装迁档、重开及下次覆盖仍待确认。禁止上传密钥或真实存档，旧安装保留。 |
| S8-A 六元素技术设计 | 用户上传 S8-A.zip，11文件，独立原型16/16 PASS；架构初审有条件通过 | 与DLC联合审查已进行；三项用户决策已确认；P0源码接口审计、规则与安全合同修订、真实宿主及移动端验证待办；未接入运行时。 |
| DLC-01-A 雪山设计 | 用户已提交 DLC01_Everfrost_Design_Package.zip，v1.0 概念交付，管理AI初审通过（有条件） | 7份MD/JSON及4张概念图完整；待统一坐标、真实资产ID、路径门禁和S5/S8合同。未入运行时，原ZIP尚未入GitHub；见本节最新接收回执。 |

### 新阶段用户决策：六元素与首个雪山 DLC
- 六元素固定为风、水、火、冰、草木、岩。涵盖环境状态、材料属性与真实物理交互，不是单纯伤害属性；底层支持全部15种两两组合、多元素连续反应、优先级、衰减、局部计算预算。并非要求首版实装全部；具体反应须有条件，非真实全域CFD/热力学。风水雾化、风火助燃/热气流、风冰扬雪、风草木播种、风岩扬尘；水火灭火/蒸汽、水冰冻结、水草木生长、水岩侵蚀；火冰融化、火草木燃烧、火岩热裂/特定材料熔融；冰草木霜冻休眠、冰岩冻融；草木岩根系攀附/风化。自然慢变化可简化或只在指定机关触发，避免无限反应、卡死及永久断路。
- Claude（S8-A）负责状态场、反应/材料合同、现有WorldCore/Rapier/角色/水体/天气/生态/存档/工坊/S5分区接口、性能与安全门禁；交付 ELEMENT_ARCHITECTURE.md、ELEMENT_REACTIONS.json、ELEMENT_MATERIALS.json、ELEMENT_API.ts、ELEMENT_STUDIO_SCHEMA.json、ELEMENT_TEST_PLAN.md、ELEMENT_PERFORMANCE_BUDGET.md 与阶段计划。模块名仅建议；未核实接口注明假设。优先雪山风场、冰水相变、火/融雪、岩面结冰、草木生长；后续扩展岩/生态/多元素。
- Gemini（DLC-01-A）负责雪山整体地形/海拔/路线、原创新美术与元素机关、工坊参数、素材清单及移动端预算。暂拟银霜山麓、凝镜冰湖、永冻冰窟、逆风峡谷、沉岩矿脉、长春秘谷、失落神殿、极光之巅；名称/区域可调整。交付 DLC01_WORLD_DESIGN.md、DLC01_ART_GUIDE.md、DLC01_REGION_PLAN.json、DLC01_ELEMENT_EXPLORATION.md、DLC01_TERRAIN_PARAMETERS.json、DLC01_ASSET_REQUIREMENTS.md、DLC01_PRODUCTION_PLAN.md，地图/区域/元素/机关概念图（明确非实机）。统一遵循Claude经审核合同，不另造冲突机制；不复制其他游戏地图或美术。
- Codex/Dot 负责实际代码、工坊生产、集成及测试；管理AI负责核查、审核、任务交接。路线：V0.4.x完成现有基础设施→S8-A/S8-B六元素→S9雪山环境→DLC-01首个独立扩展（具体版号和排期暂定）。自由探索优先，NPC/复杂战斗/抽卡/装备数值/强制生存后置，不另建引擎。
- 现有任务不因未来规划中断；Claude/Gemini设计可以并行，不擅自派发或声称已取得设计。S5-A后续实际集成需授权。禁止未经授权合并main/develop、覆盖其他分支/真实存档、清档、强推或公开私钥。每轮交付或中断记录分支、SHA、测试PASS/FAIL/NOT RUN、产物哈希、阻塞和恢复位置。效率统计生产与运行性能分开，不凭空计算加速倍数。

### 最新交付补充
S6-B 首批西线源包 WindStars-S6B-FirstDry-Source.zip，SHA256 6862a9a3a0f27a35067282385c9921b1cbd23c35db254244ee278edd187af9f2；Web与Review哈希仍如下文。当前管理AI只读取远端证据、更新交接，不独立重跑、未取得本轮新ZIP本体、未修改游戏或派发。未推送文件、其他AI本地状态不在此次备份范围。保留历史记录供追溯。

## 最新恢复点 · 2026-12-13 · S6-B 全域地下矿脉（优先于下方历史记录）

2026-12-13 23:13（北京时间）恢复核对：S6-B 实际远端 feature/s6b-underground-world@0190a62f3e92804193e194098134fa7245bb3c84，相对 S6 d9bebc27aee5046c33a8afc9301e5e038add3c57 ahead 5 / behind 0；最新提交 S6-B: 05 · 西线首批离线复验、双包校验与恢复位置（15:11:37 UTC）。运行源码冻结 060190127835dc8aa18a32ec49898b57111ee711，05 仅交付工具/证据。Dot 最近可读取报告与 04 一致；其未提交工作及当前执行状态 UNKNOWN。恢复前须核对实际工作树，不抢占他人工作。

- **折光矿脉原位门禁已通过（隔离候选、开发日志）**：原 233 冲突已修复；932/932 格心，严格 37,096 条探针（含重复样本）零失败，最大相对旧恢复误差 0.3104 μm；12 次真实浏览器重载，32,046 Three/Rapier 三角面一致。修复低壁/实体净空，不改玩家存档。五层 33,914 步、双水环 14,714 步、折光 6,469 步有测试记录；非真实玩家存档或 Android 验收。见开发分支 docs/S6B_COMPATIBILITY.md、checks/s6b/strict-pass.txt、f96bc6a-*.txt。
- **首批西线已完成（隔离候选）**：辉晶南肩、沉钟北喉各 3.7 m 高位墙区；3019/3019 旧合法点、965/965 原负例、3019 地板射线、1796/1796 Three/Rapier 面一致，1397 步双向实走、4 处恢复、栖灯谷 9162 步回归。旧水域、交通、地表、L-2 与矿梯未改。工坊与 CLI 共用 west-cuts 适配，四组同机位元数据一致；独立 Web 21 文件离线重载、正常入口、正式槽哨兵保护通过。源：docs/S6B_WEST_REFERENCE.md、checks/s6b/west-pass.txt、west-web.txt、west-forge-tests.txt。Dot 后续已复核同机位元数据与 Web ZIP 哈希，并交付两组真游戏对照和独立 Web。未做 Android 包、未改正式地图。
- **生产效率**：Linux x64 Node24.24.0，21 次中位；折光编译 3.959 ms，岩壳 77.215 ms，CLI 0.723 s；西线两段编译 1.379 / 1.715 ms，共用壳 0.541 / 1.019 ms，CLI 生成 0.841 s（含原栖灯谷）。西线范围设计与共享适配等约 5m20s 区间，非独占人工工时。无同质量手工对照、热缓存/增量端到端完整对照或手机性能，禁止声称加速倍数。见 checks/s6b/timing.txt、west-timing.txt。
- **封存交付摘要**（Web ZIP 已独立回读，审核 ZIP SHA 来自开发记录）：WindStars-S6B-FirstDry-Web.zip SHA256 dceb0ca3537809339456891733c09c9b63197d8504f03530f13eaf2f37c4f85e；WindStars-S6B-FirstDry-Review.zip SHA256 28210bd6e2bae115b06887541571a1ec812f036ad826996eab47cc651e20dffd。见 checks/s6b/SHA256SUMS.txt。
- **下一恢复动作**：从 feature/s6b-underground-world 最新干净工作树继续，先 git status -sb、git log -5 --oneline、核对 Dot 是否已接手。按既有 docs/S6B_PRODUCTION_PLAN.md，建议下一小批干层 A（dry-descent / tide-hall / vault-link），先冻结旧三维位姿/负例、坡面 Float32 顶点、接缝与地标，再复用 preserveLegacy、同源壳和工坊编译；小批验收后推进天然 B、水蚀 C、剩余西线 D。保持原水体、交通、角色、唯一运行时、稳定 ID、协议和真实存档；不擅自迁移坐标，不发正式 APK，不合并。每批记录冷/热/局部重生成、人工干预、QA/返工、三角面、包大小及失败率；质量门禁不可降级。全域仍未完成，候选未默认启用。
- 本轮管理会话仅复核远端源码差异与已提交测试证据并更新 handoff；容器无项目工作树，git ls-remote DNS 失败，未独立运行 npm/浏览器、未改游戏代码、未派发 Dot、未合并；NOT RUN。正式 Android、真实存档导入及移动端性能仍待验收。

### 其他恢复点（北京时间 2026-12-13 23:15，核对固定远端提交）
| 工作 | 已记录远端断点 | 状态 |
|---|---|---|
| Build 11 | feature/v040-integration@d721508b7445482660471d3380a4bbb3d9577c6f | 用户 8/8 真机功能反馈，非 S6-B 验收。 |
| S6 原始样板 | feature/s6-cave-generation@d9bebc27aee5046c33a8afc9301e5e038add3c57 | 历史原样板 233 冲突仍保留为负对照，修复在 S6-B。 |
| R01 · 正式 Build 12 | [feature/r01-android-migration@aaaa1fe](https://github.com/rrfdth2-sys/WindStars/blob/aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7/docs/R01_OFFICIAL_CONTINUITY.md) | 用户在 Windows 本机签发、Dot 独立验签并已交付手机。唯一正式包名 `art.windstars.realm.official`，版本码 12，后续同证书、同包名、递增版本。真机安装、迁档及下一版覆盖尚未确认；不上传 APK、签名密钥或玩家档。 |
| E10-B · 通用素材入库 | [feature/e10b-asset-production@7c1a979](https://github.com/rrfdth2-sys/WindStars/commit/7c1a979076c8c4985ee5a207f23eedee40fb4bf8) | 531 源条目、436 种几何、531 真实渲染；[通用增量 M4](https://github.com/rrfdth2-sys/WindStars/commit/b257689a6587c7f914c51c1f85af4eb08a20aeb6) 两入口实测第二批、重复零写入、缺件隔离、按依赖重建；50 款低模试件仅 15 款达技术门槛。正式游戏仍只含原 15 款准入，下一步面向矿区提交少量视觉/碰撞/预算送审批次。不要将候选库存写进正式发行。 |
| S5-A · 分区和增量协议设计 | [feature/s5-dynamic-world-design@52dd350](https://github.com/rrfdth2-sys/WindStars/blob/52dd350a06e0c8bbf38215474c9655033882e0f9/docs/S5_A_HANDOFF.md) | 已交付设计/数据合同；合成离线续传、闭包和回滚通过，原解析器验证五个真实 V1 包。协议 2 未接入正式游戏，真 CDN/Android/IndexedDB 待验证，下一阶段须另行授权。 |

### 上一恢复点（历史证据，不再作为任务状态）

用户要求：使用星图工坊 V2 将已验证的折光矿脉样板推广到全部既有地下矿道、洞厅、遗迹及水域；提高程序化地图生产效率，优先修复旧存档兼容，保留当前成果。用户反馈 Build 11 八项真机功能体验均通过，但旧矿洞仍有长方体白盒观感，美术未通过。原版和 B11 为不同应用，后续统一正式安装。地图与自由探索优先，NPC/复杂玩法后置。

### 固定分支、证据与恢复顺序

| 工作 | 已核实远端断点 | 状态、下一步 |
|---|---|---|
| Build 11 | feature/v040-integration@d721508b7445482660471d3380a4bbb3d9577c6f | G5 10111558dbf72da024021cc2b3ab96eaa049d788 构建冻结；G6 455192bedbf12c7f5f7f0ca92d4d1c0c4302fa1c 自动化；用户 8/8 真机反馈已记录 docs/V040_FINAL_HANDOFF.md，非量化或全机型实测。 |
| S6 样板 | feature/s6-cave-generation@d9bebc27aee5046c33a8afc9301e5e038add3c57 | 隔离试玩可交付、正式地图替换阻断。先读 docs/S6_ECHO_STUDY.md、checks/s6/pilot/blocked.json、checks/s6/SHA256SUMS.txt。 |
| S6-B 全域 | 建议 feature/s6b-underground-world，从上述 S6 断点续建 | 用户已要求下一阶段并询问进度；远端分支查询未见此分支或新增 S6 提交，本地工作 UNKNOWN。先检查实际工作树与 Dot 已有成果，勿重复开发。 |
| R01 统一 Android | feature/r01-android-migration@180e71e8c2c28679c46145b31040d8cee28ff94c | 原签名未确认可用；.official Build12 对齐未签名候选、12/12 发布门禁通过，仍为 B11 内容，不含 S6。docs/R01_OFFICIAL_FIRST_INSTALL.md。待所有者本地持久签名、备份、首装和选定主档迁移；不得擅自造密钥或覆盖旧应用。 |
| E10 素材 | feature/e10-asset-expansion@27247fb56216b49358f090b9db5b95bf6c6503e8 | docs/E10_ASSET_INTAKE.md；287 项 KayKit 候选待二进制入库及准入，不能假定已集成。 |

S6 样板范围：折光大矿厅、辉晶东西矿轨、巡矿环线。UI 与 CLI 同源，四种配方（mine/crystal/abandoned/ruins）、重复生成、种子、局部缓存、撤销恢复及 23 项非法输入拒绝通过；25 个 E09 实例、960 格、31,842 三角面、183 钟乳石、21 壁晶组、95 塌落岩体、5 木架、1 装矿支线、18 滴水源；遗迹预设仅离线生成验证，尚非全域生产。矿洞连续 6,463 步、旧栖灯谷 9,165 步、五层 33,974 步回归、11 组同机位、独立 WebGL2 离线启动通过，均来自开发测试日志，管理 AI 未独立重跑或审图。

**正式替换门禁：** 932 个旧合法合成落脚点中 699 可原位恢复，233 被新增障碍占用（矿厅88、主轨21、环线124）；tests/s6-offstage.mjs 当前应退出2。优先改几何/布景而不是改存档；复验全部932及非格心边界。任何不可保留的迁移须先提出方案并取得用户批准；不得跨墙/跨层/重置位置、清档。通过后才分区扩大。按天然岩洞、人工矿道、晶矿、废矿、遗迹、水域分类；湿区/斜坡/井道等未支持类型须可复用扩展与测试，不直接套平直干矿模板。保留原水体、交通、地标、唯一运行时与角色控制；程序批量生成+重点景观精修，不仅换色或种子。无正式合并授权。

**生成效率核查：** 已确认工作流可复用、四预设同源、确定性与局部缓存通过、自动输出上述规模几何/布景并导出 Web。尚无相同地图、相同质量、相同环境的旧手工与新管线耗时/人工干预/Token 对照，也未见 S6-B 批量生产记录；不能给出加速倍数或移动端 FPS 提升。建议 S6-B 从每区记录冷生成/热缓存/单区重生成耗时、面积/洞段数、人工编辑分钟与次数、校验/返工耗时、失败率、三角面与包大小，至少三次同机同输入测量并报告中位数；分别统计生产效率与运行时真机帧率、内存、温度，保持美术/存档门禁不降级。当前 72.325 秒为矿洞测试脚本 wall time，不是生成耗时。

**已封存交付物（仅记录摘要，管理AI未取得本体）：**
- WindStars-S6-EchoMine-Review.zip SHA256 9f981e7cb18b65a0738561df27b746d7fd3f6f4780f8ba2c280574fee877191f
- WindStars-S6-EchoMine-Source.zip SHA256 5aa7aa06f5dc506b5a18944fffae44f1a775ffc2f0cdb7609e10e7c1095b4dc2
- WindStars-S6-EchoMine-Web.zip SHA256 462a797bd341940bff1bde72d58dd3b1d9e8105c56e40024c2cdd4f16487d679

S6 仅可独立试玩，不可热装协议1或发正式 APK。S5 动态地图分区/增量更新仍为后续建议，不在此轮擅自开发。恢复时先核对实际远端和本地未提交改动，再按最新实际状态继续；不重复开发、不擅自合并 main/develop、不删除/强推、不提交签名秘密或真实存档。本次仅备份管理交接与用户要求，不派发任务、不修改游戏代码。

核对日期：2026-12-12（北京时间）。项目管理快照；不是所有 AI 本地工作树的实时视图。每个已完成状态均限定验收层级。
## 2026-12-13 16:03 · S2-X / Build 8 接管核对（最新，覆盖下方历史恢复点）
- 管理AI核实远端 feature/connected-world-studio@4c9f5af7b37cac5dd5107e25036ec44fc46eabe0，核心0.3.3 / Android versionCode 8；相对 feature/layered-world-visuals@f3532f0aecabf103fb30ab9c58f4f9591bde2717 ahead 2 / behind 0。PR #6 仍开放未合并；其他AI未提交工作 UNKNOWN。以实际最新工作树为准，不自动合并。
- Build7补测：开发记录 npm run test:protocol、npm run test:storage、node tests/strata.mjs、STRATA=1 npm run test:offline PASS，核对 checks/connected/b7/strata.txt、offline.txt 原始日志；这些是基线证据，不自动继承为Build8全回归。
- Build8编辑器MVP已实现：studio.html、studio/studio.ts、src/cartography/{layout,cells,excavation,props,traffic}.ts、world.json、tests/studio.mjs；五层预览、摆放、导入导出、校验、独立草稿试走。checks/connected/editor/roundtrip.txt：木箱碰撞高度1.07533m、定位恢复偏差0.01748m、正式存档隔离；protocol.txt 20条PASS、build.txt tsc/Vite PASS（大chunk警告）、signature.txt 同签名版本码8、assets.txt 21文件与dist一致且无编辑器入口。均为Codex原始记录，管理AI静态核对，未独立执行。
- APK 日志 SHA256 adbde6c362b91251693d0a7f6d7e6bac1511702a22db27443ee082d605f4f93a；Web ZIP 847db2f5cf6b9f322dc2f78ca8aceb42c5eddff1c2024fd1e624cfc6597b5908。未取得实际二进制，独立验签、真机、Build8旧路线全回归及新线路验收 NOT RUN。
- 实际 world.json 仅 meadow-way、meadow-stone、meadow-flower 三项；隧道/portal/lift/cable/boat 类和运行时模块已存在，但正式新增路线尚未落地。tests/studio.mjs 验证模型放置并用warp定位，不证明连续实走、召回或地下环路。traffic.ts 可跨站直接召回，需检验沿线净空、途中跳离与多站召回/安全泊位；不据此宣称缺陷已复现。
- **恢复位置**：feature/connected-world-studio 最新工作树，先 git status -sb、git log -5 --oneline；读取 DEVELOPMENT_PROGRESS.md、docs/S2_X_CONNECTED_WORLD.md、src/cartography/world.json 与 tests/studio.mjs。沿用 npm run studio 及现有模块，先实装第二地表入口→地下支路/环路→回地表，再实装一条地表至山地可召回交通；从出生点真实按键验证，补旧七站、跨层、途中保存/重载、触控、内容包和断网回归。不要重做编辑器、NPC、物理或引擎；保留稳定ID与协议安全边界。下一阶段实装未开始于本管理AI会话。
- 本轮阻塞：容器无本地工作树且 GitHub DNS 不通（git ls-remote 失败），仅通过GitHub连接器读取远端与测试证据。未改源码、未合并、未覆盖其他开发分支；本次仅更新交接总账。下一步由有可运行仓库的开发环境从上述恢复位置继续。

## 当前决策
- 原创二次元日式幻想3D观景、自由探索优先：自然风景、建筑、植被、光影、天气、动作/飞行、摄影与轻量探索。暂不扩展复杂战斗、经济、背包、角色养成或强制主线。
- 用户要求准备原 Codex 任务恢复，实际额度状态与其未提交工作未知。Claude 额度耗尽，由管理AI接手C02，已在隔离分支实现修订并接入；离线/性能延期至可玩切片完成。
- 不为候选数量而扩展范围。目标是精修出生点周边约200米并形成村庄、森林、山顶、天空岛的探索路线；V0.3.1 风景探索体验版仅为建议交付名，非正式发行。
- 用户明确要求：符合游戏风格才使用，不符合则不用，不强行融合已购入/下载/入库素材。具体资产准入规则见 CODEX_START_HERE.md；候选库存不等于运行时选用清单。
## 2026-12-13 用户最新优先级（覆盖旧任务顺序）
NPC、对话、日程、任务等扩展内容后置；已有候选保留，不删除、不重复开发。地图与自由探索优先，尽早交付本地可运行游戏基座，后续用内容更新包逐步完善。保留当前有效玩法、存档、物理及单一运行时。
当前核实的开发分支 feature/exploration-route@88113ee6dcf01e62fb6ae946e20bddb6e5924077，详见该分支 checks/s2.md：七站连续路线从出生点用实际按键通过，不用warp；F02发现和摄影辅助已接入，无新NPC；C01翼骨、G01三阶光照和边光、F03混音脚步已选择性接入；阶段测试41桌面/7触摸/19数学/5宿主物理、内容包升级回滚、构建及安卓版本码4测试APK签名记录PASS。该报告来自Codex，管理AI未独立复跑。尚无可下载APK附件经核实，安卓实机NOT RUN。最终提交未全量复跑历史套件。
本轮优先：保留已验证七站路线→精修主要观景区与地形、建筑、植被、道路、水域、镜头；补可达性和必要多层碰撞→可离线安装的Android测试包、构建产物、SHA256及安装/升级说明→实际导入、回滚、存档保持验收。新增NPC及全面性能优化不阻塞首版；不盲目扩大地图或强行用素材。
内容更新与核心更新必须区分：现有协议1 .wind.json 支持已注册 timber-inn、sky-terrace 等声明式内容，不允许注入代码；新类型、外部模型资源能力、核心逻辑和原生壳仍须兼容核心升级。不要把所有后续版本承诺为仅内容包。Android现有壳无网络权限，先支持本地文件导入；可选签名在线目录须独立配置与授权，勿声称已部署自动推送。签名、包名、版本码和存档迁移应兼容，不提交密钥。
## 基线和阶段
| 项 | 状态 | 证据 / 恢复入口 | 下一步 |
|---|---|---|---|
| main / develop | 未集成源码 | f5043d1a79cc72edb401c28019b2d764f6d089e4 | 不直接覆盖 |
| S0 导入 | 有既有验证记录，待合并 | PR #1；feature/import-v03-workspace@a7f7919c1f16086a45252aed6fc29b8885025317 | 审核与S1共同历史 |
| S1 更新、存档、云岭驿站 | 既有A01–A06浏览器PASS，真机NOT RUN，待合并 | PR #2；feature/worldcore-content@b3f920dd5286b533e8164195d06459fb7ce1522a；该分支docs/ACCEPTANCE.md、checks/ | 优先作候选适配基线，复验后决定合并 |
| 另一路WorldCore | 稳定区域/ID候选，有历史测试；与S1分叉 | feature/v03-world-core@672cc45eedeacd1368763af9e2dbbaad56614d40 | Codex比较重叠和有效差异；不双重实现 |
| S2 立体空间 | Build8 五层编辑器MVP及模型试走有PASS记录；正式新增洞道/交通待实装 | feature/connected-world-studio@4c9f5af7b37cac5dd5107e25036ec44fc46eabe0；checks/connected/editor | 按顶部恢复点实装地下环路与可召回交通 |
| S3 美术、动画 | 有候选资源，集成NOT RUN | G01、C01、Nature、G02状态如下 | 精修一处场景及角色动作 |
| S4 天气、光照 | 候选阶段，游戏验收NOT RUN | G01 / 后续环境模块 | 单一时间天气状态与渲染循环 |
| S5 高级渲染、性能 | 未确认完成 | 原总任务书 | 能力检测、降级、真机测量 |
| S6 打包与发行 | Build8 有构建、签名及资源一致性记录；正式发行未完成 | checks/connected/editor；A07–A17 尚未整体验收 | Build8全回归、安卓实测、附件核验与存档升级 |
## 并行任务与资源进度
| ID | 负责人 | 当前状态 | 证据 / 位置 | 下一步 |
|---|---|---|---|---|
| F01 QA | 免费GPT | 已入库，静态初审；游戏回归NOT RUN | WindStars_AI_Resources.zip/F01_QA | 复验楼层、门、楼梯、存档和缺包 |
| F01 Gameplay | 免费GPT | 未确认独立交付入库 | F02原报告引用F01接口，不能替代实际文件 | 查找旧交付，避免重复对话实现 |
| F02-01 NPC | 免费GPT | 独立7/7 PASS，用户决定后置 | candidates/f02-exploration | 首版不阻塞，不重复开发 |
| F02-02 发现/探索 | Codex | 已选择性接入，七站连续路线PASS（开发记录） | feature/exploration-route；checks/s2.md | 地图可达性与场景精修 |
| F02-03 摄影 | Codex | 构图辅助已接入原镜头 | feature/exploration-route；checks/s2.md | 保留有效功能 |
| F02-04 提示/标记/收集 | 免费GPT | 独立8/8 PASS，待集成 | 同上 | 地图投影、遮挡与独立存档 |
| F02-05 测试 | 免费GPT/管理AI | 本轮37/37 PASS | npm test；Node22.16.0、TS5.8.3；a5f6c244de4f6051e020e2f45b57a0c7c2113167 | 精确TS5.9.3及游戏端复测NOT RUN |
| F03-01~05 音效 | 免费GPT/管理AI | 独立复验38/38 Node + 10/10 Chromium PASS；已入库，无正式音频 | candidates/f03-audio；npm test、npm run test:browser | 保留旧正常音效；审查合法风格匹配素材，Codex共享总线适配；真机NOT RUN |
| G01 NPR | Gemini | 已入库候选，未集成 | AI Resources ZIP/G01_NPR | 验证Three.js版本与真实渲染，测试人物不作正式模型 |
| G02 环境 | Gemini | 历史有交付文件名，未确认当前仓库入库与测试 | 待核对WindStars_G02_Environment.zip | 先验收已有文件，不重造 |
| G03 场景布局 | Gemini | 建议待执行，活动工作树未知 | 计划：村庄、森林、山地；优先复用自然/建筑资产 | 先确认G02范围；完成一个精细可用场景 |
| C01 动作/IK | Claude | 已入库候选；历史15项单测PASS，宿主适配NOT RUN | AI Resources ZIP/C01_Animation | 额度恢复后择优复用；不新建循环 |
| D01 空间模块 | DeepSeek | 暂无经核实交付；不优先使用 | 旧并行任务书 | 先核对现有S1建筑，不重造 |
| TA 参考 | 技术美术 | 已入库参考；未适配 | AI Resources ZIP/TA_Reference | 许可逐项确认，按WebGL移植 |
| A01 Nature | 管理AI | glTF Release 已核实存在 | asset-quaternius-nature-gltf-e471872c817b；43,347,603 bytes；CC0 | 只选需要的模型，授权/运行时/手机复验NOT RUN |
| A02 Village | 管理AI | Release已核实上传；原始ZIP及375文件内容校验PASS | asset-quaternius-medieval-village-gltf-e60dea67c10f；55,889,551 bytes；176模型 | 仅按需加载，渲染/碰撞/真机NOT RUN |
| PM 自动入库 | 管理AI | 第三次云端发布PASS，已核实Release及附件 | 99d3304；runs/48992591129 | 后续使用原始ZIP哈希和已审核内容摘要；不重复下载 |
| A03 音效素材 | 管理AI | 复跑成功；3/4候选下载（森林、草/石脚步、木脚步），雨声超600秒审查上限拒绝；全部待试听 | run 48994400160 / artifact 16624719296；docs/AUDIO_ASSET_REVIEW.md | 更换或审查长雨声来源；试听、解包/预算/授权验证后才正式发布 |
| C02 运动物理 | 管理AI接手Claude | S1 独立分支已接入；构建、19项数学边界、5项真实宿主物理及驿站/存档回归PASS | feature/c02-traversal-integration@8ab8ca316793b5ed5009a5f542287f810e16c540；run 49000162429 | Codex核对工作树并择优接入；完整操控/Android NOT RUN，不重复开发 |
## 当前执行顺序
1. 继续 feature/exploration-route 最新工作树，地图与探索优先，NPC后置；保留已验收路线，先精修可玩地图。
2. 构建本地测试APK及可复现产物，检查签名、升级、断网运行、存档和内容包导入回滚；真机未测则标记。
3. 首版交付后按需通过兼容内容包或核心版本升级完善。暂缓全面性能优化。
## 断点更新规则（每次任务完成或中断）
每完成一轮规划、模块交付、阶段验收或任务中断时备份；更新对应任务行，不堆叠重复历史。必要的历史证据放所属分支进度文档或测试目录；本总账只保存简明状态与链接。记录日期、负责人、任务ID、实际工作分支和Commit SHA、完成项、变更文件、真实命令及PASS/FAIL/NOT RUN、阻塞、下一条可执行动作、资源路径/依赖。任何一方未提交的本地任务状态标UNKNOWN；不要推断其完成，也不要覆盖他人代码。写入前读取当前版本，写入后读回核验。若无写权限，输出精简交接记录供用户转交。
## 新窗口最短恢复指令
“继续 WindStars 项目。先读取 handoff/ai-resources 分支的 docs/CODEX_START_HERE.md 和 docs/PROJECT_STATUS.md，核对实际远端与当前工作树。按现有任务继续，不重新策划、不重复开发、不自动合并；完成后更新对应进度和证据。”

## BGM 候选计划（2026-12-12）
三首均已收到；轻量化及响度复验完成，用户已确认付费生成并授权项目上传，音频本体尚未发布。生成与下载时确认商用授权，保留来源记录；不直接仿制既有游戏音乐。不将未经选定的曲目上传公开仓库。后续按听感和实际游戏表现筛选，沿用宿主音乐系统。

## BGM-01 / BGM-02 候选交付（用户上传）
- BGM-01 Sunlit Rolling Hills.mp3，183.72s，4,365,497 bytes，原SHA256 31fa5748b1dbfdf9bd2a5858bb20c3bd6f16f1947f4b442592a0bf14a297162c；原响度-16.6 LUFS，true peak -4.8 dBFS。建议旷野日间。
- BGM-02 Mountain Inn Welcome.mp3，182.832s，4,334,737 bytes，原SHA256 e1c6a3f9e15b39621e790b60821f8535f36ccd42d8b3ecd92e0310a4c4233af8；原响度-15.3 LUFS，true peak -3.3 dBFS。建议村庄/驿站。
- 当前推荐候选ZIP WindStars_BGM01_BGM02_Candidate.zip（本地/聊天交付，非GitHub Release），3,909,137 bytes，SHA256 7c9ff5a400fcd0825f5e986a21928bb2f502b3ba89f4430945cc6cfec5c682b3；CRC PASS。44.1kHz立体声Ogg Vorbis，标称96kbps，保持完整曲式，恒定增益，移除封面与元数据。BGM01 183.68s、1,956,106 bytes、-21.05 LUFS、-8.69 dBTP、SHA256 92332c5f1ed9a7bfcbf86a917c94b6de9c9eb8f301ad5bf307d9e00f3afdd816；BGM02 182.8s、1,964,211 bytes、-21.02 LUFS、-8.96 dBTP、SHA256 07250dd74b81f497479bccb6cc611316f60587a4d6a3d636bb3cc639821dc56d。替代前次32kHz候选，不重复入库。原曲结尾明显衰减，建议完整播放、2–4秒淡入淡出及可选静默间隔，不强行无缝循环，不塞入F03环境循环。音频本身未上传公开仓库，生成时商用授权和公开再分发范围待核实；完整试听、游戏端、移动端和循环效果NOT RUN。
## BGM 01–03 最新交付与授权确认
用户确认曲目在 Suno 付费订阅有效期生成并授权上传项目。官方付费下载商用许可参考 https://help.suno.com/en/articles/9601665-what-rights-do-i-have-with-a-paid-subscription 。不得标记 CC0，不将源码许可自动扩展至音乐，不保证版权保护。保留原音频来源与哈希。
- BGM03 Floating Islands.mp3 原时长187.584s、4292477 bytes，SHA256 710ef2f1df5693b2180ffa813efc5ce87b1a4c5dcfcbacc14a64763557d6a07c。与前两首同次交付；候选Ogg 187.56s、1887136 bytes、-21.05 LUFS、-9.33 dBTP、SHA256 095ec7f5265886d2878dd7bdd2d69c70ab56ce7242d611d4c59792f34fb7ec63。
- 三首候选合包 WindStars_BGM01_03_Candidates.zip，5785686 bytes，SHA256 9a5e49eb6ab1f59a990b391f08688a78d8cce5b2c4ed39053f379c541e0ab4e4，CRC PASS；原两首Ogg字节保持不变，第三首按相同44.1kHz立体声、96kbps目标和-21 LUFS处理；完整曲目、无强制循环。附MANIFEST.json及说明。
- **音频本体尚未上传GitHub**：当前连接器无本地二进制Release上传接口，容器无法解析GitHub；不使用绕过Suno下载限制的方式。用户可用已认证GitHub网页或本地gh完成一次上传。拟用tag asset-windstars-bgm-9a5e49eb6ab1（尚未创建），只发布此合包，不重复发布两首旧包；附件SHA匹配后更新总账为已入库。
- 游戏试听、完整风格验收、Android及宿主集成NOT RUN。勿重复生成音乐。

## S2-X 最新用户反馈（2026-12-13）
用户报告新增地图初步实玩验证通过，但跨层往返不便，要求拓展地下/地表联通、复杂隧道及天地交通。拟执行 docs/S2_X_CONNECTED_WORLD.md；地图扩建计划尚未实施。光影分支 feature/layered-world-visuals@0c01d184788b4fcc7351dd3d1b26809ea8bf98e9 已继承五层地图 feature/s2-strata@c56c25f589320479e1532999328923f066e4edf0，共享 land/main/caverns 正在改动，优先完成光影后从实际最新提交续建，不开重复世界或覆盖工作。NPC后置。

## 2026-12-13 下一轮恢复：编辑工具与技术路线
用户同意暂留 Three.js/Rapier，不立即迁移 UE/Unity；下次 Codex 额度恢复后告知，先做轻量可视化地图编辑器 MVP，服务 S2-X 连通地图/交通扩建。独立开发工具，不放入 Android 游戏运行时；复用现有稳定 ID、地块、模型、坐标和声明式内容协议。建议第一版支持五层预览/切换、地标和模型摆放、洞穴中心线与断面参数、交通站点/路线绘制、保存及导出校验；先在一个小区域验证编辑→导出→实际游戏加载/碰撞→存读档，不重造完整 Unity 类编辑器。不破坏已有地图，不扩大内容协议权限，不允许内容包执行代码。新增运行时类型需兼容核心升级。后续按需做材质和光源编辑、分区加载。先完成现有光影任务和保存当前成果，再实施；具体 MVP 范围为建议。Unity URP 仅作为实机测出明确瓶颈后的独立评估备选。无自动额度监控或已发送任务的承诺。
最新核实：feature/layered-world-visuals@0c01d184788b4fcc7351dd3d1b26809ea8bf98e9，PR #6；核心 0.3.2、Android 版本码6。新增遮蔽图、环境反弹近似、坡面岩层、云和湖面着色、区域光照、风车花坡、矿口覆土、浅河与桥；源码已核实。Codex 记录七站与地下往返、七次恢复及协议通过、签名连续；最终九组同机位对照与触控分层星图回归待完成，真机整体未验收，APK 附件未核实。地图编辑器与 S2-X 全部扩展尚未开发。

## 2026-12-13 15:17 Build 7 审查与下一轮
最新 feature/layered-world-visuals@f3532f0aecabf103fb30ab9c58f4f9591bde2717，PR #6 未合并，核心0.3.2，Android版本码7（运行时修补 bd4e509）。核对源码增量、checks/visuals.md、compare.txt、spring.txt、assets-check.txt、signature.txt 和画布截图。矿顶北沿接缝和河岸镶边修复；无传送七站、八处落地恢复（最大0.04858m）有日志；九组同参数画布检查证明画面改变而非美术质量PASS。管理AI实看 meadow-before/after 和 river-after：花坡、风车、前景层次、云色与湖岸确有改善；远山几何感、风格一致性及洞内重复柱石与平整材质仍需深化。9组中8组来自Build6，Build7替换浅河对照。触控星图与离线全套为Build6证据，Build7尚未复跑；真机覆盖升级/性能未独立核实。APK日志SHA256 0f205111d25c68ba96d787aab0bb3194f173fac303e138ece2a10724e741edfb，Web ZIP d0f357224e097cfe232c630c7e926e0f14be7dd9325d005f009352a0a54bbc5a；未取得二进制附件，不声称独立验签/重算或运行。两包244款库存仅15款入游戏（与0.3.1相同），不以使用率衡量质量。下一轮：锁定Build7并复跑受影响的分层/触控/离线与升级测试；轻量地图编辑器MVP（独立制作工具，五层预览、实体/路线编辑、校验与导出；先用真实游戏接入的一个小区域验证闭环），以此制作S2-X第一条地表第二入口→地下环形支路→回地表，以及至少一条地表至山地可召回交通，再接天空；沿用已验收云舟与现有渲染，不重做引擎或物理，不开发NPC。保留已有存档、稳定ID与内容协议安全边界。适配库存屋顶/窗扇/廊架可与新区域同批做，不要求强行用尽。不要宣称编辑器或交通已开发。优先级为管理AI建议，用户已同意编辑器方向及地图/交通扩建。
