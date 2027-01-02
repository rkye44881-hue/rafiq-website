// /api/meta — Omar answers guests in Instagram direct messages (and Facebook Messenger later).
// Meta sends every message of the Instagram account here. This file never touches the WhatsApp number
// or 360dialog settings; it only uses the WhatsApp alert to tell the owner about a booking.
//
// Settings in Cloudflare Pages (Settings > Variables and Secrets), nothing secret in the repo:
//   META_ENABLED=1      Omar only answers when this is 1 (otherwise he reads and stores, but stays quiet)
//   META_VERIFY_TOKEN   any long text; the same text is typed in the Meta app when the webhook is added
//   META_APP_SECRET     the Meta app's secret (secret). Every webhook is signed with it; unsigned ones are refused.
//                       Several secrets may be given, separated by commas (Instagram app + Facebook app)
//   IG_TOKEN            access token for the Instagram business account (secret). New Meta apps ("unified login")
//                       give a system-user token that never expires and is used on graph.facebook.com (the default here)
//   IG_GRAPH            optional. Set to https://graph.instagram.com/v25.0 only for an older app with "Instagram login";
//                       its 60-day token is then renewed here weekly
//   FB_PAGE_TOKEN       optional, Facebook Page access token (secret) for Messenger
//   META_PAUSE_MINUTES  optional, default 30: Omar stays quiet in a chat this long after the owner writes in it
//   META_MAX_PER_GUEST  optional, default 40: Omar's answers to one guest per day
// The daily ceiling for all guests is shared with WhatsApp (WA_MAX_PER_DAY, default 300).
// Storage: the same KV namespace (WA_KV), under keys that start with "m" so the WhatsApp code never reads them:
//   mchat:<ig|fb>:<guest id>   chat history      mpause:…  owner answered himself      mhanded:…  request passed to the owner
import { askOmar, claudeError } from "../_lib/wa-ask.js";
import { notifyOwner } from "./whatsapp.js";
import { isResume, splitBooking, splitTrip, splitMedia, CAR_PHOTOS, PINS, toMessages, sleep } from "../_lib/wa.js";

const FB_GRAPH = "https://graph.facebook.com/v25.0";
const graph = (env, ch) => ch === "ig" ? String(env.IG_GRAPH || FB_GRAPH).replace(/\/+$/, "") : FB_GRAPH;
const CHANNEL = { ig: "Instagram", fb: "Facebook Messenger" };
const CHANNEL_AR = { ig: "انستجرام", fb: "ماسنجر فيسبوك" };
const DAY = 86400, KEEP = 100, WAIT_MS = 6000;
const enc = new TextEncoder();
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

// GET: Meta's one-time check when the webhook is added (it must get its "challenge" text back),
// otherwise a health line without secrets.
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  if (q.get("hub.mode") === "subscribe") {
    const okToken = env.META_VERIFY_TOKEN && q.get("hub.verify_token") === env.META_VERIFY_TOKEN;
    return new Response(okToken ? String(q.get("hub.challenge") || "") : "forbidden", { status: okToken ? 200 : 403 });
  }
  if (env.META_DIAG === "1" && q.get("diag")) return json(await diagnose(env, q));
  if (env.META_DIAG === "1" && q.get("oauthstart")) return json(await oauthStart(env, q, new URL(request.url).origin));
  if (q.get("state") && (q.get("code") || q.get("error"))) return oauthBack(env, q, new URL(request.url).origin);
  return json({ enabled: env.META_ENABLED === "1", kv: !!env.WA_KV, secret: !!env.META_APP_SECRET, instagram: !!env.IG_TOKEN, messenger: !!env.FB_PAGE_TOKEN, claude: !!env.ANTHROPIC_API_KEY });
}

