# 云上演武场 R22.1 · 凌云壁

[安卓独立体验包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/5ea5be90e1340d98d54fc739f1a460028854abc6/WindStars-Court-R22.1.apk) · [起跳抓墙与蹬离](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/1aad0d4bcb10fc6173e425b904c063b7fe1bfb90/WindStars-Wall-Jump-R22.1.mp4) · [新旧动作对比与慢放](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/5ea5be90e1340d98d54fc739f1a460028854abc6/WindStars-Climb-R22.mp4) · [原速操作录像](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/5ea5be90e1340d98d54fc739f1a460028854abc6/WindStars-Wall-R22.mp4) · [Web 压缩包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/5ea5be90e1340d98d54fc739f1a460028854abc6/WindStars-Court-R22.1.zip) · [文件校验](SHA256SUMS.txt)

推荐安装「云上演武场 R22.1」。临时测试签名，包名 `art.windstars.court.r22p1`，可与旧体验版和正式版共存。最低 Android 8，系统 WebView 需要支持 WebGL 2。Web 包解压后通过本地静态 HTTP 服务打开。

打开演武场，点右上角「攀爬」，朝墙推住摇杆。可以跑到墙边，也可以助跑起跳抓墙。持续前推翻上五米平台，斜推沿墙侧移。另一指拖动镜头可观察侧面。松开摇杆下落，点「蹬」跳开，按住「速攀」加速。再次点「攀爬」重试，点「归位」回到靶场。

键盘用 C 进入，W 前推，Shift 加速，空格蹬墙，T 返回。标准手柄进场后用左摇杆移动，右摇杆转镜头，RB 加速，A 蹬墙。

![演武场实际触屏界面，从助跑和交替抓墙到翻越、站稳。](ascent.jpg)

[原速录像记录](logs/film.txt)来自运动中的游戏画面。左手推杆同时右手转镜头，真实 WebGL 绘制 156 个不同的连续画面，按模拟时间播放 5.2 秒。视频无音轨。[回下载核对](logs/wall-downloads.txt)。

[对比视频](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/5ea5be90e1340d98d54fc739f1a460028854abc6/WindStars-Climb-R22.mp4)全长 14.53 秒。先看 5.2 秒的真实演武场操作，接着看 R21 和 R22 的侧面对比，最后 0.5 倍速看翻越。侧面镜头用相同物理输入和时间，旧版会先到台顶。[采集记录](logs/sides.txt) · [编码信息](logs/encode.txt)。此处登顶原片和对比片使用 R22。下方的蹬墙录像使用 R22.1。

## R22.1 实际操作录像

[起跳抓墙与蹬墙落地](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/1aad0d4bcb10fc6173e425b904c063b7fe1bfb90/WindStars-Wall-Jump-R22.1.mp4)从助跑开始，保留推杆、跳跃键、斜移和镜头操作。抓墙时保持摇杆朝前。左拇指逐渐偏向右上，右手转动镜头。按「蹬」后松开摇杆，即可观察落地缓冲和起身。录像为 844 × 390 的真实演武场画面，按固定物理时间每两步输出一帧，共 144 帧，30 帧/秒、4.8 秒，无剪切，无音轨。录制环境为 Chromium 移动触屏模拟。播放帧率不代表设备性能。

![起跳、抓墙、横移、蹬离、下落与缓冲](jump.jpg)

[输入复验](logs/jump-probe.txt) · [录像中的实际状态](logs/jump-film.txt) · [视频解码检查](logs/jump-encode.txt) · [下载复核](logs/jump-downloads.txt)

## R22.1 的高墙修正

