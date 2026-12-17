package com.digitalqalam.mydaysky;

import android.graphics.Bitmap;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.graphics.Typeface;

/** Draws the widget's picture: the ground, and the day's temperature as a curve with the sun and the prayers on it. */
final class Art {
  // ground, ink, soft, accent, band, onBand, softOnBand, mark, halo. By color: day, then night
  static final int[][][] COLORS = {
    {{0xFFCBE6FF, 0xFF062B4A, 0xFF416380, 0xFF0F55B5, 0xFF0F55B5, 0xFFFFFFFF, 0xFFC3D5ED, 0xFFCBE6FF, 0xFF0F55B5}, {0xFF0B2C47, 0xFFFFFFFF, 0xFFBCC5CD, 0xFF8CCBFF, 0xFF14456E, 0xFFFFFFFF, 0xFFB9C7D4, 0xFF8CCBFF, 0xFF14456E}},
    {{0xFFCDEBD6, 0xFF0A3320, 0xFF416854, 0xFF0B6B3F, 0xFF0B6B3F, 0xFFFFFFFF, 0xFFC6E3D2, 0xFFCDEBD6, 0xFF0B6B3F}, {0xFF0C3020, 0xFFFFFFFF, 0xFFBCCDC4, 0xFF8FE0B0, 0xFF17523A, 0xFFFFFFFF, 0xFFBACFC4, 0xFF8FE0B0, 0xFF17523A}},
    {{0xFFFFDCE4, 0xFF4A0F22, 0xFF80505E, 0xFFB01E4E, 0xFFB01E4E, 0xFFFFFFFF, 0xFFF3CDD7, 0xFFFFDCE4, 0xFFB01E4E}, {0xFF3D1422, 0xFFFFFFFF, 0xFFD3BEC5, 0xFFFFB0C4, 0xFF6B2038, 0xFFFFFFFF, 0xFFDCC3CB, 0xFFFFB0C4, 0xFF6B2038}},
    {{0xFFE4DBFF, 0xFF241352, 0xFF5F5384, 0xFF5B34B5, 0xFF5B34B5, 0xFFFFFFFF, 0xFFD9CDF3, 0xFFE4DBFF, 0xFF5B34B5}, {0xFF22184A, 0xFFFFFFFF, 0xFFC6C0D6, 0xFFC5B0FF, 0xFF3B2A78, 0xFFFFFFFF, 0xFFC9C1DD, 0xFFC5B0FF, 0xFF3B2A78}},
    {{0xFF10151C, 0xFFFFFFFF, 0xFFBFC5CC, 0xFF8CCBFF, 0xFF263241, 0xFFFFFFFF, 0xFFBCC5CD, 0xFF8CCBFF, 0xFF263241}, {0xFF10151C, 0xFFFFFFFF, 0xFFBFC5CC, 0xFF8CCBFF, 0xFF263241, 0xFFFFFFFF, 0xFFBCC5CD, 0xFF8CCBFF, 0xFF263241}},
    {{0, 0xFF0D1A38, 0xFF26304F, 0xFF1F2F8F, 0x8CFFFFFF, 0xFF0D1A38, 0xFF26304F, 0xFF1F2F8F, 0xFFFFFFFF}, {0, 0xFFFFFFFF, 0xFFDEDFEE, 0xFFD6E0FF, 0x33FFFFFF, 0xFFFFFFFF, 0xFFDEDFEE, 0xFFD6E0FF, 0xFF33235F}},
  };
  static final int GLASS = 5, SUN = 0xFFFFC23D, GROUND = 0, INK = 1, SOFT = 2, ACCENT = 3, BAND = 4, ON = 5, SOFT_ON = 6, MARK = 7, HALO = 8;

  int color; boolean dark;
  float w, h, scale, bandTop, bandBottom;   // in dp, but for scale
  long from, to, now, rise, set, next;
  long[] at; String[] times;
  double[] temps;   // each hour from midnight to midnight, or null before the first load

