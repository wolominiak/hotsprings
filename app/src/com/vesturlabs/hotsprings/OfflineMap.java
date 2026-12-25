package com.vesturlabs.hotsprings;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import org.json.JSONObject;

/** Mapa offline: jeden plik PMTiles pobierany z wydan w publicznym repo i trzymany poza kopia zapasowa telefonu. */
final class OfflineMap {
    private static final String INFO = "https://raw.githubusercontent.com/wolominiak/hotsprings/main/map/latest.json";
    private static final String FILES = "https://github.com/wolominiak/hotsprings/releases/download/";
    private static final long MAX_BYTES = 200L * 1024 * 1024;
    private static final int MAX_READ = 8 * 1024 * 1024;
    private final Activity activity;
    private final WebView web;
    private final File dir;
    private final File map;
    private final SharedPreferences prefs;
    private volatile boolean busy;
    private volatile boolean cancel;
    private volatile boolean closed;
    private volatile int pct;

    OfflineMap(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        dir = new File(activity.getNoBackupFilesDir(), "map");
        map = new File(dir, "iceland.pmtiles");
        prefs = activity.getSharedPreferences("map", Context.MODE_PRIVATE);
    }

    void close() {
        closed = true;
        cancel = true;
    }

    /** Data pobranej mapy, "" gdy jej nie ma. */
    String have() {
        return map.isFile() ? prefs.getString("date", "?") : "";
    }

    /** Postep trwajacego pobierania, -1 gdy nic sie nie pobiera. */
    int progress() {
        return busy ? pct : -1;
    }

    /** Fragment pliku dla biblioteki mapy. Zakres jest w adresie, bo WebView sam przetwarza naglowek Range. */
    WebResourceResponse read(String offset, String length) {
        try (RandomAccessFile f = new RandomAccessFile(map, "r")) {
            long o = Long.parseLong(offset);
            int n = (int) Math.min(Math.min(Long.parseLong(length), MAX_READ), f.length() - o);
            if (o < 0 || n <= 0) throw new IOException("range");
            byte[] b = new byte[n];
            f.seek(o);
            f.readFully(b);
            return new WebResourceResponse("application/octet-stream", null, new ByteArrayInputStream(b));
        } catch (IOException | NumberFormatException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }
    }

    void check() {
        new Thread(() -> {
            try {
                JSONObject j = info();
                send("info", j.getString("date") + "|" + j.getLong("size"));
            } catch (Exception ignored) {
            }
        }).start();
    }

    void delete() {
        if (busy) return;
        map.delete();
        clearParts(null);
        prefs.edit().clear().apply();
        send("gone", "");
    }

    void stop() {
        cancel = true;
    }

    void download() {
        synchronized (this) {
            if (busy) return;
            busy = true;
        }
        cancel = false;
        pct = 0;
        send("load", "0");
        new Thread(() -> {
            String end = "err";
            try {
                JSONObject j = info();
                String sha = j.getString("sha256");
                String url = j.getString("url");
                long size = j.getLong("size");
                if (!sha.matches("[0-9a-f]{64}") || !url.startsWith(FILES) || size <= 0 || size > MAX_BYTES) throw new IOException("info");
                dir.mkdirs();
                File part = new File(dir, sha + ".part");
                clearParts(part);
                if (dir.getUsableSpace() < size - part.length() + 20L * 1024 * 1024) {
                    end = "space";
                    return;
                }
                fetch(url, part, size);
                if (cancel) {
                    end = "stop";
                    return;
                }
                if (part.length() != size || !sha256(part).equals(sha)) {
                    part.delete();
                    throw new IOException("sha256");
                }
                if (!part.renameTo(map)) throw new IOException("rename");
                prefs.edit().putString("date", j.getString("date")).apply();
                end = "done";
            } catch (Exception e) {
                if (cancel) end = "stop";
            } finally {
                busy = false;
                send(end, have());
            }
        }).start();
    }

    /** Dokancza przerwane pobieranie od miejsca, w ktorym stanelo. */
    private void fetch(String url, File part, long size) throws IOException {
        long from = part.length();
        if (from == size) return;
        if (from > size) {
            part.delete();
            from = 0;
        }
        HttpURLConnection c = open(url);
        if (from > 0) c.setRequestProperty("Range", "bytes=" + from + "-");
        try {
            int code = c.getResponseCode();
            if (code != 200 && code != 206) throw new IOException("http");
            if (code == 200) from = 0;
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(part, from > 0)) {
                byte[] buf = new byte[65536];
                long done = from;
                int shown = -1;
                for (int n; !cancel && (n = in.read(buf)) > 0; ) {
                    out.write(buf, 0, n);
                    done += n;
                    if (done > size) throw new IOException("size");
                    pct = (int) (100 * done / size);
                    if (pct != shown) {
                        shown = pct;
                        send("load", String.valueOf(pct));
                    }
                }
            }
        } finally {
            c.disconnect();
        }
    }

    private JSONObject info() throws Exception {
        HttpURLConnection c = open(INFO);
        try {
            if (c.getResponseCode() != 200) throw new IOException("http");
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[4096];
                for (int n; (n = in.read(buf)) > 0; ) {
                    out.write(buf, 0, n);
                    if (out.size() > 20000) throw new IOException("size");
                }
                return new JSONObject(out.toString("UTF-8"));
            }
        } finally {
            c.disconnect();
        }
    }

    private static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setUseCaches(false);
        c.setRequestProperty("Accept-Encoding", "identity");
        return c;
    }

    private static String sha256(File f) throws Exception {
        MessageDigest d = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(f)) {
            byte[] buf = new byte[65536];
            for (int n; (n = in.read(buf)) > 0; ) d.update(buf, 0, n);
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : d.digest()) hex.append(String.format("%02x", b));
        return hex.toString();
    }

    private void clearParts(File keep) {
        File[] all = dir.listFiles((x, n) -> n.endsWith(".part"));
        if (all != null) for (File f : all) if (!f.equals(keep)) f.delete();
    }

    private void send(String event, String value) {
        activity.runOnUiThread(() -> {
            if (!closed) web.evaluateJavascript("window.onMap&&onMap(" + JSONObject.quote(event) + "," + JSONObject.quote(value) + ")", null);
        });
    }
}
