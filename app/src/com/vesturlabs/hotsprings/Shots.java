package com.vesturlabs.hotsprings;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ImageDecoder;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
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
import java.util.UUID;
import org.json.JSONException;
import org.json.JSONObject;

/** Zdjecie z aparatu albo galerii: zmniejszone, bez ukrytych danych, czeka w telefonie na wyslanie. */
final class Shots {
    static final int REQ_CAMERA = 21, REQ_GALLERY = 22;
    private static final int MAX_SIDE = 1500, MAX_BYTES = 420 * 1024;
    private static final long KEEP_MS = 60L * 24 * 60 * 60 * 1000;
    private final Activity activity;
    private final WebView web;
    private final File dir;
    /** Wynik, ktorego strona jeszcze nie odebrala (system mogl zamknac apke, gdy dzialal aparat). */
    private String waiting = "";

    Shots(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        dir = new File(activity.getFilesDir(), "shots");
        dir.mkdirs();
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > KEEP_MS) f.delete();
    }

    static File raw(android.content.Context c) {
        return new File(c.getCacheDir(), "camera.jpg");
    }

    void pick(boolean camera) {
        Intent i;
        if (camera) {
            raw(activity).delete();
            i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, ShotProvider.URI)
                    .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(android.content.ClipData.newRawUri("", ShotProvider.URI));
        } else {
            i = new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);
        }
        try {
            activity.startActivityForResult(i, camera ? REQ_CAMERA : REQ_GALLERY);
        } catch (ActivityNotFoundException | SecurityException e) {
            send("{\"err\":true}");
        }
    }

    boolean onResult(int req, int code, Intent data) {
        if (req != REQ_CAMERA && req != REQ_GALLERY) return false;
        boolean camera = req == REQ_CAMERA;
        Uri uri = camera ? Uri.fromFile(raw(activity)) : data == null ? null : data.getData();
        if (code != Activity.RESULT_OK || uri == null) {
            send("{}");
            return true;
        }
        new Thread(() -> {
            String out;
            try {
                out = prepare(uri, camera);
            } catch (IOException | JSONException | RuntimeException | OutOfMemoryError e) {
                out = "{\"err\":true}";
            }
            if (camera) raw(activity).delete();
            send(out);
        }).start();
        return true;
    }

    private InputStream open(Uri u) throws IOException {
        InputStream in = "file".equals(u.getScheme()) ? new FileInputStream(u.getPath()) : activity.getContentResolver().openInputStream(u);
        if (in == null) throw new IOException("brak pliku");
        return in;
    }

    private String prepare(Uri uri, boolean camera) throws IOException, JSONException {
        JSONObject o = new JSONObject();
        int turn = 0;
        try (InputStream in = open(uri)) {
            ExifInterface x = new ExifInterface(in);
            float[] g = new float[2];
            if (x.getLatLong(g) && (g[0] != 0 || g[1] != 0)) o.put("lat", g[0]).put("lon", g[1]);
            String d = x.getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL);
            if (d != null && d.matches("\\d{4}:\\d\\d:\\d\\d .*")) o.put("taken", d.substring(0, 10).replace(':', '-'));
            int r = x.getAttributeInt(ExifInterface.TAG_ORIENTATION, 1);
            turn = r == 6 ? 90 : r == 3 ? 180 : r == 8 ? 270 : 0;
        } catch (IOException | RuntimeException ignored) {
            // Brak danych w pliku to nie blad.
        }
        Bitmap b = decode(uri, turn);
        if (Math.min(b.getWidth(), b.getHeight()) < 200) return new JSONObject().put("err", true).put("small", true).toString();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        for (int q = 84; ; q -= 8) {
            out.reset();
            b.compress(Bitmap.CompressFormat.JPEG, q, out);
            if (out.size() <= MAX_BYTES || q < 45) break;
        }
        b.recycle();
        String id = UUID.randomUUID().toString();
        try (OutputStream f = new FileOutputStream(new File(dir, id + ".jpg"))) {
            out.writeTo(f);
        }
        return o.put("id", id).put("cam", camera).toString();
    }

    private Bitmap decode(Uri uri, int turn) throws IOException {
        Bitmap b;
        if (Build.VERSION.SDK_INT >= 28) {
            ImageDecoder.Source s = "file".equals(uri.getScheme()) ? ImageDecoder.createSource(new File(uri.getPath())) : ImageDecoder.createSource(activity.getContentResolver(), uri);
            // Ten dekoder sam obraca zdjecie wedlug zapisu z aparatu.
            b = ImageDecoder.decodeBitmap(s, (d, info, src) -> {
                d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                float k = Math.min(1f, (float) MAX_SIDE / Math.max(w, h));
                d.setTargetSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
            });
        } else {
            BitmapFactory.Options p = new BitmapFactory.Options();
            p.inJustDecodeBounds = true;
            try (InputStream in = open(uri)) {
                BitmapFactory.decodeStream(in, null, p);
            }
            p.inJustDecodeBounds = false;
            p.inSampleSize = 1;
            while (Math.max(p.outWidth, p.outHeight) / (p.inSampleSize * 2) >= MAX_SIDE) p.inSampleSize *= 2;
            try (InputStream in = open(uri)) {
                b = BitmapFactory.decodeStream(in, null, p);
            }
            if (b == null) throw new IOException("to nie zdjecie");
            float k = Math.min(1f, (float) MAX_SIDE / Math.max(b.getWidth(), b.getHeight()));
            Matrix m = new Matrix();
            m.postScale(k, k);
            m.postRotate(turn);
            b = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
        }
        return b;
    }

    private synchronized void send(String json) {
        waiting = json;
        web.post(() -> web.evaluateJavascript("window.onShot&&onShot()", null));
    }

    synchronized String take() {
        String w = waiting;
        waiting = "";
        return w;
    }

    private File file(String id) {
        return id != null && id.matches("[0-9a-f-]{36}") ? new File(dir, id + ".jpg") : null;
    }

    void delete(String id) {
        File f = file(id);
        if (f != null) f.delete();
    }

    WebResourceResponse read(String id) {
        File f = file(id);
        try {
            if (f != null) return new WebResourceResponse("image/jpeg", null, new FileInputStream(f));
        } catch (IOException ignored) {
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
    }
}