// Page route for Instagram messages (the older "Facebook login" setup): the owner signs in with Facebook once,
// Meta sends him back here with a one-time code, and this function turns it into the Page's own token and keeps
// it in KV (meta:page). No token is ever shown on a screen or put in a link.
//   ?oauthstart=1&app=<app id>&config=<login configuration id>&ig=<instagram account id>   (only while META_DIAG=1)
async function oauthStart(env, q, origin) {
  const num = k => String(q.get(k) || "").replace(/\D/g, "");
  const app = num("app"), config = num("config"), ig = num("ig"), pg = num("page");
  if (!env.WA_KV || !app || !ig) return { error: "kv, app or ig missing" };
  const state = crypto.randomUUID().replace(/-/g, "");
  await env.WA_KV.put("moauth:" + state, JSON.stringify({ app, ig, pg }), { expirationTtl: 900 });
  const redirect = origin + "/api/meta";
  const scope = "pages_show_list,pages_manage_metadata,pages_read_engagement,pages_messaging,instagram_basic,instagram_manage_messages,business_management";
  return { redirect, url: "https://www.facebook.com/v25.0/dialog/oauth?client_id=" + app + (config ? "&config_id=" + config : "&scope=" + scope) + "&response_type=code&redirect_uri=" + encodeURIComponent(redirect) + "&state=" + state };
}
async function oauthBack(env, q, origin) {
  const page = (ok, line) => new Response("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><body style='font-family:sans-serif;direction:rtl;text-align:center;padding:3em 1em'><h2>" + (ok ? "تم الربط ✅" : "الربط ما تمش") + "</h2><p>" + line + "</p>", { status: ok ? 200 : 400, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  const kv = env.WA_KV, state = String(q.get("state") || "").replace(/[^a-f0-9]/g, "");
  const saved = kv && state ? await kv.get("moauth:" + state) : null;
  if (!saved) return page(false, "الرابط قديم. اطلب رابط جديد.");
  await kv.delete("moauth:" + state);
  if (!q.get("code")) return page(false, "الموافقة اتلغت.");
  const { app, ig, pg } = JSON.parse(saved);
  const secret = String(env.META_APP_SECRET || "").split(",")[0].trim();
  const get = async url => { const r = await fetch(url); const j = await r.json().catch(() => ({})); return { ok: r.ok, j }; };
  const fail = async (step, j) => { await note(env, "oauth " + step + ": " + JSON.stringify((j && j.error) || j).slice(0, 300)); return page(false, "وقفت عند: " + step); };
  const a = await get(FB_GRAPH + "/oauth/access_token?client_id=" + app + "&client_secret=" + encodeURIComponent(secret) + "&redirect_uri=" + encodeURIComponent(origin + "/api/meta") + "&code=" + encodeURIComponent(q.get("code")));
  if (!a.j.access_token) return fail("code", a.j);
  const b = await get(FB_GRAPH + "/oauth/access_token?grant_type=fb_exchange_token&client_id=" + app + "&client_secret=" + encodeURIComponent(secret) + "&fb_exchange_token=" + encodeURIComponent(a.j.access_token));
  const user = b.j.access_token || a.j.access_token;
  const c = await get(FB_GRAPH + "/me/accounts?fields=id,name,access_token,instagram_business_account&limit=100&access_token=" + encodeURIComponent(user));
  let found = ((c.j && c.j.data) || []).find(p => p.instagram_business_account && String(p.instagram_business_account.id) === ig && p.access_token);
  // a Page that sits in a business portfolio is often missing from /me/accounts: ask for it by its id
  if (!found && pg) {
    const d = await get(FB_GRAPH + "/" + pg + "?fields=id,name,access_token,instagram_business_account&access_token=" + encodeURIComponent(user));
    if (d.j && d.j.access_token && d.j.instagram_business_account && String(d.j.instagram_business_account.id) === ig) found = d.j;
    else await note(env, "oauth page " + pg + ": " + JSON.stringify(d.j && (d.j.error || { id: d.j.id, name: d.j.name, token: !!d.j.access_token, ig: d.j.instagram_business_account })).slice(0, 300));
  }
  if (!found) { await note(env, "oauth pages: " + JSON.stringify(((c.j && c.j.data) || []).map(p => ({ id: p.id, name: p.name, ig: p.instagram_business_account && p.instagram_business_account.id }))).slice(0, 300) + " " + JSON.stringify(c.j && c.j.error || "").slice(0, 150)); return page(false, "ملقتش الصفحة المربوطة بحساب الانستجرام."); }
  await kv.put("meta:page", JSON.stringify({ id: found.id, name: found.name, ig, token: found.access_token, long: !!b.j.access_token, at: new Date().toISOString() }));
  const sub = await fetch(FB_GRAPH + "/" + found.id + "/subscribed_apps?subscribed_fields=messages", { method: "POST", headers: { authorization: "Bearer " + found.access_token } });
  if (!sub.ok) return fail("subscribe", await sub.json().catch(() => ({})));
  return page(true, "عمر اتربط بصفحة «" + String(found.name).replace(/[<>&]/g, "") + "». تقدر تقفل الصفحة دي.");
}
async function pageRoute(env) {
  try { const v = env.WA_KV && (await env.WA_KV.get("meta:page")); return v ? JSON.parse(v) : null; } catch { return null; }
}

// Setup help, only while META_DIAG=1 is set: asks Meta what it knows about our Instagram account and token.
// Never returns the token; message texts are not returned either, only counts and Meta's error lines.
// ?diag=1&ig=<instagram account id>   add &sub=1 to (re)subscribe the account to the "messages" webhook.
async function diagnose(env, q) {
  const token = env.IG_TOKEN, ig = String(q.get("ig") || "").replace(/\D/g, ""), base = graph(env, "ig");
  if (!token || !ig) return { error: "IG_TOKEN or ig id missing" };
  const call = async (path, method = "GET") => {
    try {
      const r = await fetch(base + path, { method, headers: { authorization: "Bearer " + token } });
      const j = await r.json().catch(() => ({}));
      return { status: r.status, ...(j.error ? { error: { message: j.error.message, code: j.error.code, sub: j.error.error_subcode, type: j.error.type } } : { body: j }) };
    } catch (e) { return { failed: String((e && e.message) || e) }; }
  };
  const out = { base };
  const count = async path => { const c = await call(path); return c.body ? { status: c.status, count: (c.body.data || []).length } : c; };
  const dbg = await call("/debug_token?input_token=" + encodeURIComponent(token));
  const d = dbg.body && dbg.body.data;
  out.token = d ? { type: d.type, app_id: d.app_id, valid: d.is_valid, expires: d.expires_at, scopes: d.scopes, granular: d.granular_scopes } : dbg;
  out.account = await call("/" + ig + "?fields=id,username,name");
  if (q.get("sub") === "1") out.subscribe = await call("/" + ig + "/subscribed_apps?subscribed_fields=messages", "POST");
  out.subscribed = await call("/" + ig + "/subscribed_apps");
  const conv = await call("/" + ig + "/conversations?platform=instagram&limit=5");
  out.conversations = conv.body ? { status: conv.status, count: (conv.body.data || []).length } : conv;
  const me = await call("/me?fields=id,name");
  out.me = me;
  const pages = await call("/me/accounts?fields=id,name,instagram_business_account&limit=10");
  out.pages = pages.body ? { status: pages.status, list: (pages.body.data || []).map(p => ({ id: p.id, name: p.name, ig: p.instagram_business_account && p.instagram_business_account.id })) } : pages;
  out.conversationsAll = await count("/" + ig + "/conversations?limit=5");
  out.assigned = await call("/me/assigned_instagram_accounts?fields=id,username");
  out.business = await call("/me?fields=client_business_id");
  // a send to a recipient that cannot exist: nothing is delivered, the error code tells whether messaging is open to this token
  if (q.get("send") === "1") {
    try {
      const r = await fetch(base + "/" + ig + "/messages", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify({ recipient: { id: "1" }, message: { text: "." } }) });
      const j = await r.json().catch(() => ({}));
      out.sendProbe = { status: r.status, error: j.error && { message: j.error.message, code: j.error.code, sub: j.error.error_subcode } };
    } catch (e) { out.sendProbe = { failed: String((e && e.message) || e) }; }
  }
  const pr = await pageRoute(env);
  if (pr) {
    const pcall = async (path, method = "GET") => { try { const r = await fetch(FB_GRAPH + path, { method, headers: { authorization: "Bearer " + pr.token } }); const j = await r.json().catch(() => ({})); return { status: r.status, ...(j.error ? { error: { message: j.error.message, code: j.error.code, sub: j.error.error_subcode } } : { body: j }) }; } catch (e) { return { failed: String((e && e.message) || e) }; } };
    const pc = await pcall("/" + pr.id + "/conversations?platform=instagram&limit=5");
    out.page = { id: pr.id, name: pr.name, long: pr.long, at: pr.at, conversations: pc.body ? { status: pc.status, count: (pc.body.data || []).length } : pc, subscribed: await pcall("/" + pr.id + "/subscribed_apps") };
    if (q.get("sub") === "1") out.page.subscribe = await pcall("/" + pr.id + "/subscribed_apps?subscribed_fields=messages", "POST");
  } else out.page = null;
  try { out.inbound = env.WA_KV ? JSON.parse((await env.WA_KV.get("mdiag:in")) || "[]") : "no kv"; } catch { out.inbound = "unreadable"; }
  return out;
}

// last 15 webhook deliveries (time + shape only, never text), kept one day, only while META_DIAG=1
async function recordIn(env, shape) {
  try {
    if (!env.WA_KV) return;
    const list = JSON.parse((await env.WA_KV.get("mdiag:in")) || "[]");
    list.push({ t: new Date().toISOString(), shape: String(shape).slice(0, 300) });
    await env.WA_KV.put("mdiag:in", JSON.stringify(list.slice(-15)), { expirationTtl: DAY });
  } catch {}
}

export async function onRequestPost({ request, env, waitUntil }) {
  const raw = await request.text();
  if (!(await signed(env, raw, request.headers.get("x-hub-signature-256")))) {
    if (env.META_DIAG === "1") waitUntil(recordIn(env, "unsigned"));
    return new Response("forbidden", { status: 403 });
  }
  let body;
  try { body = JSON.parse(raw); } catch { return new Response("ok"); }
  if (env.META_DIAG === "1") waitUntil(recordIn(env, String(body.object) + " " + (body.entry || []).map(e => Object.keys(e).filter(k => k !== "id" && k !== "time").map(k => k + (Array.isArray(e[k]) ? "[" + e[k].map(x => x && typeof x === "object" ? (x.field || Object.keys(x).filter(y => !["sender", "recipient", "timestamp"].includes(y)).join("/")) : "").join(",") + "]" : "")).join("+")).join(" | ")));
  // shape only, no message text: shows in the live log which kind of event Meta sent
  console.log("meta in", body.object, (body.entry || []).map(e => Object.keys(e).filter(k => k !== "id" && k !== "time").join("+") + ((e.changes || []).map(c => ":" + c.field).join(""))).join(","));
  // Meta wants a fast 200; the work continues in the background
  waitUntil(handle(body, env).catch(e => note(env, "handle: " + String((e && e.message) || e))));
  return new Response("ok");
}

// Meta signs the exact body with the app secret (HMAC-SHA256, header "sha256=<hex>").
export async function signed(env, raw, header) {
  const got = String(header || "").replace(/^sha256=/, "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(got)) return false;
  for (const secret of String(env.META_APP_SECRET || "").split(",").map(s => s.trim()).filter(Boolean)) {
    const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const mac = [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(raw)))].map(b => b.toString(16).padStart(2, "0")).join("");
    let diff = 0;
    for (let i = 0; i < 64; i++) diff |= mac.charCodeAt(i) ^ got.charCodeAt(i);
    if (!diff) return true;
  }
  return false;
}

