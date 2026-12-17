// Writes prayer times from the web app's own code, for Check.java
const P = require("../../docs/prayers.js");
const C = [[33.68, 73.05, "Asia/Karachi"], [51.5, -0.12, "Europe/London"], [40.7, -74, "America/New_York"], [-6.2, 106.8, "Asia/Jakarta"], [-36.85, 174.76, "Pacific/Auckland"], [1.9, -157.4, "Pacific/Kiritimati"], [21.42, 39.83, "Asia/Riyadh"], [69.65, 18.95, "Europe/Oslo"], [30.04, 31.24, "Africa/Cairo"]];
for (const [lat, lng, zone] of C) for (const m of Object.keys(P.METHODS)) for (const h of [true, false]) for (let d = 20803; d < 21533; d += 5) { const p = P.prayersOf(d, { lat, lng, zone }, m, h); console.log([d, lat, lng, zone, m, h, ...p.map(x => x.at), p.rise, p.set, P.startOf(d, zone)].join()); }
