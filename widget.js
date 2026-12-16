// Next prayer, weather, steps and tasks of today. The band's upper edge is today's temperature, hour by hour; the dots on it are the prayers.
const LAT = 33.68, LNG = 73.05, PLACE = "Islamabad", ZONE = "Asia/Karachi", GOAL = 8000, MOST = 40;   // Pakistan has no summer time: UTC+5
const M = Modifier, C = MaterialTheme.colorScheme, P = ColorProvider, { Normal, Medium, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically;
const SUN = "#FFC23D";   // the same yellow in every color
// COLORS: the palette button goes through them. Each has a day and a night side; Night is dark at all hours
const paint = (name, glow, ground, ink, soft, box, rim, accent, track, band, softOnBand) => ({ name, glow: P(...glow), ground: P(...ground), ink: P(ink, "#FFFFFF"), soft: P(...soft), box: P(...box), line: P(...rim), accent: P(...accent), onAccent: P("#FFFFFF", ground[1]), track: P(...track), band: P(accent[0], band), onBand: P("#FFFFFF", "#FFFFFF"), softOnBand: P(...softOnBand), markOnBand: P(ground[0], accent[1]), onMate: P(ink, ground[1]), sun: SUN, moon: P("#FFFFFF", "#EDE3C2") });
const N = { glow: "#8CCBFF", ground: "#10151C", ink: "#FFFFFF", soft: "#BFC5CC", box: "#232A33", line: "#6F7882", accent: "#8CCBFF", onAccent: "#10151C", track: "#3A424C", band: "#263241", onBand: "#FFFFFF", softOnBand: "#BCC5CD", markOnBand: "#8CCBFF", onMate: "#10151C", sun: SUN, moon: "#EDE3C2" };
const COLORS = [
  paint("Sky blue", ["#3FA2FF", "#8CCBFF"], ["#CBE6FF", "#0B2C47"], "#062B4A", ["#416380", "#BCC5CD"], ["#E2F1FF", "#213F58"], ["#809FBA", "#687C8D"], ["#0F55B5", "#8CCBFF"], ["#AAC6E0", "#345066"], "#14456E", ["#C3D5ED", "#B9C7D4"]),
  paint("Green", ["#2FBF78", "#8FE0B0"], ["#CDEBD6", "#0C3020"], "#0A3320", ["#416854", "#BCCDC4"], ["#E3F5E8", "#234636"], ["#7FA58F", "#688577"], ["#0B6B3F", "#8FE0B0"], ["#A9CFB7", "#335745"], "#17523A", ["#C6E3D2", "#BACFC4"]),
  paint("Rose", ["#FF6A97", "#FFB0C4"], ["#FFDCE4", "#3D1422"], "#4A0F22", ["#80505E", "#D3BEC5"], ["#FFEDF1", "#532A37"], ["#BE8C9A", "#957580"], ["#B01E4E", "#FFB0C4"], ["#EDB9C6", "#653B49"], "#6B2038", ["#F3CDD7", "#DCC3CB"]),
  paint("Purple", ["#9270FF", "#C5B0FF"], ["#E4DBFF", "#22184A"], "#241352", ["#5F5384", "#C6C0D6"], ["#F1ECFF", "#382E60"], ["#9C8FC0", "#80779C"], ["#5B34B5", "#C5B0FF"], ["#C6B8EA", "#493F70"], "#3B2A78", ["#D9CDF3", "#C9C1DD"]),
  { name: "Night", ...Object.fromEntries(Object.entries(N).map(([k, c]) => [k, P(c, c)])) },
  // GLASS: see-through white panes with a bright rim, over soft light. BLEND: the phone's own colors, out of its wallpaper
  { name: "Glass", glow: P("#FFFFFF", "#B9C8FF"), ground: Brush.linearGradient([P("#7CC4FF", "#0A3A72"), P("#BBA6FF", "#2E1C78"), P("#FF9EC6", "#6A1656"), P("#FFC79A", "#5C2414")]), ink: P("#0D1A38", "#FFFFFF"), soft: P("#26304F", "#DEDFEE"), box: Brush.linearGradient([P(Color(0xB8FFFFFF), Color(0x40FFFFFF)), P(Color(0x66FFFFFF), Color(0x1FFFFFFF))]), line: P("#4A567C", "#C3C6E2"), accent: P("#1F2F8F", "#D6E0FF"), onAccent: P("#FFFFFF", "#1B2350"), track: P(Color(0x400D1A38), Color(0x4DFFFFFF)), band: Brush.linearGradient([P(Color(0xB8FFFFFF), Color(0x40FFFFFF)), P(Color(0x66FFFFFF), Color(0x1FFFFFFF))]), halo: P("#FFFFFF", "#33235F"), rim: P(Color(0xF2FFFFFF), Color(0x99FFFFFF)), onBand: P("#0D1A38", "#FFFFFF"), softOnBand: P("#26304F", "#DEDFEE"), markOnBand: P("#1F2F8F", "#D6E0FF"), onMate: P("#FFFFFF", "#1B2350"), sun: SUN, ring: P("#1F2F8F", "#33235F"), moon: P("#4B3AA6", "#EDE3C2") },
  { name: "Blend", glow: C.primary, ground: C.widgetBackground, ink: C.onSurface, soft: C.onSurfaceVariant, box: C.primary.copy({ alpha: 0.1 }), line: C.outline, accent: C.primary, onAccent: C.onPrimary, track: C.outlineVariant, band: C.primaryContainer, onBand: C.onPrimaryContainer, softOnBand: C.onPrimaryContainer, markOnBand: C.primary, onMate: C.onPrimary, sun: SUN, ring: P("#4A4458", "#1D1B20"), moon: C.tertiary },
];
let K = COLORS[0];   // render() sets it first, from the state
const colorOf = s => COLORS[(s.color ?? 0) % COLORS.length];

const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > "⹿" ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));
const quiet = (K, text, onClick, size = 15, m = M, high = 32) => OutlinedButton(m.height(high), { onClick, shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }), contentPadding: PaddingValues({ horizontal: 12 }) }, say(text, size, FontWeight.Medium));
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const tick = (done, ring, fill, mark, says) => Box((done ? M.size(18).background(fill, CircleShape) : M.size(18).border(2, ring, CircleShape)).semantics({ contentDescription: says }), { contentAlignment: Alignment.Center }, done ? Icon("check", M.size(12), { tint: mark, bold: true }) : null);
const line = (width = 2, dash, cap = StrokeCap.Round) => ({ style: Stroke({ width, cap, ...(dash ? { pathEffect: PathEffect.dashPathEffect(dash) } : {}) }) });
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, s, cloud, sun, wet = cloud, night = false) => kind === "clear" ? Icon(night ? "moonFilled" : "sunFilled", M.size(s), { tint: sun, contentDescription: kind }) : Canvas(M.size(s).semantics({ contentDescription: kind }), { viewport: [20, 20] }, d => {
  const fill = (k, color) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color }), rule = (k, color, w = 13) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color, ...line(s / w) });
  if (kind === "partly") { fill("low", cloud); fill(night ? "moon" : "sun", sun); if (!night) rule("rays", sun, 16); } else if (kind === "cloud") fill("mid", cloud); else { fill("high", cloud); if (kind === "storm") fill(kind, sun); else rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13); } });