  Bitmap draw() {
    Bitmap raw = Bitmap.createBitmap(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)), Bitmap.Config.ARGB_8888);
    Canvas c = new Canvas(raw); c.scale(scale, scale);
    int[] k = COLORS[color][dark ? 1 : 0];
    Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    if (color == GLASS) p.setShader(new LinearGradient(0, 0, w, h, dark ? new int[] {0xFF0A3A72, 0xFF2E1C78, 0xFF6A1656, 0xFF5C2414} : new int[] {0xFF7CC4FF, 0xFFBBA6FF, 0xFFFF9EC6, 0xFFFFC79A}, new float[] {0, .38f, .7f, 1}, Shader.TileMode.CLAMP));
    else p.setColor(k[GROUND]);
    c.drawRect(0, 0, w, h, p); p.setShader(null);

    float high = bandBottom - bandTop;
    if (high >= 44) scene(c, p, k, high);   // a widget one row high has room for the words only
    // a soft light round the edge, and round corners
    p.setStyle(Paint.Style.STROKE);
    for (int i = 0; i < 4; i++) { p.setStrokeWidth(2 + i * 2); p.setColor(k[ACCENT]); p.setAlpha(12); c.drawRoundRect(0, 0, w, h, 24, 24, p); }
    Bitmap out = Bitmap.createBitmap(raw.getWidth(), raw.getHeight(), Bitmap.Config.ARGB_8888);
    Paint r = new Paint(Paint.ANTI_ALIAS_FLAG); r.setShader(new BitmapShader(raw, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP));
    new Canvas(out).drawRoundRect(0, 0, raw.getWidth(), raw.getHeight(), 24 * scale, 24 * scale, r);
    return out;
  }

  private void scene(Canvas c, Paint p, int[] k, float high) {
    boolean labels = w >= 250 && high >= 74;
    float top = bandTop + 16, deep = labels ? 48 : 14, rise2 = Math.max(4, high - 16 - deep);
    int n = temps != null ? temps.length : 25;
    float[] x = new float[n], y = new float[n]; double[] v = new double[n]; double low = 1e9, most = -1e9;
    for (int i = 0; i < n; i++) {
      v[i] = temps != null ? temps[i] : -Math.cos((from + i / 24.0 * (to - from) - at[1]) / 86400000.0 * 2 * Math.PI + Math.PI);
      low = Math.min(low, v[i]); most = Math.max(most, v[i]);
    }
    double span = Math.max(temps != null ? 4 : 1, most - low);
    for (int i = 0; i < n; i++) { x[i] = w * i / (n - 1); y[i] = (float) (top + (1 - (v[i] - low) / span) * rise2); }
    Path edge = new Path(), full = new Path();
    trace(edge, x, y); trace(full, x, y);
    full.lineTo(w, bandBottom); full.lineTo(0, bandBottom); full.close();
    p.setStyle(Paint.Style.FILL);
    c.save(); c.translate(0, -7); p.setColor(k[BAND]); p.setAlpha(color == GLASS ? 40 : 45); c.drawPath(full, p); c.restore();
    p.setColor(k[BAND]); c.drawPath(full, p);
    if (color == GLASS) { p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1.5f); p.setColor(dark ? 0x99FFFFFF : 0xF2FFFFFF); c.drawPath(edge, p); p.setStyle(Paint.Style.FILL); }

    float[] s = spot(now, x, y);
    if (now >= rise && now < set) {
      p.setShader(new RadialGradient(s[0], s[1], 24, new int[] {0xE6FFC23D, 0x66FFC23D, 0x00FFC23D}, new float[] {0, .45f, 1}, Shader.TileMode.CLAMP)); p.setColor(0xFF000000); c.drawCircle(s[0], s[1], 24, p); p.setShader(null);
      p.setColor(SUN); p.setStrokeWidth(2); p.setStrokeCap(Paint.Cap.ROUND);
      for (int i = 0; i < 8; i++) { double a = i * Math.PI / 4; c.drawLine((float) (s[0] + 11 * Math.cos(a)), (float) (s[1] + 11 * Math.sin(a)), (float) (s[0] + 14.5 * Math.cos(a)), (float) (s[1] + 14.5 * Math.sin(a)), p); }
      c.drawCircle(s[0], s[1], 8, p);
    } else {
      p.setColor(k[HALO]); c.drawCircle(s[0], s[1], 12, p);
      p.setColor(0xFFEDE3C2); c.drawCircle(s[0], s[1], 9, p);
      p.setColor(0xFFCFC39B); c.drawCircle(s[0] - 2.5f, s[1] - 2, 2, p); c.drawCircle(s[0] + 2.5f, s[1] + 2.5f, 1.3f, p);
    }
    for (int i = 0; i < 5; i++) {
      float[] q = spot(at[i], x, y); boolean on = at[i] == next;
      p.setColor(k[HALO]); c.drawCircle(q[0], q[1], on ? 6.5f : 5.5f, p);
      p.setColor(on ? SUN : k[MARK]); c.drawCircle(q[0], q[1], on ? 4.5f : 3.5f, p);
    }
    if (labels) {
      p.setTextSize(12);
      for (int i = 0; i < 5; i++) {
        boolean on = at[i] == next;
        p.setTypeface(Typeface.create("sans-serif", on ? Typeface.BOLD : Typeface.NORMAL)); p.setColor(on ? k[ON] : k[SOFT_ON]);
        float cx = 18 + (w - 36) * (i + .5f) / 5;
        c.drawText(Prayers.NAMES[i], cx - p.measureText(Prayers.NAMES[i]) / 2, bandBottom - 25, p);
        c.drawText(times[i], cx - p.measureText(times[i]) / 2, bandBottom - 10, p);
      }
    }
  }

  private static void trace(Path path, float[] x, float[] y) {
    path.moveTo(0, y[0]);
    for (int i = 1; i < x.length - 1; i++) path.quadTo(x[i], y[i], (x[i] + x[i + 1]) / 2, (y[i] + y[i + 1]) / 2);
    path.lineTo(x[x.length - 1], y[y.length - 1]);
  }

  private float[] spot(long ms, float[] x, float[] y) {
    float px = Math.min(w - 20, Math.max(20, (float) ((double) (ms - from) / (to - from) * w))), f = px / w * (x.length - 1);
    int i = Math.min(x.length - 2, (int) f);
    return new float[] {px, y[i] + (y[i + 1] - y[i]) * (f - i)};
  }
}
