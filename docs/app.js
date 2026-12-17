{
const { METHODS, prayersOf, dayOf, startOf, DAY, HOUR } = Prayers, $ = id => document.getElementById(id);
const KEY = "my-day-sky", ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Karachi", ISLAMABAD = { name: "Islamabad", country: "PK", lat: 33.68, lng: 73.05, zone: "Asia/Karachi" };

// COLORS: each has a day and a night side. Night is dark at all hours
const K = ["ground", "ink", "soft", "box", "line", "accent", "onAccent", "track", "band", "onBand", "softOnBand", "mark"];
const tone = s => Object.fromEntries(s.split(" ").map((c, i) => [K[i], c]));
const NIGHT = tone("#10151C #FFFFFF #BFC5CC #232A33 #6F7882 #8CCBFF #10151C #3A424C #263241 #FFFFFF #BCC5CD #8CCBFF");
const COLORS = [
  { name: "Sky blue", day: tone("#CBE6FF #062B4A #416380 #E2F1FF #809FBA #0F55B5 #FFFFFF #AAC6E0 #0F55B5 #FFFFFF #C3D5ED #CBE6FF"), night: tone("#0B2C47 #FFFFFF #BCC5CD #213F58 #687C8D #8CCBFF #0B2C47 #345066 #14456E #FFFFFF #B9C7D4 #8CCBFF") },
  { name: "Green", day: tone("#CDEBD6 #0A3320 #416854 #E3F5E8 #7FA58F #0B6B3F #FFFFFF #A9CFB7 #0B6B3F #FFFFFF #C6E3D2 #CDEBD6"), night: tone("#0C3020 #FFFFFF #BCCDC4 #234636 #688577 #8FE0B0 #0C3020 #335745 #17523A #FFFFFF #BACFC4 #8FE0B0") },
  { name: "Rose", day: tone("#FFDCE4 #4A0F22 #80505E #FFEDF1 #BE8C9A #B01E4E #FFFFFF #EDB9C6 #B01E4E #FFFFFF #F3CDD7 #FFDCE4"), night: tone("#3D1422 #FFFFFF #D3BEC5 #532A37 #957580 #FFB0C4 #3D1422 #653B49 #6B2038 #FFFFFF #DCC3CB #FFB0C4") },
  { name: "Purple", day: tone("#E4DBFF #241352 #5F5384 #F1ECFF #9C8FC0 #5B34B5 #FFFFFF #C6B8EA #5B34B5 #FFFFFF #D9CDF3 #E4DBFF"), night: tone("#22184A #FFFFFF #C6C0D6 #382E60 #80779C #C5B0FF #22184A #493F70 #3B2A78 #FFFFFF #C9C1DD #C5B0FF") },
  { name: "Night", day: NIGHT, night: NIGHT, dark: true },
  { name: "Glass", glass: true,
    day: { ...tone("- #0D1A38 #26304F #FFFFFFB8 #4A567C #1F2F8F #FFFFFF #0D1A3840 #FFFFFF8C #0D1A38 #26304F #1F2F8F"), ground: "linear-gradient(150deg,#7CC4FF,#BBA6FF 38%,#FF9EC6 70%,#FFC79A)", solid: "#F1ECFF", rim: "#FFFFFFF2", box2: "#FFFFFF66", halo: "#FFFFFF" },
    night: { ...tone("- #FFFFFF #DEDFEE #FFFFFF40 #C3C6E2 #D6E0FF #1B2350 #FFFFFF4D #FFFFFF33 #FFFFFF #DEDFEE #D6E0FF"), ground: "linear-gradient(150deg,#0A3A72,#2E1C78 38%,#6A1656 70%,#5C2414)", solid: "#2A2058", rim: "#FFFFFF99", box2: "#FFFFFF1F", halo: "#33235F" } },
];

// STATE, kept on this device only
const guess = c => ({ method: { PK: "karachi", IN: "karachi", BD: "karachi", AF: "karachi", SA: "makkah", EG: "egypt", US: "isna", CA: "isna" }[c] || "mwl", hanafi: ["PK", "IN", "BD", "AF"].includes(c) });
let S = { place: null, method: "karachi", hanafi: true, h12: new Intl.DateTimeFormat([], { hour: "numeric" }).resolvedOptions().hour12 ?? true, unit: "C", goal: 8000, color: 0, steps: {}, tasks: [], weather: null };
// In the Android app the data lives with the app, so that the widget shares it
const APP = window.MyDaySky || null, read = () => { try { return JSON.parse((APP ? APP.load() : localStorage.getItem(KEY)) || "{}"); } catch { return {}; } };
S = { ...S, ...read() };
const save = () => { try { APP ? APP.save(JSON.stringify(S)) : localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const place = () => S.place || ISLAMABAD, today = () => dayOf(Date.now(), place().zone);
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in n ? (n[k] = v) : n.setAttribute(k, v); n.append(...kids.filter(k => k != null)); return n; };
const svg = (tag, at, ...kids) => { const n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in at) n.setAttribute(k, at[k]); n.append(...kids); return n; };
const icon = d => svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, svg("path", { d }));
const clock = (ms, bare) => { const t = new Intl.DateTimeFormat("en", { hour: S.h12 ? "numeric" : "2-digit", minute: "2-digit", hourCycle: S.h12 ? "h12" : "h23", timeZone: place().zone }).format(ms); return bare ? t.replace(/\s[AP]M/, "") : t; };
const sayDay = (day, o) => new Intl.DateTimeFormat("en", { ...o, timeZone: "UTC" }).format(day * DAY);
const deg = c => Math.round(S.unit === "F" ? c * 1.8 + 32 : c) + "°";
const number = text => { const t = text.replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/[,\s]/g, ""); return /^\d{1,6}$/.test(t) ? Math.min(99999, +t) : null; };

