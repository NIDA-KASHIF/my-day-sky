package com.digitalqalam.mydaysky;

import android.Manifest;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** Shows the same page as the web app, from files inside the app, and shares its data with the widget. */
public class Main extends Activity {
  static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/";
  private WebView web;
  private FrameLayout root;
  private Steps steps;
  private boolean ready, add;
  private GeolocationPermissions.Callback geo;
  private String geoOrigin;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    root = new FrameLayout(this); web = new WebView(this); root.addView(web, new FrameLayout.LayoutParams(-1, -1)); setContentView(root);
    root.setBackgroundColor(Widget.colors(this, Store.read(this))[Art.GROUND] | 0xFF000000); web.setBackgroundColor(Color.TRANSPARENT);
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() { @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets i) {
      v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(), i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom()); return i.consumeSystemWindowInsets();
    } });
    WebSettings w = web.getSettings();
    w.setJavaScriptEnabled(true); w.setDomStorageEnabled(true); w.setGeolocationEnabled(true); w.setAllowFileAccess(false); w.setAllowContentAccess(false); w.setTextZoom(100);
    web.addJavascriptInterface(new Bridge(), "MyDaySky");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return HOST.equals(r.getUrl().getHost()) ? file(r.getUrl().getPath()) : null; }
      @SuppressWarnings("deprecation") @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {   // a link leaves for the browser
        if (HOST.equals(Uri.parse(url).getHost())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (ActivityNotFoundException e) { }
        return true;
      }
      @Override public void onPageFinished(WebView v, String url) { ready = true; focusTask(); }
    });
    web.setWebChromeClient(new WebChromeClient() { @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
      boolean ours = (origin + "/").startsWith(HOME);
      if (!ours || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) cb.invoke(origin, ours, false);
      else { geo = cb; geoOrigin = origin; requestPermissions(new String[] {Manifest.permission.ACCESS_COARSE_LOCATION}, 1); }
    } });
    steps = new Steps(this) { @Override void counted(long day, int total) { run("window.mdsSteps&&mdsSteps(" + day + "," + total + ")"); } };
    add = getIntent().getBooleanExtra("add", false);
    web.loadUrl(HOME + "index.html");
    Work.plan(this);
  }

  private WebResourceResponse file(String path) {
    String name = path == null || path.length() < 2 ? "index.html" : path.substring(1), end = name.substring(name.lastIndexOf('.') + 1);
    String type = end.equals("html") ? "text/html" : end.equals("js") ? "text/javascript" : end.equals("css") ? "text/css" : end.equals("svg") ? "image/svg+xml" : end.equals("png") ? "image/png" : end.equals("woff2") ? "font/woff2" : "application/json";
    try { return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, getAssets().open("web/" + name)); }
    catch (IOException e) { WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0])); r.setStatusCodeAndReasonPhrase(404, "Not found"); return r; }
  }

  private void run(final String js) { if (ready) web.evaluateJavascript(js, null); }
  private void focusTask() { if (add && ready) { add = false; web.requestFocus(); run("window.mdsAdd&&mdsAdd()"); } }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); add = i.getBooleanExtra("add", false); focusTask(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); run("window.mdsReload&&mdsReload()"); steps.start(); }
  @Override protected void onPause() { steps.stop(); web.onPause(); Widget.all(this); super.onPause(); }
  @Override protected void onDestroy() { root.removeAllViews(); web.destroy(); super.onDestroy(); }
  @Override public void onBackPressed() {
    web.evaluateJavascript("(function(){var d=document.querySelector('dialog[open]');if(d){d.close();return 1}return 0})()", new android.webkit.ValueCallback<String>() { @Override public void onReceiveValue(String v) { if (!"1".equals(v)) finish(); } });
  }
  @Override public void onRequestPermissionsResult(int code, String[] names, int[] got) {
    boolean yes = got.length > 0 && got[0] == PackageManager.PERMISSION_GRANTED;
    if (code == 1 && geo != null) { geo.invoke(geoOrigin, yes, false); geo = null; }
    if (code == 2) { if (yes) { steps.stop(); steps.start(); } run("window.mdsCounter&&mdsCounter()"); }
  }

  /** What the page can ask of the app. Only the app's own files are ever loaded here. */
  private final class Bridge {
    @JavascriptInterface public String load() { return Store.read(Main.this).toString(); }
    @JavascriptInterface public void save(String json) { Store.savePage(Main.this, json); Widget.all(Main.this); }
    @JavascriptInterface public void steps(String day, int n) { try { Store.steps(Main.this, Long.parseLong(day), n, false); Widget.all(Main.this); } catch (NumberFormatException e) { } }
    /** "none": this phone has no step counter. "ask": not allowed yet. "on": it counts. */
    @JavascriptInterface public String counter() { return !Steps.has(Main.this) ? "none" : Steps.allowed(Main.this) ? "on" : "ask"; }
    @JavascriptInterface public void allowCounter() { runOnUiThread(new Runnable() { @Override public void run() { requestPermissions(new String[] {Steps.PERMISSION}, 2); } }); }
    @JavascriptInterface public boolean placed() { return Widget.ids(Main.this).length > 0; }
    /** Asks the launcher to place the widget. Through reflection: it came with Android 8. */
    @JavascriptInterface public boolean pin() {
      try {
        AppWidgetManager m = AppWidgetManager.getInstance(Main.this);
        if (!(Boolean) AppWidgetManager.class.getMethod("isRequestPinAppWidgetSupported").invoke(m)) return false;
        return (Boolean) AppWidgetManager.class.getMethod("requestPinAppWidget", ComponentName.class, Bundle.class, android.app.PendingIntent.class).invoke(m, new ComponentName(Main.this, Widget.class), null, null);
      } catch (Exception e) { return false; }
    }
    @JavascriptInterface public void look(final String ground, final boolean dark) { runOnUiThread(new Runnable() { @Override public void run() {
      try { root.setBackgroundColor(Color.parseColor(ground)); } catch (IllegalArgumentException e) { }
      getWindow().setNavigationBarColor(Color.TRANSPARENT);
      int light = 0x2000 | (Build.VERSION.SDK_INT >= 26 ? 0x10 : 0);   // dark icons in the status and navigation bars
      getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | (dark ? 0 : light));
    } }); }
  }
}
