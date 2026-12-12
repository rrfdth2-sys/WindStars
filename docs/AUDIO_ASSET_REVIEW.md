# A03 音效候选审查 · 2026-12-12
目标：补充 F03 的实际音频，不增加功能，也不为凑齐类别强行采用。
来源清单 assets/audio_candidates.json：OpenGameArt 页面公开标注 CC0，作者与明确文件名已核对；尚未实际试听，不代表全部内容适合。候选获取工作流仅生成临时审查 artifact（30天），不发布 Release，不触碰主工程。获取失败不猜测文件 URL 或放宽校验。
优先试听：清幽森林、细雨、轻盈草/石脚步、柔和木板脚步。风铃（https://opengameart.org/content/wind-chimes，CC0）仅备选，F03 当前无风铃槽，沿用宿主可选触发接口，不增加模块。风、水流、村庄、浅水脚步缺乏已确认适配素材，宁可沿用原有效音效，不用错配或制造占位音。
## 建议工程预算（非实测要求）
环境循环候选先选 20–45 秒、24–32 kHz 单声道或确需空间感时立体声，最终 Ogg Vorbis/实际 Android WebView 兼容格式，推荐 48–96 kbps；短脚步 0.1–0.7秒且不超过2秒，单声道、32–64 kbps。首轮总压缩目标 <=5 MiB，解码 PCM 活跃总量目标 <=20 MiB；以真实设备测量优先。F03 的120秒/2秒上限仍有效。
## 正式准入
逐条听原文件和游戏内循环，排除现代交通、人声、强烈底噪、恐怖氛围、过重脚步；剪辑前保留来源、作者、许可及源SHA256，记录实际变更及成品SHA256。循环缝、响度、峰值、音量过渡、不同地表、真机后台恢复逐项验收。归档未试听内容只算待审，不生成运行时 manifest；正式选定后才放入资源 Release，保留原音效直到替代通过。

## 第一轮云端获取结果
run 48993951659：工作流成功，但仅草地/石板脚步7z下载成功（待解包与试听）；forest、rain、steps-wood因ffprobe不存在而失败，不能据此判定素材有问题。artifact 16625311597 为临时待审资料。增加缺失工具的安装步骤后重试；仍须试听、来源与文件审查。

## 第二轮云端获取结果
run 48994400160 成功；ffprobe 8.0.1 已安装。日志确认 forest、steps-grass-stone、steps-wood 为 DOWNLOADED_PENDING_LISTENING；rain 为 FAILED（Duration exceeds source review limit，600秒），未保留该文件。临时 artifact 16624719296，1,810,197 bytes，30天保留；未经试听、脚步包解包及完整许可复验，不作正式素材。主工程未修改。

## BGM-01 / BGM-02 候选交付（用户上传）
- BGM-01 Sunlit Rolling Hills.mp3，183.72s，4,365,497 bytes，原SHA256 31fa5748b1dbfdf9bd2a5858bb20c3bd6f16f1947f4b442592a0bf14a297162c；原响度-16.6 LUFS，true peak -4.8 dBFS。建议旷野日间。
- BGM-02 Mountain Inn Welcome.mp3，182.832s，4,334,737 bytes，原SHA256 e1c6a3f9e15b39621e790b60821f8535f36ccd42d8b3ecd92e0310a4c4233af8；原响度-15.3 LUFS，true peak -3.3 dBFS。建议村庄/驿站。
- 已本地制作32kHz立体声Ogg Vorbis候选，完整曲式，移除封面与元数据，响度复测均-20.0 LUFS，true peak均约-8.0 dBFS。BGM01 2,281,628 bytes SHA256 0a668ee0e5b7391fa83bc1758161f97c4475269519a7e347b1786e9a9debd6d9；BGM02 2,227,601 bytes SHA256 99738eb23c2bbd7b1bd4980f61f71e89635f15e637482cf64c07f48e8d06ebda。候选ZIP WindStars_BGM01_02_Candidates.zip 本地生成，CRC PASS，4,499,780 bytes。音频本身未上传GitHub，曲目授权及公开再分发范围待核实。游戏试听、无缝循环、移动端、实际宿主集成NOT RUN。保留既有音乐系统；可考虑完整播放+淡入淡出+安静间隔，不把三分钟BGM塞入F03环境循环。
- BGM03 夜晚星空待交付。
