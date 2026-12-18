// POST /api/whatsapp — Omar answers guests on the Cairo Voyage WhatsApp Business number.
// 360dialog (official WhatsApp partner, "coexistence" mode) sends every WhatsApp event here;
// the owner keeps using the WhatsApp Business app on his phone at the same time.
//
// Settings in Cloudflare Pages (Settings > Variables and Secrets), nothing secret in the repo:
//   ANTHROPIC_API_KEY  already there for the website chat
//   D360_API_KEY       360dialog API key of the number (secret)
//   WA_WEBHOOK_SECRET  long random text; 360dialog sends it back in the X-Omar-Secret header (secret)
//   WA_ENABLED=1       Omar only answers when this is 1 (otherwise he reads and stores, but stays quiet)
//   WA_SILENT          optional numbers Omar must never answer, e.g. "971501234567, 447700900123"
//   WA_SKIP_PREFIXES   optional, default "20" (no replies to Egyptian numbers; owner's rule)
//   WA_PAUSE_HOURS     optional, default 12: Omar stays quiet in a chat this long after the owner writes in it
//   WA_MODEL           optional, default CLAUDE_MODEL, then claude-opus-5-5
// Storage: a KV namespace bound as WA_KV (chat history, pauses, handed-over bookings).
// Without WA_KV Omar never answers (he could not see the owner's replies).
import Anthropic from "@anthropic-ai/sdk";
import { systemPrompt } from "../_lib/knowledge.js";
import { guideExcerpts } from "../_lib/guide-search.js";
import { cairoNow, asksWeather, cairoWeather } from "../_lib/live.js";
import { parseWebhook, isSilent, isResume, splitBooking, toMessages, WHATSAPP_NOTE, sleep } from "../_lib/wa.js";

const SEND_URL = "https://waba-v2.360dialog.io/messages";
const DAY = 86400;
const KEEP = 40;           // messages kept per chat
const WAIT_MS = 6000;      // wait a little so several quick messages get one answer

const ok = () => new Response("ok", { status: 200 });

export async function onRequestPost({ request, env, waitUntil }) {
  if (env.WA_WEBHOOK_SECRET && request.headers.get("x-omar-secret") !== env.WA_WEBHOOK_SECRET) {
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
  const what = new URL(request.url).searchParams.get("export");
  if (!what) return new Response(JSON.stringify({
    enabled: env.WA_ENABLED === "1", kv: !!env.WA_KV, key360: !!env.D360_API_KEY, claude: !!env.ANTHROPIC_API_KEY
  }), { headers: head });
  if (!env.WA_KV || !env.WA_WEBHOOK_SECRET || request.headers.get("x-omar-secret") !== env.WA_WEBHOOK_SECRET) {
    return new Response("forbidden", { status: 403 });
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
  for (const m of incoming) {
    if (await kv.get("seen:" + m.id)) continue;            // WhatsApp can deliver the same event twice
    await kv.put("seen:" + m.id, "1", { expirationTtl: 3 * DAY });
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

  const lastText = messages[messages.length - 1].content;
  const asked = messages.filter(x => x.role === "user").slice(-2).map(x => x.content).join("\n");
  const found = guideExcerpts(asked, "en");
  let live = "Cairo local date and time now: " + cairoNow() + ".";
  if (asksWeather(lastText)) { const w = await cairoWeather(); live += "\n" + (w || "Live weather is not available right now."); }
  if (m.name) live += "\nThe guest's WhatsApp name: " + m.name.slice(0, 60) + ".";
  const extra = [{ type: "text", text: "<live_info>\n" + live + "\n</live_info>" }];
  if (found) extra.push({ type: "text", text: "<guide_excerpts>\n" + found + "\n</guide_excerpts>" });
  messages[messages.length - 1] = { role: "user", content: [{ type: "text", text: lastText }, ...extra] };

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 20e3 });
  const model = env.WA_MODEL || env.CLAUDE_MODEL || "claude-opus-5-5";
  const fallback = /haiku/.test(model) ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" };
  const today = new Date().toISOString().slice(0, 10);
  let reply;
  try {
    const res = await client.beta.messages.create({
      model, max_tokens: 1500, output_config: { effort: "low" }, ...fallback,
      system: [
        { type: "text", text: systemPrompt(today), cache_control: { type: "ephemeral" } },
        { type: "text", text: WHATSAPP_NOTE }
      ],
      messages
    });
    if (res.stop_reason === "refusal") return;
    reply = res.content.filter(b => b.type === "text").map(b => b.text).join("").trim();
  } catch (e) {
    console.log("wa claude error", e && e.status, e && e.message);
    return;                                                 // stay quiet; the owner sees the message anyway
  }
  const { text, booking } = splitBooking(reply);
  if (!text) return;
  // last check: the owner may have answered while Claude was thinking
  if (await kv.get("pause:" + m.from)) return;
  if ((await kv.get("last:" + m.from)) !== m.id) return;

  const sent = await send(env, m.from, text);
  if (!sent) return;
  await addHistory(kv, m.from, { role: "omar", text, ts: Math.floor(Date.now() / 1000) });
  if (booking) {
    // hand over: Omar steps back in this chat and the request is kept for the owner
    await kv.put("pause:" + m.from, "handover", { expirationTtl: DAY });
    await kv.put("lead:" + Date.now() + ":" + m.from, JSON.stringify({ from: m.from, name: m.name, request: booking }), { expirationTtl: 60 * DAY });
  }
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