const word = c => (c === 0 ? "Clear" : c === 1 ? "Mostly clear" : c === 2 ? "Partly cloudy" : c === 3 ? "Overcast" : c <= 48 ? "Fog" : [56, 57, 66, 67].includes(c) ? "Freezing rain" : c <= 57 ? "Drizzle" : c <= 67 ? "Rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : c <= 86 ? "Snow showers" : "Thunderstorm");
const skyOf = (c, day, s, color) => skyGlyph(c === 0 ? "clear" : c <= 2 ? "partly" : c === 3 ? "cloud" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : c >= 95 ? "storm" : "rain", s, color, color, color, !day);
const isF = ctx => (ctx.state.unit ?? ctx.units.temperature) === "fahrenheit";

// DAYS: a whole number, the count of days since Jan 1 1970
const DAY = 86400000, HOUR = 3600000;
const today = now => Math.floor((now + 5 * HOUR) / DAY), startOf = day => day * DAY - 5 * HOUR;
const sayDay = (day, options) => new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC" }).format(new Date(day * DAY));

// PRAYERS, worked out on the phone: University of Islamic Sciences, Karachi (18 and 18 degrees), Asr by the Hanafi rule
const NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"], rad = Math.PI / 180, sin = a => Math.sin(a * rad), cos = a => Math.cos(a * rad), mod = (a, n) => ((a % n) + n) % n;
const sunAt = ms => {
  const d = ms / DAY + 2440587.5 - 2451545, g = 357.529 + 0.98560028 * d, q = 280.459 + 0.98564736 * d, L = q + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439 - 0.00000036 * d;
  return { decl: Math.asin(sin(e) * sin(L)) / rad, eqt: mod(q / 15 - Math.atan2(cos(e) * sin(L), cos(L)) / rad / 15 + 12, 24) - 12 };
};
const TIMES = new Map();
const prayersOf = day => {
  if (TIMES.has(day)) return TIMES.get(day);
  const find = (guess, side, height) => { let ms = day * DAY + (guess - 5) * HOUR;   // height of the sun in degrees
    for (let i = 0; i < 3; i++) { const s = sunAt(ms), h = height(s), noon = 12 - s.eqt - LNG / 15;
      ms = day * DAY + (noon + (side ? side * Math.acos((sin(h) - sin(s.decl) * sin(LAT)) / (cos(s.decl) * cos(LAT))) / rad / 15 : 0)) * HOUR; }
    return Math.round(ms / 60000) * 60000; };
  const at = [find(5, -1, () => -18), find(12, 0, () => 0), find(15, 1, s => Math.atan(1 / (2 + Math.tan(Math.abs(LAT - s.decl) * rad))) / rad), find(18, 1, () => -0.833), find(19, 1, () => -18)];
  const all = at.map((t, i) => ({ name: NAMES[i], at: t })); all.rise = find(7, -1, () => -0.833); all.set = at[3];
  TIMES.set(day, all); return all;
};
const ahead = now => [0, 1, 2].flatMap(i => prayersOf(today(now) + i)).filter(p => p.at > now);

const isFull = s => s.tasks.length >= MOST;
const shown = ctx => ctx.state.tasks.filter(t => (t.done == null || t.done === today(ctx.now)) && (t.gone == null || ctx.now - t.gone < 60000));   // an open task waits for the next day, a done one goes
const stepsOf = text => {   // "5400", "5,400 steps", "5.4k", with Urdu digits too: else it is a task
  const m = text.replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).trim().match(/^(\d[\d,]*(?:\.\d+)?)\s*(k)?\s*(steps?|قدم)?$/i);
  return m ? Math.min(99999, Math.round(parseFloat(m[1].replace(/,/g, "")) * (m[2] ? 1000 : 1))) : null;
};
const setSteps = (ctx, n) => { const day = today(ctx.now); ctx.state.steps = Object.fromEntries([...Object.entries(ctx.state.steps).filter(([d]) => +d > day - 14 && +d !== day), [day, n]]); };

