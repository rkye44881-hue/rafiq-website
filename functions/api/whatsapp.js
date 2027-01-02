// POST /api/whatsapp — Omar answers guests on the Cairo Voyage WhatsApp Business number.
// 360dialog (official WhatsApp partner, "coexistence" mode) sends every WhatsApp event here;
// the owner keeps using the WhatsApp Business app on his phone at the same time.
//
// Settings in Cloudflare Pages (Settings > Variables and Secrets), nothing secret in the repo:
//   ANTHROPIC_API_KEY  already there for the website chat
//   D360_API_KEY       360dialog API key of the number (secret)
//   (GET /api/whatsapp?setup=1 registers the webhook at 360dialog; the secret header is derived from
//    D360_API_KEY when WA_WEBHOOK_SECRET is not set)
//   WA_WEBHOOK_SECRET  long random text; 360dialog sends it back in the X-Omar-Secret header (secret)
//   WA_ENABLED=1       Omar only answers when this is 1 (otherwise he reads and stores, but stays quiet)
//   WA_SILENT          optional numbers Omar must never answer, e.g. "971501234567, 447700900123"
//   WA_SITE            optional, base URL for car photos (default https://cairovoyage.com)
//   WA_SKIP_PREFIXES   optional, default "20" (no replies to Egyptian numbers; owner's rule)
//   WA_PAUSE_MINUTES   optional, default 15 (owner, 25 Dec): Omar stays quiet in a chat this long after the owner writes in it;
//   WA_PAUSE_MINUTES_AR optional, default 30: the same for Arabic-speaking guests
//                      (the old WA_PAUSE_HOURS is no longer read)
//   WA_MODEL           optional; default claude-sonnet-5-6 for guest replies, CLAUDE_MODEL or claude-opus-5-5 for the rest
//   WA_MAX_PER_DAY     optional, default 300: Omar's answers per day (Cairo date) for all guests together;
//                      past it he stays quiet until tomorrow and the owner is told once (protects the API credit)
//   WA_MAX_PER_GUEST   optional, default 40: Omar's answers to one guest per day; past it the chat is handed over
//   WA_OWNER           optional, the owner's OTHER WhatsApp number (digits, e.g. 2010...); several numbers
//                      may be given, separated by commas. Each gets an alert
//                      for every booking request, and a report when he writes «تقرير» to the business number.
//                      Anything else he writes there answers an alert: Omar words it for that guest (ownerRelay)
//   WA_OWNER_TEMPLATE  optional, name of an approved utility template (Arabic, one body variable {{1}}),
//                      used for alerts when the owner has not written to the business number in the last 24 h
//   WA_DRIVER_MODEL    optional, the model that reads drivers' reports (default CLAUDE_MODEL or claude-opus-5-5)
//   WA_DRIVER_HOUR     optional, default 21: the Cairo hour of the evening reminder to drivers and the owner's daily log
//   CAL_MODE, GCAL_KEY, GCAL_ID  optional: confirmed bookings go into the owner's Google Calendar (see _lib/calendar.js)
// Storage: a KV namespace bound as WA_KV (chat history, pauses, handed-over bookings).
// Without WA_KV Omar never answers (he could not see the owner's replies).
import { readPhoto, askOmar, followUp, relayOwner, ownerAsk, ownerBookings, claudeError, keepWarm } from "../_lib/wa-ask.js";
import { newCardKey } from "../_lib/card.js";
import { ownerPairing } from "../_lib/office-auth.js";
import { bookingToCalendar, calendarOn, parseCal, addOwnBooking, removeEvents } from "../_lib/calendar.js";
import { getCrew, saveCrew, findDriver, pickDriver, crewCommand, driverLabel, readDriver, driverError, cleanItems, applyCar, itemLine, fmt, dayShort, reportKeys, reports, logText, normNum } from "../_lib/drivers.js";
import { parseWebhook, isSilent, isResume, splitBooking, splitTrip, isUserId, who, splitMedia, CAR_PHOTOS, PINS, toMessages, sleep, digits } from "../_lib/wa.js";

const SEND_URL = "https://waba-v2.360dialog.io/messages";
const MEDIA_URL = "https://waba-v2.360dialog.io/media";
const DAY = 86400;
const KEEP = 100;          // messages kept per chat (also used to count today's replies to one guest)
const WAIT_MS = 6000;      // wait a little so several quick messages get one answer

const ok = () => new Response("ok", { status: 200 });

export async function onRequestPost({ request, env, waitUntil }) {
  const secret = await webhookSecret(env);
  if (secret && request.headers.get("x-omar-secret") !== secret) {
    return new Response("forbidden", { status: 403 });
  }
  let body;
  try { body = await request.json(); } catch { return ok(); }
  const origin = new URL(request.url).origin;
  if (body && body.more) {                                  // Omar calling himself to send the rest of the car photos
    const more = body.more, keys = (Array.isArray(more.photos) ? more.photos : []).filter(k => CAR_PHOTOS[k]).slice(0, 6);
    if (!secret || !who(more.to) || !keys.length || !(more.depth <= 4)) return new Response("forbidden", { status: 403 });
    waitUntil(sendPhotos(env, who(more.to), keys, origin, Number(more.depth) || 1, Date.now()).catch(e => storeTrouble(env, e)));
    return ok();
  }
  // 360dialog wants a fast 200; the work continues in the background
  waitUntil(handle(body, env, origin).catch(e => storeTrouble(env, e)));
  return ok();
}

// The free Cloudflare KV plan allows 1,000 writes a day. When it runs out every put fails and Omar
// can't remember anything, so he stops. Tell the owner (at most once an hour per running copy).
let limitTold = 0;
async function storeTrouble(env, e) {
  const msg = String((e && e.message) || e);
  console.log("wa error", msg);
  if (!/429|limit|quota/i.test(msg) || Date.now() - limitTold < 3600e3) return;
  limitTold = Date.now();
  try {
    await notifyOwner(env, "⚠️ عمر وقف عن الرد دلوقتي: مكان حفظ المحادثات على كلاودفلير وصل للحد اليومي.\nالزباين اللي هيكتبوا محتاجين ردك من موبايل الشغل لحد ما الحد يرجع (الساعة 2 الفجر).");
  } catch {}
}

// GET: health check without secrets. With the X-Omar-Secret header and ?export=history|leads,
// returns the stored old chats or handed-over booking requests (for training Omar; names stay out).
export async function onRequestGet({ request, env }) {
  const head = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
  const url = new URL(request.url);
  if (url.searchParams.get("setup") === "1") return setupWebhook(env, head);
  // ?warm=1 : called by a timer every few minutes. Open to anyone on purpose (no secret to store in the
  // timer): it does at most one cheap cache-refresh every 50 minutes, whoever calls it.
  if (url.searchParams.get("warm") === "1") {
    if (env.WA_ENABLED !== "1" || !env.ANTHROPIC_API_KEY || !env.WA_KV) return new Response(JSON.stringify({ warm: "off" }), { headers: head });
    await driverSweep(env).catch(e => console.log("wa driver sweep error", e && e.message));   // this timer is the only clock we have
    if (await env.WA_KV.get("warm:last")) return new Response(JSON.stringify({ warm: "fresh" }), { headers: head });
    await env.WA_KV.put("warm:last", String(Date.now()), { expirationTtl: 50 * 60 });
    const r = await keepWarm(env);
    if (r.error) await noteError(env, "keep-warm: " + r.error);
    const u = r.usage || {};
    return new Response(JSON.stringify({ warm: r.error ? "failed" : "done", read: u.cache_read_input_tokens, written: u.cache_creation_input_tokens }), { headers: head });
  }
  const what = url.searchParams.get("export");
  const secret = await webhookSecret(env);
  if (!what) return new Response(JSON.stringify({
    enabled: env.WA_ENABLED === "1", kv: !!env.WA_KV, key360: !!env.D360_API_KEY, claude: !!env.ANTHROPIC_API_KEY
  }), { headers: head });
  if (!env.WA_KV || !secret || request.headers.get("x-omar-secret") !== secret) {
    return new Response("forbidden", { status: 403 });
  }
  if (what === "report") {   // for a daily timer: sends the last 24 h report to the owner
    const sent = await notifyOwner(env, await buildReport(env.WA_KV));
    return new Response(JSON.stringify({ sent }), { headers: head });
  }
  const prefix = what === "leads" ? "lead:" : "hist:";
  const out = [];
  let cursor;
  do {
    const page = await env.WA_KV.list({ prefix, cursor });
    for (const k of page.keys) out.push({ key: k.name, data: JSON.parse((await env.WA_KV.get(k.name)) || "null") });
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor && out.length < 2000);
  return new Response(JSON.stringify(out), { headers: head });
}

// The secret 360dialog sends back with every webhook. If WA_WEBHOOK_SECRET is not set it is derived
// from the 360dialog key, so nobody has to invent or paste a second secret.
async function webhookSecret(env) {
  if (env.WA_WEBHOOK_SECRET) return env.WA_WEBHOOK_SECRET;
  if (!env.D360_API_KEY) return "";
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("omar-wa:" + env.D360_API_KEY));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}

// GET ?setup=1 : tells 360dialog to send this number's webhooks here, with our secret header.
// Safe to open by anyone: it can only point the webhook at this site's own fixed address.
async function setupWebhook(env, head) {
  if (!env.D360_API_KEY) return new Response(JSON.stringify({ ok: false, why: "D360_API_KEY is not set" }), { headers: head });
  if (!env.WA_KV) return new Response(JSON.stringify({ ok: false, why: "WA_KV is not bound" }), { headers: head });
  const target = siteBase(env) + "/api/whatsapp";
  const r = await fetch("https://waba-v2.360dialog.io/v1/configs/webhook", {
    method: "POST",
    headers: { "D360-API-KEY": env.D360_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ url: target, headers: { "X-Omar-Secret": await webhookSecret(env) } })
  });
  const text = r.ok ? "" : (await r.text()).slice(0, 300);
  return new Response(JSON.stringify({ ok: r.ok, status: r.status, webhook: target, error: text || undefined }), { headers: head });
}