// What we need out of Meta's webhook (Instagram and Messenger share the shape).
// incoming: guest text; other: guest messages without text (photo, voice, story reply...);
// echoes: messages sent from our own account (the owner in the app, or Omar himself).
export function parseMeta(body) {
  const ch = body && body.object === "instagram" ? "ig" : body && body.object === "page" ? "fb" : "";
  const out = { ch, incoming: [], other: [], echoes: [] };
  if (!ch) return out;
  for (const entry of body.entry || []) {
    const me = String(entry.id || "");
    // Meta has two shapes for the same message: entry.messaging[] and entry.changes[] with field "messages"
    const events = [...(entry.messaging || []), ...(entry.changes || []).filter(c => c && c.field === "messages" && c.value).map(c => c.value)];
    for (const ev of events) {
      const msg = ev.message, from = String((ev.sender && ev.sender.id) || ""), to = String((ev.recipient && ev.recipient.id) || "");
      if (!msg || !msg.mid || msg.is_deleted) continue;
      const ts = Math.floor((Number(ev.timestamp) || Date.now()) / (Number(ev.timestamp) > 1e11 ? 1000 : 1));
      const text = String(msg.text || "").trim();
      if (msg.is_echo || (me && from === me)) { if (to) out.echoes.push({ id: msg.mid, guest: ch + ":" + to, text, ts, me }); continue; }
      if (!from) continue;
      (text ? out.incoming : out.other).push({ id: msg.mid, from: ch + ":" + from, text, ts, me, ch });
    }
  }
  return out;
}

