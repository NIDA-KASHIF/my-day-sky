package android.graphics;
// Small stand-ins for the Android classes that Art.java uses, so that its picture can be checked on a computer.
public class Bitmap { public enum Config { ARGB_8888 } public final java.awt.image.BufferedImage i;
  Bitmap(int w, int h) { i = new java.awt.image.BufferedImage(w, h, 2); }
  public static Bitmap createBitmap(int w, int h, Config c) { return new Bitmap(w, h); }
  public int getWidth() { return i.getWidth(); } public int getHeight() { return i.getHeight(); } }
