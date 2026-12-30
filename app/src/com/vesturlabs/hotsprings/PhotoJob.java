package com.vesturlabs.hotsprings;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONException;
import org.json.JSONObject;

/** Tylko na telefonie wlasciciela: co okolo 15 minut pyta serwer, czy sa nowe zdjecia do akceptacji, i pokazuje powiadomienie. */
public class PhotoJob extends JobService {
    private static final int JOB = 31, NOTE = 32;
    private static final String PREFS = "admin", CHANNEL = "photos";
    private static final String API = "https://lnekyylbzndlflgqpeyc.supabase.co/functions/v1/hotsprings-photo";
    private static final String KEY = "sb_publishable_HQJHJ_70ZzsMJWwq5Efe1w_ii5-E54a";

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, MODE_PRIVATE);
    }

    static void enable(Context c, String device, boolean pl) {
        prefs(c).edit().putString("device", device).putBoolean("pl", pl).apply();
        NotificationChannel ch = new NotificationChannel(CHANNEL, pl ? "Zdjęcia do akceptacji" : "Photos to review", NotificationManager.IMPORTANCE_HIGH);
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js.getPendingJob(JOB) == null) js.schedule(new JobInfo.Builder(JOB, new ComponentName(c, PhotoJob.class))
                .setPeriodic(15 * 60 * 1000L).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }

    static void disable(Context c) {
        prefs(c).edit().clear().apply();
        c.getSystemService(JobScheduler.class).cancel(JOB);
        c.getSystemService(NotificationManager.class).cancel(NOTE);
    }

    /** Lista jest otwarta w apce, wiec o tych zdjeciach juz nie trzeba przypominac. */
    static void seen(Context c, String last) {
        prefs(c).edit().putString("last", last).apply();
        c.getSystemService(NotificationManager.class).cancel(NOTE);
    }

    @Override
    public boolean onStartJob(JobParameters p) {
        new Thread(() -> {
            boolean retry = false;
            try {
                check();
            } catch (IOException | JSONException | RuntimeException e) {
                retry = true;
            }
            jobFinished(p, retry);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) {
        return true;
    }

    private void check() throws IOException, JSONException {
        SharedPreferences s = prefs(this);
        String device = s.getString("device", "");
        if (device.isEmpty()) return;
        HttpURLConnection h = (HttpURLConnection) new URL(API).openConnection();
        JSONObject o;
        try {
            h.setConnectTimeout(15000);
            h.setReadTimeout(20000);
            h.setDoOutput(true);
            h.setRequestProperty("apikey", KEY);
            h.setRequestProperty("Content-Type", "application/json");
            h.getOutputStream().write(new JSONObject().put("a", "n").put("device", device).toString().getBytes("UTF-8"));
            if (h.getResponseCode() != 200) throw new IOException("http " + h.getResponseCode());
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            try (InputStream in = h.getInputStream()) {
                byte[] buf = new byte[4096];
                for (int n; (n = in.read(buf)) > 0 && b.size() < 100000; ) b.write(buf, 0, n);
            }
            o = new JSONObject(b.toString("UTF-8"));
        } finally {
            h.disconnect();
        }
        if (!o.optBoolean("admin")) return;
        int n = o.optInt("n");
        String last = o.optString("last", "");
        if (n == 0) {
            getSystemService(NotificationManager.class).cancel(NOTE);
            return;
        }
        if (last.compareTo(s.getString("last", "")) <= 0) return;
        s.edit().putString("last", last).apply();
        boolean pl = s.getBoolean("pl", true);
        Intent i = new Intent(this, MainActivity.class).putExtra("photos", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        getSystemService(NotificationManager.class).notify(NOTE, new Notification.Builder(this, CHANNEL).setSmallIcon(R.drawable.ic_note).setColor(0xFFF7A43F)
                .setContentTitle(pl ? "Nowe zdjęcie do akceptacji" : "New photo to review").setContentText((pl ? "Czeka na decyzję: " : "Waiting for you: ") + n)
                .setContentIntent(PendingIntent.getActivity(this, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).setAutoCancel(true).build());
    }
}
