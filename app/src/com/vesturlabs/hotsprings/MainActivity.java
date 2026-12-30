package com.vesturlabs.hotsprings;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.res.Configuration;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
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
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String CUSTOM_TABS = "android.support.customtabs.action.CustomTabsService";
    private static final int REQ_LOCATION = 7, REQ_NOTES = 8;
    private WebView web;
    private GeolocationPermissions.Callback geoCallback;
    private String geoOrigin;
    private Updater updater;
    private OfflineMap offline;
    private Shots shots;
    private volatile boolean openPhotos;
    private FrameLayout root;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        paint(getPreferences(MODE_PRIVATE).getBoolean("dark", systemDark()));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, in) -> {
                android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setGeolocationEnabled(true);
        s.setSupportMultipleWindows(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(Math.min(130, Math.round(100 * getResources().getConfiguration().fontScale)));
        // Serwer kafelkow OSM wymaga, aby aplikacja sie przedstawiala.
        s.setUserAgentString(s.getUserAgentString() + " IcelandHotSprings/" + versionName() + " (" + getPackageName() + ")");
        offline = new OfflineMap(this, web);
        shots = new Shots(this, web);
        openPhotos = state == null && getIntent().getBooleanExtra("photos", false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView v, String url) {
                if (updater != null) updater.check(false);
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                if ("/offline/map".equals(u.getPath())) return offline.read(u.getQueryParameter("o"), u.getQueryParameter("l"));
                if ("/shot".equals(u.getPath())) return shots.read(u.getQueryParameter("id"));
                return asset(u.getPath());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (!r.isForMainFrame() || HOST.equals(r.getUrl().getHost())) return false;
                route(r.getUrl());
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            /** Klikniecie w widzet GYG otwiera nowe okno: przechwytujemy adres i dajemy go przegladarce. */
            @Override
            public boolean onCreateWindow(WebView v, boolean dialog, boolean userGesture, Message msg) {
                if (!userGesture) return false;
                WebView tmp = new WebView(MainActivity.this);
                tmp.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                        route(r.getUrl());
                        w.post(w::destroy);
                        return true;
                    }
                });
                ((WebView.WebViewTransport) msg.obj).setWebView(tmp);
                msg.sendToTarget();
                return true;
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                if (hasLocationPermission()) {
                    cb.invoke(origin, true, false);
                } else {
                    geoCallback = cb;
                    geoOrigin = origin;
                    requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOCATION);
                }
            }
        });
        if (BuildConfig.UPDATES) updater = new Updater(this, web);
        web.loadUrl("https://" + HOST + "/index.html");
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::goBack);
        }
    }

    private boolean systemDark() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    /** Paski systemowe i tlo pod nimi w kolorach jasnego albo ciemnego wygladu. */
    @SuppressWarnings("deprecation")
    private void paint(boolean dark) {
        int c = dark ? 0xFF0A1A2C : 0xFFEEF3F5;
        root.setBackgroundColor(c);
        web.setBackgroundColor(c);
        getWindow().setStatusBarColor(c);
        getWindow().setNavigationBarColor(c);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController k = getWindow().getInsetsController();
            int m = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (k != null) k.setSystemBarsAppearance(dark ? 0 : m, m);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        web.evaluateJavascript("window.onSys&&onSys()", null);
    }

    private WebResourceResponse asset(String path) {
        try {
            String p = path.substring(1);
            String mime = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript"
                    : p.endsWith(".css") ? "text/css" : p.endsWith(".woff2") ? "font/woff2" : p.endsWith(".jpg") ? "image/jpeg" : p.endsWith(".svg") ? "image/svg+xml" : "application/octet-stream";
            return new WebResourceResponse(mime, mime.startsWith("text/") ? "utf-8" : null, getAssets().open(p));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }
    }

    private boolean hasLocationPermission() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code == REQ_LOCATION && geoCallback != null) {
            geoCallback.invoke(geoOrigin, hasLocationPermission(), false);
            geoCallback = null;
        }
    }

    @Override
    protected void onActivityResult(int req, int code, Intent data) {
        if (!shots.onResult(req, code, data)) super.onActivityResult(req, code, data);
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (i.getBooleanExtra("photos", false)) {
            openPhotos = true;
            web.evaluateJavascript("window.onAdmin&&onAdmin()", null);
        }
    }

    private void goBack() {
        web.evaluateJavascript("window.onBack?onBack():false", r -> { if (!"true".equals(r)) finish(); });
    }

    @Override
    public void onBackPressed() {
        goBack();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (updater != null) updater.onResume();
    }

    @Override
    protected void onDestroy() {
        if (updater != null) updater.close();
        offline.close();
        web.destroy();
        super.onDestroy();
    }

    private String versionName() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException e) {
            return "?";
        }
    }

    private static boolean isGyg(Uri u) {
        String h = u.getHost();
        return "https".equals(u.getScheme()) && h != null && (h.equals("getyourguide.com") || h.endsWith(".getyourguide.com"));
    }

    private void route(Uri u) {
        if (isGyg(u)) openInBrowser(u.toString());
        else if ("https".equals(u.getScheme())) openExternal(u.toString());
    }

    private void openExternal(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException ignored) {
        }
    }

    /** Przegladarka obslugujaca Custom Tabs: najpierw domyslna, potem Chrome, potem dowolna. */
    private String browserPackage() {
        PackageManager pm = getPackageManager();
        List<String> all = new ArrayList<>();
        for (ResolveInfo r : pm.queryIntentServices(new Intent(CUSTOM_TABS), 0)) all.add(r.serviceInfo.packageName);
        ResolveInfo def = pm.resolveActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com")).addCategory(Intent.CATEGORY_BROWSABLE), PackageManager.MATCH_DEFAULT_ONLY);
        if (def != null && all.contains(def.activityInfo.packageName)) return def.activityInfo.packageName;
        if (all.contains("com.android.chrome")) return "com.android.chrome";
        return all.isEmpty() ? null : all.get(0);
    }

    /** Wskazany pakiet przegladarki sprawia, ze link nie otworzy sie w aplikacji GetYourGuide. */
    private void openInBrowser(String url) {
        String pkg = browserPackage();
        if (pkg == null) {
            openExternal(url);
            return;
        }
        Bundle extras = new Bundle();
        extras.putBinder("android.support.customtabs.extra.SESSION", null);
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)).setPackage(pkg);
        i.putExtras(extras);
        i.putExtra("android.support.customtabs.extra.TOOLBAR_COLOR", 0xFFFFFFFF);
        i.putExtra("android.support.customtabs.extra.TITLE_VISIBILITY", 1);
        try {
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            openExternal(url);
        }
    }

    private class Bridge {
        @JavascriptInterface
        public void openTicket(String url) {
            if (isGyg(Uri.parse(url))) runOnUiThread(() -> openInBrowser(url));
        }

        @JavascriptInterface
        public void openUrl(String url) {
            if (url.startsWith("https://")) runOnUiThread(() -> openExternal(url));
        }

        @JavascriptInterface
        public boolean isOnline() {
            ConnectivityManager cm = getSystemService(ConnectivityManager.class);
            NetworkCapabilities c = cm.getNetworkCapabilities(cm.getActiveNetwork());
            return c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        }

        @JavascriptInterface
        public boolean hasLocation() {
            return hasLocationPermission();
        }

        @JavascriptInterface
        public boolean updatesOn() {
            return updater != null;
        }

        @JavascriptInterface
        public void checkUpdate() {
            if (updater != null) runOnUiThread(() -> updater.check(true));
        }

        @JavascriptInterface
        public void installUpdate() {
            if (updater != null) runOnUiThread(() -> updater.install());
        }

        @JavascriptInterface
        public boolean sysDark() {
            return systemDark();
        }

        @JavascriptInterface
        public void theme(boolean dark) {
            getPreferences(MODE_PRIVATE).edit().putBoolean("dark", dark).apply();
            runOnUiThread(() -> paint(dark));
        }

        /** Ekran nie gasnie, gdy na mapie jest trasa. */
        @JavascriptInterface
        public void keepOn(boolean on) {
            runOnUiThread(() -> web.setKeepScreenOn(on));
        }

        /** Zdjecie z aparatu albo z galerii; wynik odbiera shotTake(), a plik jest pod /shot?id= */
        @JavascriptInterface
        public void shotPick(boolean camera) {
            runOnUiThread(() -> shots.pick(camera));
        }

        @JavascriptInterface
        public String shotTake() {
            return shots.take();
        }

        @JavascriptInterface
        public void shotDelete(String id) {
            shots.delete(id);
        }

        /** Telefon wlasciciela: powiadomienia o zdjeciach do akceptacji. Pusty numer je wylacza. */
        @JavascriptInterface
        public void admin(String device, boolean pl) {
            runOnUiThread(() -> {
                if (device.isEmpty()) {
                    PhotoJob.disable(MainActivity.this);
                    return;
                }
                PhotoJob.enable(MainActivity.this, device, pl);
                if (Build.VERSION.SDK_INT >= 33 && !getPreferences(MODE_PRIVATE).getBoolean("asked", false) && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    getPreferences(MODE_PRIVATE).edit().putBoolean("asked", true).apply();
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTES);
                }
            });
        }

        @JavascriptInterface
        public void adminSeen(String last) {
            PhotoJob.seen(MainActivity.this, last);
        }

        /** Czy apka zostala otwarta z powiadomienia o zdjeciach. */
        @JavascriptInterface
        public boolean adminOpen() {
            boolean o = openPhotos;
            openPhotos = false;
            return o;
        }

        @JavascriptInterface
        public String mapHave() {
            return offline.have();
        }

        @JavascriptInterface
        public int mapProgress() {
            return offline.progress();
        }

        @JavascriptInterface
        public void mapCheck() {
            offline.check();
        }

        @JavascriptInterface
        public void mapDownload() {
            offline.download();
        }

        @JavascriptInterface
        public void mapStop() {
            offline.stop();
        }

        @JavascriptInterface
        public void mapDelete() {
            offline.delete();
        }

        @JavascriptInterface
        public String version() {
            return versionName();
        }
    }
}