// SKY GLYPHS
const G = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z", bigMoon: "M8.2 2.6A8 8 0 1 0 17.4 11.8A6.6 6.6 0 0 1 8.2 2.6Z", bigRays: "M10 1V2.8M10 17.2V19M1 10H2.8M17.2 10H19M3.6 3.6L4.9 4.9M15.1 15.1L16.4 16.4M3.6 16.4L4.9 15.1M15.1 4.9L16.4 3.6",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const word = c => c === 0 ? "Clear" : c === 1 ? "Mostly clear" : c === 2 ? "Partly cloudy" : c === 3 ? "Overcast" : c <= 48 ? "Fog" : [56, 57, 66, 67].includes(c) ? "Freezing rain" : c <= 57 ? "Drizzle" : c <= 67 ? "Rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : c <= 86 ? "Snow showers" : "Thunderstorm";
function sky(c, light) {
  const kind = c === 0 ? "clear" : c <= 2 ? "partly" : c === 3 ? "cloud" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : c >= 95 ? "storm" : "rain";
  const fill = (k, f = "var(--accent)") => svg("path", { d: G[k], fill: f }), rule = (k, w = 1.5, f = "var(--accent)") => svg("path", { d: G[k], fill: "none", stroke: f, "stroke-width": w, "stroke-linecap": "round" }), S1 = light ? "var(--sunInk)" : "var(--moon)";
  return svg("svg", { viewBox: "0 0 20 20", role: "img", "aria-label": word(c) }, ...(kind === "clear" ? (light ? [svg("circle", { cx: 10, cy: 10, r: 4.6, fill: S1 }), rule("bigRays", 1.6, S1)] : [fill("bigMoon", S1)])
    : kind === "partly" ? [fill(light ? "sun" : "moon", S1), ...(light ? [rule("rays", 1.3, S1)] : []), fill("low")] : kind === "cloud" ? [fill("mid")] : [fill("high"), kind === "storm" ? fill("storm", S1) : rule(kind, kind === "snow" ? 2 : 1.5)]));
}

