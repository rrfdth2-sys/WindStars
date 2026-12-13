#!/usr/bin/env node
// This offline owner-local tool never installs, exports keystores, or accepts a
// password parameter. Only apksigner/keytool interactively read their passwords.
import { spawnSync } from "node:child_process";
import { createHash, X509Certificate } from "node:crypto";
import { existsSync, linkSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { RELEASE, checkInput, checkOld, checkOwner, checkRelease, readBadging, readSignedCert } from "./policy.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const isWin = process.platform === "win32";
const safeEnv = { ...process.env };
for (const key of ["JAVA_TOOL_OPTIONS", "JDK_JAVA_OPTIONS", "_JAVA_OPTIONS", "CLASSPATH", "WS_STORE_PASS", "WS_KEYSTORE", "KEYSTORE_PASSWORD"])
  delete safeEnv[key];
function external(tool, args, { capture = false, binary = false, showPrompt = false } = {}) {
  const r = spawnSync(tool, args, {
    env: safeEnv,
    stdio: ["inherit", capture ? "pipe" : "inherit", capture && !showPrompt ? "pipe" : "inherit"],
    encoding: binary ? null : "utf8",
    maxBuffer: 2 * 1024 * 1024,
    windowsHide: false,
  });
  // Do not echo subprocess command lines, passwords, keystore paths, or
  // certificate subjects. Keep owner-local interactive prompts visible.
  if (r.error || r.status !== 0) throw Error("Android/JDK 校验未通过。未输出任何升级 APK。");
  return r.stdout;
}
const jdkTool = (name) => safeEnv.JAVA_HOME ? join(safeEnv.JAVA_HOME, "bin", name + (isWin ? ".exe" : "")) : name;
function sdkTools() {
  const sdk = safeEnv.ANDROID_HOME || safeEnv.ANDROID_SDK_ROOT;
  if (!safeEnv.BUILD_TOOLS_DIR && !sdk) throw Error("请安装 Android SDK Build Tools 35.0.0 并设置 BUILD_TOOLS_DIR。");
  const dir = resolve(safeEnv.BUILD_TOOLS_DIR || join(sdk, "build-tools", "35.0.0"));
  const aapt = join(dir, "aapt2" + (isWin ? ".exe" : ""));
  const align = join(dir, "zipalign" + (isWin ? ".exe" : ""));
  const jar = join(dir, "lib", "apksigner.jar");
  if (![aapt, align, jar].every((p) => existsSync(p) && statSync(p).isFile()))
    throw Error("SDK 工具不全：需要 aapt2、zipalign 和 SDK 的 apksigner.jar。");
  return { aapt, align, apk: (args, options) => external(jdkTool("java"), ["-jar", jar, ...args], options) };
}
const hashPath = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
function existingFile(raw) {
  try {
    const p = realpathSync(resolve(raw));
    if (statSync(p).isFile()) return p;
  } catch {}
  throw Error("指定文件不存在或不可读取。");
}
function inside(child, base) {
  const rel = relative(base, child);
  return !rel || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}
function localKeystore(raw) {
  const p = existingFile(raw);
  if (inside(p, realpathSync(here))) throw Error("签名库必须保存在工具包之外。");
  for (let dir = dirname(p); ; dir = dirname(dir)) {
    if (existsSync(join(dir, ".git"))) throw Error("签名库不能放在任何 Git 工作树中。");
    if (dirname(dir) === dir) break;
  }
  return p;
}
function badging(sdk, p) {
  return readBadging(external(sdk.aapt, ["dump", "badging", p], { capture: true }));
}
function inspect(sdk, p, requireV3 = false) {
  const meta = badging(sdk, p);
  const cert = readSignedCert(sdk.apk(["verify", "--verbose", "--print-certs", p], { capture: true }), requireV3);
  return { ...meta, cert, sha256: hashPath(p) };
}
function say(meta) {
  console.log(JSON.stringify({
    package: meta.applicationId, versionCode: meta.versionCode, versionName: meta.versionName,
    certificateSha256: meta.cert, apkSha256: meta.sha256,
  }, null, 2));
}
function ownerCertificate(store, alias) {
  // Read only the selected public certificate; no key is exported.
  // apksigner proves the corresponding private key separately when it signs.
  const cert = external(jdkTool("keytool"), ["-exportcert", "-keystore", store, "-alias", alias], { capture: true, binary: true, showPrompt: true });
  return createHash("sha256").update(new X509Certificate(cert).raw).digest("hex");
}
function main() {
  const [mode, path, storePath, alias, ...extra] = process.argv.slice(2);
  if (!path || extra.length ||
      !((mode === "inspect" || mode === "verify") && !storePath && alias === undefined ||
        mode === "sign" && storePath && alias && /^[^\r\n\u0000]{1,200}$/.test(alias)))
    throw Error("用法：node sign-upgrade.mjs inspect <旧APK> | verify <升级APK> | sign <旧APK> <本地签名库路径> <别名>。不要在命令或聊天中输入密码。");
  const sdk = sdkTools();
  const old = existingFile(path);
  if (mode === "inspect") return say(inspect(sdk, old));
  if (mode === "verify") {
    const stamped = inspect(sdk, old, true);
    checkRelease(stamped);
    checkOwner(stamped.cert);
    external(sdk.align, ["-c", "4", old]);
    return say(stamped);
  }
  const input = existingFile(join(here, RELEASE.unsignedName));
  const output = join(here, RELEASE.upgradeName);
  if (existsSync(output)) throw Error("已有升级文件；保留原文件，本工具不会覆盖。");
  checkInput(hashPath(input));
  checkRelease(badging(sdk, input));
  external(sdk.align, ["-c", "4", input]);
  const baseline = inspect(sdk, old);
  checkOld(baseline, baseline.cert);
  const store = localKeystore(storePath);
  checkOwner(ownerCertificate(store, alias));
  const temporary = mkdtempSync(join(here, ".r01-sign-"));
  try {
    const candidate = join(temporary, "candidate.apk");
    // Use inherited stdin for the tool's confirmation. No --ks-pass or
    // --key-pass arguments, secret environment values, or stored password files.
    sdk.apk(["sign", "--ks", store, "--ks-key-alias", alias,
      "--v1-signing-enabled", "false", "--v2-signing-enabled", "true",
      "--v3-signing-enabled", "true", "--v4-signing-enabled", "false",
      "--out", candidate, input]);
    const stamp = inspect(sdk, candidate, true);
    checkRelease(stamp);
    checkOld(baseline, stamp.cert);
    external(sdk.align, ["-c", "4", candidate]);
    // Atomic no-clobber publication of the already verified same inode.
    // The kit should be extracted on NTFS/APFS/ext4, not a FAT/exFAT USB drive.
    linkSync(candidate, output);
    console.log(RELEASE.upgradeName);
    say(stamp);
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}
try { main(); } catch (error) {
  console.error(error.code ? "本地文件或工具操作失败。原文件不变；请在本机签名工具目录中检查权限、磁盘和 SDK。" : error.message);
  process.exitCode = 1;
}

