// GET /api/card?k=<key> : the owner's private booking card (see _lib/card.js). Read-only.
import { cardPage, listPage } from "../_lib/card.js";

const page = (html, status = 200) => new Response(html, { status, headers: {
  "content-type": "text/html; charset=utf-8", "cache-control": "no-store, private",
  "x-robots-tag": "noindex, nofollow", "referrer-policy": "no-referrer", "x-frame-options": "DENY",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
} });
const gone = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><body style="font-family:Tahoma,sans-serif;background:#F7F5EF;color:#24343A;text-align:center;padding:60px 20px"><h1>الصفحة مش موجودة</h1><p>اللينك غلط أو مدته خلصت. اطلب من عمر لينك جديد.</p></body></html>';

export async function onRequestGet({ request, env }) {
  // ?l=<key> : the list of confirmed bookings. The key is made when the owner asks Omar and lasts a week.
  const l = new URL(request.url).searchParams.get("l");
  if (l !== null) {
    if (!/^[a-f0-9]{40}$/.test(l) || !env.WA_KV || !(await env.WA_KV.get("list:" + l))) return page(gone, 404);
    const leads = [];
    let cursor;
    do {
      const res = await env.WA_KV.list({ prefix: "lead:", cursor });
      for (const key of res.keys) {
        try { const v = JSON.parse(await env.WA_KV.get(key.name)); if (v) leads.push({ ...v, ts: Number(key.name.split(":")[1]) || 0 }); } catch {}
      }
      cursor = res.list_complete ? null : res.cursor;
    } while (cursor);
    return page(listPage(leads));
  }
  const k = new URL(request.url).searchParams.get("k") || "";
  if (!/^[a-f0-9]{40}$/.test(k) || !env.WA_KV) return page(gone, 404);
  let card = null;
  try { card = JSON.parse((await env.WA_KV.get("card:" + k)) || "null"); } catch {}
  return card ? page(cardPage(card)) : page(gone, 404);
}