async function handle(body, env, origin) {
  const kv = env.WA_KV;
  if (!kv) return;
  const { incoming, other, echoes, history } = parseWebhook(body);

  // 0) old chats from the onboarding history sync: kept for training Omar and as context
  const byGuest = {};
  for (const h of history) (byGuest[h.guest] = byGuest[h.guest] || []).push(h);
  for (const [guest, items] of Object.entries(byGuest)) {
    let old = [];
    try { old = JSON.parse((await kv.get("hist:" + guest)) || "[]"); } catch {}
    const ids = new Set(old.map(x => x.id));
    const before = old.length;
    for (const h of items) if (!ids.has(h.id)) old.push({ id: h.id, role: h.role, text: h.text.slice(0, 2000), ts: h.ts });
    if (old.length === before) continue;                    // nothing new: no write
    old.sort((a, b) => a.ts - b.ts);
    await kv.put("hist:" + guest, JSON.stringify(old.slice(-400)), { expirationTtl: 180 * DAY });
  }

  // 1) the owner wrote from his phone: remember it and keep Omar quiet in that chat
  for (const e of echoes) {
    if (!e.to) continue;
    if (isResume(e.text)) { await kv.delete("pause:" + e.to); continue; }
    if (e.text) await addHistory(kv, e.to, { role: "owner", text: e.text, ts: e.ts, id: e.id });
    // Arabic-speaking guests get the longer pause (owner, 25 Dec): judged from the guest's own last messages
    const theirs = (await getHistory(kv, e.to)).filter(x => x.role === "user" && !/^\[[^\]]* message\]$/.test(x.text || "")).slice(-3).map(x => x.text).join(" ");
    const ar = /[\u0600-\u06FF]/.test(theirs || e.text || "");
    await kv.put("pause:" + e.to, Date.now() + (ar ? ":ar" : ""), { expirationTtl: Math.max(60, pauseMinutes(env, ar) * 60) });
  }

  // 2) voice notes, photos, locations...: Omar can't read them, the owner answers
  // A photo or a PDF from a guest Omar answers is read first (a flight ticket confirms the booking, owner 26 Dec);
  // what was read goes into the chat as a line and Omar answers it like a text message.
  // 1b) one of our own drivers reports a day, fuel or the odometer: it is logged and he gets a short receipt.
  // His ordinary talk with the office is left alone, and he never reaches the guests' Omar.
  const owners = ownerNumbers(env);
  const crew = incoming.length || other.length ? await getCrew(kv) : { list: [], oilKm: 0 };
  const testDriver = async num => owners.includes(num) && await kv.get("testdrv:" + num) ? { num, name: "تجربة", car: "عربية التجربة", test: true } : null;
  for (const m of other) {
    const d = owners.includes(m.from) ? await testDriver(m.from) : findDriver(crew, m.from);
    if (!d) continue;
    m.driver = true;
    if (m.media) await driverReport(m, d, env, crew).catch(e => noteError(env, "driver: " + String((e && e.message) || e).slice(0, 200)));
  }
  for (const m of other) {
    if (m.driver) continue;
    const seen = m.media && await seenPhoto(m, env) ? await readGuestPhoto(m, env) : "";
    if (seen) { m.text = seen; incoming.push(m); continue; }
    await addHistory(kv, m.from, { role: "user", text: `[${m.type || "media"} message]`, ts: m.ts, id: m.id });
  }

  // 3) text from a guest
  const latest = {};
  for (const m of incoming) {
    const driver = owners.includes(m.from) ? null : findDriver(crew, m.from);
    if (driver) { await driverReport(m, driver, env, crew).catch(e => noteError(env, "driver: " + String((e && e.message) || e).slice(0, 200))); continue; }
    if (owners.includes(m.from)) {                          // the owner (or a second alert number) asks for the report
      if (!env.D360_API_KEY) continue;
      const testing = await kv.get("test:" + m.from);
      if (!testing) {                                       // WhatsApp can deliver the same event twice
        if (await kv.get("seen:" + m.id)) continue;
        await kv.put("seen:" + m.id, "1", { expirationTtl: 3 * DAY });
      }
      // «ربط <number>» / «فصل كلود»: his own Claude may read these chats, or stops (functions/api/omar)
      const paired = await ownerPairing(env, m.from, m.text);
      if (paired) { await send(env, m.from, paired); continue; }
      // WhatsApp lets us write to him freely for 24 hours from now; notifyOne reads this
      if (env.WA_OWNER_TEMPLATE) await kv.put("own:" + m.from, "1", { expirationTtl: 23 * 3600 });
      const answersAlert = m.reply && (await kv.get("ask:" + m.reply));
      // phones add invisible direction marks, a full stop or «ال» around the word: compare the bare word
      const word = ownerWord(m.text);
      // «تقرير» alone, or with a period and nothing else: "تقرير آخر 36 ساعة", "تقرير امبارح", "تقرير 25 ديسمبر"
      const period = ownerWindow(m.text);
      // «تجربة سواق»: for 30 minutes this number is treated as a driver, so the owner can try the reports himself
      const asDriver = await testDriver(m.from);
      if (asDriver) {
        if (/^(خلاص|خروج|stop)$/.test(word)) { await kv.delete("testdrv:" + m.from); await send(env, m.from, "✅ خرجت من تجربة السواق."); }
        else await driverReport(m, asDriver, env, crew);
        continue;
      }
      if (await crewOrder(m, env, crew, period)) continue;
      const bare = word.replace(/\d+|[\/\-.]/g, " ").split(/\s+/).filter(Boolean);
      const PERIOD_WORDS = /^(ال)?(تقرير|تقارير)$|^report$|^(عن|في|بتاع|يوم|اخر|آخر|أخر|ساعة|ساعه|ساعات|ايام|أيام|يومين|اسبوع|أسبوع|اسبوعين|أسبوعين|شهر|امبارح|إمبارح|امس|أمس|اول|أول|النهارده|النهاردة|اليوم|تاريخ|بتاريخ|كامل|كله)$/;
      const isReport = /^(ال)?(تقرير|تقارير)(?=\s|$)|^report(?=\s|$)/.test(word) && bare.every(x => PERIOD_WORDS.test(x) || x in MONTHS);
      // «سجل <الحجز>»: the owner puts a booking in his calendar himself; it works in test mode too
      if (/^سجل(ي|ى|لي|لى)?(\s|$)/.test(word)) await ownerRegister(m, env, answersAlert);
      else if (/^(الغي|الغى|الغ|إلغي|ألغي|امسح|شيل)\s+(اخر|آخر|أخر)\s+(تسجيل|تسجيله|تسجيلة|حجز)$/.test(word)) await ownerUnregister(m, env);
      else if (isReport) await send(env, m.from, (await buildReport(kv, period)) + (await listLink(env)));
      else if (/^(ال)?(مؤكدين|موكدين|مؤكد|حجوزات|حجز|كروت)( (ال)?(مؤكدة|مؤكده|مؤكدين))?$/.test(word)) await send(env, m.from, (await listLink(env)).trim());
      else if (/^(تجربة|تجربه|test)$/.test(word)) {
        // test mode: for 30 minutes this alert number is treated as a guest, so the owner can try Omar
        await kv.put("test:" + m.from, "1", { expirationTtl: 1800 });
        await kv.delete("chat:" + m.from); await kv.delete("pause:" + m.from); await kv.delete("handed:" + m.from); await kv.delete("alerted:" + m.from);
        await send(env, m.from, "🧪 وضع التجربة اشتغل لمدة نص ساعة.\nاكتب دلوقتي كأنك زبون (بأي لغة) وعمر هيرد عليك.\nعشان تخرج اكتب: خلاص");
      } else if (testing && /^(خلاص|خروج|stop)$/.test(word)) {
        await kv.delete("test:" + m.from); await kv.delete("chat:" + m.from); await kv.delete("pause:" + m.from); await kv.delete("handed:" + m.from); await kv.delete("alerted:" + m.from);
        await send(env, m.from, "✅ خرجت من وضع التجربة.");
      } else if (testing && !answersAlert) {
        if (await addHistory(kv, m.from, { role: "user", text: m.text, ts: m.ts, id: m.id, name: m.name })) latest[m.from] = { ...m, test: true };
      } else await ownerRelay(m, env);                      // his answer to an alert: Omar passes it to the guest
      continue;
    }
    // a message already in the chat history was delivered twice: skip it (no separate "seen" key, to save writes)
    if (await addHistory(kv, m.from, { role: "user", text: m.text, ts: m.ts, id: m.id, name: m.name })) latest[m.from] = m;
  }
  for (const m of Object.values(latest)) await maybeReply(m, env, origin);
  await rescue(env, origin).catch(e => console.log("wa rescue error", e && e.message));
  await followUps(env).catch(e => console.log("wa follow-up error", e && e.message));
  await driverSweep(env).catch(e => console.log("wa driver sweep error", e && e.message));
}