async function handle(body, env) {
  const kv = env.WA_KV;
  if (!kv) return;
  const { ch, incoming, other, echoes } = parseMeta(body);
  if (!ch) return;

  // 1) a message from our own account. Omar's own answers come back as echoes too: those are already in the
  //    chat (same id or same words). Anything else was written by the owner in the app: Omar goes quiet there.
  for (const e of echoes) {
    let h = await getHistory(kv, e.guest);
    const ours = x => x.role === "omar" && (x.id === e.id || (e.text && String(x.text || "").includes(e.text)));
    if (await kv.get("msent:" + e.id)) continue;
    if (!h.some(ours)) { await sleep(4000); h = await getHistory(kv, e.guest); }   // Omar's send may still be on its way into the chat
    if (h.some(ours) || h.some(x => x.id === e.id) || (await kv.get("msent:" + e.id))) continue;
    if (!e.text && h.some(x => x.role === "omar" && e.ts - x.ts < 120 && e.ts >= x.ts - 120)) continue;   // a wordless echo right around Omar's own answer is his photo
    if (isResume(e.text)) { await kv.delete("mpause:" + e.guest); continue; }
    if (e.text) await addHistory(kv, e.guest, { role: "owner", text: e.text, ts: e.ts, id: e.id });
    await kv.put("mpause:" + e.guest, String(Date.now()), { expirationTtl: Math.max(60, pauseMinutes(env) * 60) });
  }

  // 2) photos, voice notes, story replies: Omar can't read them here, the owner sees them in the app
  for (const m of other) await addHistory(kv, m.from, { role: "user", text: "[the guest sent something that is not text (a voice note, photo, video or story reply) and you cannot open it here; do not guess which kind it was; say you cannot open voice notes or attachments here and ask them to write it, or send it on WhatsApp]", ts: m.ts, id: m.id });

  // 3) text from a guest
  const latest = {};
  for (const m of incoming) {
    if (await addHistory(kv, m.from, { role: "user", text: m.text.slice(0, 2000), ts: m.ts, id: m.id })) latest[m.from] = m;
  }
  for (const m of Object.values(latest)) await maybeReply(m, env);
}

