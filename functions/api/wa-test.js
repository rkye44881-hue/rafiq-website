// Test Omar's WhatsApp answers from a browser, without WhatsApp.
// Works ONLY on branch preview URLs (<branch>.rafiq-website.pages.dev), never on cairovoyage.com
// or the production pages.dev address. Nothing is sent to WhatsApp and nothing is stored.
// POST { history: [{ role: "user"|"omar", text }], name?: string }
//  -> { text, photos: [{url, caption}], pins: [{name, address, lat, lng}], booking }
import { askOmar, claudeUsage, claudeError, keepWarm } from "../_lib/wa-ask.js";
import { readDriver, driverError, cleanItems, itemLine } from "../_lib/drivers.js";
import { splitBooking, splitMedia, CAR_PHOTOS, PINS, toMessages } from "../_lib/wa.js";

const PREVIEW = /^[a-z0-9-]+\.rafiq-website\.pages\.dev$/;

function allowed(request) {
  const host = new URL(request.url).hostname;
  if (!PREVIEW.test(host)) return false;
  const origin = request.headers.get("origin");
  try { return !!origin && new URL(origin).hostname === host; } catch { return false; }
}

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

export async function onRequestPost({ request, env }) {
  if (!allowed(request)) return json({ error: "not available here" }, 404);
  if (!env.ANTHROPIC_API_KEY) return json({ error: "no API key on this preview" }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: "bad request" }, 400); }
  if (body.warm) return json(await keepWarm(env));           // check the keep-alive request itself
  // { driver: { text, image?: base64 jpeg/png, mime? } }: how a driver's report would be read and logged (nothing is stored)
  if (body.driver) {
    const d = body.driver, img = typeof d.image === "string" && d.image.length < 6e6 && /^image\/(jpeg|png|webp)$/.test(d.mime || "image/jpeg") ? { mime: d.mime || "image/jpeg", data: d.image } : null;
    const out = await readDriver(env, { name: "تجربة", car: String(d.car || "").slice(0, 40) }, String(d.text || "").slice(0, 1500), img);
    if (!out) return json({ error: driverError() });
    const items = cleanItems(out.items, new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10), Math.floor(Date.now() / 1000));
    return json({ items, lines: items.map(itemLine), ask: out.ask });
  }
  const history = (Array.isArray(body.history) ? body.history : []).slice(-30)
    .map(h => ({ role: h.role === "user" ? "user" : "omar", text: String(h.text || "").slice(0, 1500) }));
  const messages = toMessages(history);
  if (!messages.length || messages[messages.length - 1].role !== "user") return json({ error: "last message must be the guest's" }, 400);

  // trial of another model, on previews only
  const use = ["claude-opus-5-5", "claude-sonnet-5-6"].includes(body.model) ? { ...env, WA_MODEL: body.model } : env;
  const t0 = Date.now();
  const reply = await askOmar(use, messages, String(body.name || "").slice(0, 60));
  if (!reply) return json({ text: "", photos: [], pins: [], booking: "", note: "Omar stayed quiet (error or refusal)", error: claudeError() });
  const split = splitBooking(reply);
  const { text, photos, pins } = splitMedia(split.text);
  const base = new URL(request.url).origin;
  return json({
    text,
    booking: split.booking, cal: split.cals.join(" | "), ms: Date.now() - t0,
    photos: photos.map(k => ({ url: base + "/media/wa/" + CAR_PHOTOS[k].file, caption: CAR_PHOTOS[k].caption })),
    pins: pins.map(k => PINS[k]),
    usage: (u => u && { fresh: u.input_tokens, cacheWrite: u.cache_creation_input_tokens, cacheRead: u.cache_read_input_tokens, out: u.output_tokens })(claudeUsage())
  });
}

export async function onRequestGet({ request }) {
  return json({ on: PREVIEW.test(new URL(request.url).hostname) });
}
