# 溪风村 · B03 两户门、室内与旧墙回归

这是浏览器宿主**隔离试验**，不是溪风村已建成。开发分支以 B24 为基准；未改正式地图、身份、存档、资产准入或 APK。候选均 HOLD。原件、派生 GLB、人物截图不随 Git 发送；文件名、哈希、还原入口见本目录。只有 101 默认版两户完成试验，不代表随机种子、其他模板、工坊正式准入或移动端性能已通过。

## 复现

按 intake.md 的 Python 环境、原件及包锁准备；需要 B24 已校验的游戏资源和 Chromium。下方 OUT 指向仓库以外、尚不存在的新目录。不得向 public/ 写入。
```
python3 -B tools/v01b_prepare.py "$ZIP" "$OUT"
cmp "$OUT/index.json" studio/forge/rustic-probe.json
node_modules/.bin/tsc --noEmit
CHROMIUM="$BROWSER" WS_NAV_TIMEOUT=180000 node tests/v01b-host.mjs "$OUT"
CHROMIUM="$BROWSER" node tests/f01-door-cycle.mjs
CHROMIUM="$BROWSER" node tests/timber.mjs
CHROMIUM="$BROWSER" node tests/v01b-legacy.mjs > /tmp/candidate-contact.json
TEST="$PWD/tests/v01b-legacy.mjs"
(cd "$B24" && CHROMIUM="$BROWSER" node "$TEST") > /tmp/b24-contact.json
cmp /tmp/{b24,candidate}-contact.json
```

* B 类：沿用原小屋生成器、冻结原盘材质。取 LOD0 唯一锚点及室内碰撞，保留门框，去掉烘焙门扇和把手（每栋 −24 面）；候选代理 35 个地基/墙面/门框/室内长方体，另从实际 COL 网格读出两块倾斜屋面，再由宿主添加 1 扇可动门。源码只接收指定 SHA-256。C 类：试验地块借用现有空地，不作为村庄选址。D 类：DEV 适配经 Resources、Physics 和 WorldCore 的 tick/interact/inside 进入现有流程，无第二个时钟。原 1.2 m 交互半径、门轴及开口尺寸、0.3 m 半径角色、0.32 m 踏步门限不变。基座、台阶各 0.25 m 网格检验，最小埋深 0.02 m、表面净差 0.01 m。
* 故障：首次实测在门内 2.13 m 处尝试关门，距把手超范围；改为行走到把手附近。第二次实测对关闭门扇长按前进触发 5 帧攀墙，最高抬升至楼面以上 0.315 m。现在 Physics 只在显式登记候选门扇/门框的碰撞体时忽略自动攀爬判定，门仍为实体。默认空集合，销毁时解除登记。门轴依照本地 +Y，1/60 s 步进，以现有木门速度 2.55/s 运行；扫掠轨端最大步距 12 mm，保护半径含控制器偏移和保守余量 330 mm。
* host.json：真实游戏 / 入口，844×390 触屏浏览器，手动推进宿主 60 Hz，非帧率指标。只在各试验开始定位一次；触摸 #F 实际开门，另用 W/S/F 进入、室内关门、尝试撞门、退后重开、走出、每户再连续 20 轮完整开关、关门中进入触发回开、第二次走出。阁楼户首层 2065 步、单层户 2067 步；两户各仅定位后 1–3 步初始落地时离地，通行段 0 离地、0 攀爬、0 飞/泳、0 非有限数；门扇与 Rapier 位置偏差峰值 0.0051 mm，转角差 < 0.0000001 rad。篡改字节、重复门、门洞堵塞、基座悬空、入口超高均拒绝。每户退出卸下 38 个碰撞体。截图哈希仅绑定本次，天气、时钟和渲染时刻可变。角色自动生成的上层未作为可达空间验证。
* legacy.json：另用旧驿站 F01 夹具（非整游戏），B24 原码和本分支的旧墙、关门、开门各 180 步 Rapier 逐步位置、墙面分类、着地状态摘要逐字节相同。旧墙 53、关门 56、开门 0 个墙面命中帧；原 F01 关门闯入、快速反复开关、20 轮、楼梯与二层通行回归均通过。编译 noEmit 通过。
* 截图复核：两屋真人比例、门框和首层空间可辨。有单层屋窗边材质重复、近景门口遮挡画面、旧地块原有物件提示穿入等美术与环境兼容待办。该试验不批准美术入库。扩展区实际坡地、跨区存读及加载、W11、Android 真机仍 NOT RUN。回退丢弃独立测试分支，未注册的 B24 不加载实验素材。
