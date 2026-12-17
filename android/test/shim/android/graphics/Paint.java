package android.graphics;
public class Paint { public static final int ANTI_ALIAS_FLAG = 1; public enum Style { FILL, STROKE } public enum Cap { ROUND }
  int c = 0xFF000000; float w = 1, t = 12; Style s = Style.FILL; Shader sh; Typeface f; public Paint(int flags) { }
  public void setColor(int v) { c = v; } public void setAlpha(int a) { c = c & 0xFFFFFF | a << 24; } public void setShader(Shader v) { sh = v; } public void setStyle(Style v) { s = v; } public void setStrokeWidth(float v) { w = v; } public void setStrokeCap(Cap v) { } public void setTextSize(float v) { t = v; } public void setTypeface(Typeface v) { f = v; }
  java.awt.Font font() { return new java.awt.Font("SansSerif", f == null ? 0 : f.s, 1).deriveFont(t); }
  public float measureText(String x) { return (float) font().getStringBounds(x, new java.awt.font.FontRenderContext(null, true, true)).getWidth(); } }
