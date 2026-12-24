// From the repository root, pass the TOUR + TIMELAPSE output directory and
// a new MP4 filename. Keep the whole 844 x 390 play area and live touch HUD.
// Four original frames per simulated second play at 24 fps (6x).
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const [source, target, version = "R23.5"] = process.argv.slice(2);
assert(
  source && target?.endsWith(".mp4") && /^R[0-9]+(\.[0-9]+)?$/.test(version),
);
const dir = resolve(source),
  file = resolve(target);
const read = (name) =>
  readFileSync(resolve(dir, name), "utf8").trim().split(/\r?\n/);
const [cols, ...frames] = read("recording.csv");
assert.equal(cols, "tick,metres,x,y,z,wing,mode");
const trace = read("tour.csv")
  .slice(1)
  .map((row) => row.split(","))
  .filter(([t]) => +t % 15 === 0);
assert.equal(trace.length, frames.length);
const images = readdirSync(dir)
  .filter((name) => /^tour-\d{4}\.jpg$/.test(name))
  .sort();
assert.equal(images.length, frames.length);
assert(frames.length > 200);
const samples = frames.map((row, i) => {
  assert.equal(images[i], "tour-" + String(i).padStart(4, "0") + ".jpg");
  const [tick, metres, x, y, z, wing, mode] = row.split(",");
  assert.equal(+tick, i * 15);
  assert.deepEqual(
    [tick, x, y, z, wing, mode],
    trace[i].filter((v, n) => n !== 5),
  );
  assert(+metres >= 0 && +wing >= 0 && +wing <= 1 && Number.isFinite(+y));
  return { tick: +tick, metres: +metres, height: +y, wing: +wing, mode };
});
assert.equal(samples.at(-1).mode, "ground");
assert(samples.at(-1).metres > 1200);
const fps = 24;
const pad = (n) => String(n).padStart(2, "0");
const clock = (sec) =>
  pad(Math.floor(sec / 60)) + ":" + pad(Math.floor(sec % 60));
const ts = (i) => {
  const cs = Math.floor((i * 100) / fps);
  return "0:" + clock(cs / 100) + "." + pad(cs % 100);
};
const ass = [
  "[Script Info]",
  "ScriptType: v4.00+",
  "PlayResX: 844",
  "PlayResY: 496",
  "ScaledBorderAndShadow: yes",
  "WrapStyle: 2",
  "[V4+ Styles]",
  "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
  "Style: UI,Noto Sans CJK SC,26,&H00F4F8F9,&H00000000,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,4,0,0,0,1",
  "[Events]",
  "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
];
const tint = (hex) => hex.slice(4) + hex.slice(2, 4) + hex.slice(0, 2);
function line(i, text, layer = 1) {
  ass.push(
    [
      "Dialogue: " + layer,
      ts(i ?? 0),
      ts(i === null ? frames.length : i + 1),
      "UI",
      "",
      0,
      0,
      0,
      "",
      text,
    ].join(","),
  );
}
const pale = "E0EEF6",
  cyan = "78EAF4",
  gold = "FFDB89";
function label(i, x, y, value, color = pale, size = 25, anchor = 4) {
  line(
    i,
    "{\\an" +
      anchor +
      "\\pos(" +
      x +
      "," +
      y +
      ")\\fs" +
      size +
      "\\c&H" +
      tint(color) +
      "&}" +
      value,
  );
}
function bar(i, w, color, layer) {
  const x = Math.round(w * 158);
  if (x > 0)
    line(
      i,
      "{\\an7\\pos(588,462)\\p1\\c&H" +
        tint(color) +
        "&}m 0 0 l " +
        x +
        " 0 " +
        x +
        " 10 0 10{\\p0}",
      layer,
    );
}
label(null, 19, 24, "WindStars   /   " + version, cyan, 24);
label(null, 422, 24, "全图连续绕飞   ·   6 倍速", gold, 27, 5);
label(null, 747, 24, "Web 触屏模拟", pale, 22, 6);
label(null, 129, 466, "航程", pale, 22);
label(null, 335, 466, "高度", pale, 22);
label(null, 531, 466, "翼力", pale, 22);
bar(null, 1, "2B495B", 0);
const modes = {
  powered: "振翼飞行",
  glide: "滑翔",
  fold: "收翼",
  ground: "地面",
};
for (const [i, shot] of samples.entries()) {
  const { tick, metres, height, wing, mode } = shot;
  assert(modes[mode]);
  const tone = mode === "glide" ? gold : mode === "powered" ? cyan : pale;
  label(i, 823, 24, clock(tick / 60), cyan, 22, 6);
  label(i, 19, 466, modes[mode], tone);
  label(i, 187, 466, Math.round(metres) + " m", "FFFFFF");
  label(i, 392, 466, height.toFixed(1) + " m", "FFFFFF");
  label(i, 823, 466, Math.round(wing * 100) + "%", tone, 25, 6);
  bar(i, wing, tone, 1);
}
writeFileSync(resolve(dir, "tour.ass"), ass.join("\n") + "\n");
const ff = (cmd, args) =>
  execFileSync(cmd, args, {
    cwd: dir,
    stdio: ["ignore", "pipe", "inherit"],
  }).toString();
ff("ffmpeg", [
  "-v",
  "error",
  "-nostdin",
  "-n",
  "-threads",
  "1",
  "-framerate",
  String(fps),
  "-start_number",
  "0",
  "-i",
  "tour-%04d.jpg",
  "-filter_threads",
  "1",
  "-vf",
  "pad=844:496:0:48:color=0x081f31,ass=tour.ass",
  "-an",
  "-c:v",
  "libx264",
  "-pix_fmt",
  "yuv420p",
  "-crf",
  "16",
  "-preset",
  "veryfast",
  "-threads",
  "2",
  "-movflags",
  "+faststart",
  file,
]);
ff("ffmpeg", [
  "-v",
  "error",
  "-threads",
  "1",
  "-xerror",
  "-i",
  file,
  "-f",
  "null",
  "-",
]);
const metadata = JSON.parse(
  ff("ffprobe", [
    "-v",
    "error",
    "-count_frames",
    "-show_entries",
    "stream=width,height,nb_read_frames,r_frame_rate,codec_name,duration",
    "-of",
    "json",
    file,
  ]),
);
assert.equal(metadata.streams.length, 1);
const video = metadata.streams[0];
assert.equal(+video.nb_read_frames, frames.length);
assert.equal(video.r_frame_rate, "24/1");
assert.equal(video.codec_name, "h264");
assert.equal(video.width, 844);
assert.equal(video.height, 496);
console.log(
  "PASS all recorded frames checked against tour.csv, 4 Hz capture at 24 fps",
  JSON.stringify(video),
);
console.log(
  createHash("sha256").update(readFileSync(file)).digest("hex"),
  target.split("/").at(-1),
);