// LOOK
const calm = matchMedia("(prefers-reduced-motion: reduce)"), darkQ = matchMedia("(prefers-color-scheme: dark)");
function paint() {
  const c = COLORS[S.color] || COLORS[0], dark = c.dark || darkQ.matches, t = dark ? c.night : c.day, r = document.documentElement;
  for (const [k, v] of Object.entries({ solid: t.ground, rim: t.line, box2: t.box, halo: t.band, ...t, flake: dark ? "#FFFFFF" : t.accent === "#1F2F8F" ? "#FFFFFF" : t.line, moon: dark ? "#EDE3C2" : c.glass ? "#4B3AA6" : t.accent, sunInk: dark ? "#FFC23D" : "#E08A00" })) r.style.setProperty("--" + k, v);
  r.style.colorScheme = dark ? "dark" : "light"; r.classList.toggle("dark", dark); r.classList.toggle("glass", !!c.glass);
  document.querySelector("meta[name=theme-color]").content = c.glass ? (dark ? "#0A3A72" : "#7CC4FF") : t.ground;
  if (APP) APP.look(c.glass ? (dark ? "#0A3A72" : "#7CC4FF") : t.ground, dark);
  $("color").setAttribute("aria-label", "Change color, now " + c.name);
  $("swatches").replaceChildren(...COLORS.map((c, i) => el("button", { type: "button", "aria-pressed": i === S.color, onclick() { S.color = i; save(); paint(); } }, el("i", { style: "background:" + (c.glass ? "linear-gradient(135deg,#7CC4FF,#BBA6FF,#FF9EC6)" : c.dark ? NIGHT.ground + ";box-shadow:inset 0 0 0 5px " + NIGHT.accent : c.day.accent) }), c.name)));
}

// THE CURVE: today's temperature from midnight to midnight, or the sun's path until the weather is here
let P = [], next = null, dayShown = null;
function curve() {
  const box = $("curve"), W = box.clientWidth, H = box.clientHeight, p = place(), from = startOf(dayShown, p.zone), to = startOf(dayShown + 1, p.zone), now = Date.now();
  if (!W) return;
  const own = weatherFits() ? S.weather.hours.filter(h => h[0] >= from && h[0] <= to) : [], real = own.length > 22;
  const pts = real ? own.map(h => [h[0], h[1]]) : Array.from({ length: 25 }, (_, i) => { const t = from + i / 24 * (to - from); return [t, -Math.cos((t - P[1].at) / DAY * 2 * Math.PI + Math.PI)]; });
  const v = pts.map(a => a[1]), low = Math.min(...v), span = Math.max(real ? 4 : 1, Math.max(...v) - low), top = 34, rise = H - top - 108;
  const X = t => (t - from) / (to - from) * W, xy = pts.map(a => [X(a[0]), top + (1 - (a[1] - low) / span) * rise]); xy[0][0] = 0; xy.push([W, xy.at(-1)[1]]);
  let d = `M${xy[0]}`; for (let i = 1; i < xy.length - 1; i++) d += `Q${xy[i]} ${(xy[i][0] + xy[i + 1][0]) / 2},${(xy[i][1] + xy[i + 1][1]) / 2}`; d += `L${xy.at(-1)}`;
  const spot = ms => { const x = Math.min(W - 24, Math.max(24, X(ms))); let i = 0; while (i < xy.length - 2 && xy[i + 1][0] < x) i++; const a = xy[i], b = xy[i + 1]; return [x, a[1] + (b[1] - a[1]) * ((x - a[0]) / (b[0] - a[0] || 1))]; };
  const [sx, sy] = spot(now), light = now >= P.rise && now < P.set, ball = [];
  if (light) ball.push(svg("circle", { class: "halo", cx: sx, cy: sy, r: 40, fill: "url(#sunGlow)" }), svg("g", { class: "rays" }, ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return svg("line", { x1: sx + 17 * Math.cos(a), y1: sy + 17 * Math.sin(a), x2: sx + 23 * Math.cos(a), y2: sy + 23 * Math.sin(a), stroke: "#FFC23D", "stroke-width": 3, "stroke-linecap": "round" }); })), svg("circle", { cx: sx, cy: sy, r: 13, fill: "#FFC23D" }));
  else ball.push(svg("circle", { cx: sx, cy: sy, r: 19, fill: "var(--halo)" }), svg("circle", { cx: sx, cy: sy, r: 14, fill: "#EDE3C2" }), svg("circle", { cx: sx - 4, cy: sy - 3, r: 3, fill: "#CFC39B" }), svg("circle", { cx: sx + 4, cy: sy + 4, r: 2, fill: "#CFC39B" }));
  box.replaceChildren(svg("defs", {}, svg("radialGradient", { id: "sunGlow" }, ...[[0, .9], [.45, .45], [1, 0]].map(([o, a]) => svg("stop", { offset: o, "stop-color": "#FFC23D", "stop-opacity": a })))),
    svg("path", { class: "swell", d: d + `V${H}H0Z`, fill: "var(--band)" }), svg("path", { class: "swell two", d: d + `V${H}H0Z`, fill: "var(--band)" }), svg("path", { d: d + `V${H}H0Z`, fill: "var(--band)" }), svg("path", { d, fill: "none", stroke: document.documentElement.classList.contains("glass") ? "var(--rim)" : "none", "stroke-width": 3 }), ...ball,
    ...P.map(q => { const [cx, cy] = spot(q.at), on = q.at === next.at; return svg("g", {}, ...(on ? [svg("circle", { class: "ping", cx, cy, r: 9 })] : []), svg("circle", { cx, cy, r: on ? 7 : 5.5, fill: on ? "#FFC23D" : "var(--mark)", stroke: "var(--halo)", "stroke-width": 3 })); }));
  air();
}

