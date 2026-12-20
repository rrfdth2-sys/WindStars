package art.windstars.realm.m02previewperf;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UnsupportedEncodingException;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

public abstract class PreviewGame extends Activity {
    private static String processProfile;
    private static final String SEED_NAME = "__m02_preview_seed__.html";
    private static final String ORIGINAL_SLOT = "windstars.save.2";
    private String synthetic;
    private Map<String, String> map;
    private WebView game;
    protected abstract String mode();
    protected abstract String title();

    private static synchronized void initWebViewProcess(String mode) {
        String mine = AssetPolicy.profile(mode);
        if (processProfile == null) {
            WebView.setDataDirectorySuffix(mine);
            processProfile = mine;
        } else if (!processProfile.equals(mine)) {
            throw new SecurityException("Wrong preview WebView process");
        }
    }

    @Override protected final void onCreate(Bundle state) {
        super.onCreate(state);
        Window win = getWindow();
        win.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        try {
            String current = mode();
            if (!(getPackageName() + ":" + current + "_preview").equals(android.app.Application.getProcessName()))
                throw new SecurityException("Unexpected preview process");
            initWebViewProcess(current);
            byte[] original = assetBytes("preview/" + current + "-synthetic-save.json", 16384);
            JSONObject save = new JSONObject(utf8(original));
            if (save.getInt("saveSchemaVersion") != 2 || !save.has("position")
                || save.getJSONArray("enabled").length() != 0) throw new IOException("Bad synthetic start");
            synthetic = Base64.encodeToString(original, Base64.NO_WRAP);
            JSONArray entries = new JSONArray(utf8(assetBytes("preview/" + current + "-inventory.json", 131072)));
            Map<String, String> accepted = new HashMap<>();
            for (int i = 0; i < entries.length(); i++) {
                JSONObject o = entries.getJSONObject(i);
                String n = o.getString("name"), sha = o.getString("sha256");
                if (!n.equals(AssetPolicy.resource(AssetPolicy.ORIGIN + "/" + n, "GET")) && !n.equals("sw.js") && !n.equals("__windstars_installed_build.json"))
                    throw new IOException("Bad asset name");
                if (!sha.matches("[a-f0-9]{64}") || accepted.put(n, sha) != null) throw new IOException("Bad asset index");
            }
            if (!accepted.containsKey("index.html")) throw new IOException("Missing preview entry");
            map = Collections.unmodifiableMap(accepted);
            configureView();
            game.loadUrl(AssetPolicy.SEED);
        } catch (Exception ex) {
            unavailable("无法初始化" + title() + "。请检查系统 Android System WebView，或向项目方提交预览包版本。");
        }
    }

    private void configureView() {
        game = new WebView(this);
        game.setBackgroundColor(0xff142338);
        setContentView(game);
        WebSettings s = game.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setDomStorageEnabled(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        // Package has no INTERNET permission. Even same-origin assets are served
        // only by our response object, never fetched from a public server.
        s.setBlockNetworkLoads(true);
        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(false);
        cookies.setAcceptThirdPartyCookies(game, false);
        ServiceWorkerController workers = ServiceWorkerController.getInstance();
        workers.getServiceWorkerWebSettings().setBlockNetworkLoads(true);
        workers.setServiceWorkerClient(new ServiceWorkerClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest req) { return deny(); }
        });
        game.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback, FileChooserParams params) {
                callback.onReceiveValue(null);
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest r) { r.deny(); }
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                cb.invoke(origin, false, false);
            }
        });
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !AssetPolicy.navigation(r.getUrl().toString(), r.isForMainFrame());
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String requested = AssetPolicy.resource(r.getUrl().toString(), r.getMethod());
                if (requested == null) return deny();
                if (SEED_NAME.equals(requested)) {
                    if (!r.isForMainFrame()) return deny();
                    return offer("text/html", new ByteArrayInputStream(seed()));
                }
                String hash = map.get(requested);
                if (hash == null) return deny();
                try { return offer(mime(requested), getAssets().open("objects/" + hash)); }
                catch (IOException missing) { return deny(); }
            }

            @Override public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError error) {
                if (req.isForMainFrame()) unavailable("无法打开" + title() + "的本地页面。请返回重新进入；不会联网修复。");
            }
        });
    }

    private byte[] seed() {
        String html = "<!doctype html><meta charset=utf-8><title>M02 preview</title><body>正在创建独立试玩…<script>"
            + "if(location.href==='" + AssetPolicy.SEED + "'&&localStorage.length===0){"
            + "const a=Uint8Array.from(atob('" + synthetic + "'), c=>c.charCodeAt(0));"
            + "localStorage.setItem('" + ORIGINAL_SLOT + "',new TextDecoder().decode(a));}"
            + "location.replace('" + AssetPolicy.HOME + "');</script>";
        return html.getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }

    private byte[] assetBytes(String key, int limit) throws IOException {
        try (InputStream stream = getAssets().open(key); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] buf = new byte[4096];
            for (int k; (k = stream.read(buf)) != -1;) {
                if (bytes.size() + k > limit) throw new IOException("Asset metadata exceeds its limit");
                bytes.write(buf, 0, k);
            }
            return bytes.toByteArray();
        }
    }

    private static String utf8(byte[] bytes) throws UnsupportedEncodingException { return new String(bytes, "UTF-8"); }

    private static WebResourceResponse offer(String mime, InputStream bytes) {
        return new WebResourceResponse(mime, mime.startsWith("text/") || mime.equals("application/json") ? "UTF-8" : null,
            200, "OK", Collections.singletonMap("Cache-Control", "no-store"), bytes);
    }

    private static WebResourceResponse deny() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not in this preview", null, new ByteArrayInputStream(new byte[0]));
    }

    private static String mime(String n) {
        if (n.endsWith(".html")) return "text/html";
        if (n.endsWith(".js")) return "application/javascript";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg")) return "image/jpeg";
        if (n.endsWith(".webp")) return "image/webp";
        if (n.endsWith(".wasm")) return "application/wasm";
        if (n.endsWith(".glb")) return "model/gltf-binary";
        if (n.endsWith(".gltf")) return "model/gltf+json";
        if (n.endsWith(".ktx2")) return "image/ktx2";
        if (n.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    private void unavailable(String reason) {
        TextView screen = new TextView(this);
        screen.setTextColor(Color.WHITE);
        screen.setBackgroundColor(0xff142338);
        screen.setText(reason);
        int pad = Math.round(24 * getResources().getDisplayMetrics().density);
        screen.setPadding(pad,pad,pad,pad);
        setContentView(screen);
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (!focus) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | android.view.View.SYSTEM_UI_FLAG_FULLSCREEN | android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }

    @Override protected void onPause() {
        if (game != null) { game.onPause(); game.pauseTimers(); }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) { game.resumeTimers(); game.onResume(); }
    }

    @Override protected void onDestroy() {
        if (game != null) {
            if (game.getParent() instanceof ViewGroup) ((ViewGroup) game.getParent()).removeView(game);
            game.destroy();
            game = null;
        }
        super.onDestroy();
    }
}
