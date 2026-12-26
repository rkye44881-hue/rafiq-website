// POST /api/chat — the website assistant (Claude).
// The API key lives only in Cloudflare Pages settings (ANTHROPIC_API_KEY, encrypted);
// it is never in the repository or sent to the browser.
// Optional settings: CLAUDE_MODEL (default claude-opus-5-5), CHAT_DISABLED=1 to switch the assistant off
// (the chat box then falls back to plain WhatsApp, as before).
import Anthropic from "@anthropic-ai/sdk";
import { systemPrompt } from "../_lib/knowledge.js";
import { guideExcerpts } from "../_lib/guide-search.js";
import { cairoNow, asksWeather, cairoWeather } from "../_lib/live.js";

const LANGS = { ar: "Arabic", en: "English", fr: "French", de: "German", it: "Italian" };
const MAX_TURNS = 12;        // only the last 12 messages are sent to Claude
const MAX_CHARS = 700;       // per guest message
const MAX_TOTAL = 6000;      // whole history
const PER_IP = 20;           // messages per visitor...
const WINDOW_MS = 10 * 60e3; // ...per 10 minutes (best effort, per server instance)
const hits = new Map();

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

function allowedOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  let host;
  try { host = new URL(origin).hostname; } catch { return false; }
  const self = new URL(request.url).hostname;
  return host === self || host === "cairovoyage.com" || host === "www.cairovoyage.com"
    || host.endsWith(".rafiq-website.pages.dev") || host === "rafiq-website.pages.dev" || host === "localhost";
}

function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > PER_IP;
}

function cleanHistory(messages) {
  if (!Array.isArray(messages)) return null;
  const out = [];
  for (const m of messages.slice(-MAX_TURNS)) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const text = m.content.trim().slice(0, m.role === "user" ? MAX_CHARS : 2000);
    if (!text) continue;
    // merge two messages in a row from the same side, so roles always alternate
    if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += "\n" + text;
    else out.push({ role: m.role, content: text });
  }
  while (out.length && out[0].role !== "user") out.shift();
  if (!out.length || out[out.length - 1].role !== "user") return null;
  let total = out.reduce((n, m) => n + m.content.length, 0);
  while (total > MAX_TOTAL && out.length > 1) total -= out.shift().content.length;
  while (out.length > 1 && out[0].role !== "user") out.shift();
  if (total > MAX_TOTAL) return null;
  return out;
}

export async function onRequestPost({ request, env }) {
  if (!env.ANTHROPIC_API_KEY || env.CHAT_DISABLED === "1") return json({ error: "off" }, 503);
  if (!allowedOrigin(request)) return json({ error: "origin" }, 403);
  const ip = request.headers.get("cf-connecting-ip") || "?";
  if (limited(ip)) return json({ error: "busy" }, 429);

  let body;
  try { body = await request.json(); } catch { return json({ error: "bad" }, 400); }
  const lang = LANGS[body && body.lang] ? body.lang : "en";
  const messages = cleanHistory(body && body.messages);
  if (!messages) return json({ error: "bad" }, 400);
  // tell Claude the page language once, at the start of the conversation
  messages[0] = { role: "user", content: `[Page language: ${LANGS[lang]}]\n${messages[0].content}` };
  // add the matching parts of our own Cairo guide (searched with the guest's last two messages)
  const asked = messages.filter(m => m.role === "user").slice(-2).map(m => m.content).join("\n");
  const found = guideExcerpts(asked, lang);
  // live facts for this message: Cairo time always, weather only when asked
  const lastText = messages[messages.length - 1].content;
  let live = "Cairo local date and time now: " + cairoNow() + ".";
  if (asksWeather(lastText)) { const w = await cairoWeather(); live += "\n" + (w || "Live weather is not available right now."); }
  const extra = [{ type: "text", text: "<live_info>\n" + live + "\n</live_info>" }];
  if (found) extra.push({ type: "text", text: "<guide_excerpts>\n" + found + "\n</guide_excerpts>" });
  messages[messages.length - 1] = { role: "user", content: [{ type: "text", text: lastText }, ...extra] };

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 45e3 });
  const today = new Date().toISOString().slice(0, 10);
  const model = env.CLAUDE_MODEL || "claude-opus-5-5";
  // if a model declines (safety filter), the API retries on a suitable model inside the same call;
  // Haiku has no server-side fallback, so it is only added for the others
  const fallback = /haiku/.test(model) ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" };
  try {
    const res = await client.beta.messages.create({
      model,
      max_tokens: 4000,
      output_config: { effort: "low" },
      ...fallback,
      system: [{ type: "text", text: systemPrompt(today), cache_control: { type: "ephemeral", ttl: "1h" } }],
      messages
    });
    if (res.stop_reason === "refusal") return json({ reply: "", error: "refusal" }, 200);
    const reply = res.content.filter(b => b.type === "text").map(b => b.text).join("").trim();
    return json({ reply });
  } catch (e) {
    const status = e && e.status;
    console.log("chat error", status, e && e.message);
    return json({ error: status === 429 || status === 529 ? "busy" : "fail" }, 502);
  }
}

// GET /api/chat tells the chat box whether the assistant is switched on (no key, nothing secret)
export const onRequestGet = ({ env }) => json({ on: !!env.ANTHROPIC_API_KEY && env.CHAT_DISABLED !== "1" });