// THE AIR: clouds, rain, snow, mist or stars move behind the page's top, by the weather of this hour
let airNow = "";
function air() {
  const ok = weatherFits(), now = Date.now(), h = ok && S.weather.hours.filter(h => h[0] <= now && now - h[0] < 2 * HOUR).at(-1), c = h ? h[2] : 0, light = now >= P.rise && now < P.set;
  const wet = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95, snow = (c >= 71 && c <= 77) || c === 85 || c === 86, fog = c === 45 || c === 48, clouds = c === 0 ? 0 : c === 1 ? 1 : c === 2 ? 2 : 4, key = [c, light].join();
  const box = $("air"); box.style.height = $("curve").getBoundingClientRect().bottom + scrollY - 2 + "px";
  if (key === airNow) return; airNow = key;
  const r = (a, b) => a + Math.random() * (b - a), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), bit = (cls, style) => el("i", { className: cls, style });
  box.replaceChildren(
    ...(!light && c <= 2 ? [...many(34, () => { const s = r(1.5, 3.5); let x = r(1, 99), y = r(1, 66); if (x < 60 && y < 50) x = r(60, 99); return bit("star", `left:${x}%;top:${y}%;width:${s}px;height:${s}px;animation-duration:${r(2, 6)}s;animation-delay:${-r(0, 6)}s`); }), bit("shoot", "")] : []),
    ...many(clouds, i => { const w = r(110, 190), t = r(70, 130), n = svg("svg", { class: "cloud", viewBox: "2 4.6 15.8 11", style: `top:${[8, 34, 20, 46][i]}%;width:${w}px;animation-duration:${t}s;animation-delay:${-t * (i + .35) / clouds}s` }, svg("path", { d: G.mid })); return n; }),
    ...(wet ? many(c <= 57 ? 22 : 46, () => bit("drop", `left:${r(0, 104)}%;height:${c <= 57 ? r(7, 11) : r(14, 24)}px;animation-duration:${c <= 57 ? r(1.3, 2) : r(.7, 1.1)}s;animation-delay:${-r(0, 2)}s`)) : []),
    ...(snow ? many(36, () => { const s = r(4, 8); return bit("flake", `left:${r(0, 100)}%;width:${s}px;height:${s}px;--sway:${r(-40, 40)}px;animation-duration:${r(7, 13)}s;animation-delay:${-r(0, 13)}s`); }) : []),
    ...(fog ? many(5, i => bit("mist", `top:${14 + i * 13}%;animation-duration:${r(12, 22)}s;animation-delay:${-r(0, 12)}s`)) : []));
}

