# WindStars 127K · 窗座联合候选增量恢复包

**仅供恢复工程。不能启动游戏或安装到手机。** 目标只有 `e9b6591` 加 `454818c`。原版 APK 可以校验、取回静态资源，不能单靠 APK 补出新程序。包内没有游戏整包、私有源码树、存档、签名或可执行启动器。

## 本轮找回了什么

| 项目 | 结果 |
|---|---|
| 原诊断版 APK | 16,317,323 字节，核对整包、101 项内置网页文件、原入口与四个本地引用 |
| 原静态资源 | 70 项共 22,782,773 字节，逐字节内容摘要匹配 e9b6591 的已存清单，独立提取后全部复核 |
| 源码差分 | 3 份均与对应提交的原补丁一致，目标文件清单和 Git 解析通过 |
| 独立的九个新增文件 | 实际应用、校验每项摘要、拒绝重复、反向撤回，恢复空目录 |
| 错误输入 | 不完整源码、错误 APK、已有输出目录、把 APK 当源码、把原版网页当候选均已拒绝 |
| 完整源码合入、构建与入口启动 | **本轮未运行**。缺原联合目录和私有编译输入。未测 Windows、Android 或 FPS |

云端工作区的原候选 `private/join`、e9b6591 的 `private/join` 及 437291b 的 `mobile/coach` 均已缺失。按文件名和摘要检查工作区相关文件与归档，未发现对应入口。已保存的旧版 Four、Mirror K Web 预览及 849 文件早期源码均不能直接作为本目标的源码输入。没有尝试拼接不同版本的 JS，也没有把旧版运行结果当成新候选。

最短恢复途径有两种。若找回精确的 `454818c/web1/runner`，直接做下方 Web 校验。若找回任一受支持的原始 `coach` 源码目录，先恢复源码。重新编译还需要原来的 `flags.json`、依赖与 Four 构建输入，详见末节。

## 已有 APK 时

使用 Python 3.10 或更高版本及 Git，解压后在本目录执行。命令不会修改原件。下面的 `original.apk` 指之前私有交付的 `WindStars-127K-Mirror-Perf-1.apk`，用实际路径替换。

```sh
python3 -B recover.py audit
python3 -B verify.py
python3 -B recover.py apk "/path/to/original.apk"
python3 -B recover.py assets "/path/to/original.apk" "/work/new-public"
python3 -B verify.py "/path/to/original.apk"
```

`assets` 只提取 [清单](assets.json) 中列出的静态文件。它们没有游戏入口。工具不会加载网页或访问浏览器档案。原 APK 的 SHA-256 为 `6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723`，内置网页清单为 `9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff`。这份旧清单已实测被目标校验拒绝。

## 已有私有源码时

从下表任意一层的完整源码目录开始。路径指向包含 `src`、`tools` 和 `package.json` 的 `coach` 本身。每次输出选择父目录已存在、目标尚不存在的独立路径。保留原工作区，勿将用户档放入源码目录。工具忽略顶层依赖目录和版本控制目录，不接受指向外部的源码软链接。

| 基线 | 文件数 | 构建校验数 | 本层内容 |
|---|---:|---:|---|
| 437291b | 861 | 87 | 自由传送诊断版原始私有源码 |
| 3771d1c | 870 | 96 | 地下落脚和三处游记 |
| e9b6591 | 870 | 96 | 已合流的角色控制及前闪 |
| 454818c | 870 | 96 | 客车窗座隐藏步行控件，起身恢复 |

```sh
python3 -B recover.py source "/work/original/coach"
python3 -B recover.py apply "/work/original/coach" "/work/updated/coach"
python3 -B recover.py source "/work/updated/coach"
python3 -B recover.py apply "/work/updated/coach" "/work/reverted/coach" --to e9b6591
```

工具先按文件相对路径和原始字节验整树 SHA-256，逐一核对构建器内的源码摘要。只在临时副本内按序应用所缺补丁，逆序撤回，核对原树后重放，最后写入新目录。若从 e9b6591 开始只需最后一份。恢复到其他已知层可指定 `--to 3771d1c` 或 `--to 437291b`。目标树为 `3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024`。完整中间摘要、补丁路径和各文件前后摘要见 [plan.json](plan.json)。Git 版从上游目录读取已提交原补丁，私有压缩包自带相同字节。

## 找回编译输入或目标网页时

本包没有构建所需的依赖目录、原 Four/coach、场景输入、观察脚本、运行库或原启动器。复用 [已固定的构建脚本](https://github.com/rrfdth2-sys/WindStars/blob/ce6086ec6d53c1ebe3cc816f04604ca18d37642a/checks/p0-128-four-20261229/build.py) 和 [原构建约束](https://github.com/rrfdth2-sys/WindStars/blob/454818caa96824c0c59aec3b028368fb83e77920/checks/k-mirror-coach-ui-20261230/build.py)。原开关文件摘要为 `c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1`。原有 57 个开关不变，沿用完整地图与高画质，分区实验、其他性能候选以及新动物均没有加入。原双挡架与 0–5.8 米禁接段保留，新轨 0 米。

仅对找回的完整独立目录执行下列校验。脚本核对 Web 入口、101 项清单、70 项静态资源、运行库和两个原启动文件，不执行目录内的程序。若任一不匹配，请保留原件，停止使用该目录作为目标。

```sh
python3 -B recover.py web "/work/web1/runner"
```

目标 Web 清单为 `029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917`。原启动器在其自身目录执行 `node play.mjs --verify` 应给出 `OK 101` 和同一摘要。只有找回并验证原启动目录后，才可在独立解压目录与全新测试资料中使用原 `Play-High.cmd`。不要复制或覆盖旧 Profile。本轮未启动该入口。上次成功的 [横屏触控记录](https://github.com/rrfdth2-sys/WindStars/blob/454818caa96824c0c59aec3b028368fb83e77920/checks/k-mirror-coach-ui-20261230/README.zh-CN.md) 仅说明历史状态。本轮独立验证记录见 [evidence.json](evidence.json)。
