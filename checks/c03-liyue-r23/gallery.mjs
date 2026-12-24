// Run in the repo root. Assemble actual, uncropped WebGL frames only.
// Pass the field screenshots folder, or v03-shots for the crossing.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const [kind, root, out] = process.argv.slice(2);
const plans = {
  circuit: [
    "五层连续探索",
    "全程步行、游泳及搭乘交通   /   无传送",
    ["prism", "L−1   折光大矿厅"],
    ["waterfall", "L−2   悬瀑望台"],
    ["river-arch", "L−2   琉璃暗河"],
    ["mine-lift", "L−1 → L0   青铜矿梯"],
    ["cable", "L0 → L+1   听云索道"],
    ["elevator", "L+1 → L+2   凌霄升降台"],
    ["boat", "L+2   环星云舟"],
    ["spire", "L+2   浮光观星岛"],
  ],
  flight: [
    "风语草原至镜月湖泊",
    "触屏操作   /   连续飞行路线",
    ["launch", "展翼起飞"],
    ["rise", "抬头爬升"],
    ["cruise", "前倾巡航"],
    ["bank", "侧倾转向"],
    ["dive", "收肘俯冲"],
    ["pull", "抬翼拉起"],
    ["glide", "迎风滑翔"],
    ["splash", "收翼入湖"],
  ],
  field: [
    "全图试验",
    "触屏操作   /   野外敌人、攀爬与水域",
    ["start", "风语草原"],
    ["menu", "试验点与翼力开关"],
    ["lunge", "突进锁定"],
    ["thrust", "衔接直刺"],
    ["riser", "守卫浮空"],
    ["chase", "空中追斩"],
    ["climb-rock", "山麓岩台 · 抓墙"],
    ["top-rock", "越过台沿"],
    ["submerged", "下潜穿过石幕"],
    ["surface", "浮出暗河"],
  ],
  offline: [
    "全图包离线试验",
    "APK 内置资源   /   Chromium 触屏模拟",
    ["play", "从风语草原启动"],
    ["selector", "16 个可选起点"],
    ["powered", "展开风之翼"],
    ["glide", "切换滑翔"],
    ["village", "L0   栖灯谷"],
    ["prism", "L−1   折光大矿厅"],
    ["river", "L−2   琉璃暗河"],
    ["lift", "L+1   听云索道"],
    ["atlas", "L+2   地图与层级"],
    ["reload", "重载后恢复流芳花园"],
  ],
  altitude: [
    "空岛坠剑与矿厅收翼",
    "触屏操作   /   正常翼力，分两处实测",
    ["offshore", "飞离观星岛"],
    ["outbound", "开翼滑翔"],
    ["inverted", "收翼倒转"],
    ["descent", "旋身坠剑"],
    ["sword-first", "剑尖先触地"],
    ["feet", "双脚随后着地"],
    ["hall", "进入折光大矿厅"],
    ["underground", "贴顶收翼"],
  ],
};
assert(
  kind in plans && root && out,
  "node gallery.mjs circuit|flight|field|altitude|offline path output.jpg",
);
if (process.argv[5]) assert(/^R[0-9]+(?:\.[0-9]+)?$/.test(process.argv[5]));
const [title, sub, ...frames] = plans[kind];
const text = (value, size, x, y, color, when = "") =>
  "drawtext=fontfile=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc:fontsize=" +
  size +
  ":fontcolor=0x" +
  color +
  ":x=" +
  x +
  ":y=" +
  y +
  ":text='" +
  value +
  "'" +
  when;
const filters = ["format=yuv444p", "pad=iw:ih+51:0:0:color=0x12344a"];
for (const [i, [, name]] of frames.entries()) {
  const enable = ":enable='eq(n," + i + ")'";
  filters.push(
    text(String(i + 1).padStart(2, "0"), 20, 17, "h-35", "7bdee5", enable),
  );
  filters.push(text(name, 21, 59, "h-36", "f1f6f8", enable));
}
filters.push(
  "tile=2x" + frames.length / 2 + ":padding=8:margin=8:color=0x081f31",
  "pad=iw:ih+86:0:86:color=0x081f31",
  text(
    "WindStars    /    " +
      (process.argv[5] ??
        (["altitude", "offline"].includes(kind) ? "R23.1" : "R23")),
    24,
    26,
    35,
    "82e2ee",
  ),
  text(title, 32, 304, 29, "ffe7ac"),
  text(sub, 22, "w-tw-27", 36, "c1d6e2"),
);

const tmp = mkdtempSync(resolve(tmpdir(), "c03-footage-"));
const manifest = resolve(tmp, "gallery.ffconcat");
const files = frames.map(([key]) =>
  resolve(root, (kind === "circuit" ? "field-r23-" : "") + key + ".png"),
);
assert(files.every((p) => !p.includes("'") && !p.includes("\n")));
writeFileSync(manifest, files.map((p) => "file '" + p + "'\n").join(""));
try {
  execFileSync(
    "ffmpeg",
    [
      "-nostdin",
      "-y",
      "-v",
      "error",
      "-threads",
      "1",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      manifest,
      "-filter_threads",
      "1",
      "-vf",
      filters.join(","),
      "-frames:v",
      "1",
      "-threads",
      "1",
      "-q:v",
      "2",
      out,
    ],
    { stdio: "inherit" },
  );
  console.log("Placed", files.length, "uncropped game frames in", out);
} finally {
  unlinkSync(manifest);
  rmdirSync(tmp);
}