// ---- Drivers (owner, 1 Jan 2027) ----
// A driver's message: read once, logged under drv:<Cairo date>:<time>:<number>:<id>, and answered with a receipt.
// Talk that reports nothing gets no answer (the owner reads it on the business phone as always).
async function driverReport(m, d, env, crew) {
  const kv = env.WA_KV;
  if (env.WA_ENABLED !== "1" || !env.D360_API_KEY || !env.ANTHROPIC_API_KEY) return;
  const ts = m.ts || Math.floor(Date.now() / 1000), today = cairoDay();
  const key = "drv:" + cairoDay(ts * 1000) + ":" + ts + ":" + m.from + ":" + String(m.id || "").replace(/[^A-Za-z0-9]/g, "").slice(-8);
  if (!d.test) {
    if (await kv.get(key)) return;                           // WhatsApp delivered it twice
    await kv.put(key, "{}", { expirationTtl: DAY });         // also marks "he wrote today" for the evening reminder
  }
  const words = String(m.text || (m.media && m.media.caption) || "").slice(0, 1500);
  // «غلط»: he takes back what his last message logged
  if (!m.media && /^(غلط|غلطه|غلطة|غلطان|امسح|الغي|إلغي)$/.test(ownerWord(words))) {
    let last = null;
    try { last = JSON.parse((await kv.get("drvundo:" + m.from)) || "null"); } catch {}
    if (!last) { await send(env, m.from, "ℹ️ مفيش حاجة متسجلة منك دلوقتي أقدر أمسحها."); return; }
    await kv.delete(last.key); await kv.delete("drvundo:" + m.from);
    if (last.car) await kv.put("car:" + m.from, last.car);
    await send(env, m.from, "🗑️ اتمسح آخر تسجيل:\n" + last.lines.join("\n") + "\nابعته تاني صح.");
    return;
  }
  const mine = d.test ? [] : (await reportKeys(kv, Math.floor(Date.now() / 1000) - 8 * DAY)).filter(k => k.num === m.from);
  if (mine.filter(k => k.key.startsWith("drv:" + today + ":")).length > 40) return;   // one driver must not use up the day's answers
  let image = null;
  if (m.media) {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(m.media.mime)) return;
    image = await mediaBase64(m, env);
    if (!image) { await send(env, m.from, "⚠️ الصورة ما فتحتش معايا. ابعتها تاني من فضلك."); return; }
  }
  if (!words && !image) return;
  if (!(await underCaps(env, null))) return;
  const out = await readDriver(env, d, words, image);
  if (!out) { await noteError(env, "driver: not read for ..." + String(m.from).slice(-4) + ": " + driverError()); return; }
  const items = cleanItems(out.items, today, ts);
  if (!items.length) { if (out.ask) await send(env, m.from, out.ask); return; }

  const carBefore = d.test ? "" : (await kv.get("car:" + m.from)) || "";
  let car = {};
  try { car = JSON.parse(carBefore || "{}"); } catch {}
  const had = new Set(mine.flatMap(k => (k.meta && k.meta.d) || []));
  const keep = [], lines = [], notes = [];
  let warn = null;
  for (const it of items) {
    if (it.kind === "day" && (had.has(it.date) || keep.some(x => x.kind === "day" && x.date === it.date))) { notes.push("ℹ️ يومية " + dayShort(it.date) + " متسجلة قبل كده، ما كررتهاش."); continue; }
    if (it.kind === "odo" || it.kind === "oil") {
      const r = applyCar(car, it, crew.oilKm);
      if (r.reject) { notes.push("⚠️ " + r.reject + ". اتأكد وابعت القراءة تاني."); continue; }
      car = r.car;
      if (r.warn) warn = r;
    }
    keep.push(it); lines.push("• " + itemLine(it));
  }
  if (!keep.length) { await send(env, m.from, notes.join("\n")); return; }
  // after a worked day: ask for the odometer when the last reading is over a week old (no extra message needed)
  if (keep.some(x => x.kind === "day") && !keep.some(x => x.kind === "odo") && (!car.odoTs || ts - car.odoTs > 7 * DAY)) notes.push("📸 ابعت صورة عداد العربية من فضلك.");
  if (d.test) {
    await send(env, m.from, "🧪 تجربة (ما اتسجلش حاجة). لو سواق بعت كده كان هيتسجل:\n" + lines.join("\n") + (notes.length ? "\n" + notes.join("\n") : "") + "\n\nعشان تخرج اكتب: خلاص");
    return;
  }
  const first = String(d.name || "").split(" ")[0];
  await kv.put(key, JSON.stringify({ num: m.from, name: d.name, car: d.car || "", ts, src: image ? "photo" : "text", raw: words.slice(0, 300), items: keep }),
    { expirationTtl: 180 * DAY, metadata: { n: m.from, d: keep.filter(x => x.kind === "day").map(x => x.date), k: [...new Set(keep.map(x => x.kind))].join(",") } });
  const carNow = JSON.stringify(car);
  if (carNow !== (carBefore || "{}")) await kv.put("car:" + m.from, carNow);
  await kv.put("drvundo:" + m.from, JSON.stringify({ key, lines, car: carBefore }), { expirationTtl: DAY });
  await send(env, m.from, "✅ اتسجل يا " + first + ":\n" + lines.join("\n") + (notes.length ? "\n" + notes.join("\n") : "") + "\nلو فيه غلط اكتب: غلط");
  if (warn) await notifyOwner(env, "🔧 " + driverLabel(d) + ": " + (warn.warn === 2 ? "معاد تغيير الزيت جه (عدّى " + fmt(-warn.left) + " كم)." : "فاضل " + fmt(warn.left) + " كم على تغيير الزيت.") + "\nالعداد دلوقتي " + fmt(car.odo) + " كم، وآخر تغيير زيت كان على " + fmt(car.oilAt) + " كم.");
  if (keep.some(x => x.kind === "maint")) await notifyOwner(env, "🔧 " + driverLabel(d) + " بلّغ عن صيانة:\n" + keep.filter(x => x.kind === "maint").map(x => "• " + itemLine(x)).join("\n"));
}

// The owner's commands about the drivers. Returns true when the message was one of them.
async function crewOrder(m, env, crew, period) {
  const kv = env.WA_KV, c = crewCommand(m.text);
  if (!c) return false;
  const how = "اكتبها كده في رسالة واحدة:\nضيف سواق 01012345678 هيثم حمدي - جيتور X70";
  if (c.cmd === "add") {
    if (!/^\d{10,15}$/.test(c.num) || !c.name) { await send(env, m.from, "⚠️ ناقص رقم السواق أو اسمه.\n" + how); return true; }
    if (ownerNumbers(env).includes(c.num)) { await send(env, m.from, "⚠️ ده رقم من أرقام التنبيهات بتاعتك، مش هينفع يبقى سواق."); return true; }
    crew.list = crew.list.filter(d => d.num !== c.num).concat({ num: c.num, name: c.name, car: c.car });
    await saveCrew(kv, crew);
    await send(env, m.from, "✅ اتضاف السواق: " + driverLabel(c) + " +" + c.num + "\nمن دلوقتي لما يبعت لرقم الشغل يومية أو بنزين أو صورة العداد، عمر يسجلها ويرد عليه.\nالسواقين عندي دلوقتي: " + crew.list.length);
  } else if (c.cmd === "remove") {
    const d = pickDriver(crew, c.who);
    if (!d) { await send(env, m.from, "⚠️ مش لاقي سواق واحد بالاسم ده. اكتب: السواقين، وشوف الأسماء."); return true; }
    crew.list = crew.list.filter(x => x.num !== d.num);
    await saveCrew(kv, crew);
    await send(env, m.from, "🗑️ اتشال السواق: " + driverLabel(d) + ". اللي اتسجل منه قبل كده لسه محفوظ.");
  } else if (c.cmd === "list") {
    if (!crew.list.length) { await send(env, m.from, "لسه مفيش سواقين متسجلين عند عمر.\n" + how); return true; }
    const out = ["🚗 السواقين عند عمر (" + crew.list.length + ")" + (crew.oilKm ? "\nتغيير الزيت كل " + fmt(crew.oilKm) + " كم" : "")];
    for (const d of crew.list) {
      let car = {};
      try { car = JSON.parse((await kv.get("car:" + d.num)) || "{}"); } catch {}
      out.push("", driverLabel(d) + " +" + d.num, car.odo ? "العداد: " + fmt(car.odo) + " كم (" + dayShort(cairoDay(car.odoTs * 1000)) + ")" : "العداد: لسه ما بعتش",
        ...(car.oilAt ? ["آخر زيت على " + fmt(car.oilAt) + " كم" + (crew.oilKm && car.odo ? "، فاضل " + fmt(car.oilAt + crew.oilKm - car.odo) + " كم" : "")] : []));
    }
    out.push("", "الأوامر: يوميات · يوميات امبارح · للسواقين وبعدها رسالتك · زيت كل 5000 · زيت هيثم 42000 · شيل سواق هيثم · تجربة سواق");
    await send(env, m.from, out.join("\n"));
  } else if (c.cmd === "log") {
    const w = period.given ? period : { ...ownerWindow("النهارده") };
    await send(env, m.from, logText(await reports(kv, w.since, w.until), w.label));
  } else if (c.cmd === "tell") {
    if (!crew.list.length) { await send(env, m.from, "لسه مفيش سواقين متسجلين عند عمر.\n" + how); return true; }
    // WhatsApp only delivers a free message to someone who wrote to the business number in the last 24 hours
    const since = Math.floor(Date.now() / 1000) - 23 * 3600, wrote = new Set((await reportKeys(kv, since)).map(k => k.num));
    const ok = [], no = [];
    for (const d of crew.list) {
      if (wrote.has(d.num) && await send(env, d.num, "📢 رسالة من الإدارة:\n" + c.text)) ok.push(d.name); else no.push(d.name);
      await sleep(300);
    }
    await send(env, m.from, (ok.length ? "✅ اتبعتت لـ: " + ok.join("، ") : "⚠️ ما اتبعتتش لحد.") +
      (no.length ? "\n⚠️ ما اتبعتتش لـ: " + no.join("، ") + "\nدول ما كتبوش لرقم الشغل في آخر 24 ساعة، والواتساب بيمنع عمر يبدأ هو الكلام. ابعت لهم من موبايل الشغل." : ""));
  } else if (c.cmd === "test") {
    await kv.put("testdrv:" + m.from, "1", { expirationTtl: 1800 });
    await send(env, m.from, "🧪 تجربة السواق اشتغلت لمدة نص ساعة.\nابعت دلوقتي كأنك سواق: «اشتغلت النهارده»، «فولت بـ 800»، أو صورة العداد، وعمر هيرد عليك.\nمفيش حاجة هتتسجل. عشان تخرج اكتب: خلاص");
  } else if (c.cmd === "oilKm") {
    crew.oilKm = c.km;
    await saveCrew(kv, crew);
    await send(env, m.from, "✅ تمام، تغيير الزيت كل " + fmt(c.km) + " كم لكل العربيات. هنبهك قبلها بـ 500 كم ولما المعاد ييجي.");
  } else if (c.cmd === "oilAt") {
    const d = pickDriver(crew, c.who);
    if (!d) { await send(env, m.from, "⚠️ مش لاقي سواق واحد بالاسم ده. اكتب: السواقين، وشوف الأسماء."); return true; }
    let car = {};
    try { car = JSON.parse((await kv.get("car:" + d.num)) || "{}"); } catch {}
    car.oilAt = c.km; car.oilTs = Math.floor(Date.now() / 1000); car.warned = 0;
    await kv.put("car:" + d.num, JSON.stringify(car));
    await send(env, m.from, "✅ " + driverLabel(d) + ": آخر تغيير زيت على " + fmt(c.km) + " كم." + (crew.oilKm ? "" : "\nلسه محتاج أعرف الزيت بيتغير كل كام كيلو. اكتب مثلا: زيت كل 5000"));
  }
  return true;
}

