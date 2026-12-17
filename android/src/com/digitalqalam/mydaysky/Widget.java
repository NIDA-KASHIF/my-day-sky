package com.digitalqalam.mydaysky;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.DisplayMetrics;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

public class Widget extends AppWidgetProvider {
  static final String TOGGLE = "com.digitalqalam.mydaysky.TOGGLE";
  static final int IMMUTABLE = 1 << 26, MUTABLE = 1 << 25;

  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Work.plan(c); all(c); }
  @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { one(c, m, id, Store.read(c)); }
  @Override public void onEnabled(Context c) { Work.plan(c); Work.now(c); }
  @Override public void onReceive(Context c, Intent i) {
    if (TOGGLE.equals(i.getAction())) { String t = i.getStringExtra("text"); if (t != null) { Store.toggle(c, i.getIntExtra("i", -1), t); all(c); } }
    else super.onReceive(c, i);
  }

  static int[] ids(Context c) { return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, Widget.class)); }

  static void all(Context c) {
    AppWidgetManager m = AppWidgetManager.getInstance(c);
    if (m == null) return;
    int[] ids = ids(c);
    if (ids.length == 0) return;
    JSONObject s = Store.read(c);
    for (int id : ids) one(c, m, id, s);
    m.notifyAppWidgetViewDataChanged(ids, R.id.list);
    Events.next(c, s);
  }

  static boolean dark(Context c) { return (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; }
  static int[] colors(Context c, JSONObject s) { return Art.COLORS[color(s)][dark(c) ? 1 : 0]; }
  static int color(JSONObject s) { int n = s.optInt("color"); return n < 0 || n >= Art.COLORS.length ? 0 : n; }

  private static void one(Context c, AppWidgetManager m, int id, JSONObject s) {
    Bundle o = m.getAppWidgetOptions(id);
    boolean land = c.getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE;
    int w = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), h = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
    if (w < 60) w = 320;
    if (h < 60) h = 180;
    boolean tall = h >= 300, wide = w >= 230;
    RemoteViews v = new RemoteViews(c.getPackageName(), tall ? R.layout.widget_tall : R.layout.widget);
    int[] k = colors(c, s);
    TimeZone z = Store.zone(s); long now = System.currentTimeMillis(), day = Prayers.dayOf(now, z);
    Prayers p = Store.prayers(s, day);
    long[] next = next(s, now);

    Art a = new Art();
    a.color = color(s); a.dark = dark(c); a.w = w; a.h = h;
    DisplayMetrics d = c.getResources().getDisplayMetrics();
    a.scale = Math.min(d.density, (float) Math.sqrt(Math.min(1400000.0, d.widthPixels * (double) d.heightPixels) / (w * (double) h)));
    a.bandTop = 84; a.bandBottom = tall ? 200 : h;
    a.from = Prayers.startOf(day, z); a.to = Prayers.startOf(day + 1, z); a.now = now; a.rise = p.rise; a.set = p.set; a.next = next[1]; a.at = p.at;
    a.times = new String[5];
    for (int i = 0; i < 5; i++) a.times[i] = time(s, p.at[i]).replaceAll(" ?[AP]M$", "");
    JSONObject wx = s.optJSONObject("weather");
    Double temp = null;
    if (wx != null && Store.samePlace(wx, Store.place(s))) {
      JSONArray hours = wx.optJSONArray("hours"); double[] t = new double[26]; int n = 0;
      for (int i = 0; hours != null && i < hours.length(); i++) {
        JSONArray x = hours.optJSONArray(i); long at = x.optLong(0);
        if (at >= a.from && at <= a.to && n < 26) t[n++] = x.optDouble(1);
        if (at <= now && now - at < 7200000) temp = x.optDouble(1);
      }
      if (n > 22) { a.temps = new double[n]; System.arraycopy(t, 0, a.temps, 0, n); }
    }
    v.setImageViewBitmap(R.id.art, a.draw());

    String name = Prayers.NAMES[(int) next[0]], at = time(s, next[1]);
    v.setTextViewText(R.id.name, name); v.setTextViewText(R.id.at, at);
    v.setChronometer(R.id.left, SystemClock.elapsedRealtime() + next[1] - now, null, true);
    v.setBoolean(R.id.left, "setCountDown", true);
    v.setTextViewText(R.id.date, new Stamp("EEE, MMM d", z).of(now));
    boolean f = "F".equals(s.optString("unit"));
    v.setTextViewText(R.id.temp, temp == null ? "" : Math.round(f ? temp * 1.8 + 32 : temp) + "°" + (f ? "F" : "C"));
    JSONObject st = s.optJSONObject("steps");
    v.setTextViewText(R.id.steps, String.format(Locale.US, "%,d steps", st == null ? 0 : st.optInt("" + day)));
    v.setViewVisibility(R.id.right, wide ? View.VISIBLE : View.GONE);
    v.setContentDescription(R.id.art, "Next prayer " + name + " at " + at);
    for (int x : new int[] {R.id.name, R.id.at, R.id.temp}) v.setTextColor(x, k[Art.INK]);
    for (int x : new int[] {R.id.label, R.id.in, R.id.date, R.id.steps}) v.setTextColor(x, k[Art.SOFT]);
    v.setTextColor(R.id.left, k[Art.ACCENT]);
    v.setOnClickPendingIntent(android.R.id.background, open(c, false));
    if (tall) {
      JSONArray tasks = Store.tasks(s); int left = 0;
      for (int i = 0; i < tasks.length(); i++) if (!tasks.optJSONObject(i).optBoolean("done")) left++;
      v.setTextViewText(R.id.head, tasks.length() > 0 && left == 0 ? "All done" : left > 0 ? "Tasks: " + left + " to go" : "Tasks"); v.setTextColor(R.id.head, k[Art.INK]);
      v.setInt(R.id.add, "setColorFilter", k[Art.ACCENT]); v.setOnClickPendingIntent(R.id.add, open(c, true));
      v.setTextColor(R.id.none, k[Art.SOFT]); v.setViewVisibility(R.id.none, tasks.length() == 0 ? View.VISIBLE : View.GONE);
      v.setRemoteAdapter(R.id.list, new Intent(c, TaskRows.class).setData(Uri.parse("sky://tasks/" + id)));
      v.setPendingIntentTemplate(R.id.list, PendingIntent.getBroadcast(c, 3, new Intent(c, Widget.class).setAction(TOGGLE), PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? MUTABLE : 0)));
    }
    m.updateAppWidget(id, v);
  }

  private static PendingIntent open(Context c, boolean add) {
    Intent i = new Intent(c, Main.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra("add", add);
    return PendingIntent.getActivity(c, add ? 2 : 1, i, PendingIntent.FLAG_UPDATE_CURRENT | IMMUTABLE);
  }

  /** Which prayer comes next (0 to 4), and when. */
  static long[] next(JSONObject s, long now) {
    long day = Prayers.dayOf(now, Store.zone(s));
    for (int i = -1; i < 3; i++) { Prayers p = Store.prayers(s, day + i); for (int n = 0; n < 5; n++) if (p.at[n] > now) return new long[] {n, p.at[n]}; }
    return new long[] {0, now + Prayers.DAY};
  }

  static String time(JSONObject s, long ms) { return new Stamp(s.optBoolean("h12", true) ? "h:mm a" : "HH:mm", Store.zone(s)).of(ms); }

  private static final class Stamp {
    final SimpleDateFormat f;
    Stamp(String pattern, TimeZone z) { f = new SimpleDateFormat(pattern, Locale.US); f.setTimeZone(z); }
    String of(long ms) { return f.format(new Date(ms)); }
  }
}