const pauseMinutes = env => Math.round(Number(env.META_PAUSE_MINUTES) || 30);
const paused = async (kv, guest) => !!(await kv.get("mpause:" + guest));

async function maybeReply(m, env) {
  const kv = env.WA_KV, ch = m.ch;
  const token = await channelToken(env, ch);
  if (env.META_ENABLED !== "1" || !token || !env.ANTHROPIC_API_KEY) return;
  await sleep(WAIT_MS);                                     // several quick messages get one answer
  let history = await getHistory(kv, m.from);
  if (lastUserId(history) !== m.id) return;                 // a newer message came; that run answers
  if (await paused(kv, m.from)) return;                     // the owner is handling this chat
  const messages = toMessages(history);
  if (!messages.length || messages[messages.length - 1].role !== "user") return;

  // the guest's name, asked from Meta once per chat
  let name = (history.find(x => x.name) || {}).name || "";
  if (!name) {
    name = await guestName(env, ch, token, m.from.slice(3));
    if (name) { const first = history.find(x => x.id === m.id); if (first) { first.name = name; await putHistory(kv, m.from, history); } }
  }
  if (!(await underCaps(env, m, history, name))) return;

  const handed = await kv.get("mhanded:" + m.from);
  let reply = await askOmar(env, messages, name, handed, "", CHANNEL[ch]);
  if (!reply) { await sleep(1500); reply = await askOmar(env, toMessages(history), name, handed, "", CHANNEL[ch]); }
  if (!reply) { await note(env, "no answer for " + CHANNEL[ch] + " guest: " + claudeError()); return; }

  const who = "الاسم: " + (name || "-") + "\nالزبون ده بيكلمنا على " + CHANNEL_AR[ch] + " (مش واتساب)";
  const how = "\n\nرد عليه من تطبيق " + CHANNEL_AR[ch] + " نفسه. أول ما تكتب له هناك عمر يسكت معاه " + pauseMinutes(env) + " دقيقة.";
  const trip = splitTrip(reply);
  if (trip) {                                               // a guest on a running trip: Omar stays silent, the owner is told
    if (await kv.get("malerted:trip:" + m.from)) return;
    await kv.put("malerted:trip:" + m.from, "1", { expirationTtl: 180 });
    await notifyOwner(env, "🚨 زبون في رحلة شغالة بيكلمك دلوقتي (عمر ما ردش عليه)\n" + who + "\nعايز إيه: " + trip.slice(0, 300) + "\nرسالته: " + m.text.slice(0, 300) + how);
    return;
  }
  const split = splitBooking(reply);
  const { text, photos, pins } = splitMedia(split.text);
  if (!text) { await note(env, "reply had no text: " + reply.slice(0, 200)); return; }
  // last check: the owner may have answered, or the guest written again, while Claude was thinking
  if (await paused(kv, m.from)) return;
  if (lastUserId(await getHistory(kv, m.from)) !== m.id) return;

  const ids = await sendText(env, ch, token, m, text);
  if (!ids) return;
  const extras = [];
  for (const k of photos) {
    await sleep(1200);
    const id = await sendRaw(env, ch, token, m, { attachment: { type: "image", payload: { url: siteBase(env) + "/media/wa/" + CAR_PHOTOS[k].file } } });
    if (id) extras.push("[sent photo: " + CAR_PHOTOS[k].caption + "]"); else await note(env, "photo not sent: " + k);
  }
  for (const k of pins) { const p = PINS[k]; if (await sendText(env, ch, token, m, p.name + "\n" + p.address)) extras.push("[sent meeting point: " + p.name + "]"); }
  await addHistory(kv, m.from, { role: "omar", text: [text, ...extras].join("\n"), ts: Math.floor(Date.now() / 1000), id: ids[ids.length - 1] });

  if (split.booking) {
    const booking = split.booking;
    await kv.put("mhanded:" + m.from, booking.slice(0, 600), { expirationTtl: DAY });
    const urgent = /^\s*طوارئ/.test(booking), sure = /^\s*حجز مؤكد/.test(booking);
    const akey = "malerted:" + (urgent ? "sos:" : sure ? "ok:" : "") + m.from;   // one alert per guest every 10 minutes
    if (await kv.get(akey)) return;
    await kv.put(akey, "1", { expirationTtl: urgent ? 60 : 600 });
    await notifyOwner(env, (urgent ? "🚨 طوارئ: زبون محتاجك حالا (من عمر)" : sure ? "✅ حجز جديد مؤكد 100% (من عمر)" : "🔔 زبون محتاجك (من عمر)") + "\n" + who + "\nالطلب: " + booking + how);
  }
}

