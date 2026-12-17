package com.digitalqalam.mydaysky;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Iterator;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** One store for the app's page and the widget: the page's own state, as JSON. */
final class Store {
  private static final Object LOCK = new Object();

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("sky", 0); }

  static JSONObject read(Context c) {
    try { return new JSONObject(prefs(c).getString("state", "{}")); } catch (JSONException e) { return new JSONObject(); }
  }

  /** The page saves everything but the steps: those can have grown in the meantime. */
  static void savePage(Context c, String json) {
    synchronized (LOCK) {
      try {
        JSONObject s = new JSONObject(json), old = read(c);
        if (old.has("steps")) s.put("steps", old.getJSONObject("steps"));
        JSONObject mine = old.optJSONObject("weather"), theirs = s.optJSONObject("weather");
        if (mine != null && samePlace(mine, place(s)) && (theirs == null || !samePlace(theirs, place(s)) || theirs.optLong("at") < mine.optLong("at"))) s.put("weather", mine);
        write(c, s);
      } catch (JSONException e) { /* not JSON: keep what is there */ }
    }
  }

  static void setWeather(Context c, JSONObject w) {
    synchronized (LOCK) { JSONObject s = read(c); try { s.put("weather", w); write(c, s); } catch (JSONException e) { } }
  }

  /** add: on top of the day's count. Else it is the new count. */
  static int steps(Context c, long day, int n, boolean add) {
    synchronized (LOCK) {
      JSONObject s = read(c), all = s.optJSONObject("steps"), keep = new JSONObject();
      try {
        if (all != null) for (Iterator<String> i = all.keys(); i.hasNext();) { String k = i.next(); if (Long.parseLong(k) > day - 14) keep.put(k, all.getInt(k)); }
        int v = Math.max(0, Math.min(99999, (add ? keep.optInt("" + day) : 0) + n));
        keep.put("" + day, v); s.put("steps", keep); write(c, s);
        return v;
      } catch (Exception e) { return 0; }
    }
  }

  static void toggle(Context c, int index, String text) {
    synchronized (LOCK) {
      JSONObject s = read(c); JSONArray a = s.optJSONArray("tasks");
      if (a == null) return;
      JSONObject t = a.optJSONObject(index);
      if (t == null || !text.equals(t.optString("text"))) {   // the list has changed since the widget was drawn
        t = null;
        for (int i = 0; i < a.length() && t == null; i++) { JSONObject x = a.optJSONObject(i); if (x != null && text.equals(x.optString("text"))) t = x; }
        if (t == null) return;
      }
      try { t.put("done", t.isNull("done") ? (Object) today(s) : JSONObject.NULL); write(c, s); } catch (JSONException e) { }
    }
  }

  /** Open tasks, and those done today, with their place in the stored list. */
  static JSONArray tasks(JSONObject s) {
    JSONArray a = s.optJSONArray("tasks"), out = new JSONArray(); long day = today(s);
    for (int i = 0; a != null && i < a.length(); i++) {
      JSONObject t = a.optJSONObject(i);
      if (t == null || !(t.isNull("done") || t.optLong("done") == day)) continue;
      try { out.put(new JSONObject().put("i", i).put("text", t.optString("text")).put("done", !t.isNull("done"))); } catch (JSONException e) { }
    }
    return out;
  }

  static JSONObject place(JSONObject s) {
    JSONObject p = s.optJSONObject("place");
    try { return p != null ? p : new JSONObject("{\"name\":\"Islamabad\",\"lat\":33.68,\"lng\":73.05,\"zone\":\"Asia/Karachi\"}"); } catch (JSONException e) { throw new RuntimeException(e); }
  }
  static TimeZone zone(JSONObject s) { return TimeZone.getTimeZone(place(s).optString("zone", "Asia/Karachi")); }
  static long today(JSONObject s) { return Prayers.dayOf(System.currentTimeMillis(), zone(s)); }
  static Prayers prayers(JSONObject s, long day) {
    JSONObject p = place(s);
    return Prayers.of(day, p.optDouble("lat"), p.optDouble("lng"), zone(s), s.optString("method", "karachi"), s.optBoolean("hanafi", true));
  }
  static boolean samePlace(JSONObject w, JSONObject p) { return w.optDouble("lat") == p.optDouble("lat") && w.optDouble("lng") == p.optDouble("lng"); }
  private static void write(Context c, JSONObject s) { prefs(c).edit().putString("state", s.toString()).commit(); }
}
