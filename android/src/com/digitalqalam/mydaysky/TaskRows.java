package com.digitalqalam.mydaysky;

import android.content.Context;
import android.content.Intent;
import android.graphics.Paint;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import org.json.JSONArray;
import org.json.JSONObject;

public class TaskRows extends RemoteViewsService {
  @Override public RemoteViewsFactory onGetViewFactory(Intent i) { return new Rows(getApplicationContext()); }

  static final class Rows implements RemoteViewsFactory {
    final Context c; JSONArray tasks = new JSONArray(); int[] k;
    Rows(Context c) { this.c = c; k = Art.COLORS[0][0]; }
    @Override public void onCreate() { }
    @Override public void onDestroy() { }
    @Override public void onDataSetChanged() { JSONObject s = Store.read(c); tasks = Store.tasks(s); k = Widget.colors(c, s); }
    @Override public int getCount() { return tasks.length(); }
    @Override public RemoteViews getViewAt(int n) {
      RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.row);
      JSONObject t = tasks.optJSONObject(n);
      if (t == null) return v;
      boolean done = t.optBoolean("done"); String text = t.optString("text");
      v.setTextViewText(R.id.text, text); v.setTextColor(R.id.text, done ? k[Art.SOFT] : k[Art.INK]);
      v.setInt(R.id.text, "setPaintFlags", Paint.ANTI_ALIAS_FLAG | (done ? Paint.STRIKE_THRU_TEXT_FLAG : 0));
      v.setImageViewResource(R.id.tick, done ? R.drawable.done : R.drawable.ring); v.setInt(R.id.tick, "setColorFilter", k[Art.ACCENT]);
      v.setContentDescription(R.id.tick, done ? "Done" : "Not done");
      v.setOnClickFillInIntent(R.id.row, new Intent().putExtra("i", t.optInt("i")).putExtra("text", text));
      return v;
    }
    @Override public RemoteViews getLoadingView() { return null; }
    @Override public int getViewTypeCount() { return 1; }
    @Override public long getItemId(int n) { return n; }
    @Override public boolean hasStableIds() { return false; }
  }
}