// The same daily ceiling as WhatsApp (one counter for every channel), and one per guest counted from the chat.
const cairoDay = (ms = Date.now()) => new Date(ms + 2 * 3600e3).toISOString().slice(0, 10);
async function underCaps(env, m, history, name) {
  const kv = env.WA_KV, day = cairoDay(), key = "cnt:day:" + day;
  const used = Number(await kv.get(key)) || 0;
  if (used >= (Number(env.WA_MAX_PER_DAY) || 300)) return false;      // the WhatsApp side tells the owner about this one
  const dayStart = Math.floor(Date.parse(day + "T00:00:00+02:00") / 1000), max = Number(env.META_MAX_PER_GUEST) || 40;
  if (history.filter(h => h.role === "omar" && (h.ts || 0) >= dayStart).length >= max) {
    if (!(await kv.get("mpause:" + m.from))) {
      await kv.put("mpause:" + m.from, "cap", { expirationTtl: DAY });
      await notifyOwner(env, "⚠️ زبون على " + CHANNEL_AR[m.ch] + " كتب كتير أوي النهارده وعمر وقف معاه (" + max + " رد).\nالاسم: " + (name || "-") + "\nلو زبون جد رد عليه من تطبيق " + CHANNEL_AR[m.ch] + ".");
    }
    return false;
  }
  await kv.put(key, String(used + 1), { expirationTtl: 2 * DAY });
  return true;
}

// A system-user token (new Meta apps) never expires and is used as it is. Only an older "Instagram login" app
// (IG_GRAPH on graph.instagram.com) has a 60-day token: that one is exchanged weekly and kept in KV.
async function channelToken(env, ch) {
  if (ch === "fb") return env.FB_PAGE_TOKEN || "";
  // Page route: the Page's own token (kept by the one-time Facebook sign-in) answers Instagram messages
  const pr = await pageRoute(env);
  if (pr && pr.token) return pr.token;
  const base = env.IG_TOKEN || "";
  if (!base || !/graph\.instagram\.com/.test(graph(env, "ig"))) return base;
  const kv = env.WA_KV, tag = base.slice(-8);
  const kept = await kv.get("meta:igtoken:" + tag);
  const token = kept || base;
  if (!(await kv.get("meta:igfresh:" + tag))) {
    await kv.put("meta:igfresh:" + tag, "1", { expirationTtl: 7 * DAY });
    try {
      const r = await fetch("https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=" + encodeURIComponent(token));
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.access_token) { await kv.put("meta:igtoken:" + tag, j.access_token, { expirationTtl: 55 * DAY }); return j.access_token; }
      await note(env, "instagram token not renewed: " + r.status + " " + JSON.stringify(j).slice(0, 200));
    } catch (e) { await note(env, "instagram token renew failed: " + (e && e.message)); }
  }
  return token;
}

