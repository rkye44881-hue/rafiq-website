// Shared by the WhatsApp webhook and the preview-only test page: one Omar answer for a chat.
import Anthropic from "@anthropic-ai/sdk";
import { systemPrompt } from "./knowledge.js";
import { guideExcerpts } from "./guide-search.js";
import { cairoNow, asksWeather, cairoWeather } from "./live.js";
import { WHATSAPP_NOTE } from "./wa.js";

// messages: [{role:"user"|"assistant", content:"text"}], last one from the guest. Returns the raw reply or "".
export async function askOmar(env, messages, guestName, handed) {
  const lastText = messages[messages.length - 1].content;
  const asked = messages.filter(x => x.role === "user").slice(-2).map(x => x.content).join("\n");
  const found = guideExcerpts(asked, "en");
  let live = "Cairo local date and time now: " + cairoNow() + ".";
  if (asksWeather(lastText)) { const w = await cairoWeather(); live += "\n" + (w || "Live weather is not available right now."); }
  if (guestName) live += "\nThe guest's WhatsApp name: " + String(guestName).slice(0, 60) + ".";
  // a request of this guest already went to the owner and he has not answered yet: keep helping meanwhile
  if (handed) live += "\nAlready passed to Abu Khaled for this guest, still waiting for his answer: " + String(handed).slice(0, 600) +
    "\nDo not pass the same thing again and do not keep repeating that he will answer. Keep helping the guest with everything else you can answer yourself (car photos, a suggested program, general questions). " +
    "Never give the price or confirmation he is waiting for. Add a [[BOOK: ...]] line only if the guest now gives new details for that request or needs something new from Abu Khaled.";
  const extra = [{ type: "text", text: "<live_info>\n" + live + "\n</live_info>" }];
  if (found) extra.push({ type: "text", text: "<guide_excerpts>\n" + found + "\n</guide_excerpts>" });
  messages[messages.length - 1] = { role: "user", content: [{ type: "text", text: lastText }, ...extra] };

  return callClaude(env, messages);
}

// The owner answered an alert from his own phone, in Arabic: Omar passes it on to the guest in the
// guest's language. messages = the chat so far (may be empty); says = the owner's words.
export async function relayOwner(env, messages, says, guestName) {
  const note = "<owner_instruction>\n" + String(says).slice(0, 1500) + "\n</owner_instruction>\n" +
    "Abu Khaled (the owner) has just told you privately, in Arabic, what to tell this guest" + (guestName ? " (WhatsApp name: " + String(guestName).slice(0, 60) + ")" : "") + ". " +
    "Write the next WhatsApp message to the guest now, in the language the guest has been writing in (English if unknown). " +
    "Say exactly what he decided, politely and briefly, in your usual voice. Do not add prices, promises, times or facts he did not give, " +
    "and do not mention that you were instructed. After the message, on a new last line, add [[AR: the same message in simple everyday Egyptian Arabic]] so he can check what was sent; add no other [[...]] line. If he only tells you to answer the guest yourself, answer the guest's last question from what you know. " +
    "Cairo local date and time now: " + cairoNow() + ".";
  const last = messages[messages.length - 1];
  if (last && last.role === "user") last.content += "\n\n" + note; else messages.push({ role: "user", content: note });
  return callClaude(env, messages);
}

async function callClaude(env, messages) {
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
