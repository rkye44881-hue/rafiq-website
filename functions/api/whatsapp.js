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
//   WA_PAUSE_HOURS     optional, default 12: Omar stays quiet in a chat this long after the owner writes in it
//   WA_MODEL           optional, default CLAUDE_MODEL, then claude-opus-5-5
//   WA_OWNER           optional, the owner's OTHER WhatsApp number (digits, e.g. 2010...); several numbers
//                      may be given, separated by commas. Each gets an alert
//                      for every booking request, and a report when he writes «تقرير» to the business number
//   WA_OWNER_TEMPLATE  optional, name of an approved utility template (Arabic, one body variable {{1}}),
//                      used for alerts when the owner has not written to the business number in the last 24 h
// Storage: a KV namespace bound as WA_KV (chat history, pauses, handed-over bookings).
// Without WA_KV Omar never answers (he could not see the owner's replies).
import { askOmar } from "../_lib/wa-ask.js";
import { parseWebhook, isSilent, isResume, splitBooking, splitMedia, CAR_PHOTOS, PINS, toMessages, sleep, digits } from "../_lib/wa.js";

const SEND_URL = "https://waba-v2.360dialog.io/messages";
const DAY = 86400;
const KEEP = 40;           // messages kept per chat
const WAIT_MS = 6000;      // wait a little so several quick messages get one answer

const ok = () => new Response("ok", { status: 200 });

export async function onRequestPost({ request, env, waitUntil }) {
  const secret = await webhookSecret(env);
  if (secret && request.headers.get("x-omar-secret") !== secret) {
    return new Response("forbidden", { status: 403 });
  }
  let body;
  try { body = await request.json(); } catch { return ok(); }
  // 360dialog wants a fast 200; the work continues in the background
  waitUntil(handle(body, env).catch(e => console.log("wa error", e && e.message)));
  return ok();
}

// GET: health check without secrets. With the X-Omar-Secret header and ?export=history|leads,
// returns the stored old chats or handed-over booking requests (for training Omar; names stay out).
export async function onRequestGet({ request, env }) {
  const head = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
  const url = new URL(request.url);
  if (url.searchParams.get("setup") === "1") return setupWebhook(env, head);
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

async function handle(body, env) {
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
    for (const h of items) if (!ids.has(h.id)) old.push({ id: h.id, role: h.role, text: h.text.slice(0, 2000), ts: h.ts });
    old.sort((a, b) => a.ts - b.ts);
    await kv.put("hist:" + guest, JSON.stringify(old.slice(-400)), { expirationTtl: 180 * DAY });
  }

  // 1) the owner wrote from his phone: remember it and keep Omar quiet in that chat
  for (const e of echoes) {
    if (!e.to) continue;
    if (isResume(e.text)) { await kv.delete("pause:" + e.to); continue; }
    if (e.text) await addHistory(kv, e.to, { role: "owner", text: e.text, ts: e.ts, id: e.id });
    const hours = Number(env.WA_PAUSE_HOURS) || 12;
    await kv.put("pause:" + e.to, String(Date.now()), { expirationTtl: Math.max(60, Math.round(hours * 3600)) });
  }

  // 2) voice notes, photos, locations...: Omar can't read them, the owner answers
  for (const m of other) {
    await addHistory(kv, m.from, { role: "user", text: `[${m.type || "media"} message]`, ts: m.ts, id: m.id });
  }

  // 3) text from a guest
  const latest = {};
  const owners = ownerNumbers(env);
  for (const m of incoming) {
    if (await kv.get("seen:" + m.id)) continue;            // WhatsApp can deliver the same event twice
    await kv.put("seen:" + m.id, "1", { expirationTtl: 3 * DAY });
    if (owners.includes(m.from)) {                          // the owner (or a second alert number) asks for the report
      if (/تقرير|report/i.test(m.text) && env.D360_API_KEY) await send(env, m.from, await buildReport(kv));
      continue;
    }
    await addHistory(kv, m.from, { role: "user", text: m.text, ts: m.ts, id: m.id, name: m.name });
    latest[m.from] = m;
  }
  for (const m of Object.values(latest)) {
    await kv.put("last:" + m.from, m.id, { expirationTtl: DAY });
    await maybeReply(m, env);
  }
}