async function guestName(env, ch, token, id) {
  try {
    const url = graph(env, ch) + "/" + encodeURIComponent(id) + "?fields=" + (ch === "ig" ? "name,username" : "first_name,last_name");
    const r = await fetch(url, { headers: { authorization: "Bearer " + token } });
    if (!r.ok) return "";
    const j = await r.json();
    return String(ch === "ig" ? (j.name || j.username || "") : [j.first_name, j.last_name].filter(Boolean).join(" ")).replace(/\s+/g, " ").trim().slice(0, 60);
  } catch { return ""; }
}

// Instagram takes at most 1,000 bytes of text in one message: a longer answer goes out in pieces,
// cut at a line break or a space. Returns the ids of the sent pieces, or null if the first one failed.
export function pieces(text, maxBytes = 900) {
  const out = [];
  let rest = String(text || "").trim();
  while (rest && enc.encode(rest).length > maxBytes) {
    let end = rest.length;
    while (enc.encode(rest.slice(0, end)).length > maxBytes) end = Math.floor(end * 0.9);
    const cut = Math.max(rest.lastIndexOf("\n", end), rest.lastIndexOf(" ", end));
    const at = cut > end * 0.5 ? cut : end;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (rest) out.push(rest);
  return out;
}

async function sendText(env, ch, token, m, text) {
  const ids = [];
  for (const part of pieces(text)) {
    const id = await sendRaw(env, ch, token, m, { text: part });
    if (!id) return ids.length ? ids : null;
    ids.push(id);
  }
  return ids.length ? ids : null;
}

async function sendRaw(env, ch, token, m, message) {
  const guest = m.from.slice(3);
  // a Page token (Messenger, or Instagram through its Page) sends from "me"; a unified-login token names the Instagram account
  const viaPage = ch === "fb" || token !== (env.IG_TOKEN || "");
  const url = (viaPage ? FB_GRAPH : graph(env, ch)) + "/" + (viaPage ? "me" : (m.me || "me")) + "/messages";
  const body = { recipient: { id: guest }, message, ...(ch === "fb" ? { messaging_type: "RESPONSE" } : {}) };
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + token }, body: JSON.stringify(body) });
    if (!r.ok) { console.log("meta send error", r.status, (await r.text()).slice(0, 300)); return ""; }
    const j = await r.json().catch(() => ({}));
    const id = String(j.message_id || "");
    // remember every id Omar sent: its echo (a photo has no words to match) must not look like the owner writing
    if (id && env.WA_KV) { try { await env.WA_KV.put("msent:" + id, "1", { expirationTtl: 900 }); } catch {} }
    return id || "sent";
  } catch (e) { console.log("meta send failed", e && e.message); return ""; }
}

const siteBase = env => String(env.WA_SITE || "https://cairovoyage.com").replace(/\/+$/, "");

async function note(env, text) {
  console.log("meta note", text);
  try { if (env.WA_KV) await env.WA_KV.put("err:" + Date.now(), ("meta: " + text).slice(0, 500), { expirationTtl: DAY }); } catch {}
}

async function getHistory(kv, guest) {
  try { return JSON.parse((await kv.get("mchat:" + guest)) || "[]"); } catch { return []; }
}
async function putHistory(kv, guest, h) {
  await kv.put("mchat:" + guest, JSON.stringify(h.slice(-KEEP)), { expirationTtl: 30 * DAY, metadata: { t: Math.floor(Date.now() / 1000), r: h[h.length - 1].role } });
}
async function addHistory(kv, guest, item) {
  const h = await getHistory(kv, guest);
  if (item.id && h.some(x => x.id === item.id)) return false;
  h.push(item);
  h.sort((a, b) => (a.ts || 0) - (b.ts || 0));
  await putHistory(kv, guest, h);
  return true;
}
function lastUserId(history) {
  for (let i = history.length - 1; i >= 0; i--) if (history[i].role === "user") return history[i].id || "";
  return "";
}
