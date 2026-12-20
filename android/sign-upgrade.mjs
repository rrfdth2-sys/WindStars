// Offline signing helper for the Build 9 original package. Never prompts for or
// stores a password itself: interactive input stays with Android's apksigner.
import { spawnSync } from "node:child_process";
import {
  readFileSync,
  existsSync,
  mkdtempSync,
  rmSync,
  copyFileSync,
  constants,
} from "node:fs";
import { createHash } from "node:crypto";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const expectedInput =
  "b10f86c27867d55b0e2b1313397e976242d8bc940ba8cc791fa10502aa5a1c85";
const expectedSigner =
  "36c3ec34b38cf914c2e72d6e225f891f07bd79417240436cfcc165fd0b356b51";
const here = dirname(fileURLToPath(import.meta.url));
const input = join(here, "WindStars-0.3.4-B9-aligned-unsigned.apk");
const output = join(here, "WindStars-0.3.4-B9-upgrade.apk");
const sha = (path) =>
  createHash("sha256").update(readFileSync(path)).digest("hex");
function execute(tool, args, capture = false) {
  const result = spawnSync(tool, args, {
    stdio: ["inherit", capture ? "pipe" : "inherit", "inherit"],
    encoding: "utf8",
  });
  if (result.error || result.status !== 0)
    throw Error(
      "SDK operation failed: " + (result.error?.message || result.status),
    );
  return result.stdout;
}
function sign() {
  const [, , store, alias] = process.argv;
  if (!store || process.argv.length > 4)
    throw Error(
      "Usage: node sign-upgrade.mjs <local-keystore> [alias]. Do not enter passwords on this command line.",
    );
  if (existsSync(output))
    throw Error(
      "Output already exists. Move it manually; it will not be overwritten.",
    );
  if (sha(input) !== expectedInput)
    throw Error(
      "Unexpected input checksum. Stop and obtain the original Build 9 kit.",
    );
  if (!existsSync(store)) throw Error("Local keystore not found.");
  const env = process.env;
  const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT;
  if (!env.BUILD_TOOLS_DIR && !sdk)
    throw Error(
      "Set BUILD_TOOLS_DIR to your Android SDK build-tools/35.0.0 directory.",
    );
  const tools = resolve(
    env.BUILD_TOOLS_DIR || join(sdk, "build-tools", "35.0.0"),
  );
  const jar = join(tools, "lib", "apksigner.jar");
  const align = join(
    tools,
    process.platform === "win32" ? "zipalign.exe" : "zipalign",
  );
  execute(align, ["-c", "4", input]);
  const dir = mkdtempSync(join(here, ".sign-"));
  try {
    const tmp = join(dir, "candidate.apk");
    execute("java", [
      "-jar",
      jar,
      "sign",
      "--ks",
      resolve(store),
      ...(alias ? ["--ks-key-alias", alias] : []),
      "--out",
      tmp,
      input,
    ]);
    const cert = execute(
      "java",
      ["-jar", jar, "verify", "--print-certs", tmp],
      true,
    );
    const signers = [
      ...cert.matchAll(
        /^Signer #\d+ certificate SHA-256 digest: ([0-9a-f]{64})\s*$/gim,
      ),
    ];
    if (signers.length !== 1 || signers[0][1].toLowerCase() !== expectedSigner)
      throw Error(
        "Certificate differs from Build 8. No update was exported; do not uninstall or clear app data.",
      );
    execute(align, ["-c", "4", tmp]);
    copyFileSync(tmp, output, constants.COPYFILE_EXCL);
    console.log("Verified release signer", expectedSigner);
    console.log("Upgrade output", output, "SHA-256", sha(output));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
try {
  sign();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