async function maybeReply(m, env) {
  const kv = env.WA_KV;
  if (env.WA_ENABLED !== "1" || !env.D360_API_KEY || !env.ANTHROPIC_API_KEY) return;
  if (isSilent(m.from, env)) return;
  await sleep(WAIT_MS);
  if ((await kv.get("last:" + m.from)) !== m.id) return;   // a newer message came; that run answers
  if (await kv.get("pause:" + m.from)) return;             // the owner is handling this chat

  const history = await getHistory(kv, m.from);
  const messages = toMessages(history);
  if (!messages.length || messages[messages.length - 1].role !== "user") return;

  const reply = await askOmar(env, messages, m.name);
  if (!reply) return;
  const split = splitBooking(reply);
  const booking = split.booking;
  const { text, photos, pins } = splitMedia(split.text);
  if (!text) return;
  // last check: the owner may have answered while Claude was thinking
  if (await kv.get("pause:" + m.from)) return;
  if ((await kv.get("last:" + m.from)) !== m.id) return;

  const sent = await send(env, m.from, text);
  if (!sent) return;
  const base = siteBase(env);
  const extras = [];
  for (const k of photos) if (await sendMedia(env, m.from, { type: "image", image: { link: base + "/media/wa/" + CAR_PHOTOS[k].file, caption: CAR_PHOTOS[k].caption } })) extras.push("[sent photo: " + CAR_PHOTOS[k].caption + "]");
  for (const k of pins) { const p = PINS[k]; if (await sendMedia(env, m.from, { type: "location", location: { latitude: p.lat, longitude: p.lng, name: p.name, address: p.address } })) extras.push("[sent location: " + p.name + "]"); }
  await addHistory(kv, m.from, { role: "omar", text: [text, ...extras].join("\n"), ts: Math.floor(Date.now() / 1000) });
  if (booking) {
    // hand over: Omar steps back in this chat and the request is kept for the owner
    await kv.put("pause:" + m.from, "handover", { expirationTtl: DAY });
    await kv.put("lead:" + Date.now() + ":" + m.from, JSON.stringify({ from: m.from, name: m.name, request: booking }), { expirationTtl: 60 * DAY });
    await notifyOwner(env, "🔔 طلب حجز جديد من عمر\nالاسم: " + (m.name || "-") + "\nالرقم: +" + m.from + "\nالطلب: " + booking + "\nhttps://wa.me/" + m.from);
  }
}

// Alert / report to the owner's other WhatsApp number. Plain text works only if he wrote to the
// business number in the last 24 h (WhatsApp rule); otherwise an approved template is needed.
function ownerNumbers(env) {
  return [...new Set(String(env.WA_OWNER || "").split(/[,;\n]+/).map(digits)
    .map(n => /^01\d{9}$/.test(n) ? "2" + n : n)             // Egyptian local form 01x... -> 201x...
    .filter(Boolean))];
}

// WA_OWNER may hold several numbers separated by commas; each one gets the alert.
async function notifyOwner(env, text) {
  if (!env.D360_API_KEY) return false;
  let any = false;
  for (const to of ownerNumbers(env)) if (await notifyOne(env, to, text)) any = true;
  return any;
}

async function notifyOne(env, owner, text) {
  if (await send(env, owner, text)) return true;
  if (!env.WA_OWNER_TEMPLATE) return false;
  const param = text.replace(/\s*\n+\s*/g, " | ").slice(0, 1000);
  const r = await fetch(SEND_URL, {
    method: "POST",
    headers: { "D360-API-KEY": env.D360_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: owner, type: "template", template: {
      name: env.WA_OWNER_TEMPLATE, language: { code: "ar" },
      components: [{ type: "body", parameters: [{ type: "text", text: param }] }] } })
  });
  if (!r.ok) console.log("wa template error", r.status, (await r.text()).slice(0, 300));
  return r.ok;
}

// Last 24 h: how many guests wrote, and every booking request with name and number.
async function buildReport(kv) {
  const since = Date.now() - DAY * 1000;
  const leads = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: "lead:", cursor });
    for (const k of page.keys) {
      if (Number(k.name.split(":")[1]) < since) continue;
      try { leads.push(JSON.parse(await kv.get(k.name))); } catch {}
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  let guests = 0;
  cursor = undefined;
  do {
    const page = await kv.list({ prefix: "last:", cursor });
    guests += page.keys.length;
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  const lines = ["📋 تقرير عمر (آخر 24 ساعة)", "زباين كلموا: " + guests, "طلبات حجز جاهزة: " + leads.length];
  leads.forEach((l, i) => lines.push("", (i + 1) + ") " + (l.name || "-") + " +" + l.from, l.request));
  if (!leads.length) lines.push("", "مفيش طلبات حجز جديدة.");
  return lines.join("\n");
}

async function send(env, to, text) {
  const r = await fetch(SEND_URL, {
    method: "POST",
    headers: { "D360-API-KEY": env.D360_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, type: "text", text: { body: text.slice(0, 4000) } })
  });
  if (!r.ok) console.log("wa send error", r.status, (await r.text()).slice(0, 300));
  return r.ok;
}

function siteBase(env) {
  return String(env.WA_SITE || "https://cairovoyage.com").replace(/\/+$/, "");
}

async function sendMedia(env, to, payload) {
  const r = await fetch(SEND_URL, {
    method: "POST",
    headers: { "D360-API-KEY": env.D360_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, ...payload })
  });
  if (!r.ok) console.log("wa media error", r.status, (await r.text()).slice(0, 300));
  return r.ok;
}

async function getHistory(kv, num) {
  try { return JSON.parse((await kv.get("chat:" + num)) || "[]"); } catch { return []; }
}

async function addHistory(kv, num, item) {
  const h = await getHistory(kv, num);
  if (item.id && h.some(x => x.id === item.id)) return;
  h.push(item);
  h.sort((a, b) => (a.ts || 0) - (b.ts || 0));
  await kv.put("chat:" + num, JSON.stringify(h.slice(-KEEP)), { expirationTtl: 30 * DAY });
}
