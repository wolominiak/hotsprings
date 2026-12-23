package com.vesturlabs.hotsprings;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import org.json.JSONObject;

/** Aktualizacje wersji testowej z publicznego repo. W wersji do Google Play wylaczone (PLAY=1 w build.sh). */
final class Updater {
    private static final String BASE = "https://raw.githubusercontent.com/wolominiak/hotsprings/main/update/";
    private static final String ACTION = "com.vesturlabs.hotsprings.INSTALL_STATUS";
    private static final int MAX_BYTES = 60 * 1024 * 1024;
    private static final long EVERY_MS = 60 * 60 * 1000L;
    private final Activity activity;
    private final WebView web;
    private JSONObject latest;
    private long lastCheck;
    private boolean waitingForPermission;
    private boolean confirming;
    private boolean closed;

    private final BroadcastReceiver status = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            int s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (s == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm = i.getParcelableExtra(Intent.EXTRA_INTENT);
                confirming = true;
                send("inst", "");
                if (confirm != null) activity.startActivity(confirm);
            } else if (s != PackageInstaller.STATUS_SUCCESS) {
                confirming = false;
                send(s == PackageInstaller.STATUS_FAILURE_ABORTED ? "idle" : "err", "");
            }
        }
    };

    Updater(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        IntentFilter f = new IntentFilter(ACTION);
        if (Build.VERSION.SDK_INT >= 33) activity.registerReceiver(status, f, Context.RECEIVER_NOT_EXPORTED);
        else activity.registerReceiver(status, f);
    }

    void close() {
        closed = true;
        activity.unregisterReceiver(status);
    }

    void onResume() {
        if (waitingForPermission) {
            waitingForPermission = false;
            if (activity.getPackageManager().canRequestPackageInstalls()) install();
            else send("idle", "");
        } else if (confirming) {
            // Udana instalacja zamyka aplikacje. Jesli po chwili nadal dziala, okno instalacji zamknieto.
            web.postDelayed(() -> {
                if (confirming) {
                    confirming = false;
                    send("idle", "");
                }
            }, 20000);
        } else if (lastCheck > 0 && System.currentTimeMillis() - lastCheck > EVERY_MS) {
            check(false);
        }
    }

    void check(boolean manual) {
        lastCheck = System.currentTimeMillis();
        new Thread(() -> {
            try {
                JSONObject j = new JSONObject(new String(get(BASE + "latest.json?t=" + System.currentTimeMillis(), 20000, false), "UTF-8"));
                if (j.getInt("versionCode") > BuildConfig.VERSION_CODE) {
                    latest = j;
                    send("new", j.getString("versionName"));
                } else if (manual) {
                    send("none", "");
                }
            } catch (Exception e) {
                if (manual) send("err", "");
            }
        }).start();
    }

    void install() {
        JSONObject j = latest;
        if (j == null) return;
        if (!activity.getPackageManager().canRequestPackageInstalls()) {
            waitingForPermission = true;
            send("allow", "");
            activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + activity.getPackageName())));
            return;
        }
        send("load", "0");
        new Thread(() -> {
            try {
                String file = j.getString("file");
                if (!file.matches("[A-Za-z0-9._-]+\\.apk")) throw new IOException("file");
                byte[] apk = get(BASE + file, MAX_BYTES, true);
                StringBuilder hex = new StringBuilder();
                for (byte b : MessageDigest.getInstance("SHA-256").digest(apk)) hex.append(String.format("%02x", b));
                if (!hex.toString().equals(j.getString("sha256"))) throw new IOException("sha256");
                send("inst", "");
                commit(apk);
            } catch (Exception e) {
                send("err", "");
            }
        }).start();
    }

    private void commit(byte[] apk) throws IOException {
        PackageInstaller pi = activity.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(activity.getPackageName());
        int id = pi.createSession(p);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            try (OutputStream o = s.openWrite("app.apk", 0, apk.length)) {
                o.write(apk);
                s.fsync(o);
            }
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            Intent i = new Intent(ACTION).setPackage(activity.getPackageName());
            s.commit(PendingIntent.getBroadcast(activity, id, i, flags).getIntentSender());
        }
    }

    private byte[] get(String url, int max, boolean progress) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setUseCaches(false);
        c.setRequestProperty("Accept-Encoding", "identity");
        try {
            if (c.getResponseCode() != 200) throw new IOException("http");
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int total = c.getContentLength();
                int shown = 0;
                for (int n; (n = in.read(buf)) > 0; ) {
                    out.write(buf, 0, n);
                    if (out.size() > max) throw new IOException("size");
                    int pct = total > 0 ? (int) (100L * out.size() / total) : 0;
                    if (progress && pct >= shown + 5) {
                        shown = pct;
                        send("load", String.valueOf(pct));
                    }
                }
                return out.toByteArray();
            }
        } finally {
            c.disconnect();
        }
    }

    private void send(String event, String value) {
        activity.runOnUiThread(() -> {
            if (!closed) web.evaluateJavascript("window.onUpdate&&onUpdate(" + JSONObject.quote(event) + "," + JSONObject.quote(value) + ")", null);
        });
    }
}
