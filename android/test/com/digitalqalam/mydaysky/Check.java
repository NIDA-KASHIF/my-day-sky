package com.digitalqalam.mydaysky;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import java.awt.Color;
import java.awt.Font;
import java.awt.Graphics2D;
import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.util.TimeZone;

/** "times": reads lines of day,lat,lng,zone,method,hanafi,10 numbers from prayers.js, and compares. "draw": widget pictures, with the texts laid where the layouts put them. */
public class Check {
  public static void main(String[] a) throws Exception { if (a[0].equals("times")) times(); else draw(a[1]); }

  static void times() throws Exception {
    BufferedReader r = new BufferedReader(new InputStreamReader(System.in)); int n = 0, bad = 0; long worst = 0;
    for (String l; (l = r.readLine()) != null; n++) {
      String[] x = l.split(","); long day = Long.parseLong(x[0]); TimeZone z = TimeZone.getTimeZone(x[3]);
      Prayers p = Prayers.of(day, Double.parseDouble(x[1]), Double.parseDouble(x[2]), z, x[4], x[5].equals("true"));
      long[] got = {p.at[0], p.at[1], p.at[2], p.at[3], p.at[4], p.rise, p.set, Prayers.startOf(day, z)};
      for (int i = 0; i < 8; i++) { long d = Math.abs(got[i] - Long.parseLong(x[6 + i])); worst = Math.max(worst, d); if (d > 0 && bad++ < 5) System.out.println("differs " + l + " #" + i + " by " + d); }
    }
    System.out.println(n + " days compared, " + bad + " differences, worst " + worst / 60000.0 + " min");
  }

  static void draw(String dir) throws Exception {
    TimeZone z = TimeZone.getTimeZone("Asia/Karachi"); long day = 20803, from = Prayers.startOf(day, z);
    Object[][] all = {{"day", 340, 180, 0, false, 10.5}, {"night", 340, 180, 0, true, 21.0}, {"small", 160, 180, 2, false, 13.0}, {"flat", 340, 100, 1, false, 9.0}, {"tall", 340, 400, 5, false, 15.5}, {"tallnight", 340, 400, 3, true, 4.0}};
    for (Object[] o : all) {
      Art a = new Art(); int w = (Integer) o[1], h = (Integer) o[2]; boolean tall = h >= 300; Prayers p = Prayers.of(day, 33.68, 73.05, z, "karachi", true);
      a.color = (Integer) o[3]; a.dark = (Boolean) o[4]; a.w = w; a.h = h; a.scale = 3; a.bandTop = 84; a.bandBottom = tall ? 200 : h;
      a.from = from; a.to = from + Prayers.DAY; a.now = from + (long) ((Double) o[5] * 3600000); a.rise = p.rise; a.set = p.set; a.at = p.at; a.times = new String[5]; a.next = p.at[0]; int nx = 0;
      java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("h:mm"); f.setTimeZone(z);
      for (int i = 4; i >= 0; i--) { a.times[i] = f.format(p.at[i]); if (p.at[i] > a.now) { a.next = p.at[i]; nx = i; } }
      a.temps = new double[25]; for (int i = 0; i < 25; i++) a.temps[i] = 11 - 7 * Math.cos((i % 24 - 2.5) / 12 * Math.PI);
      Bitmap b = a.draw(); int[] k = Art.COLORS[a.color][a.dark ? 1 : 0]; Graphics2D g = new Canvas(b).g; g.scale(3, 3); g.setRenderingHint(java.awt.RenderingHints.KEY_TEXT_ANTIALIASING, java.awt.RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
      long left = Math.max(0, a.next - a.now) / 1000; String cd = String.format("%d:%02d:%02d", left / 3600, left / 60 % 60, left % 60);
      t(g, "Next prayer", 13, 0, k[2], 18, 27, false); t(g, Prayers.NAMES[nx], 28, 1, k[1], 18, 57, false);
      int x = t(g, a.times[nx] + (nx == 0 ? " AM" : " PM"), 14, 1, k[1], 18, 79, false); x = t(g, " in ", 14, 0, k[2], x, 79, false); t(g, cd, 14, 1, k[3], x, 79, false);
      if (w >= 230) { t(g, "Thu, Dec 17", 13, 0, k[2], w - 18, 27, true); t(g, "14°C", 26, 1, k[1], w - 18, 57, true); t(g, "5,400 steps", 13, 0, k[2], w - 18, 79, true); }
      if (tall) { t(g, "Tasks: 2 to go", 16, 1, k[1], 18, 228, false); ring(g, k[3], w - 32, 222, 9, false); t(g, "+", 18, 1, k[3], w - 38, 228, false);
        String[] q = {"Call the yarn supplier", "Finish the amigurumi pattern", "Buy groceries"};
        for (int i = 0; i < 3; i++) { int y = 244 + i * 44; ring(g, k[3], 30, y + 22, 9, i == 1); int e = t(g, q[i], 15, 0, i == 1 ? k[2] : k[1], 54, y + 27, false); if (i == 1) g.fillRect(54, y + 21, e - 54, 1); } }
      javax.imageio.ImageIO.write(b.i, "png", new File(dir, "w-" + o[0] + ".png"));
    }
  }
  static void ring(Graphics2D g, int c, int x, int y, int r, boolean on) { g.setColor(new Color(c, true)); g.setStroke(new java.awt.BasicStroke(2)); g.drawOval(x - r, y - r, 2 * r, 2 * r); if (on) { g.drawLine(x - 4, y, x - 1, y + 3); g.drawLine(x - 1, y + 3, x + 4, y - 3); } }
  static int t(Graphics2D g, String s, float size, int style, int c, int x, int y, boolean right) { g.setFont(new Font("SansSerif", style, 1).deriveFont(size)); g.setColor(new Color(c, true)); int w = (int) Math.ceil(g.getFont().getStringBounds(s, g.getFontRenderContext()).getWidth()); g.drawString(s, right ? x - w : x, y); return right ? x : x + w; }
}
