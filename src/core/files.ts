export const android =
  location.origin === "https://appassets.androidplatform.net";
let exportChannel: MessagePort | undefined;
if (android)
  window.addEventListener("message", (e) => {
    if (e.data === "windstars-export-v1" && e.ports.length === 1) {
      exportChannel = e.ports[0];
      exportChannel.onmessage = (m) =>
        window.dispatchEvent(
          new CustomEvent("ws-export", { detail: String(m.data) }),
        );
    }
  });
// Only named, bounded feedback reaches the native view; there is no
// permission change, duration parameter, filesystem call, or persistence.
export type HapticCue = "slash" | "ready" | "land";
const pulseMs: Record<HapticCue, number> = { slash: 14, ready: 24, land: 38 };
export function actionHaptics(enabled: () => boolean) {
  let last = -Infinity;
  return (cue: HapticCue) => {
    if (!enabled() || document.hidden) return;
    const now = performance.now();
    if (now - last < 58) return;
    last = now;
    try {
      if (android && exportChannel) exportChannel.postMessage("haptic:" + cue);
      else if (!android) navigator.vibrate?.(pulseMs[cue]);
    } catch {
      // Devices without haptics, or a disconnected port during navigation,
      // still keep normal visuals and gameplay.
    }
  };
}
export async function output(name: string, file: Blob) {
  if (android) {
    if (!exportChannel) throw Error("安卓导出尚未就绪");
    const data = await new Promise<string>((ok, no) => {
      const reader = new FileReader();
      reader.onload = () => ok(String(reader.result).split(",")[1]);
      reader.onerror = () => no(reader.error);
      reader.readAsDataURL(file);
    });
    exportChannel.postMessage(
      (file.type === "image/png" ? "photo:" : "save:") + data,
    );
    return;
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
