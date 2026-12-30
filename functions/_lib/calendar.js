// Bookings Omar confirms go into the owner's Google Calendar, which his phone shows with reminders.
// Settings in Cloudflare (nothing secret in the repo):
//   CAL_MODE     unset = off; "test" = only bookings made in the owner's «تجربة» test mode; "1" = every booking
//   GCAL_KEY     the JSON key of a Google service account (secret); the calendar is shared with its address
//   GCAL_ID      the calendar's id
// Google Calendar's own API is free at this volume. Times are written with the Africa/Cairo zone, never a fixed
// offset, because Egypt changes its clock in April and October.
import { parseRequest } from "./card.js";

const TZ = "Africa/Cairo";
const API = "https://www.googleapis.com/calendar/v3/calendars/";
const digits = s => String(s == null ? "" : s).replace(/\D/g, "");
const pad = n => String(n).padStart(2, "0");
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const calendarOn = (env, test) => !!(env.GCAL_KEY && env.GCAL_ID && (env.CAL_MODE === "1" || (env.CAL_MODE === "test" && test)));

const realDate = d => DATE.test(d) && !isNaN(Date.parse(d + "T00:00:00Z")) && new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d;

// Omar's hidden line: [[CAL: 2027-01-06 08:30; days=2; was=2027-01-05]] or [[CAL: cancel; was=2027-01-05]].
// The time may be missing. Anything unclear gives null: a wrong date is worse than none (the owner is told).
export function parseCal(tag) {
  const parts = String(tag || "").split(";").map(s => s.trim()).filter(Boolean);
  if (!parts.length) return null;
  const opt = {};
  for (const p of parts.slice(1)) { const m = p.match(/^(\w+)\s*=\s*(.+)$/); if (m) opt[m[1].toLowerCase()] = m[2].trim(); }
  if (opt.was && !realDate(opt.was)) return null;
  if (/^cancel$/i.test(parts[0])) return { cancel: true, was: opt.was || "" };
  const m = parts[0].match(/^(\d{4}-\d{2}-\d{2})(?:[T\s]+(\d{1,2}):(\d{2}))?$/);
  if (!m || !realDate(m[1])) return null;
  if (m[2] && (Number(m[2]) > 23 || Number(m[3]) > 59)) return null;
  const days = opt.days === undefined ? 1 : Number(opt.days);
  if (!Number.isInteger(days) || days < 1 || days > 60) return null;
  return { date: m[1], time: m[2] ? pad(m[2]) + ":" + m[3] : "", days, was: opt.was || "" };
}

export const addDays = (date, n) => new Date(Date.parse(date + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
function addMinutes(date, time, min) {                       // wall-clock time, no zone involved
  const t = new Date(Date.parse(date + "T" + time + ":00Z") + min * 60e3).toISOString();
  return t.slice(0, 16) + ":00";
}

function hash(s) { let h = 5381; for (const c of String(s)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); }

const REMIND = [{ method: "popup", minutes: 1440 }, { method: "popup", minutes: 180 }];   // a day before, 3 hours before
const REMIND_ALLDAY = [{ method: "popup", minutes: 240 }];                               // no hour known: 8 PM the evening before

// One booking as Google events: the first day at its own hour, and for a longer booking one daily series for
// the other days (9 AM), so a 4 AM landing does not wake the owner every night of the trip.
export function buildEvents(cal, guest, booking, test) {
  const p = parseRequest(booking);
  const get = re => (p.rows.find(r => re.test(r.label)) || {}).value || "";
  const service = get(/خدمة/), num = digits(guest.from);
  const known = num && !/^[A-Z]{2}\./.test(String(guest.from));
  const missing = [cal.time ? "" : "الميعاد", get(/استلام/) ? "" : "مكان الاستلام"].filter(Boolean);
  const title = (test ? "🧪 تجربة: " : "") + (guest.name || "ضيف") + (service ? " · " + service.slice(0, 60) : "");
  const description = [
    "الضيف: " + (guest.name || "-") + (known ? "\nرقم الضيف: +" + num : ""),
    ...p.rows.map(r => r.label + ": " + r.value), ...p.notes,
    // confirmed by the guest's word alone (owner, 28 Dec): no flight or place is fine, but he should see what to ask
    missing.length ? "ناقص: " + missing.join("، ") : "", get(/سواق/) ? "" : "السواق: لسه ما اتحددش", known ? "واتساب: https://wa.me/" + num : "", "من عمر"
  ].filter(Boolean).join("\n");
  const base = { description, location: get(/استلام/).slice(0, 200), status: "confirmed" };
  const mark = (part) => ({ private: { omar: "1", guest: String(guest.from), day: cal.date, t: cal.time, part, h: hash(description) } });
  const first = { ...base, summary: title, extendedProperties: mark("1") };
  if (cal.time) {
    const minutes = /يوم|جولة|رحلة|أيام|ايام/.test(service) ? 600 : 60;
    first.start = { dateTime: cal.date + "T" + cal.time + ":00", timeZone: TZ };
    first.end = { dateTime: addMinutes(cal.date, cal.time, minutes), timeZone: TZ };
    first.reminders = { useDefault: false, overrides: REMIND };
  } else {
    first.start = { date: cal.date }; first.end = { date: addDays(cal.date, 1) };
    first.reminders = { useDefault: false, overrides: REMIND_ALLDAY };
  }
  const events = [first];
  if (cal.days > 1) {
    const second = addDays(cal.date, 1);
    events.push({ ...base, summary: title + " (باقي الأيام)", location: "", extendedProperties: mark("2"),
      start: { dateTime: second + "T09:00:00", timeZone: TZ }, end: { dateTime: second + "T10:00:00", timeZone: TZ },
      recurrence: ["RRULE:FREQ=DAILY;COUNT=" + (cal.days - 1)], reminders: { useDefault: false, overrides: REMIND } });
  }
  return events;
}

// ---- Google ----
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
let token = { for: "", value: "", until: 0 };
async function accessToken(env) {
  const key = JSON.parse(env.GCAL_KEY);
  if (token.for === key.client_email && Date.now() < token.until) return token.value;
  const enc = new TextEncoder(), now = Math.floor(Date.now() / 1000);
  const body = b64url(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" }))) + "." + b64url(enc.encode(JSON.stringify({
    iss: key.client_email, scope: "https://www.googleapis.com/auth/calendar.events", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })));
  const der = Uint8Array.from(atob(key.private_key.replace(/-----[^-]+-----|\s/g, "")), c => c.charCodeAt(0));
  const pk = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const jwt = body + "." + b64url(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pk, enc.encode(body)));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", signal: AbortSignal.timeout(4000),
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }).toString() });
  if (!r.ok) throw new Error("google sign-in " + r.status);
  const j = await r.json();
  token = { for: key.client_email, value: j.access_token, until: Date.now() + (Number(j.expires_in || 3600) - 120) * 1000 };
  return token.value;
}