// Once an evening (Cairo): a driver who wrote today but logged no work day gets one reminder, and the owner
// gets the day's log with who reported and who did not. Runs off the keep-warm timer and incoming webhooks.
let crewSwept = "";
async function driverSweep(env) {
  const kv = env.WA_KV;
  if (!kv || env.WA_ENABLED !== "1" || !env.D360_API_KEY) return;
  const today = cairoDay(), hour = new Date(Date.now() + 2 * 3600e3).getUTCHours();
  if (crewSwept === today || hour < (Number(env.WA_DRIVER_HOUR) || 21)) return;
  crewSwept = today;
  if (await kv.get("drvsweep:" + today)) return;
  const crew = await getCrew(kv);
  if (!crew.list.length) return;
  await kv.put("drvsweep:" + today, "1", { expirationTtl: 2 * DAY });
  const since = Math.floor(Date.parse(today + "T00:00:00+02:00") / 1000), keys = await reportKeys(kv, since);
  const done = [], quiet = [], nudged = [];
  for (const d of crew.list) {
    const mine = keys.filter(k => k.num === d.num);
    if (mine.some(k => k.meta && (k.meta.d || []).includes(today))) { done.push(d.name); continue; }
    if (mine.length && await send(env, d.num, "مساء الخير يا " + String(d.name).split(" ")[0] + " 👋\nلو اشتغلت النهارده ابعت كلمة «يومية» عشان تتسجل لك، ومعاها صورة العداد لو ينفع.\nلو ما اشتغلتش خلاص، ما تردش.")) nudged.push(d.name);
    else quiet.push(d.name);
  }
  await notifyOwner(env, logText(await reports(kv, since), "النهارده") + "\n\n" +
    ["✅ بعتوا يومية: " + (done.join("، ") || "محدش"), ...(nudged.length ? ["🔔 فكّرتهم دلوقتي: " + nudged.join("، ")] : []), ...(quiet.length ? ["⚪ ما كتبوش النهارده: " + quiet.join("، ")] : [])].join("\n"));
}

// One polite follow-up to a guest who got Omar's answer and then went quiet (owner, 25 Dec).
// There is no timer on Pages, so this runs after incoming webhooks, at most once every 10 minutes.
// Rules: only once per silence, WA_FOLLOWUP_HOURS (default 3) after Omar's last message, only while WhatsApp
// still allows a free message (under 23 hours since the guest last wrote), only 9:00 to 21:59 Cairo time,
// never when the owner wrote last, the chat is paused, or the request is already with the owner.
// A guest's message that got no answer (Claude was slow or failed, or the request was cut): on a later
// webhook, at least a minute on and within 45 minutes, it is answered. One more try per guest per hour.
let rescuedAt = 0;
async function rescue(env, origin) {
  const kv = env.WA_KV;
  if (env.WA_ENABLED !== "1" || !env.D360_API_KEY || !env.ANTHROPIC_API_KEY) return;
  if (Date.now() - rescuedAt < 60e3) return;
  rescuedAt = Date.now();
  const now = Math.floor(Date.now() / 1000), owners = ownerNumbers(env);
  const waiting = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: "chat:", cursor });
    for (const k of page.keys) {
      const d = k.metadata;
      if (d && d.r === "user" && d.u && now - d.u >= 75 && now - d.u < 2700) waiting.push(k.name.slice(5));
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  let done = 0;
  for (const num of waiting) {
    if (done >= 2) break;
    if (owners.includes(num) || isSilent(num, env)) continue;
    if (await paused(kv, num, env) || await kv.get("retry:" + num)) continue;
    const history = await getHistory(kv, num);
    const last = history[history.length - 1];
    if (!last || last.role !== "user" || /^\[[^\]]* message\]$/.test(last.text || "")) continue;   // voice notes and photos stay with the owner
    await kv.put("retry:" + num, "1", { expirationTtl: 3600 });
    done++;
    await noteError(env, "rescue: answering late for guest ..." + num.slice(-4));
    await maybeReply({ from: num, id: lastUserId(history), name: (history.filter(x => x.role === "user" && x.name).pop() || {}).name || "" }, env, origin);
  }
}

// Owner, 25 Dec: after his own reply Omar stays quiet 15 minutes with foreign guests, 30 with Arabic-speaking ones.
const pauseMinutes = (env, arabic) => Math.round(Number(env && (arabic ? env.WA_PAUSE_MINUTES_AR : env.WA_PAUSE_MINUTES)) || (arabic ? 30 : 15));

let sweptAt = 0;
async function followUps(env) {
  const kv = env.WA_KV;
  if (env.WA_ENABLED !== "1" || env.WA_FOLLOWUP === "0" || !env.D360_API_KEY || !env.ANTHROPIC_API_KEY) return;
  if (Date.now() - sweptAt < 600e3) return;
  sweptAt = Date.now();
  const hour = new Date(Date.now() + 2 * 3600e3).getUTCHours();
  if (hour < 9 || hour > 21) return;
  if (await kv.get("sweep")) return;                        // another running copy did it in the last 10 minutes
  await kv.put("sweep", "1", { expirationTtl: 600 });
  const now = Math.floor(Date.now() / 1000), wait = (Number(env.WA_FOLLOWUP_HOURS) || 3) * 3600;
  const due = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: "chat:", cursor });
    for (const k of page.keys) {
      const d = k.metadata;
      if (d && d.r === "omar" && !d.f && d.u && now - d.t >= wait && now - d.u < 23 * 3600) due.push(k.name.slice(5));
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  const owners = ownerNumbers(env);
  let done = 0;
  for (const num of due) {
    if (done >= 2) break;                                   // a few per sweep; the rest go on the next one
    if (owners.includes(num) || isSilent(num, env)) continue;
    if (await paused(kv, num, env) || await kv.get("handed:" + num)) continue;
    const history = await getHistory(kv, num);
    const last = history[history.length - 1];
    if (!last || last.role !== "omar" || last.fu) continue;
    const name = (history.filter(x => x.role === "user" && x.name).pop() || {}).name;
    if (!(await underCaps(env, { from: num, name }, history))) return;
    const text = splitMedia(splitBooking(await followUp(env, toMessages(history), name)).text).text;
    done++;
    if (!text || /^\s*SKIP\b/i.test(text)) {               // nothing to follow up: remember, so it is not asked again
      last.fu = 1;
      await kv.put("chat:" + num, JSON.stringify(history), { expirationTtl: 30 * DAY, metadata: { t: now, r: "omar", u: now, f: 1 } });
      continue;
    }
    if ((await getHistory(kv, num)).length !== history.length) continue;   // the guest or the owner wrote meanwhile
    if (await send(env, num, text)) await addHistory(kv, num, { role: "omar", text, ts: Math.floor(Date.now() / 1000), fu: 1 });
  }
}

// "handover" pauses were written by an older version; a handover no longer silences Omar.
// A pause written by the owner's own reply holds its start time, so a shorter WA_PAUSE_MINUTES set later
// also ends pauses that began under the old, longer setting.
async function paused(kv, num, env) {
  const p = await kv.get("pause:" + num);
  if (!p || p === "handover") return false;
  const since = parseInt(p, 10);
  if (since > 1e12 && env) return Date.now() - since < pauseMinutes(env, /:ar$/.test(p)) * 60e3;
  return true;
}

