// GET /api/card?k=<key> : the owner's private booking card (see _lib/card.js). Read-only.
import { cardPage } from "../_lib/card.js";

const page = (html, status = 200) => new Response(html, { status, headers: {
  "content-type": "text/html; charset=utf-8", "cache-control": "no-store, private",
  "x-robots-tag": "noindex, nofollow", "referrer-policy": "no-referrer", "x-frame-options": "DENY",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
} });
const gone = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><body style="font-family:Tahoma,sans-serif;background:#F7F5EF;color:#24343A;text-align:center;padding:60px 20px"><h1>الكارت مش موجود</h1><p>اللينك غلط أو الكارت عدى عليه أكتر من شهرين.</p></body></html>';

export async function onRequestGet({ request, env }) {
  const k = new URL(request.url).searchParams.get("k") || "";
  if (!/^[a-f0-9]{40}$/.test(k) || !env.WA_KV) return page(gone, 404);
  let card = null;
  try { card = JSON.parse((await env.WA_KV.get("card:" + k)) || "null"); } catch {}
  return card ? page(cardPage(card)) : page(gone, 404);
}
