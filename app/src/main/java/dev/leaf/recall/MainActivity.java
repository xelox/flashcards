package dev.leaf.recall;

import android.app.Activity;
import android.os.Bundle;
import android.content.res.Configuration;
import android.view.View;
import android.webkit.*;
import androidx.webkit.WebViewAssetLoader;

public final class MainActivity extends Activity {
    private WebView web;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xfff7f8f2);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        web = new WebView(this);
        android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.addView(web);
        setContentView(root);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
        });
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public boolean isNight() {
                int mode = getResources().getConfiguration().uiMode;
                return (mode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
            }

            @JavascriptInterface public void setDark(boolean dark) {
                runOnUiThread(() -> {
                    int color = dark ? 0xff101d19 : 0xfff7f8f2;
                    root.setBackgroundColor(color);
                    getWindow().setStatusBarColor(color);
                    getWindow().setNavigationBarColor(color);
                    getWindow().getDecorView().setSystemUiVisibility(dark ? 0 :
                            View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                });
            }
        }, "Android");
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        web.evaluateJavascript("window.applyTheme && window.applyTheme()", null);
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.handleBack && window.handleBack()", handled -> {
            if (!"true".equals(handled)) super.onBackPressed();
        });
    }

    @Override protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
