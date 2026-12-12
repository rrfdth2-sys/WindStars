package art.windstars.realm;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.view.*;
import java.io.*;
import java.util.Collections;

public final class Game extends Activity {
    private WebView game;
    private ValueCallback<Uri[]> selection;
    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        if(code==42 && selection!=null){
            Uri uri=(result==RESULT_OK && data!=null)?data.getData():null;
            selection.onReceiveValue(uri!=null && "content".equals(uri.getScheme())?new Uri[]{uri}:null);
            selection=null;
        }
    }
    private static final String ROOT="https://appassets.androidplatform.net/";
    private static String type(String file) {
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
        game.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req){
                return !req.getUrl().toString().startsWith(ROOT);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req){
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
        if(focus)getWindow().getDecorView().setSystemUiVisibility(5894);
    }
    @Override protected void onPause(){ game.onPause();game.pauseTimers();super.onPause(); }
    @Override protected void onResume(){super.onResume();game.resumeTimers();game.onResume();}
    @Override protected void onDestroy(){((ViewGroup)game.getParent()).removeView(game);game.destroy();super.onDestroy();}
}
