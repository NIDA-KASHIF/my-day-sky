package android.graphics;
import java.awt.*; import java.awt.geom.*;
public class Canvas { public final Graphics2D g; AffineTransform kept;
  public Canvas(Bitmap b) { g = b.i.createGraphics(); g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON); g.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL, RenderingHints.VALUE_STROKE_PURE); }
  void d(Shape s, Paint p, boolean line) { g.setPaint(p.sh != null ? p.sh.p : new java.awt.Color(p.c, true)); if (line || p.s == Paint.Style.STROKE) { g.setStroke(new BasicStroke(p.w, 1, 1)); g.draw(s); } else g.fill(s); }
  public void scale(float x, float y) { g.scale(x, y); } public void translate(float x, float y) { g.translate(x, y); } public int save() { kept = g.getTransform(); return 0; } public void restore() { g.setTransform(kept); }
  public void drawRect(float a, float b, float c, float e, Paint p) { d(new Rectangle2D.Float(a, b, c - a, e - b), p, false); }
  public void drawPath(Path q, Paint p) { d(q.p, p, false); }
  public void drawCircle(float x, float y, float r, Paint p) { d(new Ellipse2D.Float(x - r, y - r, 2 * r, 2 * r), p, false); }
  public void drawLine(float a, float b, float c, float e, Paint p) { d(new Line2D.Float(a, b, c, e), p, true); }
  public void drawRoundRect(float a, float b, float c, float e, float x, float y, Paint p) { d(new RoundRectangle2D.Float(a, b, c - a, e - b, 2 * x, 2 * y), p, false); }
  public void drawText(String t, float x, float y, Paint p) { g.setPaint(new java.awt.Color(p.c, true)); g.setFont(p.font()); g.drawString(t, x, y); } }
