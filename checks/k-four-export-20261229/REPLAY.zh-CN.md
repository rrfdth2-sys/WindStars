# 复核与撤销

本目录不包含游戏、玩家存档、下载文件、Profile、Android 工程或私有资源。所有本地路径参数都用绝对路径。使用 Bash，Python 3.12 开启断言，Node 24.24.0。只复核已有结果时不需要浏览器和游戏。

~~~sh
sha256sum -c --quiet SHA256SUMS
python3 -B audit.py
~~~

## 从干净 Four 复建

F 为私有原版 Four 目录，内含 coach 源树、原依赖及 flags.json。I 含 field-habitat-v1/districts.json 与 flora.json。PUBLIC 含 70 个原资源，REF 含原 observe.mjs 和 walk.css。BOOT 为原 127K Four 桌面包的解压目录，OBS 指向 Four 原始 observed.json。B 取 [固定构建辅助程序](https://github.com/rrfdth2-sys/WindStars/blob/c7b386acea8e575317f8e82916c95c68be924cfd/checks/p0-128-four-20261229/build.py)，脚本先验证其摘要，只调用通用构建过程。W 为同一文件系统中全新的私有空目录，不能位于原工程或启动目录之下。未改文件可硬链接，只允许通过脚本改动单独复制的文件。

~~~sh
set -eu
umask 077
S="$PWD"
for phase in source entry
do
  nice -n 19 ionice -c 3 taskset -c "$CORE" python3 -B "$S/build_export.py" "$phase" "$F" "$I" "$PUBLIC" "$REF" "$BOOT" "$OBS" "$B" "$W"
done
cmp "$S/build-export.json" "$W/build-export.json"
cd "$W/build/runner"
node play.mjs --verify
cd "$BOOT"
node play.mjs --verify
~~~

`desktop-save.patch` 从原始 coach 根目录应用。`desktop-launch.patch` 从原始启动器根目录应用，其中包括重新构建的 Web 清单及独立 Profile。二者需要配套。初次构建请用上述脚本，不要把启动器差异应用到已经替换清单的中间版本。

## 独立检查

JAVA 指两份经核对的历史宿主参考中任一原版 android/Game.java，K 指 [8b673fd 的独立证据目录](../k-four-transfer-20261229/)，C03 指 [e235855 的差异](https://github.com/rrfdth2-sys/WindStars/blob/e2358554173e7790b4d6baff8698436c92552336/forge/c03-stairs/crest-land.patch)。只对二者做 git apply --check，不装入游戏。Node 临时目录会产生仅供本地核对的合成数据，请勿上传。

~~~sh
set -eu
umask 077
S="$PWD"
python3 -B boundaries.py "$F/coach" "$W/source/coach" "$BOOT" "$W/build/runner" "$JAVA" "$K" "$C03" > "$W/boundaries.json"
cmp boundaries.json "$W/boundaries.json"
node --v8-pool-size=1 menu_unit.mjs "$F/coach" "$W/source/coach" "$W/build/runner" "$W" > "$W/unit.json"
cmp unit.json "$W/unit.json"
~~~

## 短菜单实测

CHROMIUM_BIN 指匹配的云端浏览器文件。只在共享锁一次非阻塞申请成功时运行。退出码 73 表示本轮网页测试未跑，无等待、无重试。保留合成输入和文件到 W 内，证据仅取 web.json。使用离线启动器与浏览器移动触控模式，初始页面为全新合成空进度。浏览器记录器只读事件、摘要、设置和界面，不植入端口或游戏状态。入口自行设置高画质，相关程序事件和系统文件选择器 change 与真实触控分列。

~~~sh
set -eu
umask 077
S="$PWD"
mkdir "$W/browser"
cd "$W/build/runner"
flock -n -E 73 /tmp/windstars-render-serial.lock nice -n 12 ionice -c 3 taskset -c 0-6 node --v8-pool-size=1 "$S/web_menu.mjs" "$W/browser" "$CHROMIUM_BIN" "$F/coach"
~~~

先从菜单导出当前档，触摸「镜头震动」切换一次，再导出第二份。用「导入存档」的真实文件选择器选择第一份文件，预览确认「恢复并重启」。新页最早的候选槽必须匹配第一份载荷，导入备份必须匹配第二份。再实点「导出上次备份」，核对完整文件与第二份逐字节相同。浏览器退出后检查三个文件都仍存在，原 SaveBook 解码全部通过。云端只能证明模拟触屏菜单和隔离输出目录。

## 停用与回退

最简单的办法是继续使用原包。独立目录的进度不会自动迁回。若需撤销独立副本中的源码差异，在独立 coach 目录先执行 `git apply --check -R "$S/desktop-save.patch"`，再执行 `git apply -R "$S/desktop-save.patch"`。独立启动器目录使用 `git apply --check -R "$S/desktop-launch.patch"` 和 `git apply -R "$S/desktop-launch.patch"`。启动器和 Web 文件须恢复为同一版本，执行 `node play.mjs --verify` 校验。勿删除或搬移已有存档或旧 Profile。
