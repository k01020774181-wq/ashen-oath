package com.ashenoath.game;

import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.os.Vibrator;
import android.os.VibrationEffect;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebChromeClient;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.util.Collections;

public final class MainActivity extends Activity {
    private WebView game;
    private static final String HOST = "appassets.androidplatform.net";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams attrs = getWindow().getAttributes();
            attrs.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_NEVER;
            getWindow().setAttributes(attrs);
        }
        immersive();
        try {
            game = new WebView(this);
            game.setBackgroundColor(0xff0b141f);
            WebSettings settings = game.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            settings.setSupportZoom(false);
            settings.setTextZoom(100);
            game.setOverScrollMode(View.OVER_SCROLL_NEVER);
            game.setWebChromeClient(new WebChromeClient());
            game.addJavascriptInterface(new Feedback(), "Native");
            game.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    return !HOST.equals(request.getUrl().getHost());
                }
                @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    if (!HOST.equals(request.getUrl().getHost()) || !"https".equals(request.getUrl().getScheme())) return empty(403, "Forbidden");
                    String path = request.getUrl().getPath();
                    if (path == null || path.contains("..")) return empty(403, "Forbidden");
                    if (path.equals("/")) path = "/index.html";
                    String mime = path.endsWith(".html") ? "text/html" : path.endsWith(".mjs") ? "application/javascript" : path.endsWith(".css") ? "text/css" : path.endsWith(".png") ? "image/png" : path.endsWith(".woff2") ? "font/woff2" : path.endsWith(".ttf") ? "font/ttf" : "text/plain";
                    try {
                        return new WebResourceResponse(mime, "UTF-8", 200, "OK", Collections.singletonMap("Cache-Control", "no-cache"), getAssets().open(path.substring(1)));
                    } catch (Exception e) { return empty(404, "Not Found"); }
                }
            });
            setContentView(game);
            game.loadUrl("https://" + HOST + "/index.html");
        } catch (Exception e) {
            TextView error = new TextView(this);
            error.setText("Android System WebView를 업데이트한 후 다시 실행해 주세요.");
            error.setTextColor(0xfff1e6d2);
            error.setTextSize(20);
            error.setGravity(17);
            setContentView(error);
        }
    }
    private WebResourceResponse empty(int status, String reason) { return new WebResourceResponse("text/plain", "UTF-8", status, reason, Collections.emptyMap(), new ByteArrayInputStream(new byte[0])); }
    private void immersive() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); }
    @Override public void onWindowFocusChanged(boolean focused) { super.onWindowFocusChanged(focused); if (focused) immersive(); }
    @Override protected void onPause() { if (game != null) { game.evaluateJavascript("window.pauseGame && window.pauseGame()", null); game.onPause(); } super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (game != null) game.onResume(); immersive(); }
    @Override public void onBackPressed() { if (game != null) game.evaluateJavascript("window.pauseGame && window.pauseGame()", null); }
    @Override protected void onDestroy() { if (game != null) { game.removeJavascriptInterface("Native"); game.destroy(); game = null; } super.onDestroy(); }
    public final class Feedback {
        @JavascriptInterface public void vibrate(int milliseconds) {
            int ms = Math.max(1, Math.min(60, milliseconds));
            runOnUiThread(new Runnable() { @Override public void run() {
                Vibrator vibrator = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (vibrator == null || !vibrator.hasVibrator()) return;
                if (Build.VERSION.SDK_INT >= 26) vibrator.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
                else vibrator.vibrate(ms);
            }});
        }
    }
}