async function maybeReply(m, env, origin) {
  const kv = env.WA_KV, started = Date.now();
  if (env.WA_ENABLED !== "1" || !env.D360_API_KEY || !env.ANTHROPIC_API_KEY) return;
  if (isSilent(m.from, env) && !m.test) return;
  await sleep(WAIT_MS);
  const history = await getHistory(kv, m.from);
  if (lastUserId(history) !== m.id) return;                // a newer message came; that run answers
  if (await paused(kv, m.from, env)) return;                    // the owner is handling this chat

  const messages = toMessages(history);
  if (!messages.length || messages[messages.length - 1].role !== "user") return;
  if (!(await underCaps(env, m, history))) return;

  const handed = await kv.get("handed:" + m.from);
  const earlier = await earlierChat(kv, m.from, history);
  let reply = await askOmar(env, messages, m.name, handed, earlier);
  if (!reply && Date.now() - started < 9000) { await sleep(1500); reply = await askOmar(env, messages, m.name, handed, earlier); }   // one quick second try
  if (!reply) {
    await noteError(env, "no answer for guest ..." + String(m.from).slice(-4) + ": " + claudeError());
    // the Claude account itself refuses (monthly limit, no credit, bad key): Omar is down for everyone, tell the owner
    if (/usage limits|credit balance|^40[13] /i.test(claudeError()) && !(await kv.get("alerted:claude"))) {
      await kv.put("alerted:claude", "1", { expirationTtl: 6 * 3600 });
      await notifyOwner(env, "⚠️ عمر واقف دلوقتي ومش بيرد على أي زبون: حساب Claude رافض (الحد الشهري أو الرصيد خلص).\nرد على الزباين من موبايل الشغل، وابعت لـ Claude على المشروع عشان يشوف الحساب.");
    }
    return;
  }   // rescue() tries again in a minute or two
  const trip = splitTrip(reply);
  if (trip) {
    // a guest on a running trip: Omar stays silent and the owner is alerted at once (owner, 25 Dec)
    if (await paused(kv, m.from, env)) return;
    await kv.put("retry:" + m.from, "1", { expirationTtl: 3600 });   // rescue() must not ask again for this message
    if (await kv.get("alerted:trip:" + m.from)) return;              // one alert per guest every 3 minutes
    await kv.put("alerted:trip:" + m.from, "1", { expirationTtl: 180 });
    await notifyOwner(env, "🚨 زبون في رحلة شغالة بيكلمك دلوقتي (عمر ما ردش عليه)\nالاسم: " + (m.name || "-") + "\n" + numberLine(m) + "\nعايز إيه: " + trip.slice(0, 300) +
      "\nرسالته: " + String(m.text || "").slice(0, 300) + chatLink(m) + "\n\nعمر ساكت معاه. رد عليه انت من رقم الشغل.", m.from, m.name);
    return;
  }
  const split = splitBooking(reply);
  const booking = split.booking;
  const { text, photos, pins } = splitMedia(split.text);
  if (!text) { await noteError(env, "reply had no text for guest ..." + String(m.from).slice(-4) + ": " + reply.slice(0, 200)); return; }
  // last check: the owner may have answered while Claude was thinking
  if (await paused(kv, m.from, env)) return;
  if (lastUserId(await getHistory(kv, m.from)) !== m.id) return;

  const sent = await send(env, m.from, text);
  if (!sent) return;
  if (!photos.length && /photo|صور/i.test(text)) await noteError(env, "reply mentions photos but has no PHOTO tag: " + reply.slice(-200));
  const base = siteBase(env);
  const extras = [];
  for (const k of pins) { const p = PINS[k]; if (await sendMedia(env, m.from, { type: "location", location: { latitude: p.lat, longitude: p.lng, name: p.name, address: p.address } })) extras.push("[sent location: " + p.name + "]"); }
  await addHistory(kv, m.from, { role: "omar", text: [text, ...extras].join("\n"), ts: Math.floor(Date.now() / 1000) });
  if (photos.length) await sendPhotos(env, m.from, photos, origin, 0, started);
  if (booking) {
    // hand over: the request is kept for the owner and he is alerted. Omar is not silenced: he keeps
    // answering what he can (photos, program) and is told the request is already with the owner.
    await kv.put("handed:" + m.from, booking.slice(0, 600), { expirationTtl: DAY });
    // the owner's calendar, before the alert limit below: a change a few minutes after the booking must reach it too
    let calLine = "", mustTell = false;
    if (calendarOn(env, m.test) && (split.cal || /^\s*حجز مؤكد/.test(booking))) {
      const budget = Math.min(8000, Math.max(3000, 25000 - (Date.now() - started)));   // the whole run may last about 30 seconds
      // one booking can hold several services on different days: each has its own line
      const tags = split.cals.length ? split.cals : [""];
      const done = await Promise.all(tags.map(t => bookingToCalendar(env, t, m, booking, m.test, x => noteError(env, x), budget)));
      calLine = "\n\n" + done.map((d, i) => d.line + (tags.length > 1 ? " (" + ((tags[i].match(/\d{4}-\d\d-\d\d/) || ["؟"])[0]) + ")" : "")).join("\n");
      const c = { ok: done.every(d => d.ok) };
      mustTell = !c.ok;                                      // he must hear about it, even right after another alert
    }
    // at most one alert per guest every 10 minutes; a confirmed booking has its own limit so it is never swallowed
    const urgent = /^\s*طوارئ/.test(booking);                // an emergency is never held back by the alert limit
    const akey = (urgent ? "alerted:sos:" : /^\s*سؤال عن الدفع/.test(booking) ? "alerted:pay:" : /^\s*مستني تأكيد العربية/.test(booking) ? "alerted:car:" : /^\s*حجز مؤكد/.test(booking) ? "alerted:ok:" : /^\s*زبون فياتور عاوز/.test(booking) ? "alerted:viachg:" : /^\s*زبون فياتور/.test(booking) ? "alerted:via:" : "alerted:") + m.from;
    if (!mustTell && await kv.get(akey)) return;
    await kv.put(akey, "1", { expirationTtl: urgent ? 60 : 600 });
    // the owner's booking card: a private page behind a long random key, linked from the alert
    let cardLink = "";
    const ck = newCardKey();
    await kv.put("lead:" + Date.now() + ":" + m.from, JSON.stringify({ from: m.from, name: m.name, request: booking, card: ck }), { expirationTtl: 60 * DAY });
    try { await kv.put("card:" + ck, JSON.stringify({ from: m.from, name: m.name, request: booking, ts: Date.now() }), { expirationTtl: 60 * DAY }); cardLink = "\n\n🪪 كارت الحجز:\n" + base + "/api/card?k=" + ck; } catch {}
    await notifyOwner(env, (urgent ? "🚨 طوارئ: زبون محتاجك حالا (من عمر)" : /^\s*حجز مؤكد[^\n]*فياتور/.test(booking) ? "✅ زبون فياتور كمّل بياناته، ويومه مدفوع على الموقع (من عمر)\nطابق رقم الحجز مع إيميل فياتور." : /^\s*زبون فياتور عاوز/.test(booking) ? "⚠️ زبون فياتور عاوز يغير أو يلغي، ومحتاج ردك (من عمر)" : /^\s*زبون فياتور/.test(booking) ? "🟢 زبون فياتور بيكلم عمر" : /^\s*حجز مؤكد/.test(booking) ? "✅ حجز جديد مؤكد 100% (من عمر)" : /^\s*مستني تأكيد العربية/.test(booking) ? "🚗 زبون عاوز عربية معينة ومستني تأكيدك (من عمر)" : "🔔 زبون محتاجك (من عمر)") + "\nالاسم: " + (m.name || "-") + "\n" + numberLine(m) + "\nالطلب: " + booking + calLine + chatLink(m) + cardLink +
      "\n\n↩️ عشان ترد عليه من هنا اكتب كلمة «رد» وبعدها كلامك في نفس الرسالة، مثلا:\nرد السعر 80 دولار في اليوم\nوعمر يبعتهوله بلغته.", m.from, m.name);
    // a confirmed booking also brings a contact card (name, country, booking date) the owner saves with one tap
    if (/^\s*حجز مؤكد/.test(booking)) {
      const c = guestContact(m, booking);
      if (c) for (const to of ownerNumbers(env)) await sendMedia(env, to, { type: "contacts", contacts: [c] });
    }
  }
}

// What this guest and the owner wrote before Omar was connected (from the history sync), so Omar
// keeps to what was already agreed instead of starting a new deal. Last 30 lines, at most 5,000 characters.
async function earlierChat(kv, num, history) {
  let old = [];
  try { old = JSON.parse((await kv.get("hist:" + num)) || "[]"); } catch {}
  const first = history.length ? (history[0].ts || 0) : Infinity;
  const day = ts => new Date(ts * 1000 + 2 * 3600e3).toISOString().slice(0, 10);
  let lines = old.filter(h => h.text && h.ts < first).slice(-30)
    .map(h => day(h.ts) + " " + (h.role === "user" ? "Guest" : "Abu Khaled") + ": " + h.text.slice(0, 500));
  while (lines.length && lines.join("\n").length > 5000) lines.shift();
  return lines.join("\n");
}

// Daily ceilings so nobody can burn the API credit: one for all guests together, one per guest.
// Counted before each Claude call. KV counters are not exact under load; close enough for a ceiling.
const cairoDay = (ms = Date.now()) => new Date(ms + 2 * 3600e3).toISOString().slice(0, 10);
async function bump(kv, key) {
  const n = (Number(await kv.get(key)) || 0) + 1;
  await kv.put(key, String(n), { expirationTtl: 2 * DAY });
  return n;
}
async function underCaps(env, m, history) {
  const kv = env.WA_KV, day = cairoDay();
  const maxDay = Number(env.WA_MAX_PER_DAY) || 300, maxGuest = Number(env.WA_MAX_PER_GUEST) || 40;
  if ((Number(await kv.get("cnt:day:" + day)) || 0) >= maxDay) {
    if (!(await kv.get("cnt:told:" + day))) {
      await kv.put("cnt:told:" + day, "1", { expirationTtl: 2 * DAY });
      await notifyOwner(env, "⚠️ عمر وصل للحد الأقصى النهارده (" + maxDay + " رد) ووقف لحد بكرة عشان يحافظ على الرصيد.\nالزباين اللي هيكتبوا دلوقتي محتاجين ردك من موبايل الشغل.");
    }
    return false;
  }
  // replies to this guest today are counted from the chat history itself (no counter key, to save writes)
  const dayStart = Math.floor(Date.parse(day + "T00:00:00+02:00") / 1000);
  const toGuest = (history || []).filter(h => h.role === "omar" && (h.ts || 0) >= dayStart).length;
  if (m && toGuest >= maxGuest) {
    if (!(await kv.get("pause:" + m.from))) {
      await kv.put("pause:" + m.from, "cap", { expirationTtl: DAY });
      await notifyOwner(env, "⚠️ الزبون ده كتب كتير أوي النهارده وعمر وقف معاه (" + maxGuest + " رد).\nالاسم: " + (m.name || "-") + "\n" + numberLine(m) + "\nلو زبون جد رد عليه من موبايل الشغل.", m.from, m.name);
    }
    return false;
  }
  await bump(kv, "cnt:day:" + day);
  return true;
}

// Alert / report to the owner's other WhatsApp number. Plain text works only if he wrote to the
// business number in the last 24 h (WhatsApp rule); otherwise an approved template is needed.
function ownerNumbers(env) {
  return [...new Set(String(env.WA_OWNER || "").split(/[,;\n]+/).map(digits)
    .map(n => /^01\d{9}$/.test(n) ? "2" + n : n)             // Egyptian local form 01x... -> 201x...
    .filter(Boolean))];
}

// WA_OWNER may hold several numbers separated by commas; each one gets the alert.
// With a guest number, the alert is remembered so the owner can answer it (see ownerRelay).
// Country by the start of the guest's number, as the owner reads it (longest code first when matching).
const COUNTRIES = { 1: "أمريكا/كندا", 7: "روسيا", 27: "جنوب أفريقيا", 30: "اليونان", 31: "هولندا", 32: "بلجيكا", 33: "فرنسا", 34: "إسبانيا", 36: "المجر", 39: "إيطاليا", 40: "رومانيا", 41: "سويسرا", 43: "النمسا", 44: "بريطانيا", 45: "الدنمارك", 46: "السويد", 47: "النرويج", 48: "بولندا", 49: "ألمانيا", 52: "المكسيك", 54: "الأرجنتين", 55: "البرازيل", 60: "ماليزيا", 61: "أستراليا", 62: "إندونيسيا", 63: "الفلبين", 64: "نيوزيلندا", 65: "سنغافورة", 66: "تايلاند", 81: "اليابان", 82: "كوريا", 84: "فيتنام", 86: "الصين", 90: "تركيا", 91: "الهند", 92: "باكستان", 94: "سريلانكا", 212: "المغرب", 213: "الجزائر", 216: "تونس", 218: "ليبيا", 234: "نيجيريا", 249: "السودان", 254: "كينيا", 351: "البرتغال", 353: "أيرلندا", 358: "فنلندا", 374: "أرمينيا", 380: "أوكرانيا", 420: "التشيك", 880: "بنجلاديش", 961: "لبنان", 962: "الأردن", 963: "سوريا", 964: "العراق", 965: "الكويت", 966: "السعودية", 967: "اليمن", 968: "عمان", 970: "فلسطين", 971: "الإمارات", 973: "البحرين", 974: "قطر", 20: "مصر" };
export function guestCountry(num) {
  const d = digits(num);
  for (const n of [3, 2, 1]) { const c = COUNTRIES[d.slice(0, n)]; if (c) return c; }
  return "";
}

// The contact card sent to the owner with a confirmed booking: "name · country · booking date" and the
// guest's number in international form. A guest known only by a username has no number, so no card.
export function guestContact(m, booking) {
  if (isUserId(m.from)) return null;
  const num = digits(m.from);
  if (num.length < 8) return null;
  const date = ((String(booking || "").match(/التاريخ\s*:\s*([^\n]+)/) || [])[1] || "").trim().slice(0, 30);
  const first = String(m.name || "").replace(/[\n\r]+/g, " ").trim().slice(0, 40) || "زبون";
  const full = [first, guestCountry(num), date].filter(Boolean).join(" · ");
  return { name: { formatted_name: full, first_name: full }, phones: [{ phone: "+" + num, type: "CELL", wa_id: num }] };
}

