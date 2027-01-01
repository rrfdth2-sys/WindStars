# P1 触控样式集成与独立复核

这是可选的样式增量，默认关闭。原 P1 仍使用原来的 `Play-Desktop.cmd`。验收目录、用户目录以及两种补丁的基线应当分开。

## 选一种集成方式

| 输入树 | 应用一次 | 撤回 |
| --- | --- | --- |
| 原 DryBank Desktop P1，源摘要前缀 `c8a619c2` | `git apply --check p1-driving.patch` 通过后运行 `git apply p1-driving.patch` | `git apply -R p1-driving.patch` |
| 已有岔道上排的 `7617ec1`，源摘要前缀 `4fed16d6` | 检查后运行 `git apply berth-label.patch` | `git apply -R berth-label.patch` |

在对应源码副本的根目录运行，使用补丁实际路径。表中两行二选一，不能先后叠加。两种方法都只修改 `src/style.css`，源摘要应相同。若通过独立构建器载入 Web，只需给原 P1 资源追加一个换行和 `p1-driving.css` 原字节。相对于上一版岔道候选，只追加一个换行和 `berth-label.css`。不要编辑已签名或已经交付的文件。

新规则只作用于包含 `data-m02-shaft` 按钮的动作栏，隐藏的岔道键仍是这个动作栏的子元素。为停靠键保留六个汉字的宽度，另计内边距、边框和取整余量。没有截字、缩小字体、禁用输入、拦截事件或更改行车许可。旧岔道上排样式逐字节保留，仍需要浏览器支持 `:has()`。验收使用原 P1 的游戏 JS 和资源，候选启动器只改变校验清单、样式增量文件名及隔离 Profile。未重新编译全游戏。

## 用私有输入复现

需要原 DryBank 私包、P1 私有增量、原 `1562f6b` 的 `preview.patch` 以及相同 Chromium 158、Node 24、Python 3.11 或以上和 Git。ORIG 只允许放置干净的 124 个发布文件。只读输入不包含任何浏览器 Profile。使用新的测试位置，禁止覆盖旧目录。ROW 是本仓库相邻的 `k-876-drybank-p1-shaft-row-20270101` 目录。ROW_APP 为该目录构建出的上一个候选。PILOT 必须是原 P1 同一文件系统的新目录，构建器复用只读文件，另加独立的 `label.mjs` 和 `label-update.json`。不用写入或改名原入口。回退时切回原入口即可。

```sh
set -eu
python3 -B verify.py "$DRY" "$P1" "$ORIG" "$PROOF" "$CHROMIUM" "$ROW" | cmp - source.json
node build-label.mjs "$ORIG" "$PILOT" | cmp - build.json
node "$PILOT/label.mjs" --verify
node postflight.mjs "$ORIG" "$PILOT" | cmp - postflight.json
```

两个测试入口均要求全新目录。DOM 对照从发布脚本读取原模板、原按钮文案及两版样式，删除游戏脚本，使用夹具管理显隐、文字更换和按键捕获。在 Chromium 原生触摸输入下记录点击接收者。状态变化由夹具控制，不能用于判断车辆运动、停靠或转辙是否真实发生。故意把停靠键设为禁用和按住时把短文案切换成长文案的用例只属于控件压力测试。

实绘入口调用候选启动器的 `openWorld`，使用游戏的原 Web 入口，独立空档和打开高档的原选项。只监听诊断数据、触摸、按钮边界和浏览器命中结果。角色位置、时间、车位、停车许可和地图状态均由游戏处理。只尝试一次非阻塞独占，锁忙必须保留 HOLD。

```sh
python3 -B dom-run.py "$NEW_DOM" "$CHROMIUM" "$PILOT" "$ROW_APP"
mkdir -m700 "$NEW_GAME"
cp identity.json build.json "$NEW_GAME/"
python3 -B game-run.py "$NEW_GAME" "$CHROMIUM" "$PILOT"
```

不要把新生成的记录写入这里已封存的证据。重新运行时步号和采样相位可能不同，现有断言用于复核这次记录。跨版本采样不是同一局，各自的触点结果单列。
