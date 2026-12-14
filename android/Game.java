package art.windstars.realm;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.util.Base64;
import android.widget.Toast;
import android.view.*;
import java.io.*;
import java.util.Collections;

public final class Game extends Activity {
    private WebView game;
    private ValueCallback<Uri[]> selection;
    private WebMessagePort output;
    private byte[] pending;
    private static final int EXPORT = 43;
    private long lastHaptic = -1000;
    private void feedback(String message) {
        if (!hasWindowFocus() || !game.isShown()) return;
        final int effect;
        switch (message) {
            case "haptic:slash": effect = HapticFeedbackConstants.CLOCK_TICK; break;
            case "haptic:ready": effect = HapticFeedbackConstants.CONTEXT_CLICK; break;
            case "haptic:land":
                effect = android.os.Build.VERSION.SDK_INT >= 30 ?
                    HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.LONG_PRESS;
                break;
            default: return;
        }
        final long now = android.os.SystemClock.uptimeMillis();
        if (now - lastHaptic < 58) return;
        lastHaptic = now;
        // Use the system's own haptic setting, never an override flag.
        game.performHapticFeedback(effect);
    }
    // Private-origin channel for chosen-document export and named action haptics.
    // No filesystem paths, reads,
    // arbitrary intents, permissions, or general JavaScript bridge are exposed.
    private void connectExport(WebView view) {
        if (output != null) output.close();
        WebMessagePort[] ports = view.createWebMessageChannel();
        output = ports[0];
        output.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
            @Override public void onMessage(WebMessagePort port, WebMessage event){
                String message = event.getData();
                if (pending != null || message == null || message.length() > 16*1024*1024 ||
                    !(ROOT+"index.html").equals(game.getUrl())) return;
                if (message.startsWith("haptic:")) { feedback(message); return; }
                boolean photo = message.startsWith("photo:");
                if(!photo && !message.startsWith("save:")) return;
                try{
                    pending = Base64.decode(message.substring(photo?6:5),Base64.NO_WRAP);
                    if(photo ? (pending.length<8 || pending[0]!=(byte)137 || pending[1]!=80 || pending[2]!=78 || pending[3]!=71)
                             : (pending.length>1024*1024 || pending.length<2 || pending[0]!='{')){
                        pending=null;
                        return;
                    }
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(photo?"image/png":"application/json")
                        .putExtra(Intent.EXTRA_TITLE,photo?"WindStars-photo.png":"WindStars-save.json");
                    startActivityForResult(intent,EXPORT);
                }catch(RuntimeException error){
                    pending=null;
                    Toast.makeText(Game.this,"无法创建文件",Toast.LENGTH_SHORT).show();
                }
            }
        });
        view.postWebMessage(new WebMessage("windstars-export-v1",new WebMessagePort[]{ports[1]}),Uri.parse(ROOT));
    }
    private void status(final String label) {
        runOnUiThread(new Runnable() {
            @Override public void run() {
                Toast.makeText(Game.this,label,Toast.LENGTH_SHORT).show();
            }
        });
    }
    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        if(code==EXPORT && pending!=null){
            final byte[] buffer=pending;
            pending=null;
            final Uri uri=(result==RESULT_OK && data!=null)?data.getData():null;
            if(uri==null || !"content".equals(uri.getScheme()))return;
            new Thread(new Runnable(){ @Override public void run(){
                try(OutputStream stream=getContentResolver().openOutputStream(uri,"wt")){
                    if(stream==null)throw new IOException("Document unavailable");
                    stream.write(buffer);
                }catch(IOException|RuntimeException error){
                    status("保存失败，请检查目标位置");
                    return;
                }
                status("文件已保存");
            }},"WindStars-Export").start();
            return;
        }
        if(code==42 && selection!=null){
            Uri uri=(result==RESULT_OK && data!=null)?data.getData():null;
            selection.onReceiveValue(uri!=null && "content".equals(uri.getScheme())?new Uri[]{uri}:null);
            selection=null;
        }
    }
    private static final String ROOT="https://appassets.androidplatform.net/";
    private static final String BUILD_METADATA=ROOT+"__windstars_installed_build.json";
    @SuppressWarnings("deprecation")
    private byte[] installedBuildMetadata() {
        try {
            PackageInfo pkg=getPackageManager().getPackageInfo(getPackageName(),0);
            long code=Build.VERSION.SDK_INT>=28?pkg.getLongVersionCode():pkg.versionCode;
            if(pkg.versionName==null||code<1)return null;
            return ("{\"versionName\":"+JSONObject.quote(pkg.versionName)+",\"versionCode\":"+code+"}")
                .getBytes(StandardCharsets.UTF_8);
        } catch (PackageManager.NameNotFoundException unavailable) {
            return null;
        }
    }
    private static String type(String file) {
        if(file.endsWith(".json"))return "application/json";
        if(file.endsWith(".js")) return "application/javascript";
        if(file.endsWith(".css")) return "text/css";
        if(file.endsWith(".html")) return "text/html";
        if(file.endsWith(".wasm")) return "application/wasm";
        if(file.endsWith(".glb")) return "model/gltf-binary";
        if(file.endsWith(".ktx2")) return "image/ktx2";
        return "application/octet-stream";
    }
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        game=new WebView(this);
        game.setBackgroundColor(0xff12365c);
        setContentView(game);
        WebSettings s=game.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        game.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(selection!=null || !(ROOT+"index.html").equals(view.getUrl()))return false;
                selection=cb;
                Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try {startActivityForResult(intent,42);}
                catch(android.content.ActivityNotFoundException e){selection=null;return false;}
                return true;
            }
        });
        final byte[] buildMetadata=installedBuildMetadata();
        game.setWebViewClient(new WebViewClient(){
            @Override public void onPageFinished(WebView view,String url){
                if ((ROOT+"index.html").equals(url))connectExport(view);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req){
                return !(ROOT+"index.html").equals(req.getUrl().toString());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req){
                if(BUILD_METADATA.equals(req.getUrl().toString())){
                    if(!"GET".equals(req.getMethod())||buildMetadata==null)
                        return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));
                    return new WebResourceResponse("application/json","UTF-8",200,"OK",
                        Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(buildMetadata));
                }
                String path=req.getUrl().getPath();
                if(req.getUrl().toString().startsWith(ROOT) && path!=null && !path.contains("..") && path.length()>1){
                    try {
                        return new WebResourceResponse(type(path),null,200,"OK",
                            Collections.singletonMap("Cache-Control","no-store"),getAssets().open(path.substring(1)));
                    } catch(IOException missing){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        game.loadUrl(ROOT+"index.html");
    }
    @Override public void onWindowFocusChanged(boolean focus){
        super.onWindowFocusChanged(focus);
        if(!focus)return;
        if(android.os.Build.VERSION.SDK_INT>=30){
            WindowInsetsController c=getWindow().getInsetsController();
            if(c!=null){
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        }else hideLegacy();
    }
    @SuppressWarnings("deprecation")
    private void hideLegacy(){
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            |View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            |View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
    }
    @Override protected void onPause(){ game.onPause();game.pauseTimers();super.onPause(); }
    @Override protected void onResume(){super.onResume();game.resumeTimers();game.onResume();}
    @Override protected void onDestroy(){if(output!=null)output.close();if(selection!=null)selection.onReceiveValue(null);((ViewGroup)game.getParent()).removeView(game);game.destroy();super.onDestroy();}
}