export async function notifyOwner(env, text, guest, name) {
  if (!env.D360_API_KEY) return false;
  let any = false;
  const kv = env.WA_KV;
  for (const to of ownerNumbers(env)) {
    const id = await notifyOne(env, to, text);
    if (!id) continue;
    any = true;
    if (guest && kv && typeof id === "string") await kv.put("ask:" + id, JSON.stringify({ guest, name: name || "" }), { expirationTtl: 3 * DAY });
  }
  if (any && guest && kv) await kv.put("asklast", JSON.stringify({ guest, name: name || "" }), { expirationTtl: DAY });
  return any;
}

// The owner (or the second alert number) wrote to the business number. If it answers an alert
// (WhatsApp "reply" on it, or the guest's number at the start of the text), Omar words it for the guest.
async function ownerRelay(m, env) {
  const kv = env.WA_KV;
  let target = null;
  try { if (m.reply) target = JSON.parse((await kv.get("ask:" + m.reply)) || "null"); } catch {}
  let says = m.text;
  const num = says.match(/^\s*\+?(\d[\d\s]{7,16}\d)\s*[:،,\-]?\s+/);   // "+1 424 ... : tell him ..."
  if (!target && num) { target = { guest: digits(num[1]), name: "" }; says = says.slice(num[0].length); }
  // «تقييم <اسم أو رقم>»: the owner decides this guest ended happy, so Omar thanks them and asks for a Google review
  let review = "";
  const rv = says.replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").replace(/[.،!؟]+\s*$/, "").match(/^\s*(?:ال)?(?:تقييم|review)(?:\s+([\s\S]*))?$/i);
  if (!target && rv) {
    const who = await reviewGuest(kv, rv[1] || "");
    if (!who.guest) { await send(env, m.from, who.msg); return; }
    if (await kv.get("rev:" + who.guest)) { await send(env, m.from, "ℹ️ الزبون " + (who.name || "") + " +" + who.guest + " اتبعت له طلب تقييم قبل كده، مش هبعت تاني."); return; }
    target = who; review = reviewLink(env);
    says = "الرحلة خلصت والزبون مبسوط. اشكره بجملة دافية قصيرة على إنه سافر معانا، واطلب منه بلطف في سطر واحد إنه يكتب لنا تقييم على جوجل لأنه بيفرق معانا جدا. ما تكتبش أي لينك، اللينك هيتضاف تحت رسالتك لوحده. ما تتكلمش في أي حجز أو سعر.";
  }
  // easiest way for the owner: the word «رد» then his words, answers the latest alert
  const quick = says.match(/^\s*(?:رد|ردّ|reply)\s*[:،,\-]?\s+([\s\S]+)/i);
  if (quick) {
    says = quick[1];
    try { if (!target) target = JSON.parse((await kv.get("asklast")) || "null"); } catch {}
  }
  if (!target || !target.guest || !says.trim()) {
    // never guess which guest he means: a stray message must not reach a customer
    let last = null;
    try { last = JSON.parse((await kv.get("asklast")) || "null"); } catch {}
    // not an answer for a guest: it is a question to Omar himself ("what happened today?"), so answer it
    if (!quick && !num && says.trim() && env.ANTHROPIC_API_KEY && (await underCaps(env, null))) {
      const answer = await ownerAsk(env, says.trim().slice(0, 1000), await buildDay(kv, last, ownerWindow(says)));
      if (answer) { await send(env, m.from, answer + (await listLink(env))); return; }
    }
    await send(env, m.from, (last ? "آخر زبون مستني رد: " + (last.name || "") + " +" + last.guest + "\n" : "") +
      "عشان ترد على آخر زبون اكتب كلمة «رد» وبعدها كلامك في نفس الرسالة، مثلا:\nرد السعر 80 دولار في اليوم\nوعشان التقرير اكتب: تقرير\nوعشان تنزّل حجز في التقويم اكتب: سجل وبعدها الحجز\nوعشان تجرب عمر كأنك زبون اكتب: تجربة\nوعشان السواقين ويومياتهم اكتب: السواقين");
    return;
  }
  if (!env.ANTHROPIC_API_KEY) return;
  if (!(await underCaps(env, null))) { await send(env, m.from, "⚠️ عمر واقف النهارده (وصل للحد الأقصى). رد على الزبون من موبايل الشغل."); return; }
  const messages = toMessages(await getHistory(kv, target.guest));
  const reply = await relayOwner(env, messages, says, target.name);
  const ar = (String(reply || "").match(/\[\[AR:\s*([\s\S]*?)\]\]/) || [])[1] || "";
  let text = splitMedia(splitBooking(String(reply || "").replace(/\[\[AR:[\s\S]*?\]\]/g, "")).text).text;
  if (!text) { await send(env, m.from, "⚠️ معرفتش أجهز الرد، جرب تاني أو رد عليه من موبايل الشغل."); return; }
  if (review) text = text.replace(/https?:\/\/\S+/g, "").trim() + "\n\n" + review;
  if (!(await send(env, target.guest, text))) {
    await send(env, m.from, "⚠️ الرسالة مااتبعتتش للزبون +" + target.guest + ". غالبًا عدى أكتر من 24 ساعة على آخر رسالة منه. رد عليه من موبايل الشغل.");
    return;
  }
  await addHistory(kv, target.guest, { role: "omar", text, ts: Math.floor(Date.now() / 1000) });
  if (review) await kv.put("rev:" + target.guest, "1", { expirationTtl: 60 * DAY });
  await kv.delete("pause:" + target.guest);                 // answered: Omar may carry on with this guest
  await kv.delete("handed:" + target.guest);
  const done = "✅ اتبعت للزبون " + (target.name || "") + " +" + target.guest + ":\n\n" + text + (ar ? "\n\nيعني بالعربي:\n" + ar.trim() : "");
  for (const o of ownerNumbers(env)) await send(env, o, o === m.from ? done : "ℹ️ الرقم التاني رد على الزبون ده.\n" + done);
}

// «سجل حجز جون يوم 5 يناير الساعة 9 من الماريوت 80 دولار» (owner, 29 Dec): his own words become calendar entries.
// Claude only reads the words; the date is checked here, and he is shown what was written so he can undo it.
async function ownerRegister(m, env, alert) {
  if (!calendarOn(env, true)) { await send(env, m.from, "⚠️ التقويم لسه مش متوصل بعمر، فالحجز ما اتسجلش."); return; }
  if (!env.ANTHROPIC_API_KEY || !(await underCaps(env, null))) { await send(env, m.from, "⚠️ عمر واقف النهارده (وصل للحد الأقصى)، فالحجز ما اتسجلش."); return; }
  let about = null;
  try { about = JSON.parse(alert || "null"); } catch {}
  const again = "\n\nابعت الأمر تاني كامل في رسالة واحدة، مثلا:\nسجل حجز جون سميث يوم 5 يناير الساعة 9 الصبح من فندق الماريوت للأهرامات 80 دولار";
  const list = await ownerBookings(env, String(m.text || "").slice(0, 2000), about);
  if (!list) { await send(env, m.from, "⚠️ معرفتش أقرا الحجز دلوقتي، فما اتسجلش. جرب تاني بعد شوية."); return; }
  if (!list.length) { await send(env, m.from, "⚠️ مش لاقي حجز في كلامك، فما سجلتش حاجة." + again); return; }
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
  const out = [], ids = [], names = [];
  for (const [i, b] of list.slice(0, 5).entries()) {
    const clean = v => String(v == null ? "" : v).replace(/[\n;؛]+/g, "، ").trim().slice(0, 300);
    const name = clean(b.name) || (about && about.name) || "";
    const cal = parseCal(clean(b.date) + (clean(b.time) ? " " + clean(b.time) : "") + "; days=" + (b.days || 1));
    const day = cal && !cal.cancel ? new Date(cal.date + "T00:00:00Z") : null;
    const bad = !name ? "ناقص اسم الضيف" : !day ? "اليوم مش واضح" : cal.date < today ? "اليوم ده عدى" :
      Number.isInteger(b.weekday_said) && b.weekday_said !== day.getUTCDay() ? "التاريخ واليوم مش راكبين على بعض: " + dayText(cal.date) : "";
    if (bad) { out.push("⚠️ " + (name || "حجز") + ": ما اتسجلش، " + bad + "."); continue; }
    const phone = digits(b.phone).length >= 8 ? digits(b.phone).replace(/^00/, "").replace(/^0(?=1\d{9}$)/, "20") : (about && about.guest) || "";
    const text = [["الخدمة", b.service], ["الاستلام", b.pickup], ["التوصيل", b.dropoff], ["الأفراد", b.pax], ["الطيران", b.flight], ["السعر", b.price], ["السواق", b.driver], ["ملاحظات", b.notes]]
      .filter(r => clean(r[1])).map(r => r[0] + ": " + clean(r[1]));
    const r = await addOwnBooking(env, cal, { from: phone || "OW." + name, name }, text.join("\n"), m.id + ":" + i, t => noteError(env, t));
    if (r.ids) { ids.push(...r.ids); names.push(name); }
    const what = "الضيف: " + name + "\nاليوم: " + dayText(cal.date) + (cal.days > 1 ? " (لمدة " + cal.days + " أيام)" : "") + "\nالساعة: " + (cal.time ? hourText(cal.time) : "لسه مش محددة") +
      (text.length ? "\n" + text.join("\n") : "") + (phone ? "\nرقمه: +" + phone : "");
    out.push(r.ids ? "📅 نزل في التقويم\n" + what : r.exists ? "ℹ️ " + name + ": فيه حجز بنفس الاسم أو الرقم في اليوم ده في التقويم، فما كررتوش:\n" + r.exists : "⚠️ " + name + ": ما اتسجلش، جوجل ما ردش. ابعته تاني بعد شوية.");
  }
  if (list.length > 5) out.push("⚠️ بسجل 5 حجوزات بس في الرسالة. ابعت الباقي في رسالة تانية.");
  if (ids.length) {
    await env.WA_KV.put("calundo:" + m.from, JSON.stringify({ ids, names }), { expirationTtl: 7 * DAY });
    out.push("لو فيه غلط اكتب: الغي آخر تسجيل");
  } else if (out.some(t => t.startsWith("⚠️") && /واضح|ناقص|عدى|راكبين/.test(t))) out[out.length - 1] += again;
  await send(env, m.from, out.join("\n\n"));
}