// WEATHER
const weatherFits = () => S.weather && S.weather.lat === place().lat && S.weather.lng === place().lng;
let loading = false;
async function load(force) {
  const p = place();
  if (loading || (!force && weatherFits() && Date.now() - S.weather.at < HOUR)) return;
  loading = true; $("weatherNote").textContent = weatherFits() ? "" : "Getting the weather…";
  let failed = false;
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lng}&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=6&timezone=${encodeURIComponent(p.zone)}&timeformat=unixtime`);
    if (!r.ok) throw 0;
    const d = await r.json();
    S.weather = { at: Date.now(), lat: p.lat, lng: p.lng, hours: d.hourly.time.map((t, i) => [t * 1000, d.hourly.temperature_2m[i], d.hourly.weather_code[i]]).filter(h => h[1] != null), days: d.daily.time.map((t, i) => [dayOf(t * 1000 + 12 * HOUR, p.zone), d.daily.temperature_2m_max[i], d.daily.temperature_2m_min[i], d.daily.weather_code[i]]).filter(x => x[1] != null) };
    save();
  } catch { failed = true; }
  loading = false;
  if (p.lat !== place().lat || p.lng !== place().lng) return load(true);
  weather(); curve();
  $("weatherNote").textContent = failed ? (weatherFits() ? "Offline. Showing the last weather from " + clock(S.weather.at) + "." : "The weather couldn't load. Check your internet, and it will try again.") : "";
}
function weather() {
  const ok = weatherFits(), now = Date.now(), h = ok && S.weather.hours.filter(h => h[0] <= now && now - h[0] < 2 * HOUR).at(-1);
  $("temp").hidden = !h;
  if (h) { $("temp").replaceChildren(sky(h[2], now >= P.rise && now < P.set), deg(h[1]) + S.unit, el("small", {}, word(h[2]))); $("temp").setAttribute("aria-label", `${deg(h[1])}${S.unit}, ${word(h[2])}. Show in ${S.unit === "C" ? "Fahrenheit" : "Celsius"}`); }
  $("days").replaceChildren(...(ok ? S.weather.days.filter(d => d[0] > dayShown) : []).map(d => el("li", {}, el("span", {}, sayDay(d[0], { weekday: "long" })), sky(d[3], true), el("b", {}, deg(d[1]) + " / " + deg(d[2])))));
}

// PRAYERS AND THE CLOCK
function prayers() {
  const p = place(), now = Date.now(), of = d => prayersOf(d, p, S.method, S.hanafi);
  dayShown = today(); P = of(dayShown);
  next = [-1, 0, 1, 2].flatMap(i => i ? [...of(dayShown + i)] : [...P]).find(q => q.at > now);
  $("placeName").textContent = p.name; $("next").textContent = next.name; $("nextAt").textContent = clock(next.at);
  $("date").textContent = sayDay(dayShown, { weekday: "long", month: "short", day: "numeric" });
  $("prayers").replaceChildren(...P.map(q => el("li", { className: q.at === next.at ? "on" : "" }, el("span", {}, q.name), el("span", {}, clock(q.at, true)))));
  $("estimated").hidden = !P.estimated;
}
function tick() {
  const now = Date.now();
  if (next.at <= now || today() !== dayShown) return all();
  const s = Math.ceil((next.at - now) / 1000), two = n => String(n).padStart(2, "0"), t = `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  if ($("left").textContent !== t) $("left").textContent = t;
}

// STEPS
function steps() {
  const n = S.steps[dayShown] ?? 0;
  $("steps").textContent = n.toLocaleString("en"); $("goalText").textContent = n >= S.goal ? "Goal reached" : "of " + S.goal.toLocaleString("en"); $("bar").style.width = Math.min(100, n / S.goal * 100) + "%";
  const week = Array.from({ length: 7 }, (_, i) => [dayShown - 6 + i, S.steps[dayShown - 6 + i] ?? 0]);
  $("week").replaceChildren(...week.map(([d, v]) => el("div", { className: d === dayShown ? "now" : "" }, el("i", { className: v ? "has" : "", style: `height:${Math.max(16, Math.min(1, v / S.goal) * 64)}px` }), sayDay(d, { weekday: "narrow" }))));
  $("week").setAttribute("aria-label", "Last 7 days: " + week.map(([d, v]) => sayDay(d, { weekday: "short" }) + " " + v).join(", "));
}
const setSteps = n => { S.steps = Object.fromEntries(Object.entries(S.steps).filter(([d]) => +d > dayShown - 14)); S.steps[dayShown] = Math.min(99999, n); save(); if (APP) APP.steps(String(dayShown), S.steps[dayShown]); steps(); $("steps").animate?.([{ transform: "scale(1.14)" }, { transform: "none" }], { duration: calm.matches ? 0 : 350, easing: "ease-out" }); };

