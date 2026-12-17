package com.digitalqalam.mydaysky;

import java.util.TimeZone;

/** The same calculation as docs/prayers.js. android/test/Check.java compares the two. */
final class Prayers {
  static final long DAY = 86400000L;
  static final double HOUR = 3600000.0;
  static final String[] NAMES = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};

  final long[] at = new long[5];
  long rise, set;

  static double sin(double a) { return Math.sin(Math.toRadians(a)); }
  static double cos(double a) { return Math.cos(Math.toRadians(a)); }
  static double mod(double a, double n) { return ((a % n) + n) % n; }

  static long dayOf(long ms, TimeZone z) { return (long) Math.floor((ms + z.getOffset(ms)) / (double) DAY); }
  static long startOf(long day, TimeZone z) {
    long ms = day * DAY - z.getOffset(day * DAY);
    return day * DAY - z.getOffset(ms);
  }

  private static double[] sun(double ms) {
    double d = ms / DAY + 2440587.5 - 2451545, g = 357.529 + 0.98560028 * d, q = 280.459 + 0.98564736 * d;
    double l = q + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439 - 0.00000036 * d;
    return new double[] {Math.toDegrees(Math.asin(sin(e) * sin(l))), mod(q / 15 - Math.toDegrees(Math.atan2(cos(e) * sin(l), cos(l))) / 15 + 12, 24) - 12};
  }

  /** kind 0: a fixed height of the sun. kind 1: Asr, by the length of the shadow. */
  private static double find(double day, double base, int side, int kind, double v, double lat) {
    double ms = day + (base + side * 6) * HOUR;
    for (int i = 0; i < 4; i++) {
      double[] s = sun(ms);
      double h = kind == 1 ? Math.toDegrees(Math.atan(1 / (v + Math.tan(Math.toRadians(Math.abs(lat - s[0])))))) : v;
      double c = (sin(h) - sin(s[0]) * sin(lat)) / (cos(s[0]) * cos(lat));
      if (side != 0 && Math.abs(c) > 1) return Double.NaN;
      ms = day + (base - s[1] + (side == 0 ? 0 : side * Math.toDegrees(Math.acos(c)) / 15)) * HOUR;
    }
    return ms;
  }

  static Prayers of(long dayNo, double latitude, double lng, TimeZone z, String method, boolean hanafi) {
    double fajr = 18, isha = 17;   // Muslim World League
    boolean makkah = "makkah".equals(method);
    if ("karachi".equals(method)) isha = 18;
    else if (makkah) fajr = 18.5;
    else if ("egypt".equals(method)) { fajr = 19.5; isha = 17.5; }
    else if ("isna".equals(method)) { fajr = 15; isha = 15; }
    double day = (double) dayNo * DAY, off = z.getOffset((long) (day + DAY / 2.0 - lng / 15 * HOUR)) / HOUR, base = 12 - lng / 15;
    base -= 24 * Math.floor((base + off - 12) / 24 + 0.5);
    for (double lat = latitude; ; lat -= Math.signum(lat)) {   // no sunrise today: the nearest latitude that has one
      double rise = find(day, base, -1, 0, -0.833, lat), set = find(day, base, 1, 0, -0.833, lat);
      if (Double.isNaN(rise) || Double.isNaN(set)) continue;
      double noon = find(day, base, 0, 0, 0, lat), asr = find(day, base, 1, 1, hanafi ? 2 : 1, lat);
      if (!(asr < set && asr > noon + 900000)) continue;
      double night = DAY - (set - rise), f = find(day, base, -1, 0, -fajr, lat), i;
      if (Double.isNaN(f) || rise - f > fajr / 60 * night) f = rise - fajr / 60 * night;
      if (makkah) i = set + (ramadan(dayNo) ? 120 : 90) * 60000;
      else {
        i = find(day, base, 1, 0, -isha, lat);
        if (Double.isNaN(i) || i - set > isha / 60 * night) i = set + isha / 60 * night;
      }
      Prayers p = new Prayers();
      double[] all = {f, noon, asr, set, i};
      for (int n = 0; n < 5; n++) p.at[n] = near(all[n]);
      p.rise = near(rise); p.set = near(set);
      return p;
    }
  }

  private static long near(double v) { return (long) Math.floor(v / 60000 + 0.5) * 60000; }

  /** Umm al-Qura calendar, through reflection: this source is compiled against an older Android. */
  private static boolean ramadan(long day) {
    try {
      Object date = Class.forName("java.time.LocalDate").getMethod("ofEpochDay", long.class).invoke(null, day);
      Object h = Class.forName("java.time.chrono.HijrahDate").getMethod("from", Class.forName("java.time.temporal.TemporalAccessor")).invoke(null, date);
      Object month = Class.forName("java.time.temporal.ChronoField").getField("MONTH_OF_YEAR").get(null);
      return ((Number) Class.forName("java.time.temporal.TemporalAccessor").getMethod("get", Class.forName("java.time.temporal.TemporalField")).invoke(h, month)).intValue() == 9;
    } catch (Exception e) { return false; }
  }
}
