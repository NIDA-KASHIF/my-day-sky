package com.digitalqalam.mydaysky;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.SystemClock;
import org.json.JSONObject;

/** The phone's own step counter. It counts since the last restart, so each reading adds what is new. */
class Steps implements SensorEventListener {
  static final String PERMISSION = "android.permission.ACTIVITY_RECOGNITION";
  private final Context c;
  private final SensorManager m;

  Steps(Context c) { this.c = c.getApplicationContext(); m = (SensorManager) this.c.getSystemService(Context.SENSOR_SERVICE); }

  static boolean has(Context c) { SensorManager m = (SensorManager) c.getSystemService(Context.SENSOR_SERVICE); return m != null && m.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null; }
  static boolean allowed(Context c) { return Build.VERSION.SDK_INT < 29 || c.checkSelfPermission(PERMISSION) == PackageManager.PERMISSION_GRANTED; }

  boolean start() {
    if (!has(c) || !allowed(c)) return false;
    return m.registerListener(this, m.getDefaultSensor(Sensor.TYPE_STEP_COUNTER), SensorManager.SENSOR_DELAY_UI);
  }
  void stop() { if (m != null) m.unregisterListener(this); }
  void counted(long day, int total) { }

  @Override public void onSensorChanged(SensorEvent e) {
    SharedPreferences p = Store.prefs(c);
    long now = System.currentTimeMillis(), boot = now - SystemClock.elapsedRealtime(), total = (long) e.values[0];
    long last = p.getLong("count", -1), at = p.getLong("countAt", 0), oldBoot = p.getLong("boot", 0);
    boolean restarted = total < last || Math.abs(boot - oldBoot) > 600000 && at < boot;
    p.edit().putLong("count", total).putLong("countAt", now).putLong("boot", boot).commit();
    if (last < 0) return;   // the first reading only marks where to start
    long fresh = restarted ? total : total - last;
    if (fresh <= 0) return;
    JSONObject s = Store.read(c);
    long day = Store.today(s), start = Prayers.startOf(day, Store.zone(s));
    if (at < start && at > start - Prayers.DAY) {   // midnight lies between: share by the time that passed
      long before = fresh * (start - at) / Math.max(1, now - at);
      if (before > 0) Store.steps(c, day - 1, (int) before, true);
      fresh -= before;
    }
    counted(day, Store.steps(c, day, (int) Math.min(99999, fresh), true));
  }
  @Override public void onAccuracyChanged(Sensor s, int a) { }
}
