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