// TASKS: an open one waits for the next day, a done one goes. A removed one offers Undo for a few seconds
let gone = null, goneTimer;
function tasks() {
  S.tasks = S.tasks.filter(t => t.done == null || t.done === dayShown);
  $("noTasks").hidden = !!(S.tasks.length || gone);
  const rows = S.tasks.map(t => el("li", { className: t.done != null ? "done" : "" }, el("label", {}, el("input", { type: "checkbox", checked: t.done != null, onchange(e) { t.done = e.target.checked ? dayShown : null; e.target.closest("li").classList.toggle("done", e.target.checked); save(); } }), el("span", {}, el("u", {}, t.text))),
    el("button", { className: "plain icon", type: "button", "aria-label": "Remove " + t.text, onclick() { const i = S.tasks.indexOf(t); S.tasks.splice(i, 1); gone = { t, i }; save(); tasks(); $("undo").focus(); clearTimeout(goneTimer); goneTimer = setTimeout(() => { gone = null; tasks(); }, 8000); } }, icon("M6 6l12 12M18 6L6 18"))));
  if (gone) rows.splice(gone.i, 0, el("li", {}, el("label", { className: "soft" }, "Removed"), el("button", { id: "undo", className: "pill", type: "button", onclick() { clearTimeout(goneTimer); S.tasks.splice(gone.i, 0, gone.t); gone = null; save(); tasks(); } }, "Undo")));
  $("tasks").replaceChildren(...rows);
}

const all = () => { prayers(); tick(); weather(); curve(); steps(); tasks(); };

// CITY
function choose(p) {
  S.place = p; const g = guess(p.country); S.method = g.method; S.hanafi = g.hanafi; if (p.country === "US") S.unit = "F";
  save(); all(); $("cityBox").close(); load();
}
let asked = 0;
$("cityForm").onsubmit = async e => {
  e.preventDefault(); const q = $("city").value.trim(), me = ++asked; if (!q) return $("city").focus();
  $("found").replaceChildren(); $("cityNote").textContent = "Searching…";
  try {
    const r = await fetch("https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&format=json&name=" + encodeURIComponent(q)); if (!r.ok) throw 0;
    const list = ((await r.json()).results || []).filter(c => c.timezone); if (me !== asked) return;
    $("cityNote").textContent = list.length ? "" : "No city found. Check the spelling, or try a bigger city nearby.";
    $("found").replaceChildren(...list.map(c => el("li", {}, el("button", { type: "button", className: "plain", onclick: () => choose({ name: c.name, country: c.country_code, lat: c.latitude, lng: c.longitude, zone: c.timezone }) }, c.name, el("small", {}, [c.admin1 !== c.name && c.admin1, c.country].filter(Boolean).join(", "))))));
  } catch { if (me === asked) $("cityNote").textContent = "The search didn't work. Check your internet and try again."; }
};
$("locate").onclick = () => {
  if (!navigator.geolocation) return $("cityNote").textContent = "This browser can't share your location. Search for your city instead.";
  $("cityNote").textContent = "Finding you…";
  navigator.geolocation.getCurrentPosition(g => {
    const round = v => Math.round(v * 100) / 100, country = { "Asia/Karachi": "PK", "Asia/Kolkata": "IN", "Asia/Calcutta": "IN", "Asia/Dhaka": "BD", "Asia/Kabul": "AF", "Asia/Riyadh": "SA", "Africa/Cairo": "EG", "America/Toronto": "CA", "America/Vancouver": "CA", "America/New_York": "US", "America/Chicago": "US", "America/Denver": "US", "America/Los_Angeles": "US" }[ZONE] || "";
    choose({ name: "My location", country, lat: round(g.coords.latitude), lng: round(g.coords.longitude), zone: ZONE });
  }, () => { $("cityNote").textContent = "Your location isn't available. Search for your city instead."; }, { timeout: 15000, maximumAge: 600000 });
};