[9136ff6](https://github.com/rrfdth2-sys/WindStars/commit/9136ff6fdd429ef7e0ef77cc7e73d1c96046f798) 修复了两种脱手问题。胶囊竖侧接触点滑到脚底上方约 0.30 米时，已经抓住的墙面会在 0.34 米处复查同一碰撞体、距离和朝向。新起攀门槛仍为 0.32 米。仅当已经进入实测台沿最后 0.30 米时，允许消耗最后 3% 体力完成翻越。

体力耗尽后保留下落、侧移和松手反馈，落地并松开朝墙的方向再试。保持原方向不会一恢复体力就自动吸回墙。重置、切入水中、飞行、滑翔或踏上移动载具时会清理脱手标记。没有额外存档字段。

| 物理场景，满体力从距墙 3.35 米处出发 | 普通攀爬 | 速攀 |
| --- | --- | --- |
| 20 米墙 | 最高 13.83 米，脱手 100 步后落地 | 通过台沿，落在 20 米平台 |
| 24 米墙 | 最高 13.82 米，脱手 99 步后落地 | 最高 19.73 米，脱手 119 步后落地 |

[原问题记录](logs/endurance-before.txt)和[修复后 120 组加 4 组高墙测试](logs/matrix-patch.txt)。物理每秒 60 步，高墙仅用于回归。实际演武场的凌云壁为 5 米。

[补丁构建](logs/build-patch.txt) · [APK 校验](logs/package-patch.txt) · [从 GitHub 下载复核](logs/patch-downloads.txt)。版本 0.4.0-R22.1，版本号 23，资源 `0eb8bc95c33816fc`。已核对独立包名、启动项、v2/v3 签名和压缩包内全部 23 个资源。未使用正式签名或更改正式应用。

## R22.1 实测画面

![R22.1 角色侧视的触墙、换手和翻越六帧](steps.jpg)

[16 组蒙皮采样](logs/rig-patch.txt)在补丁上重跑通过。图取自五米直墙第 48、72、126、228、252、268 步。所有组合中手部最小间隙 3.69 毫米，靴部 1.25 毫米。稳定支撑的相邻样本中，521 对腕部和 530 对踝部的竖直位置变化最大值均低于 0.022 毫米。测量范围和取样限制见下文。

[扩展高墙测试](logs/matrix-long.txt)在原有 120 组的基础上，将长墙扩至 48 组。普通攀爬选用 11.5、13.5、20、24 米。速攀选用 19、20、21、24 米。每种高度跑 6 个朝向，24 次登顶、24 次耗尽脱手。后者持续向墙推杆至落地后 45 步，没有自动抓回。松开再推均能起攀。

![从 R22.1 的实际 APK 资源启动、进入攀爬挑战、触摸推杆登顶](offline.jpg)

[包内离线测试](logs/patch-boot.txt)用实际 APK 的资源，拦截并拒绝外部网络请求。模拟应用的本地资源域名和版本查询，检查移除开屏、点按攻击命中、归位、突进命中、进入墙前、持续触屏推杆、抓墙、翻越、登顶及返回场心。此项未运行 Android 原生层。

[并行开发期间的角色回归](logs/court-release.txt)涵盖步行、转向与急停、跑跳、游泳、潜水、飞行、平台、触屏场地、普攻四段、键盘与手柄七连、三段蓄力、旋转下落及收剑。这轮测试在高墙补丁开发期间分批启动。高墙碰撞、实际蒙皮和 APK 离线流程另使用 9136ff6 的运行时代码复测。

[补丁触控日志](logs/touch-patch.txt)记录五米墙双指转镜头、向墙加速、斜移、按键蹬墙、松杆下落和归位。还检查了爬墙中不响应挥剑、模拟手柄转镜头和断开后清除输入。未连接实体手柄。

[固定版本回归](logs/reg-patch.txt)在 3604840 上运行，运行时代码与 9136ff6 一致。C03、C06、剑技位移、锁定连段、训练盘 144 组组合、飞行水域以及内容包和旧存档测试均通过。

[固定版本 S2-X 全程回归](logs/s2x-patch.txt)通过五层连续探索、旧矿道、地下河双向潜泳、升降梯、缆车、云舟、桥上存档恢复、浏览器导入导出及内容包卸载回退。使用既有测试自带的 WS_NAV_TIMEOUT 参数为软件渲染留出页面加载时间，保留原路线、物理步长、断言和地图。未改交通和地图模块。

## 同一角色的动作对照

![上排 R21，下排 R22。从左到右分别是接触、抓墙、换手、翻越。](comparison.jpg)

上排取自 ec19992，下排取自 acdf36e。两个版本使用同一份璃月 GLB、同一台正交镜头和五米测试墙，按角色胶囊高度对齐。对照帧为 48/48、75/99、105/157、144/228，后面三对的高度差小于 2 厘米。两版上攀速度不同。

| 同一路线的测量 | [R21](logs/baseline.txt) | [R22](logs/straight.txt) |
| --- | ---: | ---: |
| 攀爬状态在这趟上墙中持续的物理步数 | 12，分散进入 | 205，连续进入一次 |
| 手部顶点与墙体最小有符号间隙 | −300.31 毫米 | +3.69 毫米 |
| 靴部顶点与墙体最小有符号间隙 | −216.34 毫米 | +3.17 毫米 |

测量从实际蒙皮后的顶点取得。按最大骨骼权重归组，取墙面外侧距离和高出台面的距离两者中的较大值。负数表示同时进入墙面和台面以内。检查覆盖测试墙附近的采样帧及主要肢体、躯干、武器和尾部，不保证任意场景下发丝、衣摆或装饰件均无穿插。

## 动作与碰撞

- 6da56e7 接入 `Adventure.tick`、`Physics.move` 和 `Character.update`。acdf36e 加入触墙前的准备、空中抓墙、蹬离过渡、低墙抬靴及斜向通行。角色骨架、游戏主循环、存档格式、地图内容和正式应用 ID 保持原有接口。
- 胶囊接触高于脚底 0.32 米的固定墙面，向墙输入分量大于 0.42 才起攀，攀爬中保持阈值为 0.26。贴近移动载具或已登记的门禁不会获得抓点。前方 1.08 米内的预判射线只调整姿势。上升、横移、跳开和翻过边缘仍由 Rapier 求解。
- `MotionSample.observeWall` 按实际爬升累计换手进度。每 0.94 米一个左右周期，交替抓握，脚在对侧承重。平均目标速度随输入改变，速攀增加 0.68 米/秒。受阻时按解算后的位移更新，不播放原地循环。换手轻响和台沿落脚复用脚步声通道。
- `ClimbPose` 在墙面坐标中求解肩、肘、腕与髋、膝、踝。腕部转角上限 1.46 弧度，膝盖沿原单轴弯曲。接近台沿时先抬腕扣住，胸腹前移，主腿抬起越过边线，站稳后交还地面接触解算。剑和鞘绕同一个腰侧挂点转出，尾巴沿原有分节链滞后摆动。

## R22 原版验证边界

- [碰撞矩阵](logs/matrix-final.txt)覆盖 10 种高度、6 种朝向、2 档速度，共 120 组，全部抵达台面。另验顶棚、疲劳、脱手、蹬离、狭窄侧缘、归鞘、门禁、重置和风车斜坡的 5 条圆柱擦碰路线。正常与快速登顶各有 8 次抓握和 1 次落脚提示，顶棚停滞期没有额外触发。
- [16 组蒙皮采样](logs/rig-final.txt)包含 0.49、0.79、1.42、2.4 和 5 米墙、快慢攀、斜爬、起跳早晚、蹬墙和两种松手高度。物理固定 60 Hz，另按 10、15、30 Hz 取渲染样本。支撑段纵向漂移按相邻样本比较，521 对腕部与 530 对踝部样本的最大值均低于 0.022 毫米。该数据仅衡量固定墙上稳定支撑段的竖向变化。
- [角色与存档回归](logs/regression.txt)覆盖自动跨阶与翻越、武器挂点、蓄力、下落攻击、锁定、突进接追斩、训练盘 144 组移动、飞行与水域控制，以及内容包和存档保护。
- [触控与标准手柄模拟](logs/touch-final.txt)通过多指速攀、斜移、蹬离、右摇杆绕视、登顶和断开时松手。未连接实体手柄。
- [首次运行记录](https://github.com/rrfdth2-sys/WindStars/blob/295c990d07f5b2a6776b734546f73c6bc86389ef/checks/c03-liyue-r22/logs/regression.txt)里独立 Node 测试缺少 Vite 构建常量，未执行到角色骨骼断言。补齐与公开构建一致的常量后，按顺序独立运行每条命令并在失败时退出。运动数学 19 项、水域 2 项及骨骼 6 项全部通过，随后执行跨阶、战斗、飞行和存档回归。
- [构建](logs/build.txt)与[安装包检查](logs/package.txt)。版本 0.4.0-R22，独立包 `art.windstars.court.r22`，离线资源 `8f7b9a47ab4b1d26`。使用临时测试签名，可与旧版共存。最低 Android 8，系统 WebView 需支持 WebGL 2。未在 Android 真机测试安装、帧率、发热和手感。
- [APK 和 Web 压缩包回下载](logs/apk-downloads.txt)按照发布分支的固定提交分别作逐字节比对和 SHA-256 校验。

### R22 安装包离线启动

![从 APK 读取的初始演武场、凌云壁入口和已登顶状态。](package.jpg)

[离线检查](logs/apk-boot.txt)从实际 APK 逐文件解出资源，以 Chromium 模拟 Android WebView 资源域名，拒绝外部请求。首帧移除加载界面、触屏攻击命中、归位、突进命中、进入凌云壁、持续推杆翻越登顶和返回场心均通过。此项没有运行 Android 原生层。

## 复现

在仓库根目录运行。环境为 Node 24、Chromium 156、Playwright、SwiftShader。触屏为 844 × 390 的移动浏览器模拟，手柄为标准接口模拟。

~~~sh
npm run assets
npm run test:c03-climb
bash checks/c03-liyue-r22/check-poses.sh
ORBIT=1 OUT=v03-shots/r22/inputs node tests/c03-court-climb.mjs
FILM=1 ORBIT=1 OUT=v03-shots/r22/movie node tests/c03-court-climb.mjs
WALL_JUMP=1 OUT=v03-shots/r22/jump-input node tests/c03-court-climb.mjs
WALL_JUMP=1 FILM=1 OUT=v03-shots/r22/jump node tests/c03-court-climb.mjs
bash checks/c03-liyue-r22/encode-jump.sh v03-shots/r22/jump
VITE_C03_COURT=1 npm run build
# 设置 ANDROID_HOME（API 35 和 Build Tools 35.0.0）与 ECJ_JAR 后运行
bash checks/c03-liyue-r22/package.sh 22.1
node tests/c03-apk-boot.mjs /path/to/WindStars-Court-R22.1.apk v03-shots/r22/packaged
~~~

### 其他回归

~~~sh
set -e
export WS_NAV_TIMEOUT=240000
npm run test:c03
npm run test:c06
node tests/c03-drive.mjs
node tests/c03-lock-chain.mjs
node tests/c03-court-floor.mjs
npm run test:traversal
npm run test:storage
npm run test:s2x
~~~

### 对比片复现

在两个单独的工作目录分别检出 R21 的 ec19992 和 R22 的 acdf36e，安装依赖并执行 `npm run assets`。两边都使用 R22 的 `tests/c03-climb.mjs`，R21 仅复制这一测试脚本，保持运行时代码不变。以下 `OUT` 指向共享的绝对路径。先在 R22 运行上方 FILM 命令生成 movie 目录，再录两边的侧面。

~~~sh
export ANGLE=1.435 PITCH=.8 FRAMES=all WIDTH=444 LIMIT=310
# 从 R21 根目录运行
REFERENCE=1 OUT=/path/to/r22/oldside node tests/c03-climb.mjs
# 从 R22 根目录运行
OUT=/path/to/r22/newside node tests/c03-climb.mjs
# 最后在当前分支根目录运行，依赖 ffmpeg、ffprobe 与 Noto Sans CJK
bash checks/c03-liyue-r22/encode.sh /path/to/r22
~~~