widget = {
  initialState: { w: null, unit: null, steps: {}, tasks: [], next: 1, color: 0 },
  refreshMinutes: 60,
  leftOut: { small: ["refresh", "walk", "done", "remove", "color"], wide: ["refresh", "walk", "remove", "color"], tall: ["walk", "remove", "color"] },
  actions: {
    color(ctx) { ctx.state.color = ((ctx.state.color ?? 0) + 1) % COLORS.length; },
    async refresh(ctx) { await widget.load(ctx); },
    unit(ctx) { ctx.state.unit = isF(ctx) ? "celsius" : "fahrenheit"; },
    walk(ctx) { setSteps(ctx, Math.min(99999, (ctx.state.steps[today(ctx.now)] ?? 0) + 500)); },
    done(ctx, a) { ctx.state.tasks = ctx.state.tasks.map(t => (t.id === a.id ? { ...t, done: a.value ? today(ctx.now) : null } : t)); },
    remove(ctx, a) {   // a removed task offers Undo in its row for a minute, or until the next change
      ctx.state.tasks = shown(ctx).filter(t => t.gone == null || t.id === a.id).map(t => (t.id === a.id ? { ...t, gone: t.gone == null ? ctx.now : null } : t));
    },
    add(ctx, a) {
      const n = stepsOf(a.text);
      if (n != null) return setSteps(ctx, n);
      ctx.state.tasks = shown(ctx).filter(t => t.gone == null);
      if (isFull(ctx.state)) throw new Error("full");
      ctx.state.tasks = [...ctx.state.tasks, { id: ctx.state.next++, text: a.text.trim(), done: null }];
    },
  },
  async load(ctx) {
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + LAT + "&longitude=" + LNG + "&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=6&timezone=" + encodeURIComponent(ZONE) + "&timeformat=unixtime");   // in Celsius
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json();
    ctx.state.w = { hours: d.hourly.time.slice(0, 73).map((t, i) => [t * 1000, d.hourly.temperature_2m[i], d.hourly.weather_code[i]]), days: d.daily.time.map((t, i) => ({ day: today(t * 1000), hi: d.daily.temperature_2m_max[i], lo: d.daily.temperature_2m_min[i], code: d.daily.weather_code[i] })) };
  },
  timeline(ctx) {   // the sun moves along the curve each hour, the next prayer follows at once
    const hour = Math.ceil((ctx.now + 1000) / HOUR) * HOUR;
    return [...new Set([0, 1, 2, 3, 4].map(i => hour + i * HOUR).concat(ahead(ctx.now).slice(0, 5).map(p => p.at + 1000), shown(ctx).filter(t => t.gone != null).map(t => t.gone + 61000)))].sort((a, b) => a - b).map(at => ({ at, state: {} }));
  },
  render(ctx) {
    K = colorOf(ctx.state);
    const W = ctx.width, H = ctx.height, f = ctx.size, s = ctx.state, E = edge(ctx), R = W - 2 * E, fs = ctx.fontScale, F = isF(ctx), big = Math.min(fs, 1.2), day = today(ctx.now);
    const prayers = prayersOf(day), next = ahead(ctx.now)[0], light = ctx.now >= prayers.rise && ctx.now < prayers.set, h12 = ctx.units.hours === 12;
    const clock = (ms, bare) => { const t = new Intl.DateTimeFormat("en", { hour: h12 ? "numeric" : "2-digit", minute: "2-digit", hourCycle: h12 ? "h12" : "h23", timeZone: ZONE }).format(new Date(ms)).replace(/\s/g, " "); return bare ? t.replace(/ [AP]M/, "") : t; };
    const hours = s.w ? s.w.hours : [], deg = c => Math.round(F ? c * 1.8 + 32 : c) + "°", at = hours.filter(h => h[0] <= ctx.now).pop(), steps = s.steps[day] ?? 0, tasks = shown(ctx), full = tasks.length >= MOST;
    const tnum = { fontFeatureSettings: "tnum" }, row = (gap, m, ...kids) => Row(m, { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(gap) }, kids);

    // THE BAND: its edge is the temperature from midnight to midnight, or the sun's path until the first load
    const band = (high, rise, m, kids, wide = W) => {
      const from = startOf(day), own = hours.filter(h => h[0] >= from && h[0] <= from + DAY), t = own.length > 23 ? own.map(h => h[1]) : Array.from({ length: 25 }, (_, i) => -Math.cos((i - 1) / 12 * Math.PI)), low = Math.min(...t), span = Math.max(t.length && own.length > 23 ? 4 : 1, Math.max(...t) - low);
      const X = i => i / (t.length - 1) * wide, Y = i => 12 + (1 - (t[i] - low) / span) * rise, spot = ms => { const x = Math.min(wide - 18, Math.max(18, (ms - from) / DAY * wide)), i = Math.min(t.length - 2, Math.floor(x / wide * (t.length - 1))), p = x / wide * (t.length - 1) - i; return Offset(x, Y(i) * (1 - p) + Y(i + 1) * p); };
      return Box(M.fillMaxWidth().height(high), Canvas(M.size(wide, high).semantics({ contentDescription: "Today's temperature by hour, with the five prayers" }), d => {
        const path = Path().moveTo(0, high).lineTo(0, Y(0)); for (let i = 1; i < t.length - 1; i++) path.quadraticTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
        path.lineTo(wide, Y(t.length - 1));
        if (K.rim) d.drawPath({ path, color: K.rim, ...line(3, null, StrokeCap.Butt) });
        d.drawPath({ path: path.lineTo(wide, high).close(), color: K.band });
        const small = wide < 210, c = spot(ctx.now), ray = small ? 1.4 : 1.8;   // by day a shining sun: a soft glow, 8 rays, the disc
        if (light) {
          d.drawCircle({ brush: Brush.radialGradient([0.9, 0.5, 0].map(alpha => Color(SUN).copy({ alpha })), { center: c, radius: small ? 12 : 17 }), radius: small ? 12 : 17, center: c });
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = small ? [6.8, 9] : [9, 12]; d.drawLine({ color: K.sun, start: Offset(c.x + q[0] * Math.cos(a), c.y + q[0] * Math.sin(a)), end: Offset(c.x + q[1] * Math.cos(a), c.y + q[1] * Math.sin(a)), strokeWidth: ray, cap: StrokeCap.Round }); }
          d.drawCircle({ color: K.sun, radius: small ? 5.2 : 7, center: c });
        } else { d.drawCircle({ color: K.halo ?? K.band, radius: small ? 9.5 : 12, center: c }); d.drawCircle({ color: K.moon, radius: small ? 7.5 : 9, center: c }); }
        prayers.forEach(p => { d.drawCircle({ color: (p.at === next.at && K.ring) || (K.halo ?? K.band), radius: wide < 210 ? 4.5 : 7, center: spot(p.at) }); d.drawCircle({ color: p.at === next.at ? K.sun : K.markOnBand, radius: wide < 210 ? 3 : 4, center: spot(p.at) }); });
      }), Box(M.fillMaxSize().padding({ horizontal: E, bottom: m }), { contentAlignment: Alignment.BottomStart }, Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(4) }, kids)));
    };

    // PARTS
    const add = (fill, ink, size = 40) => disc("add", full ? "Tasks are full" : "Add a task", action("add"), fill, ink, M, size, !full), bandAdd = add(K.markOnBand, K.onMate);
    const refresh = (color, size = 36) => IconButton(M.size(size), { onClick: action("refresh") }, Icon("arrowClockwise", M.size(20), { bold: true, tint: color, contentDescription: "Refresh" }));
    const colors = IconButton(M.size(32), { onClick: action("color") }, Icon("palette", M.size(20), { bold: true, tint: K.accent, contentDescription: "Change color, now " + K.name }));
    const corner = (top, end, node) => Box(M.align(Alignment.TopEnd).padding({ top, end }), node);
    const temp = (size, color, m = M, glyph = 24) => at ? row(6, m.heightIn({ min: 32 }).clickable(action("unit")).semantics({ contentDescription: "Show in " + (F ? "Celsius" : "Fahrenheit") }), glyph ? skyOf(at[2], light, glyph, color) : null, say(deg(at[1]) + (F ? "F" : "C"), size, size > 15 ? Bold : SemiBold, color))
      : Box(m.heightIn({ min: 32 }), { contentAlignment: Alignment.CenterStart }, Icon(ctx.loadError ? "cloudSlash" : "cloud", M.size(20), { tint: color, contentDescription: ctx.loadError ? "No weather" : "Weather is on its way" }));
    const left4 = size => row(4, M, say("in", size, Normal, K.soft), Chronometer({ base: next.at, countDown: true, fontSize: size, fontWeight: SemiBold, color: K.accent }));
    const head = (room, m, named, ...more) => Column(m, { verticalArrangement: Arrangement.spacedBy(4) }, named ? say("Next prayer", 15, Normal, K.soft) : null, say(next.name, heroSize(next.name, room, f === "large" && W >= 330 ? 34 : 28), Bold, K.ink), more);
    const time = say(clock(next.at), 15, SemiBold, K.ink);
    const name = sayDay(day, { weekday: "long" }), dayH = 20 * big, dayLine = room => say(room >= 172 ? "Today: " + name + ", " + sayDay(day, { month: "short", day: "numeric" }) : room >= 130 ? "Today: " + name : name, 13, Medium, K.ink);
    const walked = (color, m = M, size = 15, lines = 1) => Box(m.heightIn({ min: 32 }).clickable(action("add")), { contentAlignment: Alignment.CenterStart }, say(steps.toLocaleString("en") + " steps", size, SemiBold, color, M, { maxLines: lines }));
    const list = (room, across, pitch = 32) => { const k = fits(room, pitch, ctx);
      const pane = K.rim ? M.weight(1).background(K.box, RoundedCornerShape(16)).border(1.5, K.rim, RoundedCornerShape(16)).padding({ horizontal: 8, vertical: room >= 120 && room / k >= 36 ? 3 : 0 }) : M.weight(1);
      return tasks.length ? LazyColumn(pane, itemsIndexed(tasks, { key: (i, t) => t.id }, (i, t) => { const gone = t.gone != null, done = t.done != null, nth = (i + 1) + " of " + tasks.length;
        return row(0, M.fillMaxWidth().fillParentMaxHeight(1 / k),
          gone ? Box(M.weight(1).heightIn({ min: 32 }), { contentAlignment: Alignment.CenterStart }, say("Removed", 13, Normal, K.soft))
            : row(6, M.weight(1).heightIn({ min: 32 }).toggleable(done, action("done", { id: t.id }), { role: Role.Checkbox }), tick(done, K.accent, K.accent, K.onAccent, (done ? "Done, " : "Not done, ") + nth), say(t.text, 13, done ? Normal : Medium, done ? K.soft : K.ink, M.weight(1), { maxLines: room / k >= 31 * big ? 2 : 1, lineHeight: 14, ...(done ? { textDecoration: TextDecoration.LineThrough } : {}) })),
          across < 130 ? null : Box(M.size(32).clickable(action("remove", { id: t.id })), { contentAlignment: Alignment.CenterEnd }, Icon(gone ? "arrowBendUpLeft" : "x", M.size(20), { tint: gone ? K.accent : K.soft, contentDescription: (gone ? "Undo remove, " : "Remove, ") + nth }))); }))
        : Column(M.weight(1).fillMaxWidth().padding({ end: f === "wide" && W >= 340 && H >= 192 ? 8 : 0 }).background(K.box, RoundedCornerShape(16)).border(1.5, K.rim ?? Color.Transparent, RoundedCornerShape(16)).padding(8), { verticalArrangement: Arrangement.Center, horizontalAlignment: Alignment.CenterHorizontally }, room >= 72 ? [Icon("checklist", M.size(20), { tint: K.accent }), Spacer(M.height(6))] : null, say(W < 250 || (f === "wide" && W < 400) ? "No tasks" : "No tasks today", 15, Medium, K.ink)); };
    // THE GLOW: a bright rim that fades inward, all round the widget.
    const glow = Box([5, 4, 3, 2].reduce((m, w, i) => m.border(w, K.glow.copy({ alpha: 0.04 + i * 0.025 }), WidgetCornerShape), M.matchParentSize().border(1, P(Color(0x8CFFFFFF), Color(0x40FFFFFF)), WidgetCornerShape)));
    const root = (...kids) => CompositionLocalProvider(LocalLayoutDirection.provides(LayoutDirection.Ltr), Surface({ color: K.ground, contentColor: K.ink }, Box(M.fillMaxSize(), Column(M.fillMaxSize(), kids), glow)));
    const side = M.fillMaxWidth().padding({ horizontal: E }), headH = E + (18 + 33 + 18) * big + 8;

    if (f === "small") { const lines = E + 59 * fs + 12, dated = H - lines - 19.5 * fs >= 71, named = H - lines - 41.5 * fs >= 71, roomy = H - lines - 63.5 * fs >= 78, foot = Math.max(71, H - lines - (roomy ? 63.5 : named ? 41.5 : dated ? 19.5 : 0) * fs);
      const above = R >= (named ? 76 : 104) * fs + 26, below = !above && R >= 44 * fs + 76;   // Refresh stands at the top, or in the band where the name needs the width
      return root(Box(M.fillMaxWidth(), Column(side.padding({ top: E }), head(R, M, named, time, roomy ? left4(15) : null, dated ? dayLine(R) : null)), above ? corner(10, 14, refresh(K.accent, 32)) : null,
        above && R >= 104 * fs + 26 ? corner(44, 14, colors) : R >= 68 * fs + 26 && !(dated && R >= 130) ? corner(E + (named ? 68 : 46) * fs - 16, E - 6, colors) : null), Spacer(M.weight(1)),
        band(foot, Math.max(4, Math.min(48, foot - 68)), 8, [row(4, M.fillMaxWidth(), temp(15, K.onBand, M.weight(1), W < 150 || below ? 0 : 20), below ? refresh(K.onBand, 32) : null, add(K.markOnBand, K.onMate, 36))])); }

    if (f === "wide" && H < 160) return root(row(12, M.fillMaxSize().padding({ horizontal: E, vertical: 8 }), Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(next.name, 28, Bold, K.ink), time, H >= 18 + 74 * big ? dayLine(0) : null), temp(W < 300 ? 15 : 28, K.ink), add(K.accent, K.onAccent)));

    if (f === "wide" && W >= 340 && H >= 192) { const L = Math.round(Math.max(194, W * 0.48)), foot = Math.max(74, H - headH - dayH - 6), n = steps >= 10000 ? Math.floor(steps / 100) / 10 + "K" : steps.toLocaleString("en");
      return root(Row(M.fillMaxSize(), Column(M.width(L).fillMaxHeight(), Box(M.fillMaxWidth(), Column(M.fillMaxWidth().padding({ start: E, top: E }), head(L - E - 8, M, H - headH - dayH - 6 >= 72, row(6, M, time, left4(15)), dayLine(L - E - 8))), L - E - 8 >= 104 * fs + 26 ? corner(12, 8, colors) : null), Spacer(M.weight(1)),
        band(foot, Math.max(4, foot - 68), 8, [row(6, M.fillMaxWidth(), temp(15, K.onBand, M.weight(1), 0), Box(M.heightIn({ min: 32 }).clickable(action("add")), { contentAlignment: Alignment.CenterStart }, say(n + " steps", 13, SemiBold, K.onBand)), add(K.markOnBand, K.onMate, 36))], L)),
        Column(M.weight(1).fillMaxHeight().padding({ start: 12, end: 12, vertical: 16 }), list(H - 32, W - L - 24)))); }

    if (f === "wide") { const dated = H - headH - dayH + 22 * big >= 82, named = H - headH - dayH >= 82, foot = Math.max(74, Math.min(H * 0.42, H - headH - (dated ? dayH : 0) - 6)), room = H - foot - E - 4, half = W >= 340;
      return root(Row(side.padding({ top: E }).height(room), { horizontalArrangement: Arrangement.spacedBy(16) }, head(R / 2 - 8, M.weight(1), named, half ? row(6, M, time, left4(15)) : time, dated ? dayLine(0) : null), Column(M.weight(1).fillMaxHeight(), list(room, R / 2 - 8))), Spacer(M.weight(1)),
        band(foot, Math.max(4, foot - 68), 8, [row(8, M.fillMaxWidth(), temp(15, K.onBand, M.weight(1), half ? 20 : 0), walked(K.onBand, M, half ? 15 : 13), half ? refresh(K.onBand) : null, add(K.markOnBand, K.onMate, 36))])); }

    if (f === "tall") { const more = H >= 340, one = more && W >= 175, all = H >= 480, foot = Math.max(118, Math.min(H * 0.29, 150)), room = H - headH - dayH - (more && !one ? 22 * big : 0) - (all ? 5 * 22 * big + 12 : 0) - foot - 16;
      return root(Box(M.fillMaxWidth(), Column(side.padding({ top: E }), head(R, M, true, one ? row(4, M, say(clock(next.at), 13, SemiBold, K.ink), left4(13)) : time, more && !one ? left4(15) : null, dayLine(R))), R >= 76 * fs + 26 ? corner(10, 14, colors) : null), Spacer(M.height(8)),
        all ? [Column(side, { verticalArrangement: Arrangement.spacedBy(6) }, prayers.map(p => row(4, M.fillMaxWidth(), say(p.name, 13, p.at === next.at ? SemiBold : Normal, p.at === next.at ? K.accent : K.soft, M.weight(1)), say(clock(p.at, true), 13, SemiBold, p.at === next.at ? K.accent : K.ink, M, tnum)))), Spacer(M.height(12))] : null,
        Column(side.weight(1), list(room, R)), Spacer(M.height(8)),
        band(foot, Math.max(4, foot - 114), 10, [row(4, M.fillMaxWidth(), temp(15, K.onBand, M.weight(1), W < 150 ? 0 : 20), refresh(K.onBand)), row(4, M.fillMaxWidth(), walked(K.onBand, M.weight(1), 13, 2), bandAdd)])); }

    // large: from 320 wide the tasks stand at the left, the days and the steps at the right
    const roomy = W >= 320, two = roomy && H >= 330, foot = H < 400 ? 78 : H < 470 ? (roomy ? 100 : 78) : 128, hd = E + (18 + (roomy ? 40 : 33) + 18) * big + 8 + (two ? dayH : 0), under = H - hd - foot - 26, side2 = 116;
    const days = s.w ? s.w.days.filter(d => d.day > day) : [], strip = !two && H >= 470 ? days.slice(0, 3) : [], week = two && under >= 250, stack = two ? days.slice(0, Math.max(0, Math.floor((under - 84 - (week ? 58 : 0)) / (25 * big)))) : [];
    const room = two ? under : under - (strip.length ? 38 * big + 12 : 0) - 50;
    const bar = Box(M.fillMaxWidth().height(6).clip(CircleShape).background(K.track), steps ? Box(M.fillMaxWidth(Math.min(1, Math.max(0.04, steps / GOAL))).height(6).background(K.accent, CircleShape)) : null);
    const bars = () => Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, Array.from({ length: 7 }, (_, i) => { const d = day - 6 + i, v = s.steps[d] ?? 0; return Column({ horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) }, Box(M.height(28), { contentAlignment: Alignment.BottomCenter }, Box(M.size(10, Math.max(10, Math.min(1, v / GOAL) * 28)).background(d === day ? K.accent : v ? K.soft : K.track, CircleShape))), say(sayDay(d, { weekday: "narrow" }), 13, Normal, d === day ? K.accent : K.soft)); }));
    const count = Column(M.heightIn({ min: 36 }).fillMaxWidth().clickable(action("add")), { verticalArrangement: Arrangement.spacedBy(6, middle) }, say(steps.toLocaleString("en") + " steps", 15, SemiBold, K.ink), bar), plus = quiet(K, "+500", action("walk"), 15, M.semantics({ contentDescription: "Add 500 steps" }));
    return root(
      Row(side.padding({ top: E }), { horizontalArrangement: Arrangement.spacedBy(8) }, head(R - 110, M.weight(1), true, left4(15), two ? dayLine(R - 150) : null),
        Column({ horizontalAlignment: Alignment.End, verticalArrangement: Arrangement.spacedBy(4) }, say(PLACE, 15, Normal, K.soft), temp(roomy ? 34 : 28, K.ink, M, roomy ? 32 : 0), two ? (at ? say(word(at[2]), 15, Normal, K.soft) : null) : dayLine(0)), Column(refresh(K.accent, 32), colors)),
      band(foot, foot - 70, 10, [Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, prayers.map(p => Column({ horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) }, say(p.name, 13, p.at === next.at ? Bold : Normal, p.at === next.at ? K.onBand : K.softOnBand), say(clock(p.at, true), 13, p.at === next.at ? Bold : Normal, p.at === next.at ? K.onBand : K.softOnBand, M, tnum))))]),
      two ? Row(side.weight(1).padding({ top: 10, bottom: 16 }), { horizontalArrangement: Arrangement.spacedBy(16) },
        Column(M.weight(1).fillMaxHeight(), list(under, R - side2 - 16)),
        Column(M.width(side2).fillMaxHeight(), { verticalArrangement: Arrangement.SpaceBetween },
          stack.length ? Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(5) }, stack.map(d => row(4, M.fillMaxWidth(), say(sayDay(d.day, { weekday: "short" }), 13, Normal, K.soft, M.weight(1)), skyOf(d.code, true, 20, K.accent), say(deg(d.hi) + " " + deg(d.lo), 13, SemiBold, K.ink, M, tnum)))) : null,
          week ? bars() : null, Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(6) }, count, Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.SpaceBetween }, plus, add(K.accent, K.onAccent, 36)))))
      : [strip.length ? Row(side.padding({ top: 12 }), { horizontalArrangement: Arrangement.SpaceBetween }, strip.map(d => Column({ verticalArrangement: Arrangement.spacedBy(4) }, say(sayDay(d.day, { weekday: "short" }), 13, Normal, K.soft), say(deg(d.hi) + " " + deg(d.lo), 13, SemiBold, K.ink, M, tnum)))) : null,
        row(8, side.padding({ top: 6 }).height(44), Box(M.weight(1), count), plus, add(K.accent, K.onAccent)), Spacer(M.height(6)), Column(side.weight(1), list(room, R)), Spacer(M.height(14))]);
  },
};