// CONTROLS
const openCity = () => { $("cityNote").textContent = ""; $("found").replaceChildren(); $("city").value = ""; $("cityBox").showModal(); $("cityBox").focus(); };
$("place").onclick = openCity;
$("color").onclick = () => { S.color = (S.color + 1) % COLORS.length; save(); paint(); curve(); };
$("temp").onclick = () => { S.unit = S.unit === "C" ? "F" : "C"; save(); weather(); };
$("addTask").onsubmit = e => { e.preventDefault(); const text = $("task").value.trim(); if (!text) return $("task").focus(); S.tasks.push({ text, done: null }); $("task").value = ""; save(); tasks(); $("tasks").lastChild.classList.add("new"); };
$("setSteps").onsubmit = e => { e.preventDefault(); const n = number($("stepIn").value); if (n == null) { $("stepIn").setCustomValidity("Enter a number, such as 5400"); $("stepIn").reportValidity(); return; } $("stepIn").value = ""; $("stepIn").blur(); setSteps(n); };
$("stepIn").oninput = e => e.target.setCustomValidity("");
$("plus").onclick = () => setSteps((S.steps[dayShown] ?? 0) + 500);
$("method").append(...Object.entries(METHODS).map(([value, m]) => el("option", { value }, m.label)));
$("open").onclick = () => { $("method").value = S.method; $("asr").value = S.hanafi ? "1" : "0"; $("clock").value = S.h12 ? "12" : "24"; $("unit").value = S.unit; $("goal").value = S.goal; $("setBox").showModal(); $("setBox").focus(); };
for (const [id, set] of Object.entries({ method: v => S.method = v, asr: v => S.hanafi = v === "1", clock: v => S.h12 = v === "12", unit: v => S.unit = v, goal: v => { S.goal = Math.max(100, number(v) ?? S.goal); $("goal").value = S.goal; } })) $(id).onchange = e => { set(e.target.value); save(); all(); };
for (const d of document.querySelectorAll("dialog")) { d.onclick = e => { if (e.target === d) d.close(); }; d.querySelector(".close").onclick = () => d.close(); }

// INSTALL
let offer = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); offer = e; });
addEventListener("appinstalled", () => { $("install").hidden = true; });
$("install").hidden = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
$("install").onclick = async () => { if (!offer) return $("helpBox").showModal(); const o = offer; offer = null; o.prompt(); };
if (!APP && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

if (APP) {
  // The Android app: its widget and the phone's step counter in place of the install button
  const counter = () => { const c = APP.counter(); $("counter").hidden = c !== "ask"; $("counted").hidden = c !== "on"; };
  $("install").textContent = "Add the widget"; $("install").hidden = false;
  $("install").onclick = () => { if (!APP.pin()) $("widgetBox").showModal(); };
  $("counter").onclick = () => APP.allowCounter(); counter();
  window.mdsSteps = (day, n) => { S.steps[day] = n; if (day === dayShown) steps(); };
  window.mdsCounter = counter;
  window.mdsReload = () => { S = { ...S, ...read() }; paint(); all(); load(); counter(); };
  window.mdsAdd = () => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); $("task").focus(); $("task").scrollIntoView({ block: "center" }); };
} else if (/Android/i.test(navigator.userAgent)) $("apk").hidden = false;
paint(); all(); load();
if (!S.place) openCity();
darkQ.addEventListener("change", () => { paint(); curve(); });
const sized = new ResizeObserver(curve); sized.observe($("curve"));
setInterval(tick, 1000);
setInterval(() => { weather(); curve(); load(); }, 5 * 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { all(); load(); } });
addEventListener("online", () => load(true));
addEventListener("storage", e => { if (e.key === KEY && e.newValue) { try { S = { ...S, ...JSON.parse(e.newValue) }; paint(); all(); } catch {} } });
}
