package android.graphics;
public class Shader { public enum TileMode { CLAMP } public java.awt.Paint p;
  static java.awt.Color[] c(int[] a) { java.awt.Color[] r = new java.awt.Color[a.length]; for (int i = 0; i < r.length; i++) r[i] = new java.awt.Color(a[i], true); return r; } }
