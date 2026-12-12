# WindStars · 风与群星之境

开放世界 · V0.2 审查基线

一款以观景与短程飞行为主的第三人称单人网页游戏。可玩边界约 496 × 496 米。角色、楼阁、动作与纹理为这个项目生成。浏览器在本机运行 Three.js、WebGL 2、Web Audio 和 Rapier WASM，首次交互后开始播放声音。

![风语草原](v02-shots/meadow.png)

## 启动

建议使用带硬件加速的新版 Chromium 或 Chrome。手机建议横屏。使用 Node.js 22 或 24。

- 下载发布包后解压，在含有 index.html 的目录执行 `python3 -m http.server 3000`，浏览器访问 http://localhost:3000/ 。
- 本源码包需先运行 npm ci 和 npm run build 生成 dist，再执行 `python3 -m http.server 3000 --directory dist`。若需开发，按下方步骤启动。
- 同一可信局域网的手机可打开电脑局域网 IP 的 3000 端口。只需静态服务，不能双击 index.html 加载跨文件资源。

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 3100
# 另一个终端
npm run build
npm run preview
```

## 操作

| 操作 | 键鼠 | 手机 |
| --- | --- | --- |
| 移动、慢走、冲刺 | WASD、按住左 Ctrl、按住 Shift | 拖摇杆、小幅推动、按住奔跑 |
| 调整视角和距离 | 按住右键拖动、滚轮 | 空白处拖动、双指缩放 |
| 跳跃、开合滑翔翼 | 空格、空中再按 | 跃、空中再点 |
| 攀爬、游泳 | 持续向高墙或深水移动 | 推动摇杆靠近 |
| 银辉剑舞 | 左键轻点连击，按住约 0.42 秒后松开蓄力，空中轻点下落 | 剑形键 |
| 风龙之跃 | E，冷却 5 秒 | 风纹 |
| 霜星降临 | Q，冷却 18 秒 | 雪花 |
| 龙翼巡游 | R 切换，空格升高，Shift 俯冲 | 翅膀、升、俯冲 |
| 闪避、交互 | X、F | 双箭头、菱形 |
| 全境地图与传送 | M 或点击小地图 | 点击小地图 |
| 自由摄影 | P 或相机，WASD 平移、空格和 Shift 升降 | 相机、摇杆、升降 |
| 纯净画面 | H，再按 H 或单击空白处恢复 | 摄影或设置里隐藏，轻触恢复 |
| 设置 | Esc、齿轮或时钟 | 齿轮或时钟 |

屏幕下方三条细条从上到下对应生命、飞行能量、体力。地图白色点位待解锁，青色可传送，红点为当前角色，金点为散落星光。七个地点和三十枚星光的进度存储在当前浏览器的 wind-stars-v1 键中，保留旧版前五个地点编号。刷新后从草原出发。角色状态、刚体与机关会重置。

## 推荐路线

1. 出生后沿左侧小径下坡。风车附近按 E 或 F，靠近东侧风场升空。在湖中瀑布南侧也可乘风。
2. 接近湖畔晶石后，走进水里试用 Q。冰面约 13 秒后消融。使用 R 升高到浮岛上方，关闭巡游后滑翔，空中再跳一次收翼。
3. 草原右侧是流灯古镇。靠近木箱、桶和圆石按 F。敌方灵体进入近距离后会追逐、攻击。被击败会回到草原，已收集的星光不丢失。
4. 从湖东沿河向上游寻找石桥和峡谷栈道。从西岸进入银月森林，在观景点北侧按 F 或 Q 打开月门。日落前到星落山峰，开启摄影模式，可以从高空俯瞰全境。

## 发布

将 dist 的全部内容上传到支持 HTTPS 的静态站点。保持 assets、basis、licenses 目录和所有 GLB、KTX2 文件的相对位置。项目采用相对基址，支持子目录。netlify.toml 指定构建命令与发布目录。请提供正确的 JS、WASM、GLB、KTX2 MIME 类型，避免把 404 资源重写成 HTML。若有 CSP，请允许本站脚本、WebAssembly 编译及 Blob Worker。建议打开 Brotli 或 gzip。只有带哈希的 assets 适合永久缓存，替换模型时请同步刷新 CDN。

## 画质与性能

触屏默认低档，电脑默认中档。可以在齿轮内设置 4 档画质、自适应分辨率、相机震动、径向动态模糊、时间、天气、音量与性能面板。低档关闭反射、动态阴影和屏幕后处理。中档开启湖区反射与阴影。高档增加水面屏幕折射、九点高亮扩散、色彩分级和可选动态模糊。极致档扩大精细地形与树木范围，增加反射与阴影分辨率。性能统计包含额外反射和后处理绘制。JS 堆数据仅在浏览器提供时显示，不代表整机或 GPU 内存。

## 源码与资源

| 文件 | 主要内容 |
| --- | --- |
| src/main.ts | 启动、输入、固定步调度、相机、UI、进度与渲染 |
| src/physics.ts | Rapier 世界、九块局部高度场、胶囊控制器、刚体与射线 |
| src/game.ts、effects.ts | 状态、技能、交互、敌人及特效池 |
| src/character.ts | AnimationMixer、两段腿部 IK、足部锁定、轮廓、发饰和尾部运动 |
| src/assets.ts、render.ts、sky.ts | GLB、KTX2、光照着色、天空、水与后处理 |
| src/land.ts、nature.ts、eco.ts、peaks.ts | 地表、山脊、分块植被和远景 |
| src/art.ts、valley.ts、batch.ts | 地标、城镇、桥、机关、环境生物与批处理 |
| src/map.ts、audio.ts | 地图绘制和实时音频合成 |
| public/ | 预生成资产、Basis 转码器与许可 |
| tools/ | 原始模型、动作和笔触纹理生成代码 |

已提交游戏所需的预生成文件，普通构建不需要重新生成。若要修改造型，可在完成 npm ci 后运行：

```sh
node tools/rig.mjs
node tools/house.mjs
# 可选，Python 3 + Pillow 重新绘制纹理。以下编码器为 Linux x86-64 版本
python3 tools/texture.py
node_modules/basisu/bin/linux/x64/basisu -ktx2 -mipmap -q 190 -file tools/strokes.png -output_file public/strokes.ktx2
npm run build
```

GLB 使用 EXT_meshopt_compression，导入其他 DCC 软件前请确认支持该扩展。角色曲面、骨骼蒙皮、运动轨迹、楼阁、音乐与环境几何均以源码为准。未使用第三方游戏角色、贴图或配乐。第三方说明见 public/licenses/NOTICE.txt、public/THREE-LICENSE.txt 和 public/basis/README.md。验收步骤与已知问题详见 TESTS.md。