// «الغي آخر تسجيل» removes only what his own last «سجل» wrote, nothing else in the calendar.
async function ownerUnregister(m, env) {
  let last = null;
  try { last = JSON.parse((await env.WA_KV.get("calundo:" + m.from)) || "null"); } catch {}
  if (!last || !last.ids) { await send(env, m.from, "ℹ️ مفيش تسجيل منك أقدر ألغيه."); return; }
  if (!calendarOn(env, true) || !(await removeEvents(env, last.ids, t => noteError(env, t)))) { await send(env, m.from, "⚠️ جوجل ما ردش، والحجز لسه في التقويم. جرب تاني بعد شوية."); return; }
  await env.WA_KV.delete("calundo:" + m.from);
  await send(env, m.from, "🗑️ اتشال من التقويم: " + last.names.join("، "));
}
const dayText = date => new Date(date + "T00:00:00Z").toLocaleDateString("ar-EG-u-nu-latn", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });
function hourText(time) {
  const [h, min] = time.split(":").map(Number);
  return (h % 12 || 12) + ":" + String(min).padStart(2, "0") + " " + (h < 12 ? (h < 6 ? "الفجر" : "الصبح") : h < 15 ? "الضهر" : h < 18 ? "العصر" : "بالليل");
}

// Where a happy guest leaves a review (the Go2Cairo Google profile). WA_REVIEW_LINK replaces it.
function reviewLink(env) {
  return String(env.WA_REVIEW_LINK || "https://maps.app.goo.gl/NRNTk4EtjaP9UYEz5").trim();
}

// Which guest the owner means after the word «تقييم»: a number, or a name from the booking requests Omar
// passed on. Never guesses: no match or several guests with that name gives him a short Arabic answer instead.
async function reviewGuest(kv, arg) {
  const how = "اكتب كلمة «تقييم» وبعدها اسم الزبون أو رقمه، مثلا:\nتقييم Ulrike\nتقييم 491715395243";
  const a = String(arg || "").trim();
  if (!a) return { msg: how };
  const num = digits(a);
  if (num.length >= 8 && !/[A-Za-z\u0621-\u064a]/.test(a)) {
    if (num.startsWith("20")) return { msg: "ده رقم مصري، وعمر ما بيبعتش للأرقام المصرية." };
    return { guest: num, name: "" };
  }
  const want = a.toLowerCase();
  const found = new Map();
  let cursor;
  do {
    const page = await kv.list({ prefix: "lead:", cursor });
    for (const k of page.keys) {
      try { const l = JSON.parse(await kv.get(k.name)); if (l && l.from && String(l.name || "").toLowerCase().includes(want)) found.set(l.from, l.name); } catch {}
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  if (!found.size) return { msg: "مالقيتش زبون باسم «" + a.slice(0, 40) + "» في الحجوزات. ابعت رقمه بدل الاسم.\n" + how };
  if (found.size > 1) return { msg: "في أكتر من زبون بالاسم ده:\n" + [...found].slice(0, 6).map(([f, n]) => n + " +" + f).join("\n") + "\nابعت كلمة «تقييم» وبعدها الرقم." };
  const [guest, name] = [...found][0];
  return { guest, name };
}

// WhatsApp accepts a plain message outside the 24-hour window (200 and an id) and only later reports it as
// not delivered, so the answer to send() cannot tell us. When this number has not written to the business
// number in the last 23 hours, the alert goes out as the approved template instead.
async function notifyOne(env, owner, text) {
  if (!env.WA_OWNER_TEMPLATE) return send(env, owner, text);
  const open = env.WA_KV && await env.WA_KV.get("own:" + owner);
  return open ? (await send(env, owner, text)) || sendTemplate(env, owner, text)
    : (await sendTemplate(env, owner, text)) || send(env, owner, text);
}

async function sendTemplate(env, owner, text) {
  const param = text.replace(/\s*\n+\s*/g, " | ").slice(0, 1000);
  const r = await fetch(SEND_URL, {
    method: "POST",
    headers: { "D360-API-KEY": env.D360_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: owner, type: "template", template: {
      name: env.WA_OWNER_TEMPLATE, language: { code: "ar" },
      components: [{ type: "body", parameters: [{ type: "text", text: param }] }] } })
  });
  if (!r.ok) { console.log("wa template error", r.status, (await r.text()).slice(0, 300)); return false; }
  return sentId(r);
}

// The period the owner asks about, read from his own words: "آخر 36 ساعة", "آخر أسبوع", "امبارح", "25 ديسمبر", "25/12".
// Times are Cairo. Nothing recognised = the last 24 hours. Chats are kept 30 days, so that is the furthest back.
const MONTHS = { يناير: 1, فبراير: 2, مارس: 3, ابريل: 4, أبريل: 4, مايو: 5, يونيو: 6, يونيه: 6, يوليو: 7, يوليه: 7, اغسطس: 8, أغسطس: 8, سبتمبر: 9, اكتوبر: 10, أكتوبر: 10, نوفمبر: 11, ديسمبر: 12 };
export function ownerWindow(text, nowMs = Date.now()) {
  const t = String(text || "").normalize("NFKC").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\u0640\u064b-\u0652]/g, "");
  const now = Math.floor(nowMs / 1000), today = cairoDay(nowMs);
  const dayStart = d => Math.floor(Date.parse(d + "T00:00:00+02:00") / 1000);
  const back = (secs, label) => ({ since: now - Math.min(secs, 30 * DAY), until: now, label, given: true });
  const oneDay = (d, label) => { const a = dayStart(d); return { since: a, until: Math.min(a + DAY, now), label, given: true }; };
  let m;
  if ((m = t.match(/(\d{1,3})\s*(ساعة|ساعه|ساعات)/))) return back(Number(m[1]) * 3600, "آخر " + m[1] + " ساعة");
  if ((m = t.match(/(\d{1,2})\s*(يوم|ايام|أيام)/))) return back(Number(m[1]) * DAY, "آخر " + m[1] + (Number(m[1]) >= 3 && Number(m[1]) <= 10 ? " أيام" : " يوم"));
  if (/[اأ]سبوعين/.test(t)) return back(14 * DAY, "آخر أسبوعين");
  if (/[اأ]سبوع/.test(t)) return back(7 * DAY, "آخر أسبوع");
  if (/شهر/.test(t) && !Object.keys(MONTHS).some(k => t.includes(k))) return back(30 * DAY, "آخر شهر");
  if (/يومين/.test(t)) return back(2 * DAY, "آخر يومين");
  if (/[اأ]ول [اإ]مبارح|[اأ]ول [اأ]مس/.test(t)) return oneDay(cairoDay(nowMs - 2 * DAY * 1000), "أول امبارح");
  if (/[اإ]مبارح|[اأ]مس(?=\s|$)/.test(t)) return oneDay(cairoDay(nowMs - DAY * 1000), "امبارح");
  if (/النهارد[هة]|اليوم(?=\s|$)/.test(t)) return { since: dayStart(today), until: now, label: "النهارده", given: true };
  const year = Number(today.slice(0, 4)), pad = n => String(n).padStart(2, "0");
  let day = 0, mon = 0;
  if ((m = t.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})/))) { day = Number(m[1]); mon = Number(m[2]); }
  else { const name = Object.keys(MONTHS).find(k => t.includes(k)); if (name && (m = t.match(/(\d{1,2})/))) { day = Number(m[1]); mon = MONTHS[name]; } }
  if (day >= 1 && day <= 31 && mon >= 1 && mon <= 12) {
    let d = year + "-" + pad(mon) + "-" + pad(day);
    if (dayStart(d) > now) d = (year - 1) + "-" + pad(mon) + "-" + pad(day);   // "28 ديسمبر" asked in January is last year's
    return oneDay(d, "يوم " + day + "/" + mon);
  }
  return { since: now - DAY, until: now, label: "آخر 24 ساعة", given: false };
}

// The chats that have a guest message inside the period, newest first, each cut down to that period.
async function chatsIn(kv, w) {
  const keys = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: "chat:", cursor });   // each chat key carries the time of its last message
    for (const k of page.keys) if (k.metadata && k.metadata.t >= w.since) keys.push(k);
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  keys.sort((a, b) => b.metadata.t - a.metadata.t);
  const out = [];
  for (const k of keys.slice(0, 200)) {
    const num = k.name.slice(5), all = await getHistory(kv, num);
    const h = all.filter(x => (x.ts || 0) >= w.since && (x.ts || 0) <= w.until);
    if (h.some(x => x.role === "user")) out.push({ num, name: (all.find(x => x.name) || {}).name || "", h });
  }
  return out;
}

// How many guests wrote in the period, and every booking request in it with name and number.
async function buildReport(kv, w, chats) {
  w = w || ownerWindow("");
  const leads = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: "lead:", cursor });
    for (const k of page.keys) {
      const at = Number(k.name.split(":")[1]) / 1000;
      if (at < w.since || at > w.until) continue;
      try { leads.push(JSON.parse(await kv.get(k.name))); } catch {}
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  const guests = (chats || await chatsIn(kv, w)).length;
  const confirmed = leads.filter(l => /^\s*حجز مؤكد/.test(l.request || "")).length;
  const lines = ["📋 تقرير عمر (" + w.label + ")", "زباين كلموا: " + guests, "حجوزات مؤكدة: " + confirmed, "طلبات وصلتك من عمر: " + leads.length];
  if (!w.given || w.label === "النهارده") lines.splice(2, 0, "ردود عمر النهارده: " + (Number(await kv.get("cnt:day:" + cairoDay())) || 0));
  leads.forEach((l, i) => lines.push("", (i + 1) + ") " + (l.name || "-") + " +" + l.from, l.request));
  if (!leads.length) lines.push("", "مفيش طلبات في المدة دي.");
  return lines.join("\n");
}

