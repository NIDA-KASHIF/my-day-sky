// Prayer times for any place, worked out on the device. No network needed.
(function (root) {
  const DAY = 86400000, HOUR = 3600000, rad = Math.PI / 180;
  const sin = a => Math.sin(a * rad), cos = a => Math.cos(a * rad), mod = (a, n) => ((a % n) + n) % n;
  const NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  // fajr and isha: degrees of the sun below the horizon. after: minutes from Maghrib to Isha instead
  const METHODS = {
    karachi: { label: "University of Islamic Sciences, Karachi", fajr: 18, isha: 18 },
    mwl: { label: "Muslim World League", fajr: 18, isha: 17 },
    makkah: { label: "Umm al-Qura, Makkah", fajr: 18.5, after: 90 },
    egypt: { label: "Egyptian General Authority", fajr: 19.5, isha: 17.5 },
    isna: { label: "ISNA, North America", fajr: 15, isha: 15 },
  };

  const parts = {};
  function local(ms, zone) {   // the wall clock at ms in a zone
    const f = parts[zone] ??= new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
    const p = Object.fromEntries(f.formatToParts(new Date(ms)).map(x => [x.type, +x.value]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  }
  const offset = (ms, zone) => local(ms, zone) - Math.floor(ms / 1000) * 1000;
  const dayOf = (ms, zone) => Math.floor(local(ms, zone) / DAY);   // days since Jan 1 1970, by the local date
  function startOf(day, zone) {   // the moment a local day begins, summer time included
    const ms = day * DAY - offset(day * DAY, zone);
    return day * DAY - offset(ms, zone);
  }

  function sunAt(ms) {
    const d = ms / DAY + 2440587.5 - 2451545, g = 357.529 + 0.98560028 * d, q = 280.459 + 0.98564736 * d;
    const L = q + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439 - 0.00000036 * d;
    return { decl: Math.asin(sin(e) * sin(L)) / rad, eqt: mod(q / 15 - Math.atan2(cos(e) * sin(L), cos(L)) / rad / 15 + 12, 24) - 12 };
  }

  function solve(day, place, method, shadow, lat) {
    const off = offset(day * DAY + DAY / 2 - place.lng / 15 * HOUR, place.zone) / HOUR;
    let base = 12 - place.lng / 15; base -= 24 * Math.round((base + off - 12) / 24);
    const find = (side, height) => {
      let ms = day * DAY + (base + side * 6) * HOUR;
      for (let i = 0; i < 4; i++) {
        const s = sunAt(ms), c = (sin(height(s)) - sin(s.decl) * sin(lat)) / (cos(s.decl) * cos(lat));
        if (side && Math.abs(c) > 1) return NaN;
        ms = day * DAY + (base - s.eqt + (side ? side * Math.acos(c) / rad / 15 : 0)) * HOUR;
      }
      return ms;
    };
    const rise = find(-1, () => -0.833), set = find(1, () => -0.833);
    if (isNaN(rise) || isNaN(set)) return null;
    const night = DAY - (set - rise);
    let guessed = false;
    const capped = (t, edge, side, angle) => {   // where the sky never gets dark enough: a share of the night
      const most = angle / 60 * night;
      if (isNaN(t) || Math.abs(t - edge) > most) { guessed = true; return edge + side * most; }
      return t;
    };
    const fajr = capped(find(-1, () => -method.fajr), rise, -1, method.fajr);
    const asr = find(1, s => Math.atan(1 / (shadow + Math.tan(Math.abs(lat - s.decl) * rad))) / rad);
    if (!(asr < set && asr > find(0, () => 0) + 900000)) return null;   // a sun that barely rises casts no useful shadow
    let isha;
    if (method.after) {
      const ramadan = +new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { month: "numeric", timeZone: "UTC" }).formatToParts(new Date(day * DAY)).find(p => p.type === "month").value === 9;
      isha = set + (ramadan ? 120 : method.after) * 60000;
    } else isha = capped(find(1, () => -method.isha), set, 1, method.isha);
    return { at: [fajr, find(0, () => 0), asr, set, isha], rise, set, guessed };
  }

  function prayersOf(day, place, methodId, hanafi) {
    const method = METHODS[methodId] || METHODS.mwl, near = v => Math.round(v / 60000) * 60000;
    let lat = place.lat, r = null, moved = false;
    while (!(r = solve(day, place, method, hanafi ? 2 : 1, lat))) { lat -= Math.sign(lat); moved = true; }   // no sunrise here today: the nearest latitude that has one
    const all = r.at.map((t, i) => ({ name: NAMES[i], at: near(t) }));
    all.rise = near(r.rise); all.set = near(r.set); all.estimated = moved || r.guessed;
    return all;
  }

  root.Prayers = { METHODS, prayersOf, dayOf, startOf, DAY, HOUR };
  if (typeof module !== "undefined") module.exports = root.Prayers;
})(typeof self !== "undefined" ? self : globalThis);
