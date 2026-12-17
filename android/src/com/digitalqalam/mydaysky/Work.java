package com.digitalqalam.mydaysky;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

/** Every half hour: reads the step counter, and the weather once an hour. */
public class Work extends JobService {
  private Thread thread;
  private Steps steps;

  static void plan(Context c) {
    JobScheduler j = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
    for (JobInfo i : j.getAllPendingJobs()) if (i.getId() == 1) return;
    j.schedule(new JobInfo.Builder(1, new ComponentName(c, Work.class)).setPeriodic(30 * 60000).setPersisted(true).build());
  }
  static void now(Context c) {
    ((JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE)).schedule(new JobInfo.Builder(2, new ComponentName(c, Work.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
  }

  @Override public boolean onStartJob(final JobParameters p) {
    steps = new Steps(this); steps.start();
    thread = new Thread() { @Override public void run() {
      long until = System.currentTimeMillis() + 3000;
      try { weather(getApplicationContext()); } catch (Exception e) { /* offline: the last weather stays */ }
      try { Thread.sleep(Math.max(0, until - System.currentTimeMillis())); } catch (InterruptedException e) { }
      steps.stop(); Widget.all(getApplicationContext()); jobFinished(p, false);
    } };
    thread.start();
    return true;
  }
  @Override public boolean onStopJob(JobParameters p) { if (steps != null) steps.stop(); if (thread != null) thread.interrupt(); return false; }

  static void weather(Context c) throws Exception {
    JSONObject s = Store.read(c), p = Store.place(s), old = s.optJSONObject("weather");
    long now = System.currentTimeMillis();
    if (old != null && Store.samePlace(old, p) && now - old.optLong("at") < 3300000) return;
    TimeZone z = Store.zone(s);
    HttpURLConnection h = (HttpURLConnection) new URL("https://api.open-meteo.com/v1/forecast?latitude=" + p.optDouble("lat") + "&longitude=" + p.optDouble("lng")
        + "&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=6&timeformat=unixtime&timezone=" + URLEncoder.encode(z.getID(), "UTF-8")).openConnection();
    h.setConnectTimeout(15000); h.setReadTimeout(15000);
    try {
      if (h.getResponseCode() != 200) return;
      InputStream in = h.getInputStream(); ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] buf = new byte[8192];
      for (int n; (n = in.read(buf)) > 0;) b.write(buf, 0, n);
      Store.setWeather(c, shape(new JSONObject(b.toString("UTF-8")), p, z, now));
    } finally { h.disconnect(); }
  }

  /** The same shape that the page keeps. */
  static JSONObject shape(JSONObject d, JSONObject p, TimeZone z, long now) throws Exception {
    JSONObject hr = d.getJSONObject("hourly"), dy = d.getJSONObject("daily"); JSONArray hours = new JSONArray(), days = new JSONArray(), t = hr.getJSONArray("time");
    for (int i = 0; i < t.length(); i++) if (!hr.getJSONArray("temperature_2m").isNull(i)) hours.put(new JSONArray().put(t.getLong(i) * 1000).put(hr.getJSONArray("temperature_2m").getDouble(i)).put(hr.getJSONArray("weather_code").optInt(i)));
    t = dy.getJSONArray("time");
    for (int i = 0; i < t.length(); i++) if (!dy.getJSONArray("temperature_2m_max").isNull(i)) days.put(new JSONArray().put(Prayers.dayOf(t.getLong(i) * 1000 + 43200000, z)).put(dy.getJSONArray("temperature_2m_max").getDouble(i)).put(dy.getJSONArray("temperature_2m_min").getDouble(i)).put(dy.getJSONArray("weather_code").optInt(i)));
    return new JSONObject().put("at", now).put("lat", p.getDouble("lat")).put("lng", p.getDouble("lng")).put("hours", hours).put("days", days);
  }
}
