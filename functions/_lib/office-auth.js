// Sign-in for the owner's own Claude (functions/api/omar): a small OAuth server with exactly one user, the owner.
// Nothing to type and no password: the page shows a one-time number, and the owner sends «ربط <number>» from his own
// WhatsApp to the business number. Only the FIRST number in WA_OWNER can do that. «فصل كلود» ends every connection.
// Codes and tokens are signed, not stored; KV only holds approvals, used ids and the time of the last «فصل كلود».
import { digits } from "./wa.js";

export const CALLBACK = "https://claude.ai/api/mcp/auth_callback";   // the only place a sign-in may return to
export const CLIENT = "claude";
const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
export const nowS = () => Math.floor(Date.now() / 1000);
export const site = env => String(env.WA_SITE || "https://cairovoyage.com").replace(/\/+$/, "");
export const ready = env => !!(env.WA_KV && env.D360_API_KEY && firstOwner(env));
export const firstOwner = env => digits(String(env.WA_OWNER || "").split(/[,;\n]+/)[0]);

const key = env => crypto.subtle.digest("SHA-256", enc.encode("omar-mcp:" + env.D360_API_KEY))
  .then(d => crypto.subtle.importKey("raw", d, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]));

// kind: q = sign-in page, c = code, a = access token, r = refresh token. One kind is never accepted as another.
export async function seal(env, kind, data, ttl) {
  const body = b64(enc.encode(JSON.stringify({ ...data, k: kind, i: nowS(), e: nowS() + ttl, j: b64(crypto.getRandomValues(new Uint8Array(12))) })));
  return body + "." + b64(await crypto.subtle.sign("HMAC", await key(env), enc.encode(body)));
}
export async function open(env, kind, token) {
  try {
    const [body, sig, more] = String(token || "").split(".");
    if (!body || !sig || more !== undefined) return null;
    if (!await crypto.subtle.verify("HMAC", await key(env), unb64(sig), enc.encode(body))) return null;
    const d = JSON.parse(new TextDecoder().decode(unb64(body)));
    if (d.k !== kind || d.e < nowS()) return null;
    if ((kind === "a" || kind === "r") && d.i <= Number(await env.WA_KV.get("mcp:cut") || 0)) return null;
    return d;
  } catch { return null; }
}

export const pairNumber = () => {
  const n = crypto.getRandomValues(new Uint32Array(10));
  return [...n].map(x => x % 10).join("");
};
export async function pkceOk(verifier, challenge) {
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier || "")) return false;
  return b64(await crypto.subtle.digest("SHA-256", enc.encode(verifier))) === challenge;
}

// Called for a message from an alert number. Returns the reply to send, or "" when the text is something else.
export async function ownerPairing(env, from, text) {
  const t = String(text || "").normalize("NFKC").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim();
  const pair = t.match(/^ربط\s*([\d\s-]{10,16})$/), cut = /^(فصل|افصل) كلود\s*\.?$/.test(t);
  if (!pair && !cut) return "";
  if (from !== firstOwner(env)) return "الربط بكلود بيتعمل من رقم أبو خالد بس.";
  if (cut) {
    await env.WA_KV.put("mcp:cut", String(nowS()));
    return "✅ اتفصل. كلود مش هيقدر يقرا محادثات عمر تاني (ممكن ياخد دقيقة).";
  }
  const n = digits(pair[1]);
  if (n.length !== 10) return "الرقم ناقص. انسخه زي ما هو من الصفحة.";
  await env.WA_KV.put("mcp:ok:" + n, "1", { expirationTtl: 600 });
  return "✅ تمام، كلود هيقدر يقرا محادثات عمر (قراية بس).\nارجع للصفحة ودوس «كمّل».\n\nلو مش إنت اللي فاتح الصفحة دي، اكتب: فصل كلود";
}
