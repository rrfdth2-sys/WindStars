package art.windstars.realm.m02previewperf;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.graphics.Color;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

public final class PreviewMenu extends Activity {
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        LinearLayout body = new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(dp(24), dp(26), dp(24), dp(26));
        body.setGravity(Gravity.CENTER_VERTICAL);
        body.setBackgroundColor(Color.rgb(20, 35, 56));
        text(body, "风与群星 · M02 性能诊断", 24);
        text(body, "两个独立场景，不互通。不会覆盖正式版，也不读取个人存档。", 16);
        entry(body, "银岭车场 · 原试玩对照（无诊断面板）", YardPreview.class);
        entry(body, "潮汐升井 · 帧率与触控诊断", ShaftPreview.class);
        android.content.pm.PackageInfo web = android.webkit.WebView.getCurrentWebViewPackage();
        text(body, "Android WebView: " + (web == null ? "未知" : web.versionName), 14);
        text(body, "各入口使用分开的合成试玩档。暂停或返回可用系统返回键；两入口互不读取。\nM03 关闭 · 不支持导入/导出 · 0.4.0-m02diag.1", 14);
        scroll.addView(body);
        setContentView(scroll);
    }

    private void text(LinearLayout body, String value, int size) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(Color.rgb(238, 241, 255));
        view.setPadding(0, dp(6), 0, dp(6));
        body.addView(view);
    }

    private void entry(LinearLayout body, String title, Class<? extends Activity> cls) {
        Button button = new Button(this);
        button.setText(title);
        button.setAllCaps(false);
        button.setMinHeight(dp(60));
        button.setLayoutParams(new LinearLayout.LayoutParams(
             LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        button.setOnClickListener(new android.view.View.OnClickListener() {
            @Override public void onClick(android.view.View v) { startActivity(new Intent(PreviewMenu.this, cls)); }
        });
        body.addView(button);
    }
}
