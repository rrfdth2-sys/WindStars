// Only in the standalone court. Loaded before the main module graph.
(function () {
  function report(event) {
    var panel = document.getElementById("loading");
    if (!panel || !panel.querySelector("small")) return;
    var message = event.message;
    if (event.type === "unhandledrejection") {
      message = event.reason && event.reason.message;
    } else if (!message && event.target && event.target.tagName !== "SCRIPT") {
      return;
    }
    panel.style.letterSpacing = "1px";
    panel.style.fontSize = "18px";
    panel.textContent = "演武场加载失败 · " + (message || "请检查系统 WebView 版本");
  }
  window.addEventListener("error", report, true);
  window.addEventListener("unhandledrejection", report);
})();
