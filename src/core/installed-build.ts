const appOrigin = "https://appassets.androidplatform.net";
const metadataPath = "/__windstars_installed_build.json";

/** Display only: no device identifier, storage or gameplay side effects. */
export async function showInstalledBuild(label: HTMLElement) {
  if (import.meta.env.DEV) {
    label.textContent = "开发预览";
    return;
  }
  if (location.origin !== appOrigin) {
    label.textContent = "网页版";
    return;
  }
  if (label.dataset.ready === "1" || label.dataset.loading === "1") return;
  label.dataset.loading = "1";
  label.textContent = "正在读取安装版本…";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(metadataPath, {
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });
    if (!response.ok) throw Error("build metadata unavailable");
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") throw Error("invalid build metadata");
    const { versionName, versionCode } = payload as Record<string, unknown>;
    if (
      typeof versionName !== "string" ||
      !/^[0-9A-Za-z][0-9A-Za-z.+_-]{0,31}$/.test(versionName) ||
      typeof versionCode !== "number" ||
      !Number.isSafeInteger(versionCode) ||
      versionCode < 1
    ) throw Error("invalid build metadata");
    label.textContent = `版本 ${versionName} · B${versionCode}`;
    label.dataset.ready = "1";
  } catch {
    // An old/native mismatch or blocked request is not an Android version.
    label.textContent = "安装版本不可用";
  } finally {
    clearTimeout(timeout);
    delete label.dataset.loading;
  }
}