async function google(env, method, path, body) {
  const r = await fetch(API + encodeURIComponent(env.GCAL_ID) + "/events" + path, { method, signal: AbortSignal.timeout(4000),
    headers: { authorization: "Bearer " + (await accessToken(env)), "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401) token = { for: "", value: "", until: 0 };
  if (!r.ok) throw Object.assign(new Error("google calendar " + method + " " + r.status), { status: r.status });
  return r.status === 204 ? null : r.json();
}

const dayOf = e => (e.start && (e.start.date || String(e.start.dateTime || "").slice(0, 10))) || "";
const timeOf = e => own(e).omar ? own(e).t || "" : String((e.start && e.start.dateTime) || "").slice(11, 16);
const own = e => (e.extendedProperties && e.extendedProperties.private) || {};

// This guest's events of one day: written by Omar, or added from the booking register (the guest's number is
// in the description), so a booking that is in both places never appears twice.
async function findDay(env, guest, day) {
  const num = /^[A-Z]{2}\./.test(String(guest.from)) ? "" : digits(guest.from);
  return (await around(env, day)).filter(e => own(e).omar
    ? own(e).guest === String(guest.from) && own(e).day === day
    : dayOf(e) === day && num.length >= 8 && digits(e.description).includes(num));
}
async function around(env, day) {
  // a day wider on both sides: the search is in UTC; the exact Cairo day is compared below
  const q = new URLSearchParams({ timeMin: addDays(day, -1) + "T00:00:00Z", timeMax: addDays(day, 2) + "T00:00:00Z", timeZone: TZ, maxResults: "250" });
  const items = [];
  for (let page = ""; ;) {
    if (page) q.set("pageToken", page);
    const r = await google(env, "GET", "?" + q);
    items.push(...(r.items || []));
    if (!(page = r.nextPageToken)) break;
  }
  return items.filter(e => e.status !== "cancelled");
}

// Write, move or flag one booking. Returns "added" | "updated" | "kept" | "cancel-flagged" | "not-found".
// Nothing is ever deleted: when a guest asks to cancel, the event is marked and the owner decides.
export async function saveBooking(env, cal, guest, booking, test) {
  if (cal.cancel) {
    const found = cal.was ? await findDay(env, guest, cal.was) : [];
    if (!found.length) return "not-found";
    for (const e of found) if (!/^⚠️/.test(e.summary || "")) await google(env, "PATCH", "/" + e.id, { summary: "⚠️ الضيف طلب إلغاء: " + (e.summary || "") });
    return "cancel-flagged";
  }
  const want = buildEvents(cal, guest, booking, test);
  let found = cal.was ? await findDay(env, guest, cal.was) : [];
  // two bookings of this guest on that day: never guess which one he moved
  if (new Set(found.filter(e => own(e).omar).map(timeOf)).size > 1) return "unclear";
  // no "was": the same booking said again (same hour) is an update; another hour is a second booking that day
  if (!found.length) found = (await findDay(env, guest, cal.date)).filter(e => { const t = timeOf(e); return !t || !cal.time || t === cal.time; });
  const theirs = found.find(e => !own(e).omar);
  if (theirs && !found.some(e => own(e).omar)) {
    // the register's event holds more (driver, car): keep it, only move it when the day or hour changed
    const w = want[0], same = dayOf(theirs) === cal.date && (!cal.time || String((theirs.start || {}).dateTime || "").slice(11, 16) === cal.time);
    if (same) return "kept";
    await google(env, "PATCH", "/" + theirs.id, { start: { date: null, dateTime: null, ...w.start }, end: { date: null, dateTime: null, ...w.end },
      description: (theirs.description || "") + "\n\nتعديل من عمر:\n" + w.description });
    return "updated";
  }
  let changed = false;
  for (const w of want) {
    const part = w.extendedProperties.private.part, old = found.find(e => own(e).omar && own(e).part === part);
    if (!old) { await google(env, "POST", "", w); continue; }
    // someone added to the text since (a driver's name): keep it and put the new details under it
    if (own(old).h !== hash(old.description || "")) w.description = old.description + "\n\nتعديل من عمر:\n" + w.description;
    await google(env, "PATCH", "/" + old.id, { ...w, start: { date: null, dateTime: null, ...w.start }, end: { date: null, dateTime: null, ...w.end } });
    changed = true;
  }
  // the booking became one day only: the series of the other days goes (it is Omar's own entry of this same booking)
  if (want.length === 1) for (const e of found) if (own(e).omar && own(e).part === "2") await google(env, "DELETE", "/" + e.id);
  return changed ? "updated" : "added";
}

// Within `budget` ms, whatever Google does: the owner's WhatsApp alert waits for this and must never be lost.
export async function bookingToCalendar(env, tag, guest, booking, test, log, budget = 8000) {
  let timer;
  const late = new Promise(res => { timer = setTimeout(() => res({ ok: false, line: "⚠️ جوجل اتأخر، راجع إن الحجز ده نزل في التقويم." }), budget); });
  try { return await Promise.race([tryBooking(env, tag, guest, booking, test, log), late]); } finally { clearTimeout(timer); }
}

// Two tries; the line that goes into the owner's alert. ok=false means he must add it by hand.
async function tryBooking(env, tag, guest, booking, test, log) {
  const cal = parseCal(tag), today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
  if (!cal || (!cal.cancel && cal.date < today)) return { ok: false, line: "⚠️ الحجز ده ما نزلش في التقويم (التاريخ مش واضح). ضيفه بإيدك." };
  for (let i = 0; i < 2; i++) {
    try {
      const r = await saveBooking(env, cal, guest, booking, test);
      if (r === "not-found") return { ok: false, line: "⚠️ الضيف طلب إلغاء، ومالقيتش حجزه في التقويم. راجعه بإيدك." };
      if (r === "unclear") return { ok: false, line: "⚠️ الضيف ده ليه أكتر من حجز في اليوم ده، والتعديل ما نزلش في التقويم. عدله بإيدك." };
      return { ok: true, line: { added: "📅 نزل في التقويم", updated: "📅 اتعدل في التقويم", kept: "📅 موجود في التقويم من قبل كده", "cancel-flagged": "📅 اتعلّم عليه في التقويم إن الضيف طلب إلغاء" }[r] };
    } catch (e) { if (log) await log("calendar: " + ((e && e.message) || e)); }
  }
  return { ok: false, line: "⚠️ الحجز ده ما نزلش في التقويم (جوجل ما ردش). ضيفه بإيدك." };
}

// ---- the owner's own «سجل» ----
// Adds a booking he dictated: { ids } when written, { exists: title } when that guest is already there that day,
// {} when Google did not answer. The ids come from his WhatsApp message, so a second try never writes twice.
export async function addOwnBooking(env, cal, guest, booking, key, log) {
  const sum = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)))].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
  const plain = s => String(s || "").normalize("NFKC").toLowerCase().replace(/[\u064b-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const events = buildEvents(cal, guest, booking, false), ids = events.map((_, i) => sum + i);
  for (let i = 0; i < 2; i++) {
    try {
      const name = plain(guest.name), num = /^OW\./.test(guest.from) ? "" : digits(guest.from);
      const there = (await around(env, cal.date)).find(e => dayOf(e) === cal.date && !ids.includes(e.id) &&
        ((" " + plain(e.summary) + " ").includes(" " + name + " ") || (num.length >= 8 && digits(e.description).includes(num))));
      if (there) return { exists: there.summary || "" };
      for (const [n, e] of events.entries()) {
        try { await google(env, "POST", "", { ...e, id: ids[n] }); } catch (x) { if (x.status !== 409) throw x; }   // 409: already written by the first try
      }
      return { ids };
    } catch (e) { if (log) await log("calendar own: " + ((e && e.message) || e)); }
  }
  await removeEvents(env, ids);                              // never leave half a booking behind
  return {};
}

export async function removeEvents(env, ids, log) {
  let ok = true;
  for (const id of ids) {
    try { await google(env, "DELETE", "/" + id); }
    catch (e) { if (e.status !== 404 && e.status !== 410) { ok = false; if (log) await log("calendar remove: " + ((e && e.message) || e)); } }
  }
  return ok;
}
