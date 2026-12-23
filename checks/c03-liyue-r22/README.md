# 云上演武场 R22 · 凌云壁

[独立安卓体验包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/b9aa066daa2e44bd40c11fcb909cf54bea9c58d5/WindStars-Court-R22.apk) · [原速操作录像](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/d3c1e9d2947907e25a140c8ce27c049bfcbe213f/WindStars-Wall-R22.mp4) · [Web 压缩包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/b9aa066daa2e44bd40c11fcb909cf54bea9c58d5/WindStars-Court-R22.zip)

打开演武场，点右上角「攀爬」，朝墙推住摇杆。可以跑到墙边，也可以助跑起跳抓墙。持续前推翻上五米平台，斜推沿墙侧移。另一指拖动镜头可观察侧面。松开摇杆下落，点「蹬」跳开，按住「速攀」加速。再次点「攀爬」重试，点「归位」回到靶场。

键盘用 C 进入，W 前推，Shift 加速，空格蹬墙，T 返回。标准手柄进场后用左摇杆移动，右摇杆转镜头，RB 加速，A 蹬墙。

![演武场实际触屏界面，从助跑和交替抓墙到翻越、站稳。](ascent.jpg)

[原速录像记录](logs/film.txt)来自运动中的游戏画面。左手推杆同时右手转镜头，真实 WebGL 绘制 156 个不同的连续画面，按模拟时间播放 5.2 秒。视频无音轨。[回下载核对](logs/wall-downloads.txt)。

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

## 验证边界

- [碰撞矩阵](logs/matrix-final.txt)覆盖 10 种高度、6 种朝向、2 档速度，共 120 组，全部抵达台面。另验顶棚、疲劳、脱手、蹬离、狭窄侧缘、归鞘、门禁、重置和风车斜坡的 5 条圆柱擦碰路线。正常与快速登顶各有 8 次抓握和 1 次落脚提示，顶棚停滞期没有额外触发。
- [16 组蒙皮采样](logs/rig-final.txt)包含 0.49、0.79、1.42、2.4 和 5 米墙、快慢攀、斜爬、起跳早晚、蹬墙和两种松手高度。物理固定 60 Hz，另按 10、15、30 Hz 取渲染样本。支撑段纵向漂移按相邻样本比较，521 对腕部与 530 对踝部样本的最大值均低于 0.022 毫米。该数据仅衡量固定墙上稳定支撑段的竖向变化。
- [角色与存档回归](logs/regression.txt)覆盖自动跨阶与翻越、武器挂点、蓄力、下落攻击、锁定、突进接追斩、训练盘 144 组移动、飞行与水域控制，以及内容包和存档保护。
- [触控与标准手柄模拟](logs/touch-final.txt)通过多指速攀、斜移、蹬离、右摇杆绕视、登顶和断开时松手。未连接实体手柄。
- [首次运行记录](https://github.com/rrfdth2-sys/WindStars/blob/295c990d07f5b2a6776b734546f73c6bc86389ef/checks/c03-liyue-r22/logs/regression.txt)里独立 Node 测试缺少 Vite 构建常量，未执行到角色骨骼断言。补齐与公开构建一致的常量后，按顺序独立运行每条命令并在失败时退出。运动数学 19 项、水域 2 项及骨骼 6 项全部通过，随后执行跨阶、战斗、飞行和存档回归。
- [构建](logs/build.txt)与[安装包检查](logs/package.txt)。版本 0.4.0-R22，独立包 `art.windstars.court.r22`，离线资源 `8f7b9a47ab4b1d26`。使用临时测试签名，可与旧版共存。最低 Android 8，系统 WebView 需支持 WebGL 2。未在 Android 真机测试安装、帧率、发热和手感。
- [APK 和 Web 压缩包回下载](logs/apk-downloads.txt)按照发布分支的固定提交分别作逐字节比对和 SHA-256 校验。

### 安装包离线启动

![从 APK 读取的初始演武场、凌云壁入口和已登顶状态。](package.jpg)

[离线检查](logs/apk-boot.txt)从实际 APK 逐文件解出资源，以 Chromium 模拟 Android WebView 资源域名，拒绝外部请求。首帧移除加载界面、触屏攻击命中、归位、突进命中、进入凌云壁、持续推杆翻越登顶和返回场心均通过。此项没有运行 Android 原生层。

## 复现

在仓库根目录运行。环境为 Node 24、Chromium 156、Playwright、SwiftShader。触屏为 844 × 390 的移动浏览器模拟，手柄为标准接口模拟。

~~~sh
npm run assets
npm run test:c03-climb
bash checks/c03-liyue-r22/check-poses.sh
FILM=1 ORBIT=1 OUT=v03-shots/r22/movie node tests/c03-court-climb.mjs
VITE_C03_COURT=1 npm run build
# 设置 ANDROID_HOME（API 35 和 Build Tools 35.0.0）与 ECJ_JAR 后运行
bash checks/c03-liyue-r22/package.sh
node tests/c03-apk-boot.mjs /path/to/WindStars-Court-R22.apk v03-shots/r22/packaged
~~~
