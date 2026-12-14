"use strict";
/* Prayer times for Cairo (Egyptian General Authority of Survey: Fajr 19.5°, Isha 17.5°, Asr Shafi'i).
   Standard astronomical formulas (as in praytimes.org). Imsak = Fajr - 10 minutes. Times are approximate (±1-2 min). */
const LAT = 30.0444, LNG = 31.2357;
const d2r = d => d * Math.PI / 180, r2d = r => r * 180 / Math.PI;
const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
function sun(jd) {
  const D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * Math.sin(d2r(g)) + 0.020 * Math.sin(d2r(2 * g)), 360), e = 23.439 - 0.00000036 * D;
  const RA = r2d(Math.atan2(Math.cos(d2r(e)) * Math.sin(d2r(L)), Math.cos(d2r(L)))) / 15;
  return { dec: r2d(Math.asin(Math.sin(d2r(e)) * Math.sin(d2r(L)))), eqt: q / 15 - fix(RA, 24) };
}
function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
/* times for a date (y, m 1-12, d) in hours, local time with UTC offset tz */
function prayerTimes(y, m, d, tz) {
  const jd = julian(y, m, d) - LNG / 360;
  const at = (t) => sun(jd + t / 24);
  const noon = t => { const s = at(t); return fix(12 - s.eqt, 24); };
  const angleT = (ang, t, ccw) => { const s = at(t); const n = noon(t); const v = r2d(Math.acos((-Math.sin(d2r(ang)) - Math.sin(d2r(s.dec)) * Math.sin(d2r(LAT))) / (Math.cos(d2r(s.dec)) * Math.cos(d2r(LAT))))) / 15; return n + (ccw ? -v : v); };
  const asrT = t => { const s = at(t); const a = -r2d(Math.atan(1 / (1 + Math.tan(d2r(Math.abs(LAT - s.dec)))))); return angleT(a, t, false); };
  const adj = h => h + tz - LNG / 15;
  /* small safety margins as in Egyptian timetables: Dhuhr +2, Asr +3, Maghrib +3, Isha +2 minutes */
  const r = { fajr: adj(angleT(19.5, 5, true)), sunrise: adj(angleT(0.833, 6, true)), dhuhr: adj(noon(12)) + 2 / 60, asr: adj(asrT(13)) + 3 / 60, maghrib: adj(angleT(0.833, 18, false)) + 3 / 60, isha: adj(angleT(17.5, 18, false)) + 2 / 60 };
  r.imsak = r.fajr - 10 / 60;
  return r;
}
const hm = h => { let t = Math.round(h * 60); const H = Math.floor(t / 60), M = t % 60; return [H, M]; };
/* Ramadan 1448 in Cairo: expected 8 Feb 2027 - 9 Mar 2027 (Egypt: UTC+2, no summer time then) */
function imsakiya(start = [2027, 2, 8], days = 30, tz = 2) {
  const out = []; const base = Date.UTC(start[0], start[1] - 1, start[2]);
  for (let i = 0; i < days; i++) { const dt = new Date(base + i * 864e5); const y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate(); out.push({ day: i + 1, y, m, d, t: prayerTimes(y, m, d, tz) }); }
  return out;
}
module.exports = { prayerTimes, imsakiya, hm };
