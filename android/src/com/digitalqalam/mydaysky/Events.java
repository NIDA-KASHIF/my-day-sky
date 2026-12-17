package com.digitalqalam.mydaysky;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.util.TimeZone;
import org.json.JSONObject;

/** Restarts and clock changes, and the widget's own alarm: the next prayer, the next hour or midnight. */
public class Events extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) { Work.plan(c); Widget.all(c); }

  static void next(Context c, JSONObject s) {
    TimeZone z = Store.zone(s);
    long now = System.currentTimeMillis(), hour = (now / 3600000 + 1) * 3600000, at = Math.min(Widget.next(s, now)[1], Math.min(hour, Prayers.startOf(Prayers.dayOf(now, z) + 1, z))) + 1000;
    PendingIntent p = PendingIntent.getBroadcast(c, 4, new Intent(c, Events.class).setAction("tick"), PendingIntent.FLAG_UPDATE_CURRENT | Widget.IMMUTABLE);
    AlarmManager a = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    // RTC never wakes a sleeping phone: it comes when the phone is next awake
    try { a.setExact(AlarmManager.RTC, at, p); } catch (SecurityException e) { a.setWindow(AlarmManager.RTC, at, 600000, p); }
  }
}