// What the owner's question is answered from: the report, who is waiting, and the chats of the period he asked about.
async function buildDay(kv, last, w) {
  w = w || ownerWindow("");
  const chats = await chatsIn(kv, w);
  const clock = ts => new Date((ts || 0) * 1000).toLocaleString("en-GB", { timeZone: "Africa/Cairo", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  const out = ["Time now in Cairo: " + clock(Date.now() / 1000), "Period the owner asked about: " + w.label + " (" + clock(w.since) + " to " + clock(w.until) + ")", "", await buildReport(kv, w, chats)];
  if (last && last.guest) out.push("", "Last guest waiting for the owner's answer: " + (last.name || "") + " +" + last.guest);
  // a longer period has more chats: show more of them, each a little shorter, inside the same size limit
  const many = chats.length > 20, show = chats.slice(0, many ? 45 : 20);
  out.push("", "Chats in this period (" + chats.length + " guests" + (chats.length > show.length ? ", the newest " + show.length + " shown" : "") + "; guest = the customer, Omar = the assistant, owner = Abu Khaled answering by hand):");
  for (const c of show) {
    out.push("", "## " + c.name + " " + (isUserId(c.num) ? "(username, no number)" : "+" + c.num));
    for (const x of c.h.slice(many ? -5 : -8)) out.push(clock(x.ts) + " " + (x.role === "user" ? "guest" : x.role === "owner" ? "owner (from the business phone)" : "Omar") + ": " + String(x.text || "").replace(/\s+/g, " ").slice(0, many ? 160 : 220));
  }
  const crewLog = await reports(kv, w.since, w.until, 80);
  if (crewLog.length) out.splice(4, 0, "", "The company's own drivers reported this in the period (their private chats with the office):", logText(crewLog, w.label));
  return out.join("\n").slice(0, 40000);
}

// A fresh private link to the page of confirmed bookings (names, numbers, requests). It works for a week.
async function listLink(env) {
  try {
    const key = newCardKey();
    await env.WA_KV.put("list:" + key, "1", { expirationTtl: 7 * DAY });
    return "\n\n🪪 كل الحجوزات المؤكدة بأرقامها وطلباتها:\n" + siteBase(env) + "/api/card?l=" + key;
  } catch { return ""; }
}

// The bare word of a short owner command: no direction marks, tatweel, vowel signs or punctuation.
function ownerWord(text) {
  return String(text || "").normalize("NFKC").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\u0640\u064b-\u0652]/g, "")
    .replace(/[.،,!?؟:;«»"'()\-]/g, " ").trim().toLowerCase();
}

async function send(env, to, text) {
  const r = await fetch(SEND_URL, {
    method: "POST",
    headers: { "D360-API-KEY": env.D360_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...(isUserId(to) ? { recipient: to } : { to }), type: "text", text: { body: text.slice(0, 4000) } })
  });
  if (!r.ok) { console.log("wa send error", r.status, (await r.text()).slice(0, 300)); return false; }
  return sentId(r);
}

// id of the message WhatsApp accepted (truthy even if the reply has no id)
async function sentId(r) {
  try { const j = await r.json(); return (j.messages && j.messages[0] && j.messages[0].id) || true; } catch { return true; }
}

function siteBase(env) {
  return String(env.WA_SITE || "https://cairovoyage.com").replace(/\/+$/, "");
}

// A car photo: uploaded once to WhatsApp (the id is kept in KV for 25 days) and sent by id, so WhatsApp
// never has to download it from our site; if the upload fails, falls back to the public link.
// Car photos go out one every 5 seconds: WhatsApp refuses faster sending to one number (429). The work
// after one request may run about 30 seconds, so what does not fit is handed to a fresh request to this
// same address (at most 4 hand-overs), until every photo is sent.
async function sendPhotos(env, to, keys, origin, depth, started) {
  const kv = env.WA_KV, base = siteBase(env), done = [];
  let rest = [];
  for (let i = 0; i < keys.length; i++) {
    if (Date.now() - started > 19000) { rest = keys.slice(i); break; }
    await sleep(5000);
    if (await sendPhoto(env, to, base, CAR_PHOTOS[keys[i]], started)) done.push("[sent photo: " + CAR_PHOTOS[keys[i]].caption + "]");
  }
  if (done.length && kv) await addHistory(kv, to, { role: "omar", text: done.join("\n"), ts: Math.floor(Date.now() / 1000) });
  if (!rest.length) return;
  if (depth >= 4 || !origin) return noteError(env, "photos left unsent: " + rest.join(","));
  try {
    const r = await fetch(origin + "/api/whatsapp", {
      method: "POST", headers: { "content-type": "application/json", "x-omar-secret": await webhookSecret(env) },
      body: JSON.stringify({ more: { to, photos: rest, depth: depth + 1 } })
    });
    if (!r.ok) await noteError(env, "photo hand-over " + r.status + ", unsent: " + rest.join(","));
  } catch (e) { await noteError(env, "photo hand-over failed: " + (e && e.message) + ", unsent: " + rest.join(",")); }
}

async function sendPhoto(env, to, base, photo, started) {
  const kv = env.WA_KV, key = "media:" + photo.file;
  let id = kv ? await kv.get(key) : null;
  if (!id) {
    try {
      const url = base + "/media/wa/" + photo.file;
      let img = env.ASSETS ? await env.ASSETS.fetch(new Request(url)) : null;
      if (!img || !img.ok) img = await fetch(url);
      if (!img.ok) throw new Error("photo file " + img.status);
      const form = new FormData();
      form.append("messaging_product", "whatsapp");
      form.append("type", "image/jpeg");
      form.append("file", new Blob([await img.arrayBuffer()], { type: "image/jpeg" }), photo.file);
      const up = await fetch(MEDIA_URL, { method: "POST", headers: { "D360-API-KEY": env.D360_API_KEY }, body: form });
      const j = await up.json().catch(() => ({}));
      if (!up.ok || !j.id) throw new Error("upload " + up.status + " " + JSON.stringify(j).slice(0, 200));
      id = String(j.id);
      if (kv) await kv.put(key, id, { expirationTtl: 25 * DAY });
    } catch (e) { await noteError(env, "photo upload " + photo.file + ": " + (e && e.message)); }
  }
  const byLink = { type: "image", image: { link: base + "/media/wa/" + photo.file, caption: photo.caption } };
  for (let tries = 0; ; tries++) {
    const st = await sendMedia(env, to, id ? { type: "image", image: { id, caption: photo.caption } } : byLink, true);
    if (st === 200) return true;
    if (st === 429 && tries < 2 && Date.now() - (started || Date.now()) < 24000) { await sleep(3000 * (tries + 1)); continue; }   // too fast for this number: wait and try again
    if (st === 429 || !id) return false;
    if (kv) await kv.delete(key);                            // a stale id: forget it and try the link once
    id = null;
  }
}

// Last problems, kept one day in KV (key err:<time>) so they can be read without live logs.
// Is this a picture Omar should open? Only for chats he answers, not twice, and at most 4 an hour per guest.
async function seenPhoto(m, env) {
  const kv = env.WA_KV;
  if (env.WA_ENABLED !== "1" || !env.D360_API_KEY || !env.ANTHROPIC_API_KEY) return false;
  if (ownerNumbers(env).includes(m.from) ? !(await kv.get("test:" + m.from)) : isSilent(m.from, env)) return false;
  if (!/^(image\/(jpeg|png|webp|gif)|application\/pdf)$/.test(m.media.mime)) return false;
  if ((await getHistory(kv, m.from)).some(h => h.id === m.id)) return false;          // delivered twice
  if (await paused(kv, m.from, env)) return false;                                   // the owner is in this chat and sees it himself
  const n = Number(await kv.get("img:" + m.from)) || 0;
  if (n >= 4) return false;
  await kv.put("img:" + m.from, String(n + 1), { expirationTtl: 3600 });
  return true;
}

// Download the guest's picture from 360dialog and have it read. Returns the chat line, or "" when it failed.
const mediaBase64 = async (m, env) => (await readGuestPhoto(m, env, true)) || null;
async function readGuestPhoto(m, env, raw) {
  try {
    const head = { "D360-API-KEY": env.D360_API_KEY };
    const meta = await fetch("https://waba-v2.360dialog.io/" + encodeURIComponent(m.media.id), { headers: head });
    if (!meta.ok) { await noteError(env, "photo: no media url, status " + meta.status); return ""; }
    const info = await meta.json();
    if (Number(info.file_size) > 4.5e6) { await noteError(env, "photo: too large " + info.file_size); return ""; }
    const u = new URL(String(info.url || "").replace(/\\/g, ""));
    const file = await fetch("https://waba-v2.360dialog.io" + u.pathname + u.search, { headers: head });
    if (!file.ok) { await noteError(env, "photo: download failed, status " + file.status); return ""; }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!bytes.length || bytes.length > 4.5e6) { await noteError(env, "photo: bad size " + bytes.length); return ""; }
    let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    if (raw) return { mime: m.media.mime, data: btoa(bin) };
    const seen = await readPhoto(env, btoa(bin), m.media.mime);
    if (!seen) { await noteError(env, "photo: not read for guest ..." + String(m.from).slice(-4) + ": " + claudeError()); return ""; }
    return "[the guest sent a " + (m.media.mime === "application/pdf" ? "file" : "photo") + ": " + seen + "]" + (m.media.caption ? "\n" + m.media.caption : "");
  } catch (e) {
    await noteError(env, "photo: " + String((e && e.message) || e).slice(0, 160));
    return "";
  }
}

// How a guest is named in an alert: the phone number, or the WhatsApp username when no number came.
const numberLine = m => isUserId(m.from) ? "الرقم: مش ظاهر، الزبون داخل باسم مستخدم" + (m.username ? " @" + m.username : "") + " (دور عليه بالاسم ده في واتساب الشغل)" : "الرقم: +" + m.from;
const chatLink = m => isUserId(m.from) ? "" : "\nhttps://wa.me/" + m.from;

async function noteError(env, text) {
  console.log("wa note", text);
  try { if (env.WA_KV) await env.WA_KV.put("err:" + Date.now(), String(text).slice(0, 500), { expirationTtl: DAY }); } catch {}
}

async function sendMedia(env, to, payload, wantStatus) {
  const r = await fetch(SEND_URL, {
    method: "POST",
    headers: { "D360-API-KEY": env.D360_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...(isUserId(to) ? { recipient: to } : { to }), ...payload })
  });
  if (!r.ok) await noteError(env, "media send " + r.status + " " + (await r.text()).slice(0, 300));
  return wantStatus ? (r.ok ? 200 : r.status) : r.ok;
}

async function getHistory(kv, num) {
  try { return JSON.parse((await kv.get("chat:" + num)) || "[]"); } catch { return []; }
}

async function addHistory(kv, num, item) {
  const h = await getHistory(kv, num);
  if (item.id && h.some(x => x.id === item.id)) return false;
  h.push(item);
  h.sort((a, b) => (a.ts || 0) - (b.ts || 0));
  // metadata: time of this write, who wrote last, the guest's last message time, and whether a follow-up
  // already went out since then. The follow-up sweep reads these from the key list without opening chats.
  const lastUser = h.reduce((n, x) => x.role === "user" ? Math.max(n, x.ts || 0) : n, 0);
  const meta = { t: Math.floor(Date.now() / 1000), r: h[h.length - 1].role, u: lastUser, f: h.some(x => x.fu && (x.ts || 0) >= lastUser) ? 1 : 0 };
  await kv.put("chat:" + num, JSON.stringify(h.slice(-KEEP)), { expirationTtl: 30 * DAY, metadata: meta });
  return true;
}

function lastUserId(history) {
  for (let i = history.length - 1; i >= 0; i--) if (history[i].role === "user") return history[i].id || "";
  return "";
}
