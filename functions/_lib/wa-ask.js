// Shared by the WhatsApp webhook and the preview-only test page: one Omar answer for a chat.
import Anthropic from "@anthropic-ai/sdk";
import { systemPrompt } from "./knowledge.js";
import { guideExcerpts } from "./guide-search.js";
import { cairoNow, asksWeather, cairoWeather } from "./live.js";
import { WHATSAPP_NOTE } from "./wa.js";

// messages: [{role:"user"|"assistant", content:"text"}], last one from the guest. Returns the raw reply or "".
export async function askOmar(env, messages, guestName) {
  const lastText = messages[messages.length - 1].content;
  const asked = messages.filter(x => x.role === "user").slice(-2).map(x => x.content).join("\n");
  const found = guideExcerpts(asked, "en");
  let live = "Cairo local date and time now: " + cairoNow() + ".";
  if (asksWeather(lastText)) { const w = await cairoWeather(); live += "\n" + (w || "Live weather is not available right now."); }
  if (guestName) live += "\nThe guest's WhatsApp name: " + String(guestName).slice(0, 60) + ".";
  const extra = [{ type: "text", text: "<live_info>\n" + live + "\n</live_info>" }];
  if (found) extra.push({ type: "text", text: "<guide_excerpts>\n" + found + "\n</guide_excerpts>" });
  messages[messages.length - 1] = { role: "user", content: [{ type: "text", text: lastText }, ...extra] };

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 20e3 });
  const model = env.WA_MODEL || env.CLAUDE_MODEL || "claude-opus-5-5";
  const fallback = /haiku/.test(model) ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" };
  const today = new Date().toISOString().slice(0, 10);
  let reply = "";
  try {
    const res = await client.beta.messages.create({
      model, max_tokens: 1500, output_config: { effort: "low" }, ...fallback,
      system: [
        { type: "text", text: systemPrompt(today), cache_control: { type: "ephemeral" } },
        { type: "text", text: WHATSAPP_NOTE }
      ],
      messages
    });
    if (res.stop_reason === "refusal") return "";
    reply = res.content.filter(b => b.type === "text").map(b => b.text).join("").trim();
  } catch (e) {
    console.log("wa claude error", e && e.status, e && e.message);
    return "";                                              // stay quiet; the owner sees the message anyway
  }
  return reply;
}
